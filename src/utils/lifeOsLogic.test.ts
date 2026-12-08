import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  calculateBudgetUsage,
  calculateFinanceSummary,
  calculateGoalProgress,
  calculateHabitStats,
  computeEffectiveTaskStatus,
  exportTransactionsToCsv,
  filterTasks,
  getEventsForDate,
} from './lifeOsLogic';
import type {
  BudgetItem,
  CalendarEventItem,
  TaskItem,
  TransactionItem,
} from '../types/lifeOs';

test('computeEffectiveTaskStatus marks past-due incomplete tasks as overdue', () => {
  assert.equal(
    computeEffectiveTaskStatus({ status: 'todo', dueDate: '2026-12-01' }, '2026-12-08'),
    'overdue'
  );
  assert.equal(
    computeEffectiveTaskStatus({ status: 'completed', dueDate: '2026-12-01' }, '2026-12-08'),
    'completed'
  );
  assert.equal(
    computeEffectiveTaskStatus({ status: 'in_progress', dueDate: '2026-12-08' }, '2026-12-08'),
    'in_progress'
  );
});

test('filterTasks filters by search, category, status, and priority', () => {
  const tasks: TaskItem[] = [
    {
      id: '1',
      ownerId: 'u1',
      title: 'Q1 Budget Review',
      description: 'Audit cloud expenses',
      category: 'Finance',
      priority: 'high',
      status: 'todo',
      dueDate: '2026-12-10',
      reminderTime: '',
    },
    {
      id: '2',
      ownerId: 'u1',
      title: 'Morning 5K Run',
      description: 'Park loop',
      category: 'Health',
      priority: 'medium',
      status: 'completed',
      dueDate: '2026-12-08',
      reminderTime: '',
    },
  ];

  const financeHigh = filterTasks(
    tasks,
    { search: 'budget', category: 'Finance', priority: 'high', status: 'todo' },
    '2026-12-08'
  );
  assert.equal(financeHigh.length, 1);
  assert.equal(financeHigh[0].id, '1');
});

test('calculateFinanceSummary enforces Balance = Total Income - Total Expenses', () => {
  const txs: TransactionItem[] = [
    { id: '1', ownerId: 'u1', type: 'income', title: 'Salary', amount: 6000, category: 'Salary', date: '2026-12-01', notes: '' },
    { id: '2', ownerId: 'u1', type: 'expense', title: 'Rent', amount: 2100, category: 'Housing', date: '2026-12-02', notes: '' },
    { id: '3', ownerId: 'u1', type: 'expense', title: 'Groceries', amount: 450, category: 'Food', date: '2026-12-04', notes: '' },
    { id: '4', ownerId: 'u1', type: 'income', title: 'Nov Bonus', amount: 1000, category: 'Bonus', date: '2026-11-20', notes: '' },
  ];

  const summary = calculateFinanceSummary(txs, '2026-12');
  assert.equal(summary.totalIncome, 7000);
  assert.equal(summary.totalExpenses, 2550);
  assert.equal(summary.balance, 4450);
  assert.equal(summary.monthlyIncome, 6000);
  assert.equal(summary.monthlyExpenses, 2550);
  assert.equal(summary.monthlyBalance, 3450);
  assert.equal(summary.savingsRate, 58);
});

test('calculateBudgetUsage computes nominal, warning, and exceeded statuses', () => {
  const budgets: BudgetItem[] = [
    { id: 'b1', ownerId: 'u1', category: 'Food', monthlyLimit: 500, monthKey: '2026-12' },
    { id: 'b2', ownerId: 'u1', category: 'Dining', monthlyLimit: 200, monthKey: '2026-12' },
  ];
  const txs: TransactionItem[] = [
    { id: '1', ownerId: 'u1', type: 'expense', title: 'Market', amount: 420, category: 'Food', date: '2026-12-03', notes: '' },
    { id: '2', ownerId: 'u1', type: 'expense', title: 'Dinner', amount: 240, category: 'Dining', date: '2026-12-05', notes: '' },
  ];

  const rows = calculateBudgetUsage(budgets, txs, '2026-12');
  assert.equal(rows[0].status, 'warning');
  assert.equal(rows[0].percent, 84);
  assert.equal(rows[1].status, 'exceeded');
  assert.equal(rows[1].remaining, -40);
});

test('calculateGoalProgress derives completion percentage from milestones', () => {
  const pct = calculateGoalProgress({
    progress: 10,
    milestones: [
      { id: 'm1', title: 'Step 1', completed: true },
      { id: 'm2', title: 'Step 2', completed: true },
      { id: 'm3', title: 'Step 3', completed: false },
      { id: 'm4', title: 'Step 4', completed: false },
    ],
  });
  assert.equal(pct, 50);
});

test('calculateHabitStats tracks streaks and weekly counts accurately', () => {
  const ref = '2026-12-08';
  const stats = calculateHabitStats(
    {
      completedDates: [
        addDays(ref, -10),
        addDays(ref, -9),
        addDays(ref, -8),
        addDays(ref, -7),
        addDays(ref, -2),
        addDays(ref, -1),
        ref,
      ],
    },
    ref
  );
  assert.equal(stats.currentStreak, 3);
  assert.equal(stats.bestStreak, 4);
  assert.equal(stats.weeklyCount, 3);
});

test('getEventsForDate expands weekly and monthly recurring events', () => {
  const events: CalendarEventItem[] = [
    {
      id: 'e1',
      ownerId: 'u1',
      title: 'Weekly Sync',
      date: '2026-12-01', // Tuesday
      startTime: '09:00',
      endTime: '09:30',
      category: 'Work',
      recurrence: 'weekly',
      reminder: '15m',
      location: 'Zoom',
      notes: '',
    },
    {
      id: 'e2',
      ownerId: 'u1',
      title: 'Rent Day',
      date: '2026-11-08',
      startTime: '08:00',
      endTime: '08:15',
      category: 'Finance',
      recurrence: 'monthly',
      reminder: '1d',
      location: '',
      notes: '',
    },
  ];

  const dec8 = getEventsForDate(events, '2026-12-08'); // Tuesday & 8th
  assert.equal(dec8.length, 2);
  assert.equal(dec8[0].id, 'e2');
  assert.equal(dec8[1].id, 'e1');
});

test('exportTransactionsToCsv escapes commas and quotes properly', () => {
  const csv = exportTransactionsToCsv(
    [
      {
        id: '1',
        ownerId: 'u1',
        type: 'expense',
        title: 'Coffee, "Special"',
        amount: 6.5,
        category: 'Food',
        date: '2026-12-08',
        notes: 'Morning',
      },
    ],
    'USD'
  );
  assert.match(csv, /"Coffee, ""Special"""/);
});
