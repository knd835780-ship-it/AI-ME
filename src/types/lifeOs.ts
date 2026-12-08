export type ThemeMode = 'light' | 'dark' | 'system';
export type LanguageCode = 'en' | 'vi';
export type CurrencyCode = 'USD' | 'VND' | 'EUR' | 'GBP';

export type TaskCategory = 'Work' | 'Personal' | 'Health' | 'Finance' | 'Learning';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TaskStatus = 'todo' | 'in_progress' | 'completed';
export type EffectiveTaskStatus = TaskStatus | 'overdue';

export interface TaskItem {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  reminderTime: string; // HH:mm or ''
  createdAt?: string;
  updatedAt?: string;
}

export type TransactionType = 'income' | 'expense';

export interface TransactionItem {
  id: string;
  ownerId: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BudgetItem {
  id: string;
  ownerId: string;
  category: string;
  monthlyLimit: number;
  monthKey: string; // YYYY-MM
  createdAt?: string;
  updatedAt?: string;
}

export type EventCategory = 'Work' | 'Personal' | 'Health' | 'Finance';
export type EventRecurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type EventReminder = 'none' | '15m' | '1h' | '1d';

export interface CalendarEventItem {
  id: string;
  ownerId: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: EventCategory;
  recurrence: EventRecurrence;
  reminder: EventReminder;
  location: string;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NoteAttachment {
  id: string;
  name: string;
  mimeType: string;
  sizeLabel: string;
  dataUrl?: string;
}

export interface NoteItem {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  folder: string;
  pinned: boolean;
  attachments: NoteAttachment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface MilestoneItem {
  id: string;
  title: string;
  completed: boolean;
}

export type GoalHorizon = 'short' | 'long';
export type GoalStatus = 'active' | 'achieved';

export interface GoalItem {
  id: string;
  ownerId: string;
  title: string;
  horizon: GoalHorizon;
  category: string;
  deadline: string; // YYYY-MM-DD
  progress: number; // 0 - 100
  status: GoalStatus;
  milestones: MilestoneItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface HabitItem {
  id: string;
  ownerId: string;
  title: string;
  category: string;
  targetPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD[]
  reminderTime: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  bio: string;
  avatarUrl: string;
  theme: ThemeMode;
  language: LanguageCode;
  currency: CurrencyCode;
  timezone: string;
  notificationsEnabled: boolean;
  appLockEnabled?: boolean;
  appLockPin?: string;
}

export interface LifeOsNotification {
  id: string;
  kind: 'task' | 'event' | 'habit' | 'budget';
  severity: 'info' | 'warning' | 'alert';
  title: string;
  detail: string;
  targetView: NavTabId;
}

export type NavTabId =
  | 'dashboard'
  | 'tasks'
  | 'finance'
  | 'calendar'
  | 'notes'
  | 'goals'
  | 'habits'
  | 'assistant'
  | 'profile';

export interface LifeOsState {
  profile: UserProfile;
  tasks: TaskItem[];
  transactions: TransactionItem[];
  budgets: BudgetItem[];
  events: CalendarEventItem[];
  notes: NoteItem[];
  goals: GoalItem[];
  habits: HabitItem[];
}
