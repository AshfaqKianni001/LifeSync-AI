import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, CheckCircle2, Flame, Focus, Plus, Trash2, X } from 'lucide-react';
import { useLifeSync } from '../context/LifeSyncContext';
import { formatMoney } from '../lib/currency';
import { detectScheduleConflicts } from '../lib/predictions';
import type { TaskItem } from '../types/lifesync';

export const TasksProductivityPage: React.FC = () => {
  const { state, addTask, updateTaskStatus, deleteTask } = useLifeSync();
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');
  const [category, setCategory] = useState('Study');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [focusMode, setFocusMode] = useState(false);
  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoActive, setPomoActive] = useState(false);
  const [journal, setJournal] = useState('');
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);

  React.useEffect(() => {
    if (!pomoActive) return;
    const t = setInterval(() => setPomoSec((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [pomoActive]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addTask({ title: title.trim(), status: 'todo', priority, category, dueDate });
    setTitle('');
  };

  const columns: { id: TaskItem['status']; label: string }[] = [
    { id: 'todo', label: 'To Do' },
    { id: 'in_progress', label: 'In Progress' },
    { id: 'done', label: 'Completed' },
  ];

  const mins = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const secs = String(pomoSec % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-display">Tasks, Kanban &amp; Focus Workspace</h1>
          <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
            Drag tasks across columns, manage priorities, and lock into distraction-free Pomodoro sprints.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="ls-card flex items-center gap-2 px-3 py-1.5">
            <span className="font-mono text-sm font-bold tabular-nums">{mins}:{secs}</span>
            <button onClick={() => setPomoActive((p) => !p)} className="text-xs font-semibold text-[#3a843f] dark:text-[#53b559]">
              {pomoActive ? 'Pause' : 'Start'}
            </button>
          </div>
          <button
            onClick={() => setFocusMode(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg ls-btn-primary text-xs font-semibold"
          >
            <Focus className="w-4 h-4" />
            Focus Mode
          </button>
        </div>
      </div>

      {/* Add Task */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="ls-card p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task or action item..."
          className="sm:col-span-2 px-3 py-2 ls-input text-sm"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
          className="px-3 py-2 ls-select text-sm"
        >
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>
        <input
          type="text"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder="Category"
          className="px-3 py-2 ls-input text-sm"
        />
        <div className="flex gap-2">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="flex-1 min-w-0 px-2 py-2 ls-input text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-lg ls-btn-accent text-sm font-semibold">
            Add
          </button>
        </div>
      </form>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {columns.map((col) => {
          const items = state.tasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragTaskId) {
                  void updateTaskStatus(dragTaskId, col.id);
                  setDragTaskId(null);
                }
              }}
              className="ls-card p-4 min-h-[280px]"
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-black/8 dark:border-white/10">
                <h2 className="text-sm font-semibold">{col.label}</h2>
                <span className="text-xs font-mono tabular-nums text-[#8f8f8f]">{items.length}</span>
              </div>

              <div className="space-y-2.5">
                {items.map((t) => (
                  <div
                    key={t.id}
                    draggable
                    onDragStart={() => setDragTaskId(t.id)}
                    className="ls-tile p-3.5 cursor-grab space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium">{t.title}</p>
                      <button onClick={() => void deleteTask(t.id)} className="text-[#8f8f8f] hover:text-rose-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#8f8f8f]">
                      <span>{t.category} · {t.priority}</span>
                      <select
                        value={t.status}
                        onChange={(e) => void updateTaskStatus(t.id, e.target.value as TaskItem['status'])}
                        className="px-1.5 py-0.5 ls-select text-[11px]"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    </div>
                  </div>
                ))}
                {items.length === 0 && (
                  <p className="text-xs text-[#8f8f8f] py-8 text-center">Drop or move tasks here</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Daily Journal */}
      <div className="ls-card p-5">
        <h2 className="text-sm font-semibold mb-2">Daily Reflection &amp; Scratchpad</h2>
        <textarea
          rows={3}
          value={journal}
          onChange={(e) => setJournal(e.target.value)}
          placeholder="Capture your top priority or end-of-day reflection..."
          className="w-full p-3 ls-input text-sm"
        />
      </div>

      {focusMode && (
        <div className="fixed inset-0 z-50 bg-[#000000] text-[#ededed] flex flex-col items-center justify-center p-6">
          <button
            onClick={() => setFocusMode(false)}
            className="absolute top-6 right-6 p-2 rounded-lg border border-white/15 text-[#afafaf] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <p className="text-sm text-[#53b559] font-medium">Distraction-Free Focus Mode</p>
          <p className="mt-4 text-7xl font-bold font-mono tabular-nums">{mins}:{secs}</p>
          <p className="mt-4 text-[#cdcdcd] text-sm max-w-md text-center">
            Active Focus Task: {state.tasks.find((t) => t.status === 'in_progress')?.title || state.tasks[0]?.title || 'Deep Work Session'}
          </p>
          <div className="mt-8 flex gap-3">
            <button
              onClick={() => setPomoActive((p) => !p)}
              className="px-6 py-2.5 rounded-lg ls-btn-accent text-sm font-semibold"
            >
              {pomoActive ? 'Pause Sprint' : 'Start Sprint'}
            </button>
            <button
              onClick={() => {
                setPomoActive(false);
                setPomoSec(25 * 60);
              }}
              className="px-5 py-2.5 rounded-lg border border-white/15 text-sm hover:bg-[#1b1b1b]"
            >
              Reset 25:00
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const HabitsPage: React.FC = () => {
  const { state, addHabit, toggleHabitToday } = useLifeSync();
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('6');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addHabit({
      title: title.trim(),
      streak: 0,
      completedToday: false,
      targetDaysPerWeek: Number(target) || 5,
    });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Habits, Streaks &amp; Gamification Milestones</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Current XP: <strong className="font-mono tabular-nums text-[#8b5cf6]">{state.profile.gamificationXp} XP</strong> · Transparent streaks earned from real daily actions.
        </p>
      </div>

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="ls-card p-4 flex flex-wrap gap-3"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New daily habit (e.g. Read 10 pages)"
          className="flex-1 min-w-[200px] px-3 py-2 ls-input text-sm"
        />
        <select
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          className="px-3 py-2 ls-select text-sm"
        >
          <option value="7">7 days / week</option>
          <option value="6">6 days / week</option>
          <option value="5">5 days / week</option>
          <option value="3">3 days / week</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-lg ls-btn-primary text-sm font-semibold">
          Add Habit
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {state.habits.map((h) => (
          <button
            key={h.id}
            onClick={() => void toggleHabitToday(h.id)}
            className="ls-card p-5 text-left hover:border-[#3a843f] dark:hover:border-[#53b559] transition-colors flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-base font-semibold">{h.title}</p>
                <p className="mt-1 text-xs text-[#8f8f8f]">Target: {h.targetDaysPerWeek} days/week</p>
              </div>
              <CheckCircle2 className={`w-6 h-6 shrink-0 ${h.completedToday ? 'text-[#3a843f] dark:text-[#53b559]' : 'text-[#8f8f8f]/50'}`} />
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-black/8 dark:border-white/10 text-xs">
              <span className="flex items-center gap-1.5 font-mono tabular-nums font-semibold text-amber-500">
                <Flame className="w-4 h-4" />
                {h.streak} day streak
              </span>
              <span className={h.completedToday ? 'text-[#3a843f] dark:text-[#53b559] font-medium' : 'text-[#8f8f8f]'}>
                {h.completedToday ? 'Completed today' : 'Click to check in'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export const CalendarPage: React.FC = () => {
  const { state, addCalendarEvent, toggleCalendarEvent } = useLifeSync();
  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState<'personal' | 'academic' | 'bill' | 'family' | 'wellness'>('personal');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00 AM');
  const [amount, setAmount] = useState('');
  const [filter, setFilter] = useState<string>('all');

  const conflicts = useMemo(() => detectScheduleConflicts(state.calendarEvents, state.assignments), [state.calendarEvents, state.assignments]);

  const combinedItems = useMemo(() => {
    const events = state.calendarEvents.map((e) => ({
      id: e.id,
      title: e.title,
      domain: e.domain,
      date: e.date,
      time: e.time,
      amount: e.amount,
      completed: Boolean(e.completed),
      isEvent: true,
    }));
    const asgs = state.assignments.map((a) => ({
      id: `asg_${a.id}`,
      title: `${a.courseCode}: ${a.title}`,
      domain: 'academic' as const,
      date: a.dueDate,
      time: 'Deadline',
      amount: undefined,
      completed: a.status === 'completed',
      isEvent: false,
    }));
    return [...events, ...asgs]
      .filter((i) => (filter === 'all' ? true : i.domain === filter))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [state.calendarEvents, state.assignments, filter]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addCalendarEvent({
      title: title.trim(),
      domain,
      date,
      time,
      amount: amount ? Number(amount) : undefined,
      completed: false,
    });
    setTitle('');
    setAmount('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold font-display">Unified Life Calendar</h1>
        <p className="text-sm text-[#5d5d5d] dark:text-[#afafaf]">
          Academic deadlines, bill reminders, family commitments, and personal events in one timeline.
        </p>
      </div>

      {conflicts.length > 0 && (
        <div className="rounded-xl border border-amber-400/50 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-200">
          <strong>Scheduling Conflict Alert:</strong> {conflicts[0].note}
        </div>
      )}

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="ls-card p-4 grid grid-cols-1 sm:grid-cols-6 gap-3"
      >
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Event or bill title"
          className="sm:col-span-2 px-3 py-2 ls-input text-sm"
        />
        <select
          value={domain}
          onChange={(e) => setDomain(e.target.value as 'personal' | 'academic' | 'bill' | 'family' | 'wellness')}
          className="px-3 py-2 ls-select text-sm"
        >
          <option value="personal">Personal</option>
          <option value="academic">Academic</option>
          <option value="bill">Bill Reminder</option>
          <option value="family">Family</option>
          <option value="wellness">Wellness</option>
        </select>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="px-3 py-2 ls-input text-sm"
        />
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Bill amount (opt)"
          className="px-3 py-2 ls-input text-sm font-mono"
        />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg ls-btn-primary text-sm font-semibold">
          <Plus className="w-4 h-4" />
          Schedule
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {['all', 'academic', 'bill', 'personal', 'family', 'wellness'].map((d) => (
          <button
            key={d}
            onClick={() => setFilter(d)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              filter === d ? 'ls-btn-primary' : 'ls-card'
            }`}
          >
            {d === 'all' ? 'All Domains' : d}
          </button>
        ))}
      </div>

      <div className="ls-card divide-y divide-black/8 dark:divide-white/10">
        {combinedItems.map((item) => (
          <div key={item.id} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <CalendarIcon className="w-4 h-4 text-[#8b5cf6] shrink-0" />
              <div className="min-w-0">
                <p className={`text-sm font-medium truncate ${item.completed ? 'line-through text-[#8f8f8f]' : ''}`}>
                  {item.title}
                </p>
                <p className="text-xs text-[#8f8f8f]">
                  {item.date} {item.time ? `· ${item.time}` : ''} · {item.domain}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {item.amount !== undefined && (
                <span className="font-mono text-xs tabular-nums font-semibold">
                  {formatMoney(item.amount, state.profile.currency)}
                </span>
              )}
              {item.isEvent && (
                <button
                  onClick={() => void toggleCalendarEvent(item.id)}
                  className="px-2.5 py-1 rounded ls-btn-secondary text-xs"
                >
                  {item.completed ? 'Reopen' : 'Done'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
