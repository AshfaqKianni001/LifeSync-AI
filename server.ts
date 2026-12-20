import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Load Firebase projectId for ID token verification (no IAM needed)
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    firebaseProjectId = cfg.projectId || '';
  }
} catch {
  firebaseProjectId = '';
}

if (firebaseProjectId && !getApps().length) {
  initializeAdminApp({ projectId: firebaseProjectId });
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' }, timeout: 60_000 },
});

function parseGeminiJson<T = Record<string, unknown>>(rawText: string | undefined, fallback: T): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) return fallback;
  return JSON.parse(cleaned) as T;
}

function isRetryableGeminiError(error: unknown): boolean {
  const raw = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  return (
    raw.includes('429') ||
    raw.includes('resource_exhausted') ||
    raw.includes('rate limit') ||
    raw.includes('503') ||
    raw.includes('unavailable') ||
    raw.includes('high demand') ||
    raw.includes('timeout')
  );
}

type NonStreamingInteractionParams = {
  input: string | Array<Record<string, unknown>>;
  system_instruction?: string;
  generation_config?: Record<string, unknown>;
  response_format?: Record<string, unknown>;
  store?: boolean;
};

async function createInteractionWithFallback(
  params: NonStreamingInteractionParams
): Promise<{ output_text?: string }> {
  const candidates: Array<{ model: string; thinkingLevel: 'minimal' | 'low' }> = [
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'minimal' },
    { model: 'gemini-4-hydrogen', thinkingLevel: 'low' },
  ];

  let lastError: unknown;
  for (const candidate of candidates) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await ai.interactions.create({
          ...params,
          model: candidate.model,
          generation_config: {
            ...(params.generation_config ?? {}),
            thinking_level: candidate.thinkingLevel,
          },
          stream: false,
          store: false,
        } as unknown as Parameters<typeof ai.interactions.create>[0]);
        return res as { output_text?: string };
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err ?? '');
        // If daily quota is exhausted on this model, immediately try next model without waiting
        if (msg.toLowerCase().includes('requests per day')) {
          break;
        }
        if (isRetryableGeminiError(err) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 800));
          continue;
        }
        break;
      }
    }
  }
  throw lastError;
}

function mapGeminiError(error: unknown, fallbackMessage: string): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? fallbackMessage);
  if (raw.includes('503') || raw.toLowerCase().includes('high demand') || raw.toLowerCase().includes('unavailable')) {
    return { status: 503, message: 'Gemini AI is currently experiencing high demand. Please retry in a moment.' };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return { status: 429, message: 'AI quota temporarily exhausted. Please wait a moment or check Settings > Secrets.' };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return { status: 403, message: 'Gemini API key permission error. Please verify GEMINI_API_KEY in Settings > Secrets.' };
  }
  return { status: 500, message: raw || fallbackMessage };
}

// Simple sliding-window API rate limiter per IP
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxPerMinute: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || 'unknown';
    const now = Date.now();
    const bucket = rateBuckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(ip, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMinute) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    }
    bucket.count += 1;
    return next();
  };
}

// Verify caller: either valid Firebase ID token OR explicit demo sandbox header
async function verifyCaller(req: express.Request, res: express.Response, next: express.NextFunction) {
  const demoHeader = req.headers['x-lifesync-demo'];
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && firebaseProjectId) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = await getAdminAuth().verifyIdToken(token);
      (req as express.Request & { uid?: string }).uid = decoded.uid;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication token.' });
    }
  }
  if (demoHeader === 'true') {
    (req as express.Request & { uid?: string }).uid = 'demo_student_islamabad';
    return next();
  }
  return res.status(401).json({ error: 'Authentication required. Please sign in or launch Competition Demo Mode.' });
}

