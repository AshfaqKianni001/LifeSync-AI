import React, { useState } from 'react';
import { BrandMark } from '../components/BrandMark';
import { useLifeSync } from '../context/LifeSyncContext';
import { PAKISTAN_CITIES, PRAYER_METHODS } from '../lib/prayerTimes';
import type { CurrencyCode } from '../types/lifesync';

export const OnboardingPage: React.FC = () => {
  const { state, completeOnboarding } = useLifeSync();
  const [displayName, setDisplayName] = useState(state.profile.displayName);
  const [currency, setCurrency] = useState<CurrencyCode>(state.profile.currency);
  const [city, setCity] = useState(state.profile.city || 'Islamabad');
  const [prayerMethod, setPrayerMethod] = useState(state.profile.prayerMethod || 'Karachi');
  const [university, setUniversity] = useState(state.profile.university || '');
  const [semester, setSemester] = useState(state.profile.semester || '');
  const [islamicModuleEnabled, setIslamicModuleEnabled] = useState(state.profile.islamicModuleEnabled);
  const [wellnessModuleEnabled, setWellnessModuleEnabled] = useState(state.profile.wellnessModuleEnabled);
  const [aiConsent, setAiConsent] = useState(state.profile.aiConsent);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim() || 'LifeSync User',
        currency,
        city,
        prayerMethod,
        university: university.trim(),
        semester: semester.trim(),
        islamicModuleEnabled,
        wellnessModuleEnabled,
        aiConsent,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] dark:bg-[#000000] text-[#0d0d0d] dark:text-[#ededed] flex items-center justify-center p-6">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl ls-card p-8 space-y-6"
      >
        <div className="flex items-center gap-3">
          <BrandMark size={30} />
          <div>
            <h1 className="text-xl font-bold font-display">Configure your Personal OS</h1>
            <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">
              Tailor currency, academics, optional modules, and AI privacy preferences.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              maxLength={80}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2.5 ls-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              Primary Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3.5 py-2.5 ls-select text-sm"
            >
              <option value="PKR">PKR (Pakistani Rupee)</option>
              <option value="USD">USD (US Dollar)</option>
              <option value="AED">AED (UAE Dirham)</option>
              <option value="SAR">SAR (Saudi Riyal)</option>
              <option value="GBP">GBP (British Pound)</option>
              <option value="EUR">EUR (Euro)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              University / Institution (Optional)
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="e.g. NUST Islamabad"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full px-3.5 py-2.5 ls-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              Current Semester / Program
            </label>
            <input
              type="text"
              maxLength={40}
              placeholder="e.g. Fall 2026 · BSCS-7"
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              className="w-full px-3.5 py-2.5 ls-input text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              City (for Prayer Timings)
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 ls-select text-sm"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5d5d5d] dark:text-[#cdcdcd] mb-1.5">
              Prayer Calculation Method
            </label>
            <select
              value={prayerMethod}
              onChange={(e) => setPrayerMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 ls-select text-sm"
            >
              {PRAYER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-2 border-t border-black/10 dark:border-white/12">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={islamicModuleEnabled}
              onChange={(e) => setIslamicModuleEnabled(e.target.checked)}
              className="mt-1 accent-[#3a843f]"
            />
            <span className="text-sm">
              Enable <strong>Islamic Lifestyle</strong> module (prayer timings, Quran tracker, Tasbeeh, Zakat records)
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={wellnessModuleEnabled}
              onChange={(e) => setWellnessModuleEnabled(e.target.checked)}
              className="mt-1 accent-[#3a843f]"
            />
            <span className="text-sm">
              Enable <strong>Wellness &amp; Routine</strong> tracker (sleep, water, exercise, mood journal)
            </span>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={aiConsent}
              onChange={(e) => setAiConsent(e.target.checked)}
              className="mt-1 accent-[#3a843f]"
            />
            <span className="text-sm">
              Allow authorized context summaries to be processed by <strong>Gemini Multi-Agent AI</strong> for briefings, OCR, and tutoring (can be revoked anytime in Settings)
            </span>
          </label>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg ls-btn-primary text-sm font-semibold disabled:opacity-60"
          >
            {saving ? 'Saving workspace...' : 'Enter LifeSync OS'}
          </button>
        </div>
      </form>
    </div>
  );
};
