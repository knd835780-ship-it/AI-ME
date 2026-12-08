import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { createSeedState } from '../data/seedData';
import { auth, googleProvider } from '../lib/firebase';
import {
  deleteCloudItem,
  loadCloudWorkspace,
  saveCloudProfile,
  upsertCloudItem,
} from '../services/firestoreSync';
import type {
  BudgetItem,
  CalendarEventItem,
  CurrencyCode,
  GoalItem,
  HabitItem,
  LanguageCode,
  LifeOsNotification,
  LifeOsState,
  NavTabId,
  NoteItem,
  TaskItem,
  TaskStatus,
  ThemeMode,
  TransactionItem,
  UserProfile,
} from '../types/lifeOs';
import { getCopy } from '../utils/i18n';
import {
  calculateGoalProgress,
  generateNotifications,
  getLocalDateStr,
} from '../utils/lifeOsLogic';

const STORAGE_KEY = 'my_life_os_workspace_v1';

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

interface LifeOsContextValue {
  state: LifeOsState;
  activeTab: NavTabId;
  setActiveTab: (tab: NavTabId) => void;
  authUser: User | null;
  authReady: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  syncError: string | null;
  signInGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  notifications: LifeOsNotification[];
  dismissedNotifIds: string[];
  dismissNotification: (id: string) => void;
  copy: ReturnType<typeof getCopy>;
  // Actions
  updateProfile: (patch: Partial<UserProfile>, kind?: 'profile' | 'settings') => Promise<void>;
  addTask: (task: Omit<TaskItem, 'id' | 'ownerId'>) => Promise<void>;
  updateTask: (task: TaskItem) => Promise<void>;
  setTaskStatus: (id: string, status: TaskStatus) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addTransaction: (tx: Omit<TransactionItem, 'id' | 'ownerId'>) => Promise<void>;
  updateTransaction: (tx: TransactionItem) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  saveBudget: (budget: Omit<BudgetItem, 'id' | 'ownerId'>, existingId?: string) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addEvent: (event: Omit<CalendarEventItem, 'id' | 'ownerId'>) => Promise<void>;
  updateEvent: (event: CalendarEventItem) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  addNote: (note: Omit<NoteItem, 'id' | 'ownerId'>) => Promise<NoteItem>;
  updateNote: (note: NoteItem) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  addGoal: (goal: Omit<GoalItem, 'id' | 'ownerId'>) => Promise<void>;
  updateGoal: (goal: GoalItem) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;
  addHabit: (habit: Omit<HabitItem, 'id' | 'ownerId'>) => Promise<void>;
  updateHabit: (habit: HabitItem) => Promise<void>;
  toggleHabitDate: (habitId: string, dateStr: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  importBackup: (jsonText: string) => boolean;
  resetDemoWorkspace: () => void;
  // Quick modal triggers from top bar / dashboard
  isLocked: boolean;
  unlockApp: (pin: string) => boolean;
}

const LifeOsContext = createContext<LifeOsContextValue | null>(null);

function loadInitialState(): LifeOsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LifeOsState;
      if (parsed && parsed.profile && Array.isArray(parsed.tasks)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to deterministic seed
  }
  return createSeedState();
}

