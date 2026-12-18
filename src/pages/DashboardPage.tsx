import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  Compass,
  CreditCard,
  Eye,
  EyeOff,
  Flame,
  GraduationCap,
  Play,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney } from '../lib/currency';
import { calculatePrayerTimes } from '../lib/prayerTimes';
import {
  analyzeBudgetRisks,
  assessDeadlineRisks,
  computeProductivityScore,
  detectScheduleConflicts,
  forecastMonthlyExpenses,
} from '../lib/predictions';

const WIDGET_LABELS: Record<string, string> = {
  briefing: 'AI Daily Briefing & Weekly Spend',
  finance: 'Finance & Budgets',
  schedule: 'Today & Upcoming Bills',
  academics: 'Study & Deadlines',
  habits: 'Habits & Productivity Score',
  prayer: 'Prayer Timings',
  predictions: 'Predictive Intelligence',
};

const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const DashboardPage: React.FC = () => {
  const {
    state,
    theme,
    setRoute,
    isDemoMode,
    runAiOrchestrator,
    toggleHabitToday,
    updateProfile,
    addBudget,
    addTransaction,
    addAssignment,
    addCalendarEvent,
  } = useLifeSync();

  const [customizing, setCustomizing] = useState(false);
  const [aiBriefing, setAiBriefing] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');
  const [demoStepBusy, setDemoStepBusy] = useState(false);
  const [demoStepMsg, setDemoStepMsg] = useState('');

  const activeWidgets = state.profile.dashboardWidgets ?? Object.keys(WIDGET_LABELS);

  const now = new Date();
  const greeting = now.getHours() < 12 ? 'Good morning' : now.getHours() < 17 ? 'Good afternoon' : 'Good evening';

  const monthlyIncome = useMemo(
    () => state.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
    [state.transactions]
  );
  const monthlyExpense = useMemo(
    () => state.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    [state.transactions]
  );
  const totalBudget = useMemo(
    () => state.budgets.filter((b) => b.period === 'monthly').reduce((s, b) => s + b.limit, 0),
    [state.budgets]
  );

  // Task metrics for Daily Tasks progress bar
  const taskStats = useMemo(() => {
    const total = state.tasks.length;
    const done = state.tasks.filter((t) => t.status === 'done').length;
    const remaining = Math.max(0, total - done);
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, done, remaining, pct };
  }, [state.tasks]);

  const spendingPct = useMemo(() => {
    const cap = totalBudget > 0 ? totalBudget : Math.max(1, monthlyExpense);
    return Math.min(100, Math.round((monthlyExpense / cap) * 100));
  }, [monthlyExpense, totalBudget]);

  // Weekly Expenses BarChart computed from real stored transactions
  const weeklyExpenseData = useMemo(() => {
    const buckets: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      const d = new Date(`${tx.date}T12:00:00`);
      if (Number.isNaN(d.getTime())) continue;
      const jsDay = d.getDay(); // 0=Sun..6=Sat
      const label = WEEK_DAYS[jsDay === 0 ? 6 : jsDay - 1];
      buckets[label] += tx.amount;
    }
    return WEEK_DAYS.map((day) => ({
      day,
      amount: buckets[day],
    }));
  }, [state.transactions]);

  const forecast = useMemo(() => forecastMonthlyExpenses(state.transactions), [state.transactions]);
  const budgetRisks = useMemo(() => analyzeBudgetRisks(state.transactions, state.budgets), [state.transactions, state.budgets]);
  const deadlineRisks = useMemo(() => assessDeadlineRisks(state.assignments), [state.assignments]);
  const conflicts = useMemo(() => detectScheduleConflicts(state.calendarEvents, state.assignments), [state.calendarEvents, state.assignments]);
  const productivity = useMemo(
    () => computeProductivityScore(state.tasks, state.habits, state.assignments),
    [state.tasks, state.habits, state.assignments]
  );

  const prayers = useMemo(
    () => calculatePrayerTimes(now, state.profile.city || 'Islamabad', state.profile.prayerMethod || 'Karachi'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state.profile.city, state.profile.prayerMethod]
  );

  const upcomingBills = useMemo(
    () => state.calendarEvents.filter((e) => e.domain === 'bill' && !e.completed),
    [state.calendarEvents]
  );

  const handleRefreshBriefing = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const res = await runAiOrchestrator(
        'Generate a concise daily briefing covering my budget remaining, top academic deadlines, upcoming bills, and priority tasks for today.',
        'en',
        'Master Orchestration'
      );
      setAiBriefing(res.dailyBriefing || res.reply);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI briefing.');
    } finally {
      setAiLoading(false);
    }
  };

  // Interactive 10-step competition scenario runner
  const runCompetitionSequence = async () => {
    setDemoStepBusy(true);
    setDemoStepMsg('Step 1-5: Recording budget, daily expense, assignment, and bill reminder...');
    try {
      const today = new Date().toISOString().slice(0, 10);
      const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
      await addBudget({ category: 'Competition Demo Budget', limit: 15000, period: 'monthly' });
      await addTransaction({
        type: 'expense',
        amount: 1250,
        category: 'Food & Mess',
        wallet: 'Easypaisa',
        description: 'Judge Walkthrough: Group study dinner',
        date: today,
      });
      await addAssignment({
        courseCode: 'CS-401',
        title: 'Judge Walkthrough: Pipeline Architecture Report',
        kind: 'assignment',
        dueDate: tomorrow,
        status: 'pending',
        priority: 'high',
      });
      await addCalendarEvent({
        title: 'Judge Walkthrough: PTCL Fiber Bill',
        domain: 'bill',
        date: tomorrow,
        time: '04:00 PM',
        amount: 3900,
        completed: false,
      });

      setDemoStepMsg('Step 6-10: Coordinating Gemini agents & generating personalized daily plan...');
      const res = await runAiOrchestrator(
        'Analyze my newly added budget, Easypaisa expense, CS-401 assignment due tomorrow, and PTCL bill due tomorrow. Give me an integrated daily plan.',
        'en',
        'Master Orchestration'
      );
      setAiBriefing(res.dailyBriefing || res.reply);
      setDemoStepMsg('Completed! Events ingested into Live Data Pipeline and analytics updated.');
    } catch (err) {
      setDemoStepMsg(err instanceof Error ? err.message : 'Sequence interrupted.');
    } finally {
      setDemoStepBusy(false);
    }
  };

  const toggleWidget = (key: string) => {
    const next = activeWidgets.includes(key)
      ? activeWidgets.filter((w) => w !== key)
      : [...activeWidgets, key];
    void updateProfile({ dashboardWidgets: next });
  };

  const moveWidget = (key: string, dir: -1 | 1) => {
    const idx = activeWidgets.indexOf(key);
    if (idx === -1) return;
    const target = idx + dir;
    if (target < 0 || target >= activeWidgets.length) return;
    const copy = [...activeWidgets];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    void updateProfile({ dashboardWidgets: copy });
  };

  const showWidget = (key: string) => activeWidgets.includes(key);

  const axisInk = theme === 'dark' ? '#afafaf' : '#5d5d5d';
  const gridStroke = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';

  return (
    <div className="space-y-6">
      {/* Greeting & Controls Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-display">
            {greeting}, {state.profile.displayName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            {state.profile.university ? `${state.profile.university} · ${state.profile.semester} · ` : ''}
            {now.toLocaleDateString('en-PK', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isDemoMode && (
            <button
              onClick={() => void runCompetitionSequence()}
              disabled={demoStepBusy}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg ls-btn-accent text-xs font-semibold disabled:opacity-60 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              {demoStepBusy ? 'Running Live Demo Flow...' : 'Run Competition Demo Sequence'}
            </button>
          )}
          <button
            onClick={() => setCustomizing((p) => !p)}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg ls-btn-secondary text-xs font-medium whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Customize Widgets
          </button>
        </div>
      </div>

      {demoStepMsg && (
        <div className="rounded-xl border border-[#3a843f]/40 bg-[#53b559]/10 px-4 py-3 text-xs text-[#2c6732] dark:text-[#83d197] flex items-center justify-between gap-4">
          <span>{demoStepMsg}</span>
          <button onClick={() => setRoute('pipeline')} className="font-semibold underline whitespace-nowrap">
            Inspect Live Pipeline
          </button>
        </div>
      )}

      {/* Widget Customizer Panel */}
      {customizing && (
        <div className="ls-card p-4">
          <p className="text-xs font-semibold text-[#5d5d5d] dark:text-[#afafaf] mb-3">
            Toggle visibility or reorder your dashboard widgets
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {Object.entries(WIDGET_LABELS).map(([key, label]) => {
              const visible = showWidget(key);
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-black/10 dark:border-white/12 text-xs"
                >
                  <button
                    onClick={() => toggleWidget(key)}
                    className="flex items-center gap-2 font-medium text-left truncate"
                  >
                    {visible ? <Eye className="w-3.5 h-3.5 text-[#3a843f] dark:text-[#53b559]" /> : <EyeOff className="w-3.5 h-3.5 text-[#8f8f8f]" />}
                    <span className="truncate">{label}</span>
                  </button>
                  {visible && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => moveWidget(key, -1)} aria-label="Move up" className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button onClick={() => moveWidget(key, 1)} aria-label="Move down" className="p-1 hover:bg-black/5 dark:hover:bg-white/10 rounded">
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ls-card p-5">
          <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Monthly Income</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#3a843f] dark:text-[#53b559]">
            {formatMoney(monthlyIncome, state.profile.currency)}
          </p>
          <p className="mt-1 text-xs text-[#8f8f8f]">
            {state.wallets.length} active wallets
          </p>
        </div>

        <div className="ls-card p-5">
          <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Monthly Expenses</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
            {formatMoney(monthlyExpense, state.profile.currency)}
          </p>
          <p className="mt-1 text-xs text-[#8f8f8f]">
            Remaining budget: {formatMoney(Math.max(0, totalBudget - monthlyExpense), state.profile.currency)}
          </p>
        </div>

        <div className="ls-card p-5">
          <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Productivity Score</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#8b5cf6]">
            {productivity.score}%
          </p>
          <p className="mt-1 text-xs text-[#8f8f8f] truncate" title={productivity.formulaText}>
            {productivity.formulaText}
          </p>
        </div>

        <div className="ls-card p-5">
          <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Pending Deadlines & Bills</p>
          <p className="mt-1.5 text-2xl font-bold font-mono tabular-nums">
            {deadlineRisks.length + upcomingBills.length}
          </p>
          <p className="mt-1 text-xs text-[#8f8f8f]">
            {deadlineRisks.filter((d) => d.riskLevel === 'high').length} high-priority academic items
          </p>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Signature Daily Briefing, Dual Metric Tiles, Weekly Expenses Chart & Today's Schedule */}
        {showWidget('briefing') && (
          <section className="lg:col-span-8 ls-card p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Bot className="w-5 h-5 text-[#8b5cf6]" />
                <h2 className="text-base font-semibold font-display">
                  {greeting}! Here&apos;s your daily briefing.
                </h2>
              </div>
              <button
                onClick={() => void handleRefreshBriefing()}
                disabled={aiLoading}
                className="px-3.5 py-1.5 rounded-lg ls-btn-primary text-xs font-semibold disabled:opacity-60"
              >
                {aiLoading ? 'Coordinating Agents...' : 'Generate Live Briefing'}
              </button>
            </div>

            {aiError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
            )}

            <p className="text-sm text-[#5d5d5d] dark:text-[#cdcdcd] leading-relaxed">
              {aiBriefing ||
                state.agentRuns[0]?.recommendation ||
                'Synthesize your financial balances, upcoming university deadlines, and today’s schedule through Gemini Multi-Agent Orchestration.'}
            </p>

            {/* Dual Nested Progress Tiles (Exact Reference Pattern) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="ls-tile p-4 space-y-1.5">
                <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Monthly spending</p>
                <p className="text-xl font-bold font-mono tabular-nums">
                  {formatMoney(monthlyExpense, state.profile.currency)}
                </p>
                <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                  Budget: {formatMoney(totalBudget || monthlyExpense, state.profile.currency)}
                </p>
                <div className="pt-1">
                  <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-[#303030] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#16a34a] transition-all duration-300"
                      style={{ width: `${spendingPct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="ls-tile p-4 space-y-1.5">
                <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">Daily tasks</p>
                <p className="text-xl font-bold font-mono tabular-nums">
                  {taskStats.done} / {taskStats.total}
                </p>
                <p className="text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                  {taskStats.remaining} {taskStats.remaining === 1 ? 'task' : 'tasks'} remaining
                </p>
                <div className="pt-1">
                  <div className="h-1.5 w-full rounded-full bg-black/10 dark:bg-[#303030] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8b5cf6] transition-all duration-300"
                      style={{ width: `${taskStats.pct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Weekly Expenses Rounded BarChart (Live from transactions) */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold font-display">Weekly expenses</h3>
                <button
                  onClick={() => setRoute('transactions')}
                  className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline"
                >
                  Inspect ledger
                </button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyExpenseData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="weeklyExpenseEmerald" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3a843f" stopOpacity={1} />
                        <stop offset="100%" stopColor="#3a843f" stopOpacity={0.78} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 12, fill: axisInk }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: axisInk }}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, '')}K` : String(v)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }}
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? '#1b1b1b' : '#ffffff',
                        border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)'}`,
                        borderRadius: '10px',
                        fontSize: '12px',
                        color: theme === 'dark' ? '#ededed' : '#0d0d0d',
                      }}
                      formatter={(value) => [formatMoney(Number(value ?? 0), state.profile.currency), 'Spent']}
                    />
                    <Bar
                      dataKey="amount"
                      fill="url(#weeklyExpenseEmerald)"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={44}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Footer Intelligence Summary Row */}
            <div className="pt-4 border-t border-black/8 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-[#8f8f8f]">Expense Projection</p>
                <p className="mt-1 font-semibold font-mono tabular-nums">
                  {formatMoney(forecast.projectedTotal, state.profile.currency)}
                </p>
              </div>
              <div>
                <p className="text-[#8f8f8f]">Schedule Conflicts</p>
                <p className="mt-1 font-semibold">{conflicts.length} detected</p>
              </div>
              <div>
                <p className="text-[#8f8f8f]">Experience Points</p>
                <p className="mt-1 font-semibold font-mono tabular-nums">{state.profile.gamificationXp} XP</p>
              </div>
            </div>
          </section>
        )}

        {/* Today's Schedule + Alerts Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* Today's Schedule Card (Reference Icon Row Pattern) */}
          {showWidget('schedule') && (
            <section className="ls-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold font-display">Today&apos;s schedule</h2>
                <button
                  onClick={() => setRoute('calendar')}
                  className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline"
                >
                  Full calendar
                </button>
              </div>
              <div className="space-y-2.5">
                {state.calendarEvents.slice(0, 4).map((ev) => {
                  const Icon =
                    ev.domain === 'academic'
                      ? BookOpen
                      : ev.domain === 'bill'
                        ? CreditCard
                        : Calendar;
                  return (
                    <div
                      key={ev.id}
                      className="flex items-center gap-3 py-1.5 text-sm"
                    >
                      <Icon className="w-4 h-4 text-[#5d5d5d] dark:text-[#afafaf] shrink-0" />
                      <span className="flex-1 truncate font-medium">{ev.title}</span>
                      <span className="text-xs font-mono tabular-nums text-[#8f8f8f] shrink-0">
                        {ev.time || ev.date}
                      </span>
                    </div>
                  );
                })}
                {state.calendarEvents.length === 0 && (
                  <p className="py-3 text-xs text-[#8f8f8f]">No upcoming events or bills scheduled.</p>
                )}
              </div>
            </section>
          )}

          {/* Notifications & Recent Activity */}
          <section className="ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#3b82f6]" />
                <h2 className="text-base font-semibold font-display">Alerts & Activity</h2>
              </div>
              <button onClick={() => setRoute('notifications')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                View all
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {state.notifications.slice(0, 3).map((n) => (
                <div key={n.id} className="pb-3 border-b border-black/8 dark:border-white/10 last:border-none last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold truncate">{n.title}</span>
                    <span className="text-[#8f8f8f] shrink-0">{n.source}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#5d5d5d] dark:text-[#cdcdcd]">{n.message}</p>
                </div>
              ))}
              {state.notifications.length === 0 && (
                <p className="text-xs text-[#8f8f8f]">No active alerts.</p>
              )}
            </div>
          </section>
        </div>

        {/* Finance & Goals */}
        {showWidget('finance') && (
          <section className="lg:col-span-6 ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#3a843f] dark:text-[#53b559]" />
                <h2 className="text-base font-semibold font-display">Financial Goals & Budget Health</h2>
              </div>
              <button onClick={() => setRoute('finance')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                Open Finance
              </button>
            </div>
            <div className="mt-4 space-y-4">
              {state.goals.slice(0, 3).map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="font-medium">{g.title}</span>
                      <span className="font-mono tabular-nums text-[#8f8f8f]">
                        {formatMoney(g.currentAmount, state.profile.currency)} / {formatMoney(g.targetAmount, state.profile.currency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#f3f3f3] dark:bg-[#303030] overflow-hidden">
                      <div className="h-full bg-[#16a34a] rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {budgetRisks.slice(0, 2).map((br) => (
                <div key={br.category} className="flex items-center justify-between text-xs pt-2 border-t border-black/8 dark:border-white/10">
                  <span>{br.category}</span>
                  <span className={`font-mono tabular-nums font-medium ${br.status === 'overrun_risk' ? 'text-rose-500' : br.status === 'watch' ? 'text-amber-500' : 'text-[#3a843f] dark:text-[#53b559]'}`}>
                    {formatMoney(br.spent, state.profile.currency)} / {formatMoney(br.limit, state.profile.currency)} ({br.status.replace('_', ' ')})
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Study Progress & Deadlines */}
        {showWidget('academics') && (
          <section className="lg:col-span-6 ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#8b5cf6]" />
                <h2 className="text-base font-semibold font-display">Academics & Deadlines</h2>
              </div>
              <button onClick={() => setRoute('education')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                Open Courses
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {deadlineRisks.slice(0, 3).map((d) => (
                <div key={d.assignmentId} className="text-xs pb-2.5 border-b border-black/8 dark:border-white/10 last:border-none">
                  <div className="flex justify-between gap-2 font-semibold">
                    <span className="truncate">{d.courseCode} · {d.title}</span>
                    <span className={`shrink-0 ${d.riskLevel === 'high' ? 'text-rose-500' : d.riskLevel === 'medium' ? 'text-amber-500' : 'text-[#3a843f] dark:text-[#53b559]'}`}>
                      {d.daysLeft < 0 ? 'Overdue' : `${d.daysLeft}d left`}
                    </span>
                  </div>
                  <p className="mt-1 text-[#5d5d5d] dark:text-[#afafaf]">{d.reason}</p>
                </div>
              ))}
              {deadlineRisks.length === 0 && (
                <p className="text-xs text-[#8f8f8f]">All academic assignments completed.</p>
              )}
            </div>
          </section>
        )}

        {/* Habits */}
        {showWidget('habits') && (
          <section className="lg:col-span-6 ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-amber-500" />
                <h2 className="text-base font-semibold font-display">Daily Habits</h2>
              </div>
              <button onClick={() => setRoute('habits')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                Manage
              </button>
            </div>
            <div className="mt-4 space-y-2.5">
              {state.habits.slice(0, 4).map((h) => (
                <button
                  key={h.id}
                  onClick={() => void toggleHabitToday(h.id)}
                  className="w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border border-black/10 dark:border-white/12 hover:bg-[#f3f3f3] dark:hover:bg-[#262626] text-left transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className={`w-4 h-4 shrink-0 ${h.completedToday ? 'text-[#3a843f] dark:text-[#53b559]' : 'text-[#8f8f8f]'}`} />
                    <span className="text-xs font-medium truncate">{h.title}</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#8f8f8f] shrink-0">{h.streak}d</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Prayer Timings (Optional) */}
        {showWidget('prayer') && state.profile.islamicModuleEnabled && (
          <section className="lg:col-span-6 ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#3a843f] dark:text-[#53b559]" />
                <h2 className="text-base font-semibold font-display">Prayer Timings · {prayers.city}</h2>
              </div>
              <button onClick={() => setRoute('islamic')} className="text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                Tracker
              </button>
            </div>
            <p className="mt-1 text-xs text-[#8f8f8f]">{prayers.hijriDate}</p>
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {[
                ['Fajr', prayers.fajr],
                ['Dhuhr', prayers.dhuhr],
                ['Asr', prayers.asr],
                ['Maghrib', prayers.maghrib],
                ['Isha', prayers.isha],
              ].map(([name, time]) => (
                <div key={name} className="ls-tile flex items-center justify-between px-2.5 py-2">
                  <span className="font-medium">{name}</span>
                  <span className="font-mono tabular-nums text-[#5d5d5d] dark:text-[#cdcdcd]">{time}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Predictive Intelligence */}
        {showWidget('predictions') && (
          <section className="lg:col-span-12 ls-card p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#8b5cf6]" />
                <h2 className="text-base font-semibold font-display">Explainable Predictive Intelligence</h2>
              </div>
              <span className="text-xs text-[#8f8f8f]">{forecast.confidenceLabel}</span>
            </div>
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
              <div>
                <p className="text-xs text-[#8f8f8f]">Forecasted Month-End Spend</p>
                <p className="mt-1 text-lg font-bold font-mono tabular-nums">
                  {formatMoney(forecast.projectedTotal, state.profile.currency)}
                </p>
                <p className="mt-1 text-xs text-[#5d5d5d] dark:text-[#afafaf]">
                  Range: {formatMoney(forecast.lowEstimate, state.profile.currency)} – {formatMoney(forecast.highEstimate, state.profile.currency)} (confirmed: {formatMoney(forecast.confirmedSpent, state.profile.currency)})
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8f8f8f]">Schedule Conflict Watch</p>
                <p className="mt-1 text-sm font-medium">
                  {conflicts.length > 0 ? conflicts[0].note : 'No high-density day conflicts found.'}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8f8f8f]">Recent Pipeline Ingestion</p>
                <p className="mt-1 text-sm font-medium">
                  {state.pipelineEvents[0] ? `${state.pipelineEvents[0].eventType} (${state.pipelineEvents[0].latencyMs}ms)` : 'Ready for events'}
                </p>
                <button onClick={() => setRoute('pipeline')} className="mt-1 text-xs font-medium text-[#3a843f] dark:text-[#53b559] hover:underline">
                  Inspect Data Pipeline
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
