import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Columns3,
  Edit3,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type {
  EffectiveTaskStatus,
  TaskCategory,
  TaskItem,
  TaskPriority,
  TaskStatus,
} from '../types/lifeOs';
import {
  computeEffectiveTaskStatus,
  filterTasks,
  getLocalDateStr,
} from '../utils/lifeOsLogic';

const CATEGORIES: TaskCategory[] = ['Work', 'Personal', 'Health', 'Finance', 'Learning'];
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high', 'urgent'];

export function TasksView() {
  const { state, copy, addTask, updateTask, setTaskStatus, deleteTask } = useLifeOs();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('list');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | 'All'>('All');
  const [statusFilter, setStatusFilter] = useState<EffectiveTaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Work');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [dueDate, setDueDate] = useState(getLocalDateStr());
  const [reminderTime, setReminderTime] = useState('');
  const [formError, setFormError] = useState('');

  const today = getLocalDateStr();

  const filteredTasks = useMemo(
    () =>
      filterTasks(
        state.tasks,
        {
          search,
          category: categoryFilter,
          status: statusFilter,
          priority: priorityFilter,
        },
        today
      ),
    [state.tasks, search, categoryFilter, statusFilter, priorityFilter, today]
  );

  const openCreateModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCategory('Work');
    setPriority('medium');
    setStatus('todo');
    setDueDate(today);
    setReminderTime('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (task: TaskItem) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description);
    setCategory(task.category);
    setPriority(task.priority);
    setStatus(task.status);
    setDueDate(task.dueDate);
    setReminderTime(task.reminderTime);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Task title is required.');
      return;
    }
    if (editingTask) {
      await updateTask({
        ...editingTask,
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status,
        dueDate,
        reminderTime,
      });
    } else {
      await addTask({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status,
        dueDate,
        reminderTime,
      });
    }
    setModalOpen(false);
  };

  const kanbanColumns: { key: EffectiveTaskStatus; label: string; targetStatus?: TaskStatus }[] = [
    { key: 'todo', label: copy.tasks.todo, targetStatus: 'todo' },
    { key: 'in_progress', label: copy.tasks.inProgress, targetStatus: 'in_progress' },
    { key: 'completed', label: copy.tasks.completed, targetStatus: 'completed' },
    { key: 'overdue', label: copy.tasks.overdue },
  ];

  const completedCount = state.tasks.filter((t) => t.status === 'completed').length;
  const progressPct =
    state.tasks.length > 0 ? Math.round((completedCount / state.tasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.tasks.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.tasks.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {copy.tasks.listView}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              {copy.tasks.kanbanView}
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {copy.tasks.newTask}
          </button>
        </div>
      </header>

      {/* Progress & Filter Toolbar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span>
            Overall completion:{' '}
            <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {completedCount}/{state.tasks.length} ({progressPct}%)
            </strong>
          </span>
          <div className="w-full sm:w-64 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-600 rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={copy.tasks.searchPlaceholder}
              aria-label={copy.tasks.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as TaskCategory | 'All')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">{copy.tasks.allCategories}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as EffectiveTaskStatus | 'all')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">{copy.tasks.allStatuses}</option>
            <option value="todo">{copy.tasks.todo}</option>
            <option value="in_progress">{copy.tasks.inProgress}</option>
            <option value="completed">{copy.tasks.completed}</option>
            <option value="overdue">{copy.tasks.overdue}</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as TaskPriority | 'all')}
            className="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                Priority: {p}
              </option>
            ))}
          </select>
        </div>
      </section>

      {/* Task Content */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {copy.tasks.emptyTitle}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {copy.tasks.emptyDesc}
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            {copy.tasks.newTask}
          </button>
        </div>
      ) : viewMode === 'list' ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
          {filteredTasks.map((task) => {
            const eff = computeEffectiveTaskStatus(task, today);
            return (
              <div
                key={task.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      void setTaskStatus(
                        task.id,
                        task.status === 'completed' ? 'todo' : 'completed'
                      )
                    }
                    aria-label={`Toggle completion for '${task.title}'`}
                    className="mt-0.5 text-slate-400 hover:text-blue-600 shrink-0"
                  >
                    {task.status === 'completed' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium ${
                        task.status === 'completed'
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {task.description}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {task.category} · Priority: {task.priority} · Due: {task.dueDate || 'None'}
                      {task.reminderTime ? ` · Reminder ${task.reminderTime}` : ''}
                      {' · '}
                      <span
                        className={
                          eff === 'overdue'
                            ? 'text-red-600 dark:text-red-400 font-medium'
                            : eff === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : eff === 'in_progress'
                                ? 'text-blue-600 dark:text-blue-400'
                                : ''
                        }
                      >
                        {eff === 'in_progress'
                          ? copy.tasks.inProgress
                          : eff === 'completed'
                            ? copy.tasks.completed
                            : eff === 'overdue'
                              ? copy.tasks.overdue
                              : copy.tasks.todo}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Change status for '${task.title}'`}
                    value={task.status}
                    onChange={(e) => void setTaskStatus(task.id, e.target.value as TaskStatus)}
                    className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-700 dark:text-slate-200"
                  >
                    <option value="todo">{copy.tasks.todo}</option>
                    <option value="in_progress">{copy.tasks.inProgress}</option>
                    <option value="completed">{copy.tasks.completed}</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => openEditModal(task)}
                    aria-label={`Edit task '${task.title}'`}
                    className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteTask(task.id)}
                    aria-label={`Delete task '${task.title}'`}
                    className="p-2 text-slate-500 hover:text-red-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {kanbanColumns.map((col) => {
            const items = filteredTasks.filter(
              (t) => computeEffectiveTaskStatus(t, today) === col.key
            );
            return (
              <div
                key={col.key}
                className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {col.label}
                  </h2>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {items.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {items.map((task) => (
                    <div
                      key={task.id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {task.title}
                        </p>
                        <button
                          type="button"
                          onClick={() => openEditModal(task)}
                          aria-label={`Edit task '${task.title}'`}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                        {task.category} · {task.priority} · {task.dueDate}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <select
                          aria-label={`Move '${task.title}' to column`}
                          value={task.status}
                          onChange={(e) =>
                            void setTaskStatus(task.id, e.target.value as TaskStatus)
                          }
                          className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-slate-700 dark:text-slate-200"
                        >
                          <option value="todo">{copy.tasks.todo}</option>
                          <option value="in_progress">{copy.tasks.inProgress}</option>
                          <option value="completed">{copy.tasks.completed}</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => void deleteTask(task.id)}
                          aria-label={`Delete task '${task.title}'`}
                          className="text-xs text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                  {items.length === 0 && (
                    <p className="text-xs text-slate-400 dark:text-slate-500 px-1 py-4 text-center">
                      Empty
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="task-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingTask ? 'Edit Task' : copy.tasks.newTask}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close task dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  id="task-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Prepare Q1 Roadmap"
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="task-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <textarea
                  id="task-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="task-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    id="task-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TaskCategory)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="task-due" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Due Date
                  </label>
                  <input
                    id="task-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label htmlFor="task-reminder" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Reminder Time
                  </label>
                  <input
                    id="task-reminder"
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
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
