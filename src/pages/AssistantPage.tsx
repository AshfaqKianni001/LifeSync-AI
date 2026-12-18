import React, { useState } from 'react';
import { Bot, Check, Languages, Send, ShieldAlert } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import type { OrchestrationResult, ProposedAiAction } from '../types/lifesync';

const QUICK_COMMANDS = [
  'How much money have I spent this month?',
  'Show my pending assignments and deadline risks.',
  'Organize my day according to my priorities.',
  'Add a payment reminder for tomorrow.',
  'Find scheduling conflicts this week.',
  'Suggest where I can reduce unnecessary spending.',
  'اس مہینے میں نے کتنے پیسے خرچ کیے ہیں؟',
];

export const AssistantPage: React.FC = () => {
  const { state, runAiOrchestrator, applyProposedAction, updateProfile } = useLifeSync();
  const [prompt, setPrompt] = useState('');
  const [language, setLanguage] = useState<'en' | 'ur'>('en');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<OrchestrationResult | null>(null);
  const [appliedActions, setAppliedActions] = useState<Record<number, boolean>>({});

  const submitPrompt = async (textToSend?: string) => {
    const query = (textToSend ?? prompt).trim();
    if (!query) return;
    setBusy(true);
    setError('');
    setAppliedActions({});
    try {
      const detectedLang = /[\u0600-\u06FF]/.test(query) ? 'ur' : language;
      const res = await runAiOrchestrator(query, detectedLang, 'Master Orchestration');
      setResult(res);
      if (!textToSend) setPrompt('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI Orchestrator.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAction = async (idx: number, action: ProposedAiAction) => {
    await applyProposedAction(action);
    setAppliedActions((prev) => ({ ...prev, [idx]: true }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Intelligent Multi-Agent Assistant</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Retrieves your authorized records and coordinates specialist agents with explicit confirmation before saving changes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Languages className="w-4 h-4 text-[#8f8f8f]" />
          <div className="flex p-1 rounded-lg bg-[#f3f3f3] dark:bg-[#1b1b1b] border border-black/10 dark:border-white/12 text-xs">
            <button
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-md font-medium ${language === 'en' ? 'bg-white dark:bg-[#303030] shadow-xs text-[#0d0d0d] dark:text-white' : 'text-[#5d5d5d] dark:text-[#afafaf]'}`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('ur')}
              className={`px-3 py-1 rounded-md font-medium ${language === 'ur' ? 'bg-white dark:bg-[#303030] shadow-xs text-[#0d0d0d] dark:text-white' : 'text-[#5d5d5d] dark:text-[#afafaf]'}`}
            >
              Urdu (اردو)
            </button>
          </div>
        </div>
      </div>

      {!state.profile.aiConsent && (
        <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>AI data processing consent is currently disabled in your privacy settings.</span>
          </div>
          <button
            onClick={() => void updateProfile({ aiConsent: true })}
            className="px-3.5 py-1.5 rounded-lg ls-btn-primary text-xs font-semibold"
          >
            Grant Consent Now
          </button>
        </div>
      )}

      {/* Quick Commands */}
      <div className="flex flex-wrap gap-2">
        {QUICK_COMMANDS.map((cmd) => (
          <button
            key={cmd}
            onClick={() => void submitPrompt(cmd)}
            disabled={busy}
            className="px-3 py-1.5 rounded-lg border border-black/12 dark:border-white/14 bg-white dark:bg-[#1b1b1b] text-xs hover:border-[#3a843f] dark:hover:border-[#53b559] transition-colors"
          >
            {cmd}
          </button>
        ))}
      </div>

      {/* Prompt Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitPrompt();
        }}
        className="flex gap-2.5"
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={language === 'ur' ? 'اپنا سوال اردو یا انگریزی میں لکھیں...' : 'Ask about spending, deadlines, schedules, or request a plan...'}
          className="flex-1 px-4 py-3 ls-card ls-input text-sm"
        />
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl ls-btn-primary text-sm font-semibold disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          {busy ? 'Thinking...' : 'Orchestrate'}
        </button>
      </form>

      {error && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      {/* Orchestration Result */}
      {result && (
        <div className="space-y-6">
          <div className="ls-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-[#8b5cf6]" />
                <h2 className="text-base font-semibold font-display">Master Orchestrator Response</h2>
              </div>
              <span className="text-xs font-mono text-[#8f8f8f] tabular-nums">{result.latencyMs} ms</span>
            </div>
            <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.reply}</p>
            <div className="pt-3 border-t border-black/8 dark:border-white/10 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
              <strong>Coordination Summary:</strong> {result.dailyBriefing}
            </div>
          </div>

          {/* Proposed Actions Requiring Explicit Confirmation */}
          {result.proposedActions.length > 0 && (
            <div className="ls-card border-[#3a843f]/40 p-6 space-y-3">
              <h3 className="text-sm font-semibold">Proposed Changes (Review &amp; Confirm Before Saving)</h3>
              <div className="space-y-2.5">
                {result.proposedActions.map((act, idx) => {
                  const done = !!appliedActions[idx];
                  return (
                    <div
                      key={idx}
                      className="ls-tile p-3.5 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-semibold">{act.title}</p>
                        <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                          {act.actionType.replace('_', ' ')} · {act.summary}
                        </p>
                      </div>
                      <button
                        onClick={() => void handleConfirmAction(idx, act)}
                        disabled={done}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
                          done
                            ? 'bg-[#53b559]/15 text-[#3a843f] dark:text-[#53b559]'
                            : 'ls-btn-accent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {done ? 'Saved to Workspace' : 'Approve & Save'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Specialized Agent Contributions */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {result.involvedAgents.map((ag, i) => (
              <div key={i} className="ls-card p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#8b5cf6]">{ag.agent}</span>
                  <span className="font-mono tabular-nums text-[#8f8f8f]">{Math.round(ag.confidence * 100)}% conf</span>
                </div>
                <p className="text-xs text-[#5d5d5d] dark:text-[#cdcdcd]"><strong>Finding:</strong> {ag.finding}</p>
                <p className="text-xs text-[#5d5d5d] dark:text-[#cdcdcd]"><strong>Action:</strong> {ag.recommendation}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
