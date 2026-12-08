import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  FileText,
  Flame,
  Plus,
  Target,
} from 'lucide-react';
import { CashflowBarChart, TaskStatusDonut } from '../components/Charts';
import { useLifeOs } from '../context/LifeOsContext';
import {
  calculateFinanceSummary,
  calculateGoalProgress,
  calculateHabitStats,
  computeEffectiveTaskStatus,
  formatCurrency,
  getEventsForDate,
  getLocalDateStr,
  getMonthKey,
} from '../utils/lifeOsLogic';

export function DashboardView() {
  const {
    state,
    copy,
    setActiveTab,
    setTaskStatus,
    toggleHabitDate,
  } = useLifeOs();

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const today = getLocalDateStr(now);
  const monthKey = getMonthKey(today);
  const hour = now.getHours();
  const greeting =
    hour < 12
      ? copy.greetings.morning
      : hour < 18
        ? copy.greetings.afternoon
        : copy.greetings.evening;

  const firstName = state.profile.displayName.split(' ')[0] || state.profile.displayName;
  const formattedDate = now.toLocaleDateString(
    state.profile.language === 'vi' ? 'vi-VN' : 'en-US',
    { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }
  );
  const formattedTime = now.toLocaleTimeString(
    state.profile.language === 'vi' ? 'vi-VN' : 'en-US',
    { hour: '2-digit', minute: '2-digit' }
  );

  const finance = calculateFinanceSummary(state.transactions, monthKey);
  const completedTasksCount = state.tasks.filter((t) => t.status === 'completed').length;
  const todaysEvents = getEventsForDate(state.events, today);
  const activeGoals = state.goals.filter((g) => g.status === 'active').slice(0, 3);
  const focusTasks = state.tasks
    .filter((t) => t.status !== 'completed')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);
  const recentNotes = [...state.notes]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {formattedDate} · {formattedTime}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {copy.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {copy.tasks.newTask}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('assistant')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {copy.nav.assistant}
          </button>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.dashboard.tasksCompleted}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {completedTasksCount} / {state.tasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.tasks.filter((t) => computeEffectiveTaskStatus(t, today) === 'overdue').length} overdue
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.dashboard.monthlyIncome}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(finance.monthlyIncome, state.profile.currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {monthKey}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.dashboard.monthlyExpenses}
          </p>
          <p className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
            {formatCurrency(finance.monthlyExpenses, state.profile.currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            Savings {finance.savingsRate}%
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.dashboard.currentBalance}
          </p>
          <p
            className={`mt-2 text-2xl font-semibold font-mono tabular-nums ${
              finance.balance >= 0
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {formatCurrency(finance.balance, state.profile.currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Income minus expenses
          </p>
        </div>
      </section>

      {/* Analytics Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.dashboard.cashflowOverview}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('finance')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {copy.dashboard.viewAll}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <CashflowBarChart
            transactions={state.transactions}
            currency={state.profile.currency}
          />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.dashboard.productivityOverview}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              {copy.dashboard.viewAll}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <TaskStatusDonut tasks={state.tasks} />
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Habits Today</span>
            <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100">
              {state.habits.filter((h) => h.completedDates.includes(today)).length} / {state.habits.length}
            </span>
          </div>
        </div>
      </section>

      {/* Operational Grid: Focus Tasks + Upcoming Events + Daily Habits */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Focus Tasks */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.dashboard.todaysTasks}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {copy.dashboard.viewAll}
            </button>
          </div>
          {focusTasks.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              All scheduled tasks are complete.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {focusTasks.map((task) => {
                const eff = computeEffectiveTaskStatus(task, today);
                return (
                  <li key={task.id} className="py-2.5 flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        void setTaskStatus(
                          task.id,
                          task.status === 'completed' ? 'todo' : 'completed'
                        )
                      }
                      aria-label={`Complete task '${task.title}'`}
                      className="mt-0.5 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 shrink-0"
                    >
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {task.category} · {task.priority} ·{' '}
                        <span className={eff === 'overdue' ? 'text-red-600 dark:text-red-400 font-medium' : ''}>
                          {eff === 'overdue' ? `Overdue (${task.dueDate})` : task.dueDate}
                        </span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.dashboard.upcomingEvents}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {copy.dashboard.viewAll}
            </button>
          </div>
          {todaysEvents.length === 0 ? (
            <div className="py-6 text-sm text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <CalendarIcon className="w-4 h-4" />
              <span>No events scheduled for today.</span>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {todaysEvents.map((ev) => (
                <li key={ev.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {ev.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {ev.category} {ev.location ? `· ${ev.location}` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 shrink-0">
                    {ev.startTime}–{ev.endTime}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Daily Habits Check-In */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.dashboard.habitCheckin}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('habits')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {copy.dashboard.viewAll}
            </button>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.habits.map((habit) => {
              const checked = habit.completedDates.includes(today);
              const stats = calculateHabitStats(habit, today);
              return (
                <li key={habit.id} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleHabitDate(habit.id, today)}
                    aria-label={`Toggle habit '${habit.title}' for today`}
                    className="flex items-center gap-3 text-left min-w-0 flex-1"
                  >
                    {checked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-sm font-medium truncate ${
                        checked
                          ? 'text-slate-500 dark:text-slate-400 line-through'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {habit.title}
                    </span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                    <Flame className="w-3.5 h-3.5" />
                    {stats.currentStreak}d
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Goals & Recent Notes Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Target className="w-4 h-4 text-blue-600" />
              {copy.dashboard.goalProgress}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('goals')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {copy.dashboard.viewAll}
            </button>
          </div>
          <div className="space-y-4">
            {activeGoals.map((goal) => {
              const pct = calculateGoalProgress(goal);
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {goal.title}
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {goal.category} · Due {goal.deadline}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" />
              {copy.dashboard.recentNotes}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('notes')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
            >
              {copy.dashboard.viewAll}
            </button>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {recentNotes.map((note) => (
              <li key={note.id} className="py-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('notes')}
                  className="w-full text-left group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate">
                      {note.title}
                    </p>
                    <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
                      {note.folder}{note.pinned ? ' · Pinned' : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                    {note.content.replace(/[#*\[\]-]/g, '').trim()}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
