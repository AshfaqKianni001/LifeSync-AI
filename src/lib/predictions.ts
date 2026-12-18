import type { Assignment, Budget, CalendarEvent, HabitItem, TaskItem, Transaction } from '../types/lifesync';

export interface ExpenseForecast {
  confirmedSpent: number;
  projectedTotal: number;
  lowEstimate: number;
  highEstimate: number;
  dailyAverage: number;
  daysElapsed: number;
  daysInMonth: number;
  confidenceLabel: string;
}

export interface BudgetRisk {
  category: string;
  spent: number;
  projected: number;
  limit: number;
  overrunRatio: number;
  status: 'safe' | 'watch' | 'overrun_risk';
}

export interface DeadlineRisk {
  assignmentId: string;
  title: string;
  courseCode: string;
  daysLeft: number;
  riskLevel: 'low' | 'medium' | 'high';
  reason: string;
}

export interface ScheduleConflict {
  date: string;
  items: string[];
  note: string;
}

export interface ProductivityBreakdown {
  score: number;
  taskCompletionRate: number;
  habitConsistencyRate: number;
  onTimeAssignmentRate: number;
  formulaText: string;
}

export function forecastMonthlyExpenses(transactions: Transaction[], referenceDate = new Date()): ExpenseForecast {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysElapsed = Math.max(1, referenceDate.getDate());

  const monthExpenses = transactions.filter((tx) => {
    if (tx.type !== 'expense') return false;
    const d = new Date(tx.date);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === month;
  });

  const confirmedSpent = monthExpenses.reduce((sum, tx) => sum + tx.amount, 0);
  const nonRecurring = monthExpenses.filter((t) => !t.recurring).reduce((s, t) => s + t.amount, 0);
  const recurring = monthExpenses.filter((t) => t.recurring).reduce((s, t) => s + t.amount, 0);

  const dailyVariable = nonRecurring / daysElapsed;
  const projectedTotal = Math.round(recurring + dailyVariable * daysInMonth);

  // Statistical variance margin based on transaction sample size
  const sampleCount = monthExpenses.length;
  const uncertaintyMargin = sampleCount >= 10 ? 0.12 : sampleCount >= 4 ? 0.2 : 0.3;

  return {
    confirmedSpent: Math.round(confirmedSpent),
    projectedTotal,
    lowEstimate: Math.max(Math.round(confirmedSpent), Math.round(projectedTotal * (1 - uncertaintyMargin))),
    highEstimate: Math.round(projectedTotal * (1 + uncertaintyMargin)),
    dailyAverage: Math.round(dailyVariable),
    daysElapsed,
    daysInMonth,
    confidenceLabel: sampleCount >= 10 ? 'High sample confidence (±12%)' : sampleCount >= 4 ? 'Moderate confidence (±20%)' : 'Early-month estimate (±30%)',
  };
}

export function analyzeBudgetRisks(transactions: Transaction[], budgets: Budget[], referenceDate = new Date()): BudgetRisk[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysElapsed = Math.max(1, referenceDate.getDate());

  return budgets
    .filter((b) => b.period === 'monthly')
    .map((b) => {
      const spent = transactions
        .filter((tx) => {
          const d = new Date(tx.date);
          return (
            tx.type === 'expense' &&
            tx.category.toLowerCase() === b.category.toLowerCase() &&
            !Number.isNaN(d.getTime()) &&
            d.getFullYear() === year &&
            d.getMonth() === month
          );
        })
        .reduce((s, tx) => s + tx.amount, 0);

      const projected = Math.round((spent / daysElapsed) * daysInMonth);
      const overrunRatio = b.limit > 0 ? projected / b.limit : 0;
      const status: BudgetRisk['status'] =
        spent >= b.limit || overrunRatio >= 1.05 ? 'overrun_risk' : overrunRatio >= 0.85 ? 'watch' : 'safe';

      return {
        category: b.category,
        spent: Math.round(spent),
        projected,
        limit: b.limit,
        overrunRatio,
        status,
      };
    });
}

export function assessDeadlineRisks(assignments: Assignment[], referenceDate = new Date()): DeadlineRisk[] {
  return assignments
    .filter((a) => a.status !== 'completed')
    .map((a) => {
      const due = new Date(a.dueDate);
      const daysLeft = Math.ceil((due.getTime() - referenceDate.getTime()) / 86_400_000);
      let riskLevel: DeadlineRisk['riskLevel'] = 'low';
      let reason = 'Comfortable lead time';

      if (daysLeft <= 1) {
        riskLevel = 'high';
        reason = daysLeft < 0 ? 'Overdue deadline' : 'Due within 24 hours';
      } else if (daysLeft <= 3 && a.status === 'pending') {
        riskLevel = 'high';
        reason = 'Due in <= 3 days and not started yet';
      } else if (daysLeft <= 5 && a.priority === 'high') {
        riskLevel = 'medium';
        reason = 'High-priority deliverable approaching';
      } else if (daysLeft <= 4) {
        riskLevel = 'medium';
        reason = 'Due this week';
      }

      return {
        assignmentId: a.id,
        title: a.title,
        courseCode: a.courseCode,
        daysLeft,
        riskLevel,
        reason,
      };
    })
    .sort((a, b) => a.daysLeft - b.daysLeft);
}

export function detectScheduleConflicts(events: CalendarEvent[], assignments: Assignment[]): ScheduleConflict[] {
  const byDate = new Map<string, string[]>();
  for (const ev of events) {
    if (ev.completed) continue;
    const key = ev.date.slice(0, 10);
    const list = byDate.get(key) ?? [];
    list.push(`${ev.title}${ev.time ? ` (${ev.time})` : ''}`);
    byDate.set(key, list);
  }
  for (const asg of assignments) {
    if (asg.status === 'completed') continue;
    const key = asg.dueDate.slice(0, 10);
    const list = byDate.get(key) ?? [];
    list.push(`[Due] ${asg.courseCode}: ${asg.title}`);
    byDate.set(key, list);
  }

  const conflicts: ScheduleConflict[] = [];
  for (const [date, items] of byDate.entries()) {
    if (items.length >= 3) {
      conflicts.push({
        date,
        items,
        note: `${items.length} overlapping commitments on ${date} — consider rescheduling lower-priority items.`,
      });
    }
  }
  return conflicts.sort((a, b) => a.date.localeCompare(b.date));
}

export function computeProductivityScore(
  tasks: TaskItem[],
  habits: HabitItem[],
  assignments: Assignment[]
): ProductivityBreakdown {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter((t) => t.status === 'done').length;
  const taskCompletionRate = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 100;

  const totalHabits = habits.length;
  const doneHabits = habits.filter((h) => h.completedToday).length;
  const habitConsistencyRate = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 100;

  const totalAsg = assignments.length;
  const doneAsg = assignments.filter((a) => a.status === 'completed').length;
  const onTimeAssignmentRate = totalAsg > 0 ? Math.round((doneAsg / totalAsg) * 100) : 100;

  const score = Math.round(taskCompletionRate * 0.4 + habitConsistencyRate * 0.35 + onTimeAssignmentRate * 0.25);

  return {
    score,
    taskCompletionRate,
    habitConsistencyRate,
    onTimeAssignmentRate,
    formulaText: '40% Tasks Completed + 35% Daily Habits + 25% Academic Progress',
  };
}
