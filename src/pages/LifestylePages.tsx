import React, { useMemo, useState } from 'react';
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Compass, HeartPulse, RotateCcw } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney } from '../lib/currency';
import { calculatePrayerTimes, PAKISTAN_CITIES, PRAYER_METHODS } from '../lib/prayerTimes';
import type { IslamicLog, WellnessLog } from '../types/lifesync';

export const IslamicLifestylePage: React.FC = () => {
  const { state, updateProfile, saveIslamicLog } = useLifeSync();
  const [imgErr, setImgErr] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const todayLog: IslamicLog = useMemo(() => {
    return (
      state.islamicLogs.find((l) => l.date === today) || {
        id: 'today',
        ownerId: state.profile.uid,
        date: today,
        fajr: false,
        dhuhr: false,
        asr: false,
        maghrib: false,
        isha: false,
        quranPages: 0,
        tasbeehCount: 0,
        charityAmount: 0,
        reflection: '',
      }
    );
  }, [state.islamicLogs, state.profile.uid, today]);

  const prayers = useMemo(
    () => calculatePrayerTimes(new Date(), state.profile.city || 'Islamabad', state.profile.prayerMethod || 'Karachi'),
    [state.profile.city, state.profile.prayerMethod]
  );

  // Zakat estimation (2.5% on net eligible savings)
  const [zakatSavings, setZakatSavings] = useState('250000');
  const zakatDue = useMemo(() => Math.round((Number(zakatSavings) || 0) * 0.025), [zakatSavings]);

  const updateLog = (patch: Partial<IslamicLog>) => {
    const { id: _id, ownerId: _o, ...rest } = { ...todayLog, ...patch };
    void saveIslamicLog(rest);
  };

  const prayerList: { key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; label: string; time: string }[] = [
    { key: 'fajr', label: 'Fajr', time: prayers.fajr },
    { key: 'dhuhr', label: 'Dhuhr', time: prayers.dhuhr },
    { key: 'asr', label: 'Asr', time: prayers.asr },
    { key: 'maghrib', label: 'Maghrib', time: prayers.maghrib },
    { key: 'isha', label: 'Isha', time: prayers.isha },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Islamic Lifestyle &amp; Spiritual Routine</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            {prayers.hijriDate} · {prayers.city} · {prayers.method}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={state.profile.city}
            onChange={(e) => void updateProfile({ city: e.target.value })}
            className="px-3 py-2 ls-select text-xs"
          >
            {PAKISTAN_CITIES.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
          <select
            value={state.profile.prayerMethod}
            onChange={(e) => void updateProfile({ prayerMethod: e.target.value })}
            className="px-3 py-2 ls-select text-xs"
          >
            {PRAYER_METHODS.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Header Banner + Ramadan Sehri/Iftar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-4 ls-card overflow-hidden min-h-[220px]">
          {!imgErr ? (
            <img
              src="/src/assets/images/islamic_geometric_calm_1797611660980.jpg"
              alt="Geometric limestone star lattice casting calm morning light"
              referrerPolicy="no-referrer"
              onError={() => setImgErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <Compass className="w-12 h-12 text-[#3a843f] dark:text-[#53b559]" />
            </div>
          )}
        </div>

        <div className="lg:col-span-8 ls-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold font-display">Daily Five Prayers &amp; Completion Tracker</h2>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
              {prayerList.map((p) => {
                const done = todayLog[p.key];
                return (
                  <button
                    key={p.key}
                    onClick={() => updateLog({ [p.key]: !done })}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      done
                        ? 'border-[#3a843f] bg-[#53b559]/12'
                        : 'border-black/10 dark:border-white/12 hover:bg-[#f3f3f3] dark:hover:bg-[#262626]'
                    }`}
                  >
                    <p className="text-xs font-semibold">{p.label}</p>
                    <p className="mt-1 text-xs font-mono tabular-nums text-[#5d5d5d] dark:text-[#cdcdcd]">{p.time}</p>
                    <p className={`mt-2 text-[11px] font-medium ${done ? 'text-[#3a843f] dark:text-[#53b559]' : 'text-[#8f8f8f]'}`}>
                      {done ? 'Prayed' : 'Mark prayed'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-black/8 dark:border-white/10 grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-[#8f8f8f]">Sunrise</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">{prayers.sunrise}</p>
            </div>
            <div>
              <p className="text-[#8f8f8f]">Sehri Ends (Ramadan)</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">{prayers.sehriEnds}</p>
            </div>
            <div>
              <p className="text-[#8f8f8f]">Iftar Time (Maghrib)</p>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">{prayers.iftarTime}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quran Tracker, Tasbeeh Counter, Zakat */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="ls-card p-6 space-y-4">
          <h2 className="text-base font-semibold font-display">Quran &amp; Tilawat Goal</h2>
          <p className="text-3xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">
            {todayLog.quranPages} <span className="text-sm font-normal text-[#8f8f8f]">pages today</span>
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => updateLog({ quranPages: todayLog.quranPages + 1 })}
              className="flex-1 py-2 rounded-lg ls-btn-accent text-xs font-semibold"
            >
              +1 Page
            </button>
            <button
              onClick={() => updateLog({ quranPages: todayLog.quranPages + 4 })}
              className="flex-1 py-2 rounded-lg ls-btn-secondary text-xs font-semibold"
            >
              +4 Pages
            </button>
          </div>
          <textarea
            rows={2}
            value={todayLog.reflection || ''}
            onChange={(e) => updateLog({ reflection: e.target.value })}
            placeholder="Personal reflection..."
            className="w-full p-2.5 ls-input text-xs"
          />
        </div>

        <div className="ls-card p-6 flex flex-col justify-between space-y-4">
          <div>
            <h2 className="text-base font-semibold font-display">Digital Tasbeeh Counter</h2>
            <p className="mt-4 text-4xl font-bold font-mono tabular-nums text-[#8b5cf6]">
              {todayLog.tasbeehCount}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => updateLog({ tasbeehCount: todayLog.tasbeehCount + 1 })}
              className="flex-1 py-3 rounded-lg ls-btn-primary text-sm font-semibold"
            >
              Tap +1
            </button>
            <button
              onClick={() => updateLog({ tasbeehCount: 0 })}
              aria-label="Reset Tasbeeh"
              className="px-3.5 py-3 rounded-lg ls-btn-secondary"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="ls-card p-6 space-y-3">
          <h2 className="text-base font-semibold font-display">Zakat &amp; Charity Ledger</h2>
          <label className="block text-xs text-[#8f8f8f]">Eligible Net Savings ({state.profile.currency})</label>
          <input
            type="number"
            value={zakatSavings}
            onChange={(e) => setZakatSavings(e.target.value)}
            className="w-full px-3 py-2 ls-input text-sm font-mono"
          />
          <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">
            Estimated 2.5% Zakat: <strong className="font-mono text-[#3a843f] dark:text-[#53b559]">{formatMoney(zakatDue, state.profile.currency)}</strong>
          </p>
          <div className="pt-2 border-t border-black/8 dark:border-white/10 flex items-center justify-between text-xs">
            <span>Charity Logged Today:</span>
            <span className="font-mono font-semibold">{formatMoney(todayLog.charityAmount || 0, state.profile.currency)}</span>
          </div>
          <button
            onClick={() => updateLog({ charityAmount: (todayLog.charityAmount || 0) + 500 })}
            className="w-full py-2 rounded-lg ls-btn-secondary text-xs font-semibold"
          >
            Log +500 Charity
          </button>
        </div>
      </div>
    </div>
  );
};

export const WellnessPage: React.FC = () => {
  const { state, theme, addWellnessLog } = useLifeSync();
  const [sleepHours, setSleepHours] = useState('7.5');
  const [waterGlasses, setWaterGlasses] = useState('8');
  const [exerciseMinutes, setExerciseMinutes] = useState('30');
  const [mood, setMood] = useState<WellnessLog['mood']>('focused');
  const [note, setNote] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await addWellnessLog({
      date: new Date().toISOString().slice(0, 10),
      sleepHours: Number(sleepHours) || 7,
      waterGlasses: Number(waterGlasses) || 6,
      exerciseMinutes: Number(exerciseMinutes) || 0,
      mood,
      note: note.trim(),
    });
    setNote('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Wellness &amp; Daily Routine</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Informational self-tracking for sleep, hydration, movement, and mood. Not medical advice.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={(e) => void handleSave(e)}
          className="lg:col-span-4 ls-card p-5 space-y-4"
        >
          <div className="flex items-center gap-2">
            <HeartPulse className="w-5 h-5 text-[#3a843f] dark:text-[#53b559]" />
            <h2 className="text-base font-semibold font-display">Log Today’s Routine</h2>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-[#8f8f8f] mb-1">Sleep (hrs)</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full px-2.5 py-2 ls-input text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8f8f8f] mb-1">Water (cups)</label>
              <input
                type="number"
                min={0}
                max={30}
                value={waterGlasses}
                onChange={(e) => setWaterGlasses(e.target.value)}
                className="w-full px-2.5 py-2 ls-input text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs text-[#8f8f8f] mb-1">Active (min)</label>
              <input
                type="number"
                min={0}
                max={300}
                value={exerciseMinutes}
                onChange={(e) => setExerciseMinutes(e.target.value)}
                className="w-full px-2.5 py-2 ls-input text-sm font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#8f8f8f] mb-1">Mood</label>
            <select
              value={mood}
              onChange={(e) => setMood(e.target.value as WellnessLog['mood'])}
              className="w-full px-3 py-2 ls-select text-sm"
            >
              <option value="calm">Calm</option>
              <option value="focused">Focused</option>
              <option value="energized">Energized</option>
              <option value="tired">Tired</option>
              <option value="stressed">Stressed</option>
            </select>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Routine note..."
            className="w-full px-3 py-2 ls-input text-sm"
          />

          <button type="submit" className="w-full py-2.5 rounded-lg ls-btn-accent text-sm font-semibold">
            Save Routine Entry
          </button>
        </form>

        <div className="lg:col-span-8 ls-card p-6">
          <h2 className="text-base font-semibold font-display mb-4">Sleep &amp; Hydration Trends</h2>
          {state.wellnessLogs.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...state.wellnessLogs].reverse()}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.14} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                  <YAxis tick={{ fontSize: 11, fill: theme === 'dark' ? '#afafaf' : '#5d5d5d' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#1b1b1b' : '#ffffff',
                      border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'}`,
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="sleepHours" stroke="#8b5cf6" strokeWidth={2} name="Sleep (hrs)" />
                  <Line type="monotone" dataKey="waterGlasses" stroke="#3a843f" strokeWidth={2} name="Water (glasses)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="text-sm text-[#8f8f8f] py-12 text-center">Log an entry to view your wellness trend chart.</p>
          )}
        </div>
      </div>
    </div>
  );
};