export function LifeOsProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<LifeOsState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<NavTabId>('dashboard');
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [dismissedNotifIds, setDismissedNotifIds] = useState<string[]>([]);
  const [isLocked, setIsLocked] = useState<boolean>(Boolean(state.profile.appLockEnabled));

  // Persist local state smoothly
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  // Apply light/dark theme class to <html>
  useEffect(() => {
    const applyTheme = (mode: ThemeMode) => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const useDark = mode === 'dark' || (mode === 'system' && prefersDark);
      document.documentElement.classList.toggle('dark', useDark);
    };

    applyTheme(state.profile.theme);

    if (state.profile.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      const listener = () => applyTheme('system');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }
  }, [state.profile.theme]);

  // Firebase Auth listener & Cloud Sync bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setSyncStatus('local');
        setSyncError(null);
        return;
      }

      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const cloud = await loadCloudWorkspace(user.uid);
        if (cloud && cloud.profile) {
          setState((prev) => ({
            profile: {
              ...prev.profile,
              ...cloud.profile!,
              appLockEnabled: prev.profile.appLockEnabled,
              appLockPin: prev.profile.appLockPin,
            },
            tasks: cloud.tasks ?? [],
            transactions: cloud.transactions ?? [],
            budgets: cloud.budgets ?? [],
            events: cloud.events ?? [],
            notes: cloud.notes ?? [],
            goals: cloud.goals ?? [],
            habits: cloud.habits ?? [],
          }));
          setSyncStatus('synced');
        } else {
          // Initialize cloud profile and push current workspace items cleanly
          const seedProfile: UserProfile = {
            ...state.profile,
            uid: user.uid,
            displayName: user.displayName || state.profile.displayName,
            email: user.email || state.profile.email,
            avatarUrl: user.photoURL || state.profile.avatarUrl,
          };
          await saveCloudProfile(user.uid, seedProfile, 'create');
          await Promise.all([
            ...state.tasks.map((t) => upsertCloudItem(user.uid, 'tasks', { ...t, ownerId: user.uid }, true)),
            ...state.transactions.map((tx) => upsertCloudItem(user.uid, 'transactions', { ...tx, ownerId: user.uid }, true)),
            ...state.budgets.map((b) => upsertCloudItem(user.uid, 'budgets', { ...b, ownerId: user.uid }, true)),
            ...state.events.map((ev) => upsertCloudItem(user.uid, 'events', { ...ev, ownerId: user.uid }, true)),
            ...state.notes.map((n) => upsertCloudItem(user.uid, 'notes', { ...n, ownerId: user.uid }, true)),
            ...state.goals.map((g) => upsertCloudItem(user.uid, 'goals', { ...g, ownerId: user.uid }, true)),
            ...state.habits.map((h) => upsertCloudItem(user.uid, 'habits', { ...h, ownerId: user.uid }, true)),
          ]);
          setState((prev) => ({ ...prev, profile: seedProfile }));
          setSyncStatus('synced');
        }
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Cloud sync failed');
      }
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signInGoogle = async () => {
    setSyncError(null);
    await signInWithPopup(auth, googleProvider);
  };

  const signOutGoogle = async () => {
    await signOut(auth);
    setSyncStatus('local');
  };

  const ownerId = authUser?.uid || state.profile.uid || 'local-workspace';

  const runCloud = async (fn: (uid: string) => Promise<void>) => {
    if (!authUser) return;
    setSyncStatus('syncing');
    try {
      await fn(authUser.uid);
      setSyncStatus('synced');
      setSyncError(null);
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Cloud update failed');
    }
  };

  const updateProfile = async (
    patch: Partial<UserProfile>,
    kind: 'profile' | 'settings' = 'settings'
  ) => {
    const nextProfile = { ...state.profile, ...patch };
    setState((prev) => ({ ...prev, profile: nextProfile }));
    await runCloud((uid) => saveCloudProfile(uid, nextProfile, kind));
  };

  const addTask = async (taskInput: Omit<TaskItem, 'id' | 'ownerId'>) => {
    const item: TaskItem = { ...taskInput, id: createId('task'), ownerId };
    setState((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }));
    await runCloud((uid) => upsertCloudItem(uid, 'tasks', item, true));
  };

  const updateTask = async (task: TaskItem) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === task.id ? task : t)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'tasks', task, false));
  };

  const setTaskStatus = async (id: string, status: TaskStatus) => {
    const target = state.tasks.find((t) => t.id === id);
    if (!target) return;
    await updateTask({ ...target, status });
  };

  const deleteTask = async (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'tasks', id));
  };

  const addTransaction = async (txInput: Omit<TransactionItem, 'id' | 'ownerId'>) => {
    const item: TransactionItem = { ...txInput, id: createId('tx'), ownerId };
    setState((prev) => ({ ...prev, transactions: [item, ...prev.transactions] }));
    await runCloud((uid) => upsertCloudItem(uid, 'transactions', item, true));
  };

  const updateTransaction = async (tx: TransactionItem) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.map((item) => (item.id === tx.id ? tx : item)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'transactions', tx, false));
  };

  const deleteTransaction = async (id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
    await runCloud((uid) => deleteCloudItem(uid, 'transactions', id));
  };

  const saveBudget = async (
    budgetInput: Omit<BudgetItem, 'id' | 'ownerId'>,
    existingId?: string
  ) => {
    const existing =
      (existingId && state.budgets.find((b) => b.id === existingId)) ||
      state.budgets.find(
        (b) => b.category === budgetInput.category && b.monthKey === budgetInput.monthKey
      );

    if (existing) {
      const updated: BudgetItem = { ...existing, ...budgetInput };
      setState((prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) => (b.id === updated.id ? updated : b)),
      }));
      await runCloud((uid) => upsertCloudItem(uid, 'budgets', updated, false));
    } else {
      const created: BudgetItem = { ...budgetInput, id: createId('budget'), ownerId };
      setState((prev) => ({ ...prev, budgets: [...prev.budgets, created] }));
      await runCloud((uid) => upsertCloudItem(uid, 'budgets', created, true));
    }
  };

  const deleteBudget = async (id: string) => {
    setState((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'budgets', id));
  };

  const addEvent = async (evInput: Omit<CalendarEventItem, 'id' | 'ownerId'>) => {
    const item: CalendarEventItem = { ...evInput, id: createId('ev'), ownerId };
    setState((prev) => ({ ...prev, events: [...prev.events, item] }));
    await runCloud((uid) => upsertCloudItem(uid, 'events', item, true));
  };

  const updateEvent = async (ev: CalendarEventItem) => {
    setState((prev) => ({
      ...prev,
      events: prev.events.map((item) => (item.id === ev.id ? ev : item)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'events', ev, false));
  };

  const deleteEvent = async (id: string) => {
    setState((prev) => ({ ...prev, events: prev.events.filter((e) => e.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'events', id));
  };

  const addNote = async (noteInput: Omit<NoteItem, 'id' | 'ownerId'>): Promise<NoteItem> => {
    const item: NoteItem = { ...noteInput, id: createId('note'), ownerId };
    setState((prev) => ({ ...prev, notes: [item, ...prev.notes] }));
    await runCloud((uid) => upsertCloudItem(uid, 'notes', item, true));
    return item;
  };

  const updateNote = async (note: NoteItem) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.map((n) => (n.id === note.id ? note : n)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'notes', note, false));
  };

  const deleteNote = async (id: string) => {
    setState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'notes', id));
  };

  const addGoal = async (goalInput: Omit<GoalItem, 'id' | 'ownerId'>) => {
    const progress = calculateGoalProgress(goalInput);
    const status = progress >= 100 ? 'achieved' : goalInput.status;
    const item: GoalItem = { ...goalInput, progress, status, id: createId('goal'), ownerId };
    setState((prev) => ({ ...prev, goals: [item, ...prev.goals] }));
    await runCloud((uid) => upsertCloudItem(uid, 'goals', item, true));
  };

  const updateGoal = async (goal: GoalItem) => {
    const progress = calculateGoalProgress(goal);
    const status: GoalItem['status'] = progress >= 100 ? 'achieved' : 'active';
    const next: GoalItem = { ...goal, progress, status };
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === next.id ? next : g)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'goals', next, false));
  };

  const deleteGoal = async (id: string) => {
    setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'goals', id));
  };

  const addHabit = async (habitInput: Omit<HabitItem, 'id' | 'ownerId'>) => {
    const item: HabitItem = { ...habitInput, id: createId('habit'), ownerId };
    setState((prev) => ({ ...prev, habits: [...prev.habits, item] }));
    await runCloud((uid) => upsertCloudItem(uid, 'habits', item, true));
  };

  const updateHabit = async (habit: HabitItem) => {
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === habit.id ? habit : h)),
    }));
    await runCloud((uid) => upsertCloudItem(uid, 'habits', habit, false));
  };

  const toggleHabitDate = async (habitId: string, dateStr: string) => {
    const target = state.habits.find((h) => h.id === habitId);
    if (!target) return;
    const exists = target.completedDates.includes(dateStr);
    const completedDates = exists
      ? target.completedDates.filter((d) => d !== dateStr)
      : [...target.completedDates, dateStr].sort();
    await updateHabit({ ...target, completedDates });
  };

  const deleteHabit = async (id: string) => {
    setState((prev) => ({ ...prev, habits: prev.habits.filter((h) => h.id !== id) }));
    await runCloud((uid) => deleteCloudItem(uid, 'habits', id));
  };

  const importBackup = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as LifeOsState;
      if (!parsed || !parsed.profile || !Array.isArray(parsed.tasks)) return false;
      setState(parsed);
      return true;
    } catch {
      return false;
    }
  };

  const resetDemoWorkspace = () => {
    const seed = createSeedState(ownerId);
    setState(seed);
    setDismissedNotifIds([]);
  };

  const notifications = useMemo(() => {
    if (!state.profile.notificationsEnabled) return [];
    return generateNotifications(state, getLocalDateStr()).filter(
      (n) => !dismissedNotifIds.includes(n.id)
    );
  }, [state, dismissedNotifIds]);

  const dismissNotification = (id: string) => {
    setDismissedNotifIds((prev) => [...prev, id]);
  };

  const unlockApp = (pin: string) => {
    if (pin === (state.profile.appLockPin || '1234')) {
      setIsLocked(false);
      return true;
    }
    return false;
  };

  const copy = useMemo(() => getCopy(state.profile.language), [state.profile.language]);

  return (
    <LifeOsContext.Provider
      value={{
        state,
        activeTab,
        setActiveTab,
        authUser,
        authReady,
        syncStatus,
        syncError,
        signInGoogle,
        signOutGoogle,
        notifications,
        dismissedNotifIds,
        dismissNotification,
        copy,
        updateProfile,
        addTask,
        updateTask,
        setTaskStatus,
        deleteTask,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        saveBudget,
        deleteBudget,
        addEvent,
        updateEvent,
        deleteEvent,
        addNote,
        updateNote,
        deleteNote,
        addGoal,
        updateGoal,
        deleteGoal,
        addHabit,
        updateHabit,
        toggleHabitDate,
        deleteHabit,
        importBackup,
        resetDemoWorkspace,
        isLocked,
        unlockApp,
      }}
    >
      {children}
    </LifeOsContext.Provider>
  );
}

export function useLifeOs() {
  const ctx = useContext(LifeOsContext);
  if (!ctx) throw new Error('useLifeOs must be used inside LifeOsProvider');
  return ctx;
}
