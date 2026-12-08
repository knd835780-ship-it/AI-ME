import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useLifeOs } from '../context/LifeOsContext';
import type {
  CalendarEventItem,
  EventCategory,
  EventRecurrence,
  EventReminder,
} from '../types/lifeOs';
import { addDays, getEventsForDate, getLocalDateStr } from '../utils/lifeOsLogic';

const EVENT_CATEGORIES: EventCategory[] = ['Work', 'Personal', 'Health', 'Finance'];

export function CalendarView() {
  const { state, copy, addEvent, updateEvent, deleteEvent } = useLifeOs();
  const today = getLocalDateStr();
  const [selectedDate, setSelectedDate] = useState(today);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEventItem | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');
  const [category, setCategory] = useState<EventCategory>('Work');
  const [recurrence, setRecurrence] = useState<EventRecurrence>('none');
  const [reminder, setReminder] = useState<EventReminder>('15m');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const [selY, selM, selD] = selectedDate.split('-').map(Number);
  const currentMonthDate = new Date(selY, selM - 1, 1);

  const monthDays = useMemo(() => {
    const firstWeekday = currentMonthDate.getDay();
    const gridStart = new Date(selY, selM - 1, 1 - firstWeekday);
    return Array.from({ length: 42 }, (_, idx) => {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + idx);
      return {
        dateStr: getLocalDateStr(d),
        dayNumber: d.getDate(),
        inCurrentMonth: d.getMonth() === selM - 1,
      };
    });
  }, [selY, selM]);

  const weekDays = useMemo(() => {
    const dt = new Date(selY, selM - 1, selD);
    const startOffset = -dt.getDay();
    return Array.from({ length: 7 }, (_, i) => addDays(selectedDate, startOffset + i));
  }, [selectedDate, selY, selM, selD]);

  const selectedDayEvents = useMemo(
    () => getEventsForDate(state.events, selectedDate),
    [state.events, selectedDate]
  );

  const selectedDayTasks = useMemo(
    () => state.tasks.filter((t) => t.dueDate === selectedDate),
    [state.tasks, selectedDate]
  );

  const shiftPeriod = (dir: -1 | 1) => {
    if (viewMode === 'day') {
      setSelectedDate(addDays(selectedDate, dir));
    } else if (viewMode === 'week') {
      setSelectedDate(addDays(selectedDate, dir * 7));
    } else {
      const next = new Date(selY, selM - 1 + dir, 1);
      setSelectedDate(getLocalDateStr(next));
    }
  };

  const openCreateModal = () => {
    setEditingEvent(null);
    setTitle('');
    setDate(selectedDate);
    setStartTime('09:00');
    setEndTime('10:00');
    setCategory('Work');
    setRecurrence('none');
    setReminder('15m');
    setLocation('');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (ev: CalendarEventItem) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime);
    setEndTime(ev.endTime);
    setCategory(ev.category);
    setRecurrence(ev.recurrence);
    setReminder(ev.reminder);
    setLocation(ev.location);
    setNotes(ev.notes);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Event title is required.');
      return;
    }
    if (editingEvent) {
      await updateEvent({
        ...editingEvent,
        title: title.trim(),
        date,
        startTime,
        endTime,
        category,
        recurrence,
        reminder,
        location: location.trim(),
        notes: notes.trim(),
      });
    } else {
      await addEvent({
        title: title.trim(),
        date,
        startTime,
        endTime,
        category,
        recurrence,
        reminder,
        location: location.trim(),
        notes: notes.trim(),
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {copy.calendar.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {copy.calendar.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setViewMode(mode)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                  viewMode === mode
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {mode === 'month'
                  ? copy.calendar.monthView
                  : mode === 'week'
                    ? copy.calendar.weekView
                    : copy.calendar.dayView}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            {copy.calendar.newEvent}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Calendar Grid */}
        <section className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {currentMonthDate.toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedDate(today)}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg"
              >
                {copy.calendar.today}
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(-1)}
                aria-label="Previous period"
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftPeriod(1)}
                aria-label="Next period"
                className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {viewMode === 'month' && (
            <div>
              <div className="grid grid-cols-7 text-center text-xs font-medium text-slate-500 dark:text-slate-400 pb-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthDays.map((cell) => {
                  const dayEvents = getEventsForDate(state.events, cell.dateStr);
                  const isSelected = cell.dateStr === selectedDate;
                  const isToday = cell.dateStr === today;
                  return (
                    <button
                      key={cell.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(cell.dateStr)}
                      aria-label={`Select date ${cell.dateStr}`}
                      className={`min-h-[76px] p-1.5 rounded-lg border text-left flex flex-col justify-between transition-colors ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/30'
                          : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          isToday
                            ? 'text-blue-600 dark:text-blue-400 font-bold'
                            : cell.inCurrentMonth
                              ? 'text-slate-800 dark:text-slate-200'
                              : 'text-slate-400 dark:text-slate-600'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>
                      <div className="space-y-0.5 w-full overflow-hidden">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <p
                            key={ev.id}
                            className="text-[11px] truncate px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                          >
                            {ev.title}
                          </p>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 px-1">
                            +{dayEvents.length - 2} more
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {viewMode === 'week' && (
            <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
              {weekDays.map((dayStr) => {
                const dayEvents = getEventsForDate(state.events, dayStr);
                const isSelected = dayStr === selectedDate;
                return (
                  <button
                    key={dayStr}
                    type="button"
                    onClick={() => setSelectedDate(dayStr)}
                    className={`p-3 rounded-lg border text-left space-y-2 min-h-[180px] flex flex-col ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="text-xs font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
                      {dayStr.slice(5)}
                    </span>
                    <div className="space-y-1.5 w-full">
                      {dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="p-1.5 rounded bg-slate-100 dark:bg-slate-800 text-xs"
                        >
                          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {ev.title}
                          </p>
                          <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {ev.startTime}
                          </p>
                        </div>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {viewMode === 'day' && (
            <div className="space-y-3">
              <p className="text-sm font-mono tabular-nums text-slate-600 dark:text-slate-300">
                Schedule for {selectedDate}
              </p>
              {selectedDayEvents.length === 0 ? (
                <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                  No events scheduled on {selectedDate}.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {selectedDayEvents.map((ev) => (
                    <div key={ev.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {ev.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {ev.startTime}–{ev.endTime} · {ev.category} · Recurrence: {ev.recurrence}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        aria-label={`Edit event '${ev.title}'`}
                        className="p-1.5 text-slate-400 hover:text-slate-700"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Selected Day Agenda Sidebar */}
        <aside className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {copy.calendar.upcomingTitle}
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {selectedDate}
            </span>
          </div>

          <div className="space-y-3">
            {selectedDayEvents.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
                No events on this day.
              </p>
            ) : (
              selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="p-3 border border-slate-200 dark:border-slate-800 rounded-lg space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {ev.title}
                    </p>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(ev)}
                        aria-label={`Edit event '${ev.title}'`}
                        className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteEvent(ev.id)}
                        aria-label={`Delete event '${ev.title}'`}
                        className="p-1 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="w-3.5 h-3.5" />
                    {ev.startTime}–{ev.endTime} · {ev.category}
                    {ev.recurrence !== 'none' ? ` · ${ev.recurrence}` : ''}
                  </p>
                  {ev.location && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      {ev.location}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          {selectedDayTasks.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tasks Due {selectedDate}
              </h3>
              <ul className="space-y-1.5">
                {selectedDayTasks.map((t) => (
                  <li key={t.id} className="text-xs text-slate-600 dark:text-slate-400">
                    {t.title} · {t.status}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Create / Edit Event Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-modal-title"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="event-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingEvent ? 'Edit Event' : copy.calendar.newEvent}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close event dialog"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label htmlFor="ev-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  id="ev-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="ev-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Date
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="ev-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Start
                  </label>
                  <input
                    id="ev-start"
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="ev-end" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    End
                  </label>
                  <input
                    id="ev-end"
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label htmlFor="ev-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    id="ev-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as EventCategory)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-rec" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Recurrence
                  </label>
                  <select
                    id="ev-rec"
                    value={recurrence}
                    onChange={(e) => setRecurrence(e.target.value as EventRecurrence)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">None</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-rem" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Reminder
                  </label>
                  <select
                    id="ev-rem"
                    value={reminder}
                    onChange={(e) => setReminder(e.target.value as EventReminder)}
                    className="w-full px-2 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    <option value="none">None</option>
                    <option value="15m">15m</option>
                    <option value="1h">1h</option>
                    <option value="1d">1d</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ev-loc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Location
                </label>
                <input
                  id="ev-loc"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
                />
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
