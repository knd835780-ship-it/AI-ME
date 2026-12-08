import type {
  BudgetItem,
  CalendarEventItem,
  CurrencyCode,
  EffectiveTaskStatus,
  GoalItem,
  HabitItem,
  LifeOsNotification,
  LifeOsState,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TransactionItem,
} from '../types/lifeOs';

export function getLocalDateStr(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return getLocalDateStr(dt);
}

export function computeEffectiveTaskStatus(
  task: Pick<TaskItem, 'status' | 'dueDate'>,
  referenceDateStr: string = getLocalDateStr()
): EffectiveTaskStatus {
  if (task.status === 'completed') return 'completed';
  if (task.dueDate && task.dueDate < referenceDateStr) return 'overdue';
  return task.status;
}

export interface TaskFilterOptions {
  search?: string;
  category?: TaskCategory | 'All';
  status?: EffectiveTaskStatus | 'all';
  priority?: TaskPriority | 'all';
}

export function filterTasks(
  tasks: TaskItem[],
  options: TaskFilterOptions,
  referenceDateStr: string = getLocalDateStr()
): TaskItem[] {
  const query = (options.search ?? '').trim().toLowerCase();
  return tasks.filter((task) => {
    const effective = computeEffectiveTaskStatus(task, referenceDateStr);
    if (options.category && options.category !== 'All' && task.category !== options.category) {
      return false;
    }
    if (options.status && options.status !== 'all' && effective !== options.status) {
      return false;
    }
    if (options.priority && options.priority !== 'all' && task.priority !== options.priority) {
      return false;
    }
    if (query) {
      const haystack = `${task.title} ${task.description} ${task.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

export interface CategorySpend {
  category: string;
  amount: number;
  percent: number;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyBalance: number;
  savingsRate: number;
  categoryBreakdown: CategorySpend[];
}

export function calculateFinanceSummary(
  transactions: TransactionItem[],
  monthKey: string = getMonthKey(getLocalDateStr())
): FinanceSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  const expenseByCategory = new Map<string, number>();

  for (const tx of transactions) {
    const amount = Number.isFinite(tx.amount) && tx.amount > 0 ? tx.amount : 0;
    const isCurrentMonth = tx.date.startsWith(monthKey);
    if (tx.type === 'income') {
      totalIncome += amount;
      if (isCurrentMonth) monthlyIncome += amount;
    } else {
      totalExpenses += amount;
      if (isCurrentMonth) {
        monthlyExpenses += amount;
        expenseByCategory.set(
          tx.category,
          (expenseByCategory.get(tx.category) ?? 0) + amount
        );
      }
    }
  }

  const balance = totalIncome - totalExpenses;
  const monthlyBalance = monthlyIncome - monthlyExpenses;
  const savingsRate =
    monthlyIncome > 0
      ? Math.max(-100, Math.round(((monthlyIncome - monthlyExpenses) * 100) / monthlyIncome))
      : 0;

  const categoryBreakdown: CategorySpend[] = Array.from(expenseByCategory.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      percent: monthlyExpenses > 0 ? Math.round((amount / monthlyExpenses) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    totalIncome,
    totalExpenses,
    balance,
    monthlyIncome,
    monthlyExpenses,
    monthlyBalance,
    savingsRate,
    categoryBreakdown,
  };
}

export interface BudgetStatusRow {
  budget: BudgetItem;
  spent: number;
  remaining: number;
  percent: number;
  status: 'nominal' | 'warning' | 'exceeded';
}

export function calculateBudgetUsage(
  budgets: BudgetItem[],
  transactions: TransactionItem[],
  monthKey: string = getMonthKey(getLocalDateStr())
): BudgetStatusRow[] {
  const spentByCategory = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type === 'expense' && tx.date.startsWith(monthKey)) {
      spentByCategory.set(tx.category, (spentByCategory.get(tx.category) ?? 0) + tx.amount);
    }
  }

  return budgets
    .filter((b) => b.monthKey === monthKey)
    .map((budget) => {
      const spent = spentByCategory.get(budget.category) ?? 0;
      const limit = budget.monthlyLimit > 0 ? budget.monthlyLimit : 1;
      const remaining = budget.monthlyLimit - spent;
      const percent = Math.round((spent / limit) * 100);
      const status: 'nominal' | 'warning' | 'exceeded' =
        percent > 100 ? 'exceeded' : percent >= 80 ? 'warning' : 'nominal';
      return { budget, spent, remaining, percent, status };
    });
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const localeMap: Record<CurrencyCode, string> = {
    USD: 'en-US',
    VND: 'vi-VN',
    EUR: 'de-DE',
    GBP: 'en-GB',
  };
  const maximumFractionDigits = currency === 'VND' ? 0 : 2;
  return new Intl.NumberFormat(localeMap[currency], {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(amount);
}

export function calculateGoalProgress(goal: Pick<GoalItem, 'progress' | 'milestones'>): number {
  if (goal.milestones && goal.milestones.length > 0) {
    const done = goal.milestones.filter((m) => m.completed).length;
    return Math.round((done / goal.milestones.length) * 100);
  }
  return Math.max(0, Math.min(100, Math.round(goal.progress)));
}

export interface HabitStats {
  currentStreak: number;
  bestStreak: number;
  weeklyCount: number;
  monthlyPercent: number;
}

export function calculateHabitStats(
  habit: Pick<HabitItem, 'completedDates'>,
  referenceDateStr: string = getLocalDateStr()
): HabitStats {
  const uniqueDates = Array.from(new Set(habit.completedDates)).sort();
  const dateSet = new Set(uniqueDates);

  // Current streak: count backwards from referenceDateStr (or yesterday if today isn't checked yet)
  let currentStreak = 0;
  let cursor = dateSet.has(referenceDateStr)
    ? referenceDateStr
    : addDays(referenceDateStr, -1);

  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  // Best streak across all recorded dates
  let bestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of uniqueDates) {
    if (prev && addDays(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prev = d;
  }

  // Weekly count (last 7 days including referenceDateStr)
  let weeklyCount = 0;
  for (let i = 0; i < 7; i += 1) {
    if (dateSet.has(addDays(referenceDateStr, -i))) weeklyCount += 1;
  }

  // Monthly percent (last 30 days)
  let monthlyCount = 0;
  for (let i = 0; i < 30; i += 1) {
    if (dateSet.has(addDays(referenceDateStr, -i))) monthlyCount += 1;
  }
  const monthlyPercent = Math.round((monthlyCount / 30) * 100);

  return { currentStreak, bestStreak, weeklyCount, monthlyPercent };
}

export function getEventsForDate(
  events: CalendarEventItem[],
  targetDateStr: string
): CalendarEventItem[] {
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const targetObj = new Date(ty, tm - 1, td);

  return events
    .filter((ev) => {
      if (ev.date === targetDateStr) return true;
      if (ev.date > targetDateStr) return false;
      if (ev.recurrence === 'none') return false;
      if (ev.recurrence === 'daily') return true;

      const [ey, em, ed] = ev.date.split('-').map(Number);
      const startObj = new Date(ey, em - 1, ed);
      if (ev.recurrence === 'weekly') {
        return targetObj.getDay() === startObj.getDay();
      }
      if (ev.recurrence === 'monthly') {
        return td === ed;
      }
      return false;
    })
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

export function generateNotifications(
  state: LifeOsState,
  referenceDateStr: string = getLocalDateStr()
): LifeOsNotification[] {
  const notifications: LifeOsNotification[] = [];

  const overdueTasks = state.tasks.filter(
    (t) => computeEffectiveTaskStatus(t, referenceDateStr) === 'overdue'
  );
  if (overdueTasks.length > 0) {
    notifications.push({
      id: 'notif-overdue-tasks',
      kind: 'task',
      severity: 'alert',
      title: `${overdueTasks.length} overdue ${overdueTasks.length === 1 ? 'task' : 'tasks'}`,
      detail: overdueTasks[0].title,
      targetView: 'tasks',
    });
  }

  const dueTodayTasks = state.tasks.filter(
    (t) => t.status !== 'completed' && t.dueDate === referenceDateStr
  );
  if (dueTodayTasks.length > 0) {
    notifications.push({
      id: 'notif-today-tasks',
      kind: 'task',
      severity: 'info',
      title: `${dueTodayTasks.length} ${dueTodayTasks.length === 1 ? 'task' : 'tasks'} due today`,
      detail: dueTodayTasks[0].title,
      targetView: 'tasks',
    });
  }

  const todayEvents = getEventsForDate(state.events, referenceDateStr);
  if (todayEvents.length > 0) {
    notifications.push({
      id: 'notif-today-events',
      kind: 'event',
      severity: 'info',
      title: `${todayEvents.length} scheduled ${todayEvents.length === 1 ? 'event' : 'events'} today`,
      detail: `${todayEvents[0].startTime} · ${todayEvents[0].title}`,
      targetView: 'calendar',
    });
  }

  const monthKey = getMonthKey(referenceDateStr);
  const budgets = calculateBudgetUsage(state.budgets, state.transactions, monthKey);
  for (const row of budgets) {
    if (row.status === 'exceeded' || row.status === 'warning') {
      notifications.push({
        id: `notif-budget-${row.budget.id}`,
        kind: 'budget',
        severity: row.status === 'exceeded' ? 'alert' : 'warning',
        title: `${row.budget.category} budget at ${row.percent}%`,
        detail:
          row.status === 'exceeded'
            ? 'Monthly spending limit exceeded'
            : 'Approaching monthly spending limit',
        targetView: 'finance',
      });
    }
  }

  const pendingHabits = state.habits.filter(
    (h) => !h.completedDates.includes(referenceDateStr)
  );
  if (pendingHabits.length > 0) {
    notifications.push({
      id: 'notif-pending-habits',
      kind: 'habit',
      severity: 'info',
      title: `${pendingHabits.length} daily ${pendingHabits.length === 1 ? 'habit' : 'habits'} remaining`,
      detail: pendingHabits[0].title,
      targetView: 'habits',
    });
  }

  return notifications;
}

export function exportTransactionsToCsv(
  transactions: TransactionItem[],
  currency: CurrencyCode
): string {
  const escape = (val: string) => {
    const safe = val.replace(/"/g, '""');
    return /[",\n]/.test(safe) ? `"${safe}"` : safe;
  };
  const header = ['Date', 'Type', 'Title', 'Category', `Amount (${currency})`, 'Notes'];
  const rows = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => [
      escape(tx.date),
      escape(tx.type),
      escape(tx.title),
      escape(tx.category),
      String(tx.amount),
      escape(tx.notes ?? ''),
    ]);
  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}
