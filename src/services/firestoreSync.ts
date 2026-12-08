import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  BudgetItem,
  CalendarEventItem,
  GoalItem,
  HabitItem,
  LifeOsState,
  NoteItem,
  TaskItem,
  TransactionItem,
  UserProfile,
} from '../types/lifeOs';

function clampString(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

export async function loadCloudWorkspace(uid: string): Promise<Partial<LifeOsState> | null> {
  const userPath = `users/${uid}`;
  let profileSnap;
  try {
    profileSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!profileSnap.exists()) {
    return null;
  }

  const readSubcollection = async <T>(sub: string): Promise<T[]> => {
    const path = `users/${uid}/${sub}`;
    try {
      const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(100));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as T);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  };

  const [tasks, transactions, budgets, events, notes, goals, habits] = await Promise.all([
    readSubcollection<TaskItem>('tasks'),
    readSubcollection<TransactionItem>('transactions'),
    readSubcollection<BudgetItem>('budgets'),
    readSubcollection<CalendarEventItem>('events'),
    readSubcollection<NoteItem>('notes'),
    readSubcollection<GoalItem>('goals'),
    readSubcollection<HabitItem>('habits'),
  ]);

  const rawProfile = profileSnap.data();
  const profile: UserProfile = {
    uid,
    displayName: String(rawProfile.displayName ?? 'User'),
    email: String(rawProfile.email ?? ''),
    bio: String(rawProfile.bio ?? ''),
    avatarUrl: String(rawProfile.avatarUrl ?? ''),
    theme: (rawProfile.theme as UserProfile['theme']) ?? 'light',
    language: (rawProfile.language as UserProfile['language']) ?? 'en',
    currency: (rawProfile.currency as UserProfile['currency']) ?? 'USD',
    timezone: String(rawProfile.timezone ?? 'UTC'),
    notificationsEnabled: Boolean(rawProfile.notificationsEnabled ?? true),
  };

  return { profile, tasks, transactions, budgets, events, notes, goals, habits };
}

export async function saveCloudProfile(
  uid: string,
  profile: UserProfile,
  mode: 'create' | 'profile' | 'settings'
): Promise<void> {
  const path = `users/${uid}`;
  try {
    if (mode === 'create') {
      await setDoc(doc(db, 'users', uid), {
        uid,
        displayName: clampString(profile.displayName || 'User', 100),
        email: clampString(profile.email || 'user@example.com', 200),
        bio: clampString(profile.bio, 400),
        avatarUrl: clampString(profile.avatarUrl, 500),
        theme: profile.theme,
        language: profile.language,
        currency: profile.currency,
        timezone: clampString(profile.timezone || 'UTC', 80),
        notificationsEnabled: Boolean(profile.notificationsEnabled),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (mode === 'profile') {
      await updateDoc(doc(db, 'users', uid), {
        displayName: clampString(profile.displayName || 'User', 100),
        bio: clampString(profile.bio, 400),
        avatarUrl: clampString(profile.avatarUrl, 500),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'users', uid), {
        theme: profile.theme,
        language: profile.language,
        currency: profile.currency,
        timezone: clampString(profile.timezone || 'UTC', 80),
        notificationsEnabled: Boolean(profile.notificationsEnabled),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, mode === 'create' ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function upsertCloudItem<T extends { id: string }>(
  uid: string,
  subcollection: 'tasks' | 'transactions' | 'budgets' | 'events' | 'notes' | 'goals' | 'habits',
  item: T,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${item.id}`;
  const ref = doc(db, 'users', uid, subcollection, item.id);
  try {
    if (isNew) {
      await setDoc(ref, {
        ...item,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ...rest } = item as Record<string, unknown>;
      delete rest.ownerId;
      delete rest.createdAt;
      await updateDoc(ref, {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCloudItem(
  uid: string,
  subcollection: 'tasks' | 'transactions' | 'budgets' | 'events' | 'notes' | 'goals' | 'habits',
  id: string
): Promise<void> {
  const path = `users/${uid}/${subcollection}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
