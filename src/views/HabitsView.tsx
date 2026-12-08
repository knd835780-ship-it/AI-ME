import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2, X } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import {
  addDays,
  calculateHabitStats,
  getLocalDateStr,
} from '../utils/lifeOsLogic';

export function HabitsView() {
  const { state, copy, addHabit, toggleHabitDate, deleteHabit } = useLifeOs();
  const today = getLocalDateStr();

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Health');
  const [targetPerWeek, setTargetPerWeek] = useState('5');
  const [reminderTime, setReminderTime] = useState('08:30');
  const [error, setError] = useState('');

  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)),
    [today]
  );

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Habit title is required.');
      return;
    }
    const target = Math.max(1, Math.min(7, Number(targetPerWeek) || 5));
    await addHabit({
      title: title.trim(),
      category,
      targetPerWeek: target,
      completedDates: [],
      reminderTime,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.habits.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.habits.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setTitle('');
            setCategory('Health');
            setTargetPerWeek('5');
            setReminderTime('08:30');
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {copy.habits.newHabit}
        </button>
      </header>

      {/* Weekly Check-In Matrix */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <th className="py-2.5 pr-4 font-medium">Habit</th>
              {last7Days.map((d) => {
                const dt = new Date(`${d}T12:00:00`);
                const weekday = dt.toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <th key={d} className="py-2.5 px-2 text-center font-medium">
                    <div>{weekday}</div>
                    <div className="font-mono tabular-nums text-[11px] text-slate-400">
                      {d.slice(8)}
                    </div>
                  </th>
                );
              })}
              <th className="py-2.5 px-3 text-right font-medium">{copy.habits.currentStreak}</th>
              <th className="py-2.5 px-3 text-right font-medium">{copy.habits.monthlyRate}</th>
              <th className="py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {state.habits.map((habit) => {
              const stats = calculateHabitStats(habit, today);
              return (
                <tr key={habit.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-4">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {habit.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {habit.category} · {stats.weeklyCount}/{habit.targetPerWeek} this week
                    </p>
                  </td>

                  {last7Days.map((d) => {
                    const checked = habit.completedDates.includes(d);
                    return (
                      <td key={d} className="py-3 px-2 text-center">
                        <button
                          type="button"
                          onClick={() => void toggleHabitDate(habit.id, d)}
                          aria-label={`Toggle '${habit.title}' on ${d}`}
                          aria-pressed={checked}
                          className={`w-8 h-8 rounded-lg inline-flex items-center justify-center border transition-colors ${
                            checked
                              ? 'bg-blue-600 border-blue-600 text-white'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-transparent hover:border-blue-500'
                          }`}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-3 px-3 text-right font-mono tabular-nums text-sm">
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                      <Flame className="w-3.5 h-3.5" />
                      {stats.currentStreak}d
                    </span>
                    <div className="text-[11px] text-slate-400">Best {stats.bestStreak}d</div>
                  </td>

                  <td className="py-3 px-3 text-right font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100">
                    {stats.monthlyPercent}%
                  </td>

                  <td className="py-3 text-right">
                    <button
                      type="button"
                      onClick={() => void deleteHabit(habit.id)}
                      aria-label={`Delete habit '${habit.title}'`}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Create Habit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="habit-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="habit-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {copy.habits.newHabit}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close habit dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateHabit} className="space-y-3">
              <div>
                <label htmlFor="habit-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Habit Name
                </label>
                <input
                  id="habit-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Morning Mobility (15 min)"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="habit-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    id="habit-cat"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="habit-target" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Days/Week
                  </label>
                  <input
                    id="habit-target"
                    type="number"
                    min="1"
                    max="7"
                    value={targetPerWeek}
                    onChange={(e) => setTargetPerWeek(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="habit-rem" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Reminder
                  </label>
                  <input
                    id="habit-rem"
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
              {error && (
                <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                >
                  {copy.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                >
                  {copy.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
