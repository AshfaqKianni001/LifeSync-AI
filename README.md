# LifeSync AI — One Platform. Your Entire Life.

LifeSync AI is an intelligent personal operating system built with React, TypeScript, Tailwind CSS, Express, Firebase Firestore/Auth, and the Gemini Interactions API. It unifies personal finance (PKR-first with multi-currency support), university academics, productivity, optional Islamic lifestyle, wellness routines, document vault, family coordination, autonomous multi-agent orchestration, and a real-time data ingestion pipeline.

## Architecture Overview

- **Frontend (`src/`)**: React 19 + TypeScript + Tailwind CSS v4 (`@custom-variant dark`), Recharts analytics, React Flow (`@xyflow/react`) multi-agent graph visualization, Framer Motion transitions, and `vite-plugin-pwa` offline readiness with IndexedDB caching for non-sensitive schedules.
- **Backend (`server.ts`)**: Express server hosting Vite in development (and `dist/` in production) with sliding-window API rate limiting, Firebase ID token verification (`firebase-admin/auth`), and server-side `@google/genai` (`ai.interactions.create`) endpoints:
  - `POST /api/ai/orchestrate`: Master Orchestration Agent coordinating 6 specialized agents (`Finance`, `Education`, `Productivity`, `Lifestyle`, `Document`, `Family`) with English/Urdu output and human-in-the-loop confirmation previews.
  - `POST /api/ai/ocr`: Receipt scanning and document text extraction + summarization.
  - `POST /api/ai/study`: Step-by-step AI tutor, practice quiz generator, and interactive flashcards.
  - `POST /api/pipeline/ingest`: Event ingestion, schema validation, duplicate detection, and latency telemetry.
- **Persistence & Security (`firestore.rules`, `firebase-blueprint.json`)**:
  - Multi-tenant owner isolation under `/users/{userId}/...` and role-based family workspaces under `/families/{familyId}/...`.
  - Default-deny catch-all, path ID hardening, server timestamp enforcement, and explicit AI processing consent gating.

## Implemented Modules (23 Routes)

1. Landing Website (`/`)
2. Authentication (Google Sign-In + Competition Demo Launcher)
3. Personalized Onboarding Wizard
4. Main Intelligence Dashboard (customizable Bento widgets + 10-step Competition Demo Runner)
5. Persistent AI Assistant (English & Urdu + Action Preview Confirmation)
6. Personal Finance Hub (Cash, Bank, Easypaisa, JazzCash + Receipt OCR)
7. Searchable Transactions Ledger + CSV Import/Export
8. Budgets, Savings & Debt Tracking
9. Education Workspace (Courses, Attendance, Configurable GPA/CGPA Calculator, Assignments)
10. Study Planner (AI Tutor, Quizzes, Flashcards, Study Timer)
11. Unified Life Calendar & Conflict Detection
12. Tasks & Kanban Board (Drag-and-Drop, Priorities, Focus Mode, Pomodoro)
13. Habits, Streaks & XP Milestones
14. Optional Islamic Lifestyle (City Prayer Calculations, Hijri Date, Quran Tracker, Tasbeeh, Zakat)
15. Optional Wellness & Routine Tracker (Sleep, Hydration, Exercise, Mood Trends)
16. Secure Personal Document Vault (Upload, Search, Expiry Reminders, Permission-Gated OCR)
17. Family Workspace (Shared Household Budgets, Shopping Lists, Tasks, RBAC)
18. AI Agent Network Graph (React Flow Visualization + Real Execution Logs)
19. Live Data Pipeline Dashboard (8-Stage Animated Flow + Throughput Telemetry)
20. Analytics & Exportable Reports
21. Notifications Center
22. Settings & Privacy Preferences (Data Export & Account Deletion)
23. User Profile & Achievement Milestones

## Required Environment Variables

Configure in AI Studio Secrets or `.env`:

- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser).
- `APP_URL`: Hosted application URL.

## Setup & Deployment

```bash
npm install
npm run dev       # Starts Express + Vite on port 3000
npm run lint      # TypeScript type-check
npm run build     # Builds production client bundle + PWA service worker
npm run start     # Serves production Express + dist/
```

## Known Limitations & Design Boundaries

- **Financial Institutions**: Easypaisa, JazzCash, and bank wallets are user-managed ledger containers; no unverified direct bank APIs are mocked.
- **Big Data Scale-Out**: The active event processor runs persistently via Express + Firestore. Apache Kafka topic schemas and Apache Spark Bronze-to-Silver stages are modeled as scale-out adapters rather than running external cluster daemons in this prototype.
- **Competition Demo Mode**: Uses an isolated, resettable synthetic student profile in `localStorage` so evaluators can test all flows immediately without affecting real user records.