// In-memory idempotency cache for Big Data pipeline duplicate detection
const recentEventKeys = new Map<string, number>();
function checkAndRecordEventKey(key: string): boolean {
  const now = Date.now();
  // Prune entries older than 5 minutes
  if (recentEventKeys.size > 500) {
    for (const [k, ts] of recentEventKeys.entries()) {
      if (now - ts > 300_000) recentEventKeys.delete(k);
    }
  }
  if (recentEventKeys.has(key)) return true;
  recentEventKeys.set(key, now);
  return false;
}

function requireGeminiKey(res: express.Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'lifesync-ai', timestamp: new Date().toISOString() });
  });

  // Big Data Pipeline Ingestion & Validation Endpoint
  app.post('/api/pipeline/ingest', rateLimit(120), verifyCaller, (req, res) => {
    const start = performance.now();
    const { eventType, domain, summary, idempotencyKey, payload } = req.body ?? {};
    if (
      typeof eventType !== 'string' ||
      eventType.trim().length < 2 ||
      eventType.length > 64 ||
      typeof domain !== 'string' ||
      domain.trim().length < 2 ||
      domain.length > 32
    ) {
      return res.status(400).json({ error: 'Invalid event schema: eventType and domain are required strings.' });
    }

    const key = typeof idempotencyKey === 'string' && idempotencyKey.length > 0
      ? idempotencyKey
      : crypto.createHash('sha256').update(`${eventType}:${domain}:${summary ?? ''}`).digest('hex');

    const isDuplicate = checkAndRecordEventKey(key);
    const latencyMs = Math.max(1, Math.round(performance.now() - start));

    return res.json({
      eventId: crypto.randomUUID(),
      status: isDuplicate ? 'duplicate_skipped' : 'processed',
      eventType: eventType.trim(),
      domain: domain.trim(),
      summary: typeof summary === 'string' ? summary.slice(0, 200) : `${eventType} in ${domain}`,
      latencyMs,
      validatedAt: new Date().toISOString(),
      adapters: {
        kafkaTopic: `lifesync.${domain.toLowerCase()}.events.v1`,
        sparkStreamingStage: 'bronze->silver-aggregation',
        mode: 'persistent-lightweight-processor',
      },
      payloadSizeBytes: JSON.stringify(payload ?? {}).length,
    });
  });

  // Autonomous Multi-Agent AI Orchestration Endpoint
  app.post('/api/ai/orchestrate', rateLimit(30), verifyCaller, async (req, res) => {
    if (!requireGeminiKey(res)) return;
    const start = performance.now();
    try {
      const { message, language = 'en', contextSnapshot, agentFocus = 'Master Orchestration' } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0 || message.length > 2000) {
        return res.status(400).json({ error: 'Please provide a valid prompt (1-2000 characters).' });
      }

      const systemInstruction = `You are the Master Orchestration Agent of LifeSync AI ("One platform. Your entire life."), coordinating six specialized agents:
1. Finance Agent (PKR/multi-currency budgets, wallets: Cash, Bank, Easypaisa, JazzCash, upcoming bills, savings goals)
2. Education Agent (university courses, assignments, exams, GPA/CGPA, attendance, study schedule)
3. Productivity Agent (tasks, Kanban priorities, scheduling conflicts, focus routines, habits)
4. Lifestyle Agent (wellness habits, sleep/hydration trends, optional Islamic prayer & Quran tracker — never issue medical diagnoses or unverified religious scripture)
5. Document Agent (vault items, expiry alerts, extracted receipt/document summaries)
6. Family Agent (shared household expenses, shopping lists, family tasks)

RULES:
- Base EVERY numeric answer, balance, bill, deadline, and recommendation strictly on the authorized USER CONTEXT provided below. Never invent transactions, balances, or deadlines.
- If the user asks in Urdu or requests Urdu ("urdu" or Urdu script), respond in clear natural Urdu (or bilingual Urdu/English) in the "reply" field. Otherwise respond in clear concise English.
- Whenever suggesting changes to schedules, budgets, reminders, tasks, or expenses, put them in "proposedActions" with requiresConfirmation: true so the user reviews and approves before saving.
- Select only the genuinely relevant specialized agents (2 to 5 agents) for this request.`;

      const promptInput = `Requested Focus: ${agentFocus}
Preferred Language: ${language}
User Request: ${message.trim()}

Authorized User Context (JSON):
${JSON.stringify(contextSnapshot ?? {}, null, 2).slice(0, 14000)}`;

      const interaction = await createInteractionWithFallback({
        system_instruction: systemInstruction,
        input: promptInput,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string', description: 'Direct helpful response grounded strictly in user context.' },
              dailyBriefing: { type: 'string', description: 'Short 1-2 sentence executive coordination summary.' },
              involvedAgents: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    agent: {
                      type: 'string',
                      enum: ['Master Orchestration', 'Finance Agent', 'Education Agent', 'Productivity Agent', 'Lifestyle Agent', 'Document Agent', 'Family Agent'],
                    },
                    finding: { type: 'string' },
                    recommendation: { type: 'string' },
                    confidence: { type: 'number' },
                  },
                  required: ['agent', 'finding', 'recommendation', 'confidence'],
                },
              },
              proposedActions: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    actionType: {
                      type: 'string',
                      enum: ['add_task', 'add_calendar_event', 'add_transaction', 'add_budget', 'add_assignment'],
                    },
                    title: { type: 'string' },
                    summary: { type: 'string' },
                    categoryOrDomain: { type: 'string' },
                    amount: { type: 'number' },
                    date: { type: 'string' },
                    priority: { type: 'string', enum: ['low', 'medium', 'high'] },
                  },
                  required: ['actionType', 'title', 'summary'],
                },
              },
            },
            required: ['reply', 'dailyBriefing', 'involvedAgents', 'proposedActions'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        reply?: string;
        dailyBriefing?: string;
        involvedAgents?: unknown[];
        proposedActions?: unknown[];
      }>(interaction.output_text, {});
      const latencyMs = Math.round(performance.now() - start);
      return res.json({
        reply: parsed.reply || 'Orchestration completed.',
        dailyBriefing: parsed.dailyBriefing || parsed.reply || 'Orchestration completed.',
        involvedAgents: Array.isArray(parsed.involvedAgents) ? parsed.involvedAgents : [],
        proposedActions: Array.isArray(parsed.proposedActions) ? parsed.proposedActions : [],
        latencyMs,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Orchestrate AI error:', error);
      const mapped = mapGeminiError(error, 'Failed to orchestrate multi-agent response.');
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // OCR & Document Summarization Endpoint (Receipts, Bills, Lecture PDFs/Images)
  app.post('/api/ai/ocr', rateLimit(20), verifyCaller, async (req, res) => {
    if (!requireGeminiKey(res)) return;
    try {
      const { base64Data, mimeType, fileName, mode = 'document' } = req.body ?? {};
      if (typeof base64Data !== 'string' || typeof mimeType !== 'string') {
        return res.status(400).json({ error: 'base64Data and mimeType are required.' });
      }
      const allowedMimes = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain'];
      if (!allowedMimes.includes(mimeType)) {
        return res.status(400).json({ error: 'Unsupported file type. Use PNG, JPEG, WEBP, PDF, or TXT.' });
      }
      if (base64Data.length > 7_000_000) {
        return res.status(400).json({ error: 'File exceeds 5MB processing limit.' });
      }

      const contentBlock = mimeType.startsWith('image/')
        ? { type: 'image' as const, mime_type: mimeType, data: base64Data }
        : mimeType === 'application/pdf'
          ? { type: 'document' as const, mime_type: 'application/pdf', data: base64Data }
          : { type: 'text' as const, text: Buffer.from(base64Data, 'base64').toString('utf-8').slice(0, 12000) };

      const prompt = mode === 'receipt'
        ? `Extract receipt/bill details from "${fileName ?? 'receipt'}". Identify merchant/title, total amount as a number, category (Food, Transport, Utilities, Education, Shopping, Health, Other), suggested wallet (Cash, Bank, Easypaisa, JazzCash), date (YYYY-MM-DD), extractedText, and concise summary.`
        : `Analyze document "${fileName ?? 'document'}". Extract key text, detect any expiry or deadline date (YYYY-MM-DD or empty string), classify category (Academic, Certificate, CV/Resume, Receipt, Bill, Personal), and provide a clear bulleted summary.`;

      const interaction = await createInteractionWithFallback({
        input: [contentBlock, { type: 'text', text: prompt }],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              category: { type: 'string' },
              amount: { type: 'number' },
              wallet: { type: 'string', enum: ['Cash', 'Bank', 'Easypaisa', 'JazzCash'] },
              date: { type: 'string' },
              expiryDate: { type: 'string' },
              extractedText: { type: 'string' },
              summary: { type: 'string' },
            },
            required: ['title', 'category', 'extractedText', 'summary'],
          },
        },
      });

      const parsed = parseGeminiJson(interaction.output_text, {});
      return res.json(parsed);
    } catch (error) {
      console.error('OCR error:', error);
      const mapped = mapGeminiError(error, 'Failed to analyze uploaded file.');
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Student AI Tutor, Quiz & Flashcard Endpoint
  app.post('/api/ai/study', rateLimit(25), verifyCaller, async (req, res) => {
    if (!requireGeminiKey(res)) return;
    try {
      const { mode = 'explain', courseTitle = 'General Course', materialText = '', question = '' } = req.body ?? {};
      if (!materialText && !question) {
        return res.status(400).json({ error: 'Provide lecture notes or a study question.' });
      }

      const instruction = `You are the LifeSync Education Agent, a patient, rigorous university tutor.
Explain concepts clearly step-by-step. When generating quizzes or flashcards, ground them strictly in the provided lecture material and course context.`;

      const prompt = `Mode: ${mode}
Course: ${courseTitle}
Lecture Material:
${String(materialText).slice(0, 10000)}

Student Question / Focus:
${String(question).slice(0, 1000)}`;

      const interaction = await createInteractionWithFallback({
        system_instruction: instruction,
        input: prompt,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              explanation: { type: 'string' },
              quiz: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    question: { type: 'string' },
                    options: { type: 'array', items: { type: 'string' } },
                    correctIndex: { type: 'integer' },
                    rationale: { type: 'string' },
                  },
                  required: ['question', 'options', 'correctIndex', 'rationale'],
                },
              },
              flashcards: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    front: { type: 'string' },
                    back: { type: 'string' },
                  },
                  required: ['front', 'back'],
                },
              },
            },
            required: ['explanation', 'quiz', 'flashcards'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        explanation?: string;
        quiz?: unknown[];
        flashcards?: unknown[];
      }>(interaction.output_text, {});
      return res.json({
        explanation: parsed.explanation || 'Study summary ready.',
        quiz: Array.isArray(parsed.quiz) ? parsed.quiz : [],
        flashcards: Array.isArray(parsed.flashcards) ? parsed.flashcards : [],
      });
    } catch (error) {
      console.error('Study AI error:', error);
      const mapped = mapGeminiError(error, 'Failed to generate study assistance.');
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const httpServer = http.createServer(app);

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('registerSW.js')) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' ||
      Boolean(process.env.K_SERVICE) ||
      (process.env.APP_URL || '').includes('ais-');
    if (disableHmr) {
      process.env.DISABLE_HMR = 'true';
    }
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
        ws: { server: httpServer },
        watch: disableHmr ? null : undefined,
      },
      appType: 'spa',
    });
    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) return next();
          const code = result.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */',
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          return res.send(code);
        } catch (err) {
          return next(err);
        }
      });
    }
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`LifeSync AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LifeSync AI server:', err);
  process.exit(1);
});
