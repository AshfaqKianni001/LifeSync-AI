import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Award, Bell, Camera, Check, Download, Loader2, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney } from '../lib/currency';
import { resizeImageToAvatarDataUrl } from '../lib/imageUtils';
import { PAKISTAN_CITIES, PRAYER_METHODS } from '../lib/prayerTimes';
import { computeProductivityScore, forecastMonthlyExpenses } from '../lib/predictions';
import type { CurrencyCode } from '../types/lifesync';

export const AnalyticsReportsPage: React.FC = () => {
  const { state, theme, exportAllDataJson } = useLifeSync();
  const productivity = useMemo(
    () => computeProductivityScore(state.tasks, state.habits, state.assignments),
    [state.tasks, state.habits, state.assignments]
  );
  const forecast = useMemo(() => forecastMonthlyExpenses(state.transactions), [state.transactions]);

  const domainSummary = useMemo(
    () => [
      { metric: 'Tasks Done %', value: productivity.taskCompletionRate },
      { metric: 'Habits %', value: productivity.habitConsistencyRate },
      { metric: 'Academic %', value: productivity.onTimeAssignmentRate },
      { metric: 'Productivity', value: productivity.score },
    ],
    [productivity]
  );

  const handleDownloadJson = () => {
    const blob = new Blob([exportAllDataJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifesync-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Cross-Domain Analytics &amp; Reports</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Live metrics aggregated directly from stored transactions, courses, tasks, and habits.
          </p>
        </div>
        <button
          onClick={handleDownloadJson}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg ls-btn-primary text-xs font-semibold"
        >
          <Download className="w-4 h-4" />
          Export Full JSON
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Transparent Productivity Score</p>
          <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#8b5cf6]">{productivity.score}%</p>
          <p className="mt-1 text-xs text-[#8f8f8f]">{productivity.formulaText}</p>
        </div>
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Projected Month-End Expense</p>
          <p className="mt-1 text-3xl font-bold font-mono tabular-nums">{formatMoney(forecast.projectedTotal, state.profile.currency)}</p>
          <p className="mt-1 text-xs text-[#8f8f8f]">{forecast.confidenceLabel}</p>
        </div>
        <div className="ls-card p-5">
          <p className="text-xs text-[#8f8f8f]">Events Processed</p>
          <p className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">{state.pipelineEvents.length}</p>
          <p className="mt-1 text-xs text-[#8f8f8f]">Across {state.agentRuns.length} AI orchestrations</p>
        </div>
      </div>

      <div className="ls-card p-6">
        <h2 className="text-base font-semibold font-display mb-4">Performance Breakdown (%)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={domainSummary}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.14} />
              <XAxis dataKey="metric" tick={{ fontSize: 12, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#1b1b1b' : '#ffffff',
                  border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'}`,
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="value" fill="#3a843f" radius={[8, 8, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { state, markNotificationRead } = useLifeSync();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Notifications Center</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Real alerts generated from upcoming bills, academic deadlines, and agent monitoring.
        </p>
      </div>

      <div className="ls-card divide-y divide-black/8 dark:divide-white/10">
        {state.notifications.map((n) => (
          <div key={n.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Bell className={`w-4 h-4 mt-1 shrink-0 ${n.read ? 'text-[#8f8f8f]' : 'text-[#3a843f] dark:text-[#53b559]'}`} />
              <div>
                <p className={`text-sm ${n.read ? 'text-[#8f8f8f]' : 'font-semibold'}`}>{n.title}</p>
                <p className="text-xs text-[#5d5d5d] dark:text-[#cdcdcd] mt-0.5">{n.message}</p>
                <p className="text-[11px] text-[#8f8f8f] mt-1">Source: {n.source}</p>
              </div>
            </div>
            {!n.read && (
              <button
                onClick={() => void markNotificationRead(n.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg ls-btn-secondary text-xs font-medium shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                Mark Read
              </button>
            )}
          </div>
        ))}
        {state.notifications.length === 0 && (
          <p className="p-8 text-center text-sm text-[#8f8f8f]">All caught up — no notifications.</p>
        )}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { state, updateProfile, exportAllDataJson, deleteAllUserData } = useLifeSync();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const saveField = async (patch: Parameters<typeof updateProfile>[0]) => {
    await updateProfile(patch);
    setSavedNotice('Preferences updated.');
    setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleExport = () => {
    const blob = new Blob([exportAllDataJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifesync-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Settings &amp; Privacy Preferences</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Manage currency, optional modules, AI processing consent, data export, and account deletion.
        </p>
      </div>

      {savedNotice && (
        <div className="rounded-lg border border-[#3a843f]/40 bg-[#53b559]/10 p-3 text-xs text-[#2c6732] dark:text-[#83d197]">
          {savedNotice}
        </div>
      )}

      <div className="ls-card p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#8f8f8f] mb-1.5">Default Currency</label>
            <select
              value={state.profile.currency}
              onChange={(e) => void saveField({ currency: e.target.value as CurrencyCode })}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              <option value="PKR">PKR — Pakistani Rupee</option>
              <option value="USD">USD — US Dollar</option>
              <option value="AED">AED — UAE Dirham</option>
              <option value="SAR">SAR — Saudi Riyal</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="EUR">EUR — Euro</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8f8f8f] mb-1.5">Appearance Theme</label>
            <select
              value={state.profile.theme}
              onChange={(e) => void saveField({ theme: e.target.value as 'light' | 'dark' })}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              <option value="dark">Dark Mode</option>
              <option value="light">Light Mode</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8f8f8f] mb-1.5">City (Prayer Timings)</label>
            <select
              value={state.profile.city}
              onChange={(e) => void saveField({ city: e.target.value })}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              {PAKISTAN_CITIES.map((c) => (
                <option key={c.name} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8f8f8f] mb-1.5">Prayer Calculation Method</label>
            <select
              value={state.profile.prayerMethod}
              onChange={(e) => void saveField({ prayerMethod: e.target.value })}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              {PRAYER_METHODS.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-3 pt-4 border-t border-black/8 dark:border-white/10">
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm">Enable Islamic Lifestyle Module</span>
            <input
              type="checkbox"
              checked={state.profile.islamicModuleEnabled}
              onChange={(e) => void saveField({ islamicModuleEnabled: e.target.checked })}
              className="accent-[#3a843f]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm">Enable Wellness &amp; Routine Tracker</span>
            <input
              type="checkbox"
              checked={state.profile.wellnessModuleEnabled}
              onChange={(e) => void saveField({ wellnessModuleEnabled: e.target.checked })}
              className="accent-[#3a843f]"
            />
          </label>
          <label className="flex items-center justify-between gap-4 cursor-pointer">
            <span className="text-sm">Explicit Consent for Gemini AI Data Processing</span>
            <input
              type="checkbox"
              checked={state.profile.aiConsent}
              onChange={(e) => void saveField({ aiConsent: e.target.checked })}
              className="accent-[#3a843f]"
            />
          </label>
        </div>
      </div>

      <div className="ls-card p-6 space-y-4">
        <h2 className="text-base font-semibold font-display">Data Portability &amp; Account Deletion</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg ls-btn-secondary text-xs font-semibold"
          >
            <Download className="w-4 h-4" />
            Export All User Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-400/50 text-rose-600 dark:text-rose-400 text-xs font-semibold hover:bg-rose-500/10"
            >
              <Trash2 className="w-4 h-4" />
              Delete All Stored Records
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-500" />
              <span className="text-xs text-rose-500 font-medium">Confirm permanent deletion?</span>
              <button
                onClick={() => {
                  void deleteAllUserData();
                  setConfirmDelete(false);
                }}
                className="px-3 py-1.5 rounded bg-rose-600 text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1.5 rounded ls-btn-secondary text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const UserProfilePage: React.FC = () => {
  const { state, updateProfile, saveProfileAvatar } = useLifeSync();
  const [name, setName] = useState(state.profile.displayName);
  const [uni, setUni] = useState(state.profile.university);
  const [sem, setSem] = useState(state.profile.semester);
  const [imgErr, setImgErr] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState('');
  const [profileError, setProfileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setName(state.profile.displayName);
    setUni(state.profile.university);
    setSem(state.profile.semester);
  }, [state.profile.displayName, state.profile.university, state.profile.semester]);

  const badges = useMemo(() => {
    const earned: { title: string; detail: string }[] = [];
    if (state.transactions.length >= 5) earned.push({ title: 'Ledger Discipline', detail: '5+ verified financial records logged' });
    if (state.habits.some((h) => h.streak >= 7)) earned.push({ title: '7-Day Consistency', detail: 'Maintained a 7+ day habit streak' });
    if (state.courses.length >= 3) earned.push({ title: 'Academic Planner', detail: 'Tracking 3+ active university courses' });
    if (state.agentRuns.length >= 1) earned.push({ title: 'AI Orchestrator', detail: 'Coordinated multi-agent insights' });
    return earned;
  }, [state.transactions.length, state.habits, state.courses.length, state.agentRuns.length]);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarBusy(true);
    setProfileError('');
    setProfileNotice('');
    try {
      const dataUrl = await resizeImageToAvatarDataUrl(file);
      await saveProfileAvatar(dataUrl);
      setImgErr(false);
      setProfileNotice('Profile photo updated.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to upload profile photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarBusy(true);
    setProfileError('');
    setProfileNotice('');
    try {
      await saveProfileAvatar(null);
      setImgErr(false);
      setProfileNotice('Custom photo removed.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to remove profile photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const avatarSrc = state.profile.avatarUrl || '/src/assets/images/pakistan_student_portrait_1797611660892.jpg';

  return (
    <div className="max-w-3xl space-y-6">
      <div className="ls-card p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="relative group shrink-0">
          <div className="w-24 h-24 rounded-2xl overflow-hidden border border-black/12 dark:border-white/15 bg-[#f3f3f3] dark:bg-[#262626]">
            {!imgErr || state.profile.avatarUrl ? (
              <img
                src={avatarSrc}
                alt={state.profile.displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-bold text-2xl text-[#3a843f] dark:text-[#53b559]">
                {state.profile.displayName.slice(0, 2).toUpperCase()}
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Change profile picture"
            className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-full bg-[#0d0d0d] dark:bg-white text-white dark:text-[#0d0d0d] border border-white/20 dark:border-black/15 flex items-center justify-center shadow-sm hover:scale-105 transition-transform disabled:opacity-60"
          >
            {avatarBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleAvatarChange(e)}
          />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <h1 className="text-xl font-bold font-display">{state.profile.displayName}</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">{state.profile.email}</p>
          <p className="mt-2 text-xs font-mono text-[#3a843f] dark:text-[#53b559]">
            Experience: {state.profile.gamificationXp} XP · {badges.length} Milestones Unlocked
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <button
              type="button"
              disabled={avatarBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg ls-btn-secondary text-xs font-semibold disabled:opacity-60"
            >
              <Upload className="w-3.5 h-3.5" />
              {avatarBusy ? 'Uploading...' : 'Upload Photo'}
            </button>
            {state.profile.avatarUrl && (
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => void handleRemoveAvatar()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300/60 dark:border-rose-800/60 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>
      </div>

      {profileNotice && (
        <div className="rounded-lg border border-[#3a843f]/40 bg-[#53b559]/10 p-3 text-xs text-[#2c6732] dark:text-[#83d197]">
          {profileNotice}
        </div>
      )}

      {profileError && (
        <div className="rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-600 dark:text-rose-300">
          {profileError}
        </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setProfileError('');
          setProfileNotice('');
          await updateProfile({ displayName: name.trim() || 'LifeSync User', university: uni.trim(), semester: sem.trim() });
          setProfileNotice('Profile details saved.');
        }}
        className="ls-card p-6 space-y-4"
      >
        <h2 className="text-base font-semibold font-display">Profile Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Display Name"
            className="px-3 py-2 ls-input text-sm"
          />
          <input
            type="text"
            value={uni}
            onChange={(e) => setUni(e.target.value)}
            placeholder="University"
            className="px-3 py-2 ls-input text-sm"
          />
          <input
            type="text"
            value={sem}
            onChange={(e) => setSem(e.target.value)}
            placeholder="Semester"
            className="px-3 py-2 ls-input text-sm"
          />
        </div>
        <button type="submit" className="px-5 py-2 rounded-lg ls-btn-primary text-xs font-semibold">
          Save Profile
        </button>
      </form>

      <div className="ls-card p-6 space-y-4">
        <h2 className="text-base font-semibold font-display">Earned Milestones</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {badges.map((b) => (
            <div key={b.title} className="ls-tile p-3.5 flex items-start gap-3">
              <Award className="w-5 h-5 text-[#3a843f] dark:text-[#53b559] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold">{b.title}</p>
                <p className="text-xs text-[#8f8f8f]">{b.detail}</p>
              </div>
            </div>
          ))}
          {badges.length === 0 && (
            <p className="text-xs text-[#8f8f8f]">Complete tasks, habits, or transactions to unlock milestones.</p>
          )}
        </div>
      </div>
    </div>
  );
};
