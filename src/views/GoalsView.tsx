import React, { useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2, X } from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type { GoalHorizon, GoalItem, MilestoneItem } from '../types/lifeOs';
import { calculateGoalProgress, getLocalDateStr } from '../utils/lifeOsLogic';

export function GoalsView() {
  const { state, copy, addGoal, updateGoal, deleteGoal } = useLifeOs();
  const [horizonFilter, setHorizonFilter] = useState<'all' | GoalHorizon>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'achieved'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('short');
  const [category, setCategory] = useState('Work');
  const [deadline, setDeadline] = useState(getLocalDateStr());
  const [milestoneDrafts, setMilestoneDrafts] = useState<string[]>(['']);
  const [error, setError] = useState('');

  const filteredGoals = state.goals.filter((g) => {
    if (horizonFilter !== 'all' && g.horizon !== horizonFilter) return false;
    if (statusFilter !== 'all' && g.status !== statusFilter) return false;
    return true;
  });

  const handleToggleMilestone = async (goal: GoalItem, milestoneId: string) => {
    const nextMilestones = goal.milestones.map((m) =>
      m.id === milestoneId ? { ...m, completed: !m.completed } : m
    );
    await updateGoal({ ...goal, milestones: nextMilestones });
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Goal title is required.');
      return;
    }
    const milestones: MilestoneItem[] = milestoneDrafts
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t, idx) => ({ id: `ms-${Date.now()}-${idx}`, title: t, completed: false }));

    await addGoal({
      title: title.trim(),
      horizon,
      category,
      deadline,
      progress: 0,
      status: 'active',
      milestones,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.goals.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.goals.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setTitle('');
            setHorizon('short');
            setCategory('Work');
            setDeadline(getLocalDateStr());
            setMilestoneDrafts(['']);
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {copy.goals.newGoal}
        </button>
      </header>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['all', 'short', 'long'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizonFilter(h)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                horizonFilter === h
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {h === 'all' ? 'All Horizons' : h === 'short' ? copy.goals.shortTerm : copy.goals.longTerm}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          {(['all', 'active', 'achieved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {st === 'all' ? 'All' : st === 'active' ? copy.goals.active : copy.goals.achieved}
            </button>
          ))}
        </div>
      </div>

      {/* Goals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredGoals.map((goal) => {
          const pct = calculateGoalProgress(goal);
          return (
            <div
              key={goal.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {goal.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {goal.horizon === 'short' ? copy.goals.shortTerm : copy.goals.longTerm} · {goal.category} · Due {goal.deadline}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void deleteGoal(goal.id)}
                  aria-label={`Delete goal '${goal.title}'`}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className={
                      pct >= 100
                        ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                        : 'text-slate-600 dark:text-slate-400'
                    }
                  >
                    {pct >= 100 ? copy.goals.achieved : copy.goals.active}
                  </span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct >= 100 ? 'bg-emerald-600' : 'bg-blue-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {goal.milestones.length > 0 ? (
                <ul className="space-y-2 pt-1">
                  {goal.milestones.map((m) => (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => void handleToggleMilestone(goal, m.id)}
                        className="flex items-center gap-2.5 text-left text-sm w-full"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span
                          className={
                            m.completed
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-700 dark:text-slate-200'
                          }
                        >
                          {m.title}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="pt-1">
                  <label className="text-xs text-slate-500 dark:text-slate-400 block mb-1">
                    Manual Progress
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={goal.progress}
                    onChange={(e) =>
                      void updateGoal({ ...goal, progress: Number(e.target.value) })
                    }
                    className="w-full accent-blue-600"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create Goal Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="goal-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {copy.goals.newGoal}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close goal dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGoal} className="space-y-3">
              <div>
                <label htmlFor="goal-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Goal Title
                </label>
                <input
                  id="goal-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="goal-horizon" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Horizon
                  </label>
                  <select
                    id="goal-horizon"
                    value={horizon}
                    onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="short">{copy.goals.shortTerm}</option>
                    <option value="long">{copy.goals.longTerm}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="goal-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <input
                    id="goal-cat"
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="goal-deadline" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Deadline
                  </label>
                  <input
                    id="goal-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Milestones
                  </span>
                  <button
                    type="button"
                    onClick={() => setMilestoneDrafts((prev) => [...prev, ''])}
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    + Add milestone
                  </button>
                </div>
                {milestoneDrafts.map((m, idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={m}
                    onChange={(e) =>
                      setMilestoneDrafts((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder={`Milestone ${idx + 1}`}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                ))}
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
