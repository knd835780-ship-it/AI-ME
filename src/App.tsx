import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  CheckSquare,
  FileText,
  Flame,
  LayoutDashboard,
  Menu,
  Moon,
  Sparkles,
  Sun,
  Target,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LifeOsProvider, useLifeOs } from './context/LifeOsContext';
import type { NavTabId } from './types/lifeOs';
import { AssistantView } from './views/AssistantView';
import { CalendarView } from './views/CalendarView';
import { DashboardView } from './views/DashboardView';
import { FinanceView } from './views/FinanceView';
import { GoalsView } from './views/GoalsView';
import { HabitsView } from './views/HabitsView';
import { NotesView } from './views/NotesView';
import { ProfileSettingsView } from './views/ProfileSettingsView';
import { TasksView } from './views/TasksView';

function WorkspaceShell() {
  const {
    state,
    activeTab,
    setActiveTab,
    copy,
    notifications,
    dismissNotification,
    updateProfile,
    isLocked,
    unlockApp,
  } = useLifeOs();

  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pinEntry, setPinEntry] = useState('');
  const [pinError, setPinError] = useState('');

  const navItems: { id: NavTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: copy.nav.dashboard, icon: LayoutDashboard },
    { id: 'tasks', label: copy.nav.tasks, icon: CheckSquare },
    { id: 'finance', label: copy.nav.finance, icon: Wallet },
    { id: 'calendar', label: copy.nav.calendar, icon: Calendar },
    { id: 'notes', label: copy.nav.notes, icon: FileText },
    { id: 'goals', label: copy.nav.goals, icon: Target },
    { id: 'habits', label: copy.nav.habits, icon: Flame },
    { id: 'assistant', label: copy.nav.assistant, icon: Sparkles },
    { id: 'profile', label: copy.nav.profile, icon: User },
  ];

  const activeNavLabel = navItems.find((item) => item.id === activeTab)?.label ?? copy.nav.dashboard;

  if (isLocked) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] flex items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-full max-w-sm p-6 space-y-4">
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Unlock MY LIFE OS
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter your session PIN to access your workspace.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!unlockApp(pinEntry)) {
                setPinError('Incorrect PIN.');
              }
            }}
            className="space-y-3"
          >
            <input
              type="password"
              value={pinEntry}
              onChange={(e) => {
                setPinEntry(e.target.value);
                setPinError('');
              }}
              aria-label="Enter session PIN"
              placeholder="PIN"
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100"
            />
            {pinError && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {pinError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
            >
              Unlock
            </button>
          </form>
        </div>
      </div>
    );
  }

  const isDarkActive =
    state.profile.theme === 'dark' ||
    (state.profile.theme === 'system' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'tasks':
        return <TasksView />;
      case 'finance':
        return <FinanceView />;
      case 'calendar':
        return <CalendarView />;
      case 'notes':
        return <NotesView />;
      case 'goals':
        return <GoalsView />;
      case 'habits':
        return <HabitsView />;
      case 'assistant':
        return <AssistantView />;
      case 'profile':
        return <ProfileSettingsView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-base font-bold tracking-normal text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 font-display"
          >
            {copy.appName}
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition-colors"
          >
            <img
              src={state.profile.avatarUrl}
              alt={state.profile.displayName}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover bg-slate-200 dark:bg-slate-800 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {state.profile.displayName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {state.profile.currency} · {state.profile.language.toUpperCase()}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-14 md:h-16 px-4 sm:px-6 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <span className="md:hidden text-sm font-bold tracking-normal text-slate-900 dark:text-slate-100 whitespace-nowrap font-display">
              {copy.appName}
            </span>
            <span className="hidden md:inline text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {copy.appName} <span aria-hidden="true">/</span>{' '}
              <span className="font-medium text-slate-900 dark:text-slate-100">
                {activeNavLabel}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <button
              type="button"
              onClick={() =>
                void updateProfile({ theme: isDarkActive ? 'light' : 'dark' }, 'settings')
              }
              aria-label={isDarkActive ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              {isDarkActive ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={`${copy.common.notifications} (${notifications.length})`}
              aria-expanded={notifOpen}
              className="relative p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
            >
              <Bell className="w-4 h-4" />
              {notifications.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-mono tabular-nums flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </button>

            {/* Notification Popover */}
            {notifOpen && (
              <div
                role="region"
                aria-label={copy.common.notifications}
                className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg p-4 space-y-3 z-40"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {copy.common.notifications}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3">
                    {copy.common.noNotifications}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                    {notifications.map((n) => (
                      <li key={n.id} className="py-2 flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab(n.targetView);
                            setNotifOpen(false);
                          }}
                          className="text-left min-w-0 flex-1"
                        >
                          <p
                            className={`text-xs font-medium ${
                              n.severity === 'alert'
                                ? 'text-red-600 dark:text-red-400'
                                : n.severity === 'warning'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {n.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {n.detail}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissNotification(n.id)}
                          aria-label={`Dismiss notification '${n.title}'`}
                          className="p-1 text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 pb-20 md:pb-8 max-w-7xl w-full mx-auto">
          {renderActiveView()}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 h-14 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 grid grid-cols-5 z-30"
      >
        {(
          [
            { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
            { id: 'tasks', label: 'Tasks', icon: CheckSquare },
            { id: 'finance', label: 'Finance', icon: Wallet },
            { id: 'calendar', label: 'Calendar', icon: Calendar },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setMobileMenuOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active
                  ? 'text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          aria-expanded={mobileMenuOpen}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
            ['notes', 'goals', 'habits', 'assistant', 'profile'].includes(activeTab)
              ? 'text-blue-600 dark:text-blue-400'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Menu className="w-4 h-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 bottom-14 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-4 grid grid-cols-2 gap-2 shadow-lg">
          {navItems
            .filter((i) => ['notes', 'goals', 'habits', 'assistant', 'profile'].includes(i.id))
            .map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2.5 p-3 rounded-lg border text-xs font-medium ${
                    activeTab === item.id
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LifeOsProvider>
        <WorkspaceShell />
      </LifeOsProvider>
    </ErrorBoundary>
  );
}
