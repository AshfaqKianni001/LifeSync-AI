import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { createDemoState, createEmptyState } from '../lib/demoSeed';
import { cacheNonSensitiveData } from '../lib/offlineCache';
import type {
  AgentRun,
  AppRoute,
  Assignment,
  Budget,
  CalendarEvent,
  Course,
  FamilyItem,
  FamilyWorkspace,
  FinancialGoal,
  HabitItem,
  IslamicLog,
  LifeSyncState,
  NotificationItem,
  OrchestrationResult,
  PipelineEvent,
  ProposedAiAction,
  TaskItem,
  Transaction,
  UserProfile,
  VaultDocument,
  Wallet,
  WellnessLog,
} from '../types/lifesync';

const DEMO_STORAGE_KEY = 'lifesync_demo_state_v1';

interface LifeSyncContextValue {
  route: AppRoute;
  setRoute: (route: AppRoute) => void;
  authReady: boolean;
  firebaseUser: User | null;
  isDemoMode: boolean;
  loadingData: boolean;
  state: LifeSyncState;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  exitToLanding: () => Promise<void>;
  resetDemoMode: () => void;
  completeOnboarding: (updates: Partial<UserProfile>) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  saveProfileAvatar: (dataUrl: string | null) => Promise<void>;
  addTransaction: (tx: Omit<Transaction, 'id' | 'ownerId'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addBudget: (b: Omit<Budget, 'id' | 'ownerId'>) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  addGoal: (g: Omit<FinancialGoal, 'id' | 'ownerId'>) => Promise<void>;
  updateGoalProgress: (id: string, currentAmount: number) => Promise<void>;
  addCourse: (c: Omit<Course, 'id' | 'ownerId'>) => Promise<void>;
  updateCourse: (id: string, updates: Partial<Course>) => Promise<void>;
  addAssignment: (a: Omit<Assignment, 'id' | 'ownerId'>) => Promise<void>;
  updateAssignmentStatus: (id: string, status: Assignment['status']) => Promise<void>;
  addTask: (t: Omit<TaskItem, 'id' | 'ownerId'>) => Promise<void>;
  updateTaskStatus: (id: string, status: TaskItem['status']) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  addHabit: (h: Omit<HabitItem, 'id' | 'ownerId'>) => Promise<void>;
  toggleHabitToday: (id: string) => Promise<void>;
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id' | 'ownerId'>) => Promise<void>;
  toggleCalendarEvent: (id: string) => Promise<void>;
  addWellnessLog: (log: Omit<WellnessLog, 'id' | 'ownerId'>) => Promise<void>;
  saveIslamicLog: (log: Omit<IslamicLog, 'id' | 'ownerId'>) => Promise<void>;
  addDocument: (d: Omit<VaultDocument, 'id' | 'ownerId'>) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  createFamilyWorkspace: (name: string, monthlySharedBudget: number) => Promise<void>;
  addFamilyItem: (item: Omit<FamilyItem, 'id' | 'authorId'>) => Promise<void>;
  toggleFamilyItem: (id: string) => Promise<void>;
  runAiOrchestrator: (message: string, language?: 'en' | 'ur', agentFocus?: string) => Promise<OrchestrationResult>;
  applyProposedAction: (action: ProposedAiAction) => Promise<void>;
  ingestPipelineEvent: (eventType: string, domain: string, summary: string) => Promise<void>;
  exportAllDataJson: () => string;
  deleteAllUserData: () => Promise<void>;
}

const LifeSyncContext = createContext<LifeSyncContextValue | null>(null);

function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

export const LifeSyncProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('landing');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [state, setState] = useState<LifeSyncState>(() => createDemoState());
  const inFlightLoadRef = useRef<{ uid: string; promise: Promise<void> } | null>(null);

  // Sync HTML .dark class with active theme
  const theme = state.profile.theme;
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Cache non-sensitive schedule/prayer data in IndexedDB for offline readiness
  useEffect(() => {
    void cacheNonSensitiveData('lifesync_public_schedule', {
      city: state.profile.city,
      prayerMethod: state.profile.prayerMethod,
      calendarEvents: state.calendarEvents.map((e) => ({ title: e.title, date: e.date, time: e.time, domain: e.domain })),
      updatedAt: new Date().toISOString(),
    });
  }, [state.profile.city, state.profile.prayerMethod, state.calendarEvents]);

  // Persist demo sandbox state in localStorage when in Demo Mode
  useEffect(() => {
    if (isDemoMode) {
      try {
        localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota issues
      }
    }
  }, [isDemoMode, state]);

  const loadFirestoreState = useCallback(async (user: User) => {
    const uid = user.uid;
    if (inFlightLoadRef.current && inFlightLoadRef.current.uid === uid) {
      return inFlightLoadRef.current.promise;
    }

    const runLoad = async () => {
      setLoadingData(true);
      try {
        const profileRef = doc(db, 'users', uid);
        let profileSnap;
        try {
          profileSnap = await getDoc(profileRef);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }

        let profile: UserProfile;
        if (!profileSnap.exists()) {
          const safeName = (user.displayName || 'LifeSync User').trim().slice(0, 120) || 'LifeSync User';
          const safeEmail = (user.email || '').trim().slice(0, 200);
          const empty = createEmptyState(uid, safeName, safeEmail);
          profile = { ...empty.profile, email: safeEmail };
          try {
            await setDoc(profileRef, {
              uid: profile.uid,
              displayName: profile.displayName,
              email: profile.email,
              currency: profile.currency,
              theme: profile.theme,
              islamicModuleEnabled: profile.islamicModuleEnabled,
              wellnessModuleEnabled: profile.wellnessModuleEnabled,
              aiConsent: profile.aiConsent,
              onboarded: profile.onboarded,
              city: profile.city,
              prayerMethod: profile.prayerMethod,
              university: profile.university,
              semester: profile.semester,
              gamificationXp: profile.gamificationXp,
              dashboardWidgets: profile.dashboardWidgets || ['briefing', 'finance', 'schedule', 'academics', 'habits', 'prayer', 'predictions'],
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
          }
        } else {
          const d = profileSnap.data();
          const savedWidgets = Array.isArray(d.dashboardWidgets)
            ? d.dashboardWidgets.filter((w): w is string => typeof w === 'string')
            : null;
          profile = {
            uid,
            displayName: String(d.displayName || user.displayName || 'User'),
            email: String(d.email ?? user.email ?? ''),
            currency: (d.currency as UserProfile['currency']) || 'PKR',
            theme: (d.theme as 'light' | 'dark') || 'dark',
            islamicModuleEnabled: d.islamicModuleEnabled ?? true,
            wellnessModuleEnabled: d.wellnessModuleEnabled ?? true,
            aiConsent: Boolean(d.aiConsent),
            onboarded: Boolean(d.onboarded),
            city: String(d.city ?? 'Islamabad'),
            prayerMethod: String(d.prayerMethod ?? 'Karachi'),
            university: String(d.university || ''),
            semester: String(d.semester || ''),
            gamificationXp: Number(d.gamificationXp || 0),
            dashboardWidgets:
              savedWidgets && savedWidgets.length > 0
                ? savedWidgets
                : ['briefing', 'finance', 'schedule', 'academics', 'habits', 'prayer', 'predictions'],
          };
        }

        // Load optional user-uploaded avatar stored separately to keep users/{uid} compact
        try {
          const avatarSnap = await getDoc(doc(db, `users/${uid}/profileMedia/avatar`));
          if (avatarSnap.exists()) {
            const avatarData = avatarSnap.data();
            if (typeof avatarData.dataUrl === 'string' && avatarData.dataUrl.startsWith('data:image/')) {
              profile.avatarUrl = avatarData.dataUrl;
            }
          }
        } catch {
          // Non-blocking optional avatar load
        }

      const fetchSub = async <T,>(subName: string, mapper: (id: string, data: Record<string, unknown>) => T): Promise<T[]> => {
        const pathStr = `users/${uid}/${subName}`;
        try {
          const q = query(collection(db, pathStr), orderBy('createdAt', 'desc'), limit(80));
          const snap = await getDocs(q);
          return snap.docs.map((docSnap) => mapper(docSnap.id, docSnap.data() as Record<string, unknown>));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, pathStr);
        }
      };

      const [
        transactions,
        budgets,
        wallets,
        goals,
        courses,
        assignments,
        tasks,
        habits,
        calendarEvents,
        wellnessLogs,
        islamicLogs,
        documents,
        notifications,
        pipelineEvents,
        agentRuns,
      ] = await Promise.all([
        fetchSub<Transaction>('transactions', (id, d) => ({
          id,
          ownerId: uid,
          type: d.type === 'income' ? 'income' : 'expense',
          amount: Number(d.amount || 0),
          category: String(d.category || 'General'),
          wallet: (d.wallet as Transaction['wallet']) || 'Cash',
          description: String(d.description || ''),
          date: String(d.date || ''),
          recurring: Boolean(d.recurring),
        })),
        fetchSub<Budget>('budgets', (id, d) => ({
          id,
          ownerId: uid,
          category: String(d.category || ''),
          limit: Number(d.limit || 0),
          period: d.period === 'yearly' ? 'yearly' : 'monthly',
        })),
        fetchSub<Wallet>('wallets', (id, d) => ({
          id,
          ownerId: uid,
          name: String(d.name || ''),
          provider: (d.provider as Wallet['provider']) || 'Cash',
          balance: Number(d.balance || 0),
        })),
        fetchSub<FinancialGoal>('goals', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          kind: d.kind === 'debt' ? 'debt' : 'savings',
          targetAmount: Number(d.targetAmount || 0),
          currentAmount: Number(d.currentAmount || 0),
          deadline: String(d.deadline || ''),
        })),
        fetchSub<Course>('courses', (id, d) => ({
          id,
          ownerId: uid,
          code: String(d.code || ''),
          title: String(d.title || ''),
          credits: Number(d.credits || 3),
          gradePoints: Number(d.gradePoints || 3.5),
          attendedClasses: Number(d.attendedClasses || 0),
          totalClasses: Number(d.totalClasses || 0),
          syllabusProgress: Number(d.syllabusProgress || 0),
          schedule: String(d.schedule || ''),
        })),
        fetchSub<Assignment>('assignments', (id, d) => ({
          id,
          ownerId: uid,
          courseCode: String(d.courseCode || ''),
          title: String(d.title || ''),
          kind: (d.kind as Assignment['kind']) || 'assignment',
          dueDate: String(d.dueDate || ''),
          status: (d.status as Assignment['status']) || 'pending',
          priority: (d.priority as Assignment['priority']) || 'medium',
        })),
        fetchSub<TaskItem>('tasks', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          status: (d.status as TaskItem['status']) || 'todo',
          priority: (d.priority as TaskItem['priority']) || 'medium',
          category: String(d.category || 'General'),
          dueDate: String(d.dueDate || ''),
        })),
        fetchSub<HabitItem>('habits', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          streak: Number(d.streak || 0),
          completedToday: Boolean(d.completedToday),
          targetDaysPerWeek: Number(d.targetDaysPerWeek || 5),
        })),
        fetchSub<CalendarEvent>('calendarEvents', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          domain: (d.domain as CalendarEvent['domain']) || 'personal',
          date: String(d.date || ''),
          time: String(d.time || ''),
          amount: d.amount !== undefined ? Number(d.amount) : undefined,
          completed: Boolean(d.completed),
        })),
        fetchSub<WellnessLog>('wellnessLogs', (id, d) => ({
          id,
          ownerId: uid,
          date: String(d.date || ''),
          sleepHours: Number(d.sleepHours || 7),
          waterGlasses: Number(d.waterGlasses || 6),
          exerciseMinutes: Number(d.exerciseMinutes || 0),
          mood: (d.mood as WellnessLog['mood']) || 'calm',
          note: String(d.note || ''),
        })),
        fetchSub<IslamicLog>('islamicLogs', (id, d) => ({
          id,
          ownerId: uid,
          date: String(d.date || ''),
          fajr: Boolean(d.fajr),
          dhuhr: Boolean(d.dhuhr),
          asr: Boolean(d.asr),
          maghrib: Boolean(d.maghrib),
          isha: Boolean(d.isha),
          quranPages: Number(d.quranPages || 0),
          tasbeehCount: Number(d.tasbeehCount || 0),
          charityAmount: d.charityAmount !== undefined ? Number(d.charityAmount) : 0,
          reflection: String(d.reflection || ''),
        })),
        fetchSub<VaultDocument>('documents', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          category: (d.category as VaultDocument['category']) || 'Personal',
          fileName: String(d.fileName || ''),
          mimeType: String(d.mimeType || 'text/plain'),
          sizeBytes: Number(d.sizeBytes || 0),
          expiryDate: String(d.expiryDate || ''),
          extractedText: String(d.extractedText || ''),
          aiSummary: String(d.aiSummary || ''),
        })),
        fetchSub<NotificationItem>('notifications', (id, d) => ({
          id,
          ownerId: uid,
          title: String(d.title || ''),
          message: String(d.message || ''),
          severity: (d.severity as NotificationItem['severity']) || 'info',
          read: Boolean(d.read),
          source: String(d.source || 'System'),
          createdAt: new Date().toISOString(),
        })),
        fetchSub<PipelineEvent>('pipelineEvents', (id, d) => ({
          id,
          ownerId: uid,
          eventType: String(d.eventType || ''),
          domain: String(d.domain || ''),
          status: (d.status as PipelineEvent['status']) || 'processed',
          latencyMs: Number(d.latencyMs || 2),
          summary: String(d.summary || ''),
          createdAt: new Date().toISOString(),
        })),
        fetchSub<AgentRun>('agentRuns', (id, d) => ({
          id,
          ownerId: uid,
          agentName: String(d.agentName || 'Master Orchestration'),
          prompt: String(d.prompt || ''),
          recommendation: String(d.recommendation || ''),
          latencyMs: Number(d.latencyMs || 0),
          createdAt: new Date().toISOString(),
        })),
      ]);

      // Load owned family workspace if any
      let family: FamilyWorkspace | null = null;
      try {
        const famQuery = query(collection(db, 'families'), where('ownerId', '==', uid), limit(1));
        const famSnap = await getDocs(famQuery);
        if (!famSnap.empty) {
          const fDoc = famSnap.docs[0];
          const fd = fDoc.data();
          const memSnap = await getDocs(collection(db, `families/${fDoc.id}/members`));
          const itemSnap = await getDocs(collection(db, `families/${fDoc.id}/items`));
          family = {
            id: fDoc.id,
            name: String(fd.name || 'Family Workspace'),
            ownerId: String(fd.ownerId || uid),
            monthlySharedBudget: Number(fd.monthlySharedBudget || 0),
            members: memSnap.docs.map((m) => {
              const md = m.data();
              return {
                uid: String(md.uid),
                displayName: String(md.displayName),
                role: md.role === 'admin' ? 'admin' : 'member',
                joinedAt: new Date().toISOString(),
              };
            }),
            items: itemSnap.docs.map((it) => {
              const idata = it.data();
              return {
                id: it.id,
                authorId: String(idata.authorId),
                kind: (idata.kind as FamilyItem['kind']) || 'shopping',
                title: String(idata.title || ''),
                amount: idata.amount !== undefined ? Number(idata.amount) : undefined,
                completed: Boolean(idata.completed),
              };
            }),
          };
        }
      } catch {
        family = null;
      }

      setState({
        profile,
        transactions,
        budgets,
        wallets,
        goals,
        courses,
        assignments,
        tasks,
        habits,
        calendarEvents,
        wellnessLogs,
        islamicLogs,
        documents,
        notifications,
        pipelineEvents,
        agentRuns,
        family,
      });

      setRoute((prev) => {
        if (prev === 'landing' || prev === 'auth') {
          return profile.onboarded ? 'dashboard' : 'onboarding';
        }
        return prev;
      });
      } finally {
        setLoadingData(false);
        if (inFlightLoadRef.current?.uid === uid) {
          inFlightLoadRef.current = null;
        }
      }
    };

    const promise = runLoad();
    inFlightLoadRef.current = { uid, promise };
    return promise;
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setIsDemoMode(false);
        void loadFirestoreState(user);
      }
    });
    return unsub;
  }, [loadFirestoreState]);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    if (firebaseUser) {
      const token = await firebaseUser.getIdToken();
      return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      };
    }
    return {
      'Content-Type': 'application/json',
      'x-lifesync-demo': 'true',
    };
  }, [firebaseUser]);

  const ingestPipelineEvent = useCallback(
    async (eventType: string, domain: string, summary: string) => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch('/api/pipeline/ingest', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            eventType,
            domain,
            summary,
            idempotencyKey: `${eventType}:${summary}:${Date.now()}`,
          }),
        });
        const data = await res.json();
        const evt: PipelineEvent = {
          id: data.eventId || newId('pe'),
          ownerId: state.profile.uid,
          eventType,
          domain,
          status: data.status === 'duplicate_skipped' ? 'retried' : 'processed',
          latencyMs: Number(data.latencyMs || 2),
          summary,
          createdAt: new Date().toISOString(),
        };
        setState((prev) => ({
          ...prev,
          pipelineEvents: [evt, ...prev.pipelineEvents].slice(0, 80),
        }));
        if (firebaseUser && !isDemoMode) {
          const pathStr = `users/${firebaseUser.uid}/pipelineEvents/${evt.id}`;
          await setDoc(doc(db, pathStr), {
            ownerId: firebaseUser.uid,
            eventType: evt.eventType.slice(0, 80),
            domain: evt.domain.slice(0, 40),
            status: evt.status,
            latencyMs: evt.latencyMs,
            summary: evt.summary.slice(0, 500),
            createdAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking pipeline telemetry
      }
    },
    [firebaseUser, getAuthHeaders, isDemoMode, state.profile.uid]
  );

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleProvider);
    setIsDemoMode(false);
    await loadFirestoreState(cred.user);
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    try {
      const saved = localStorage.getItem(DEMO_STORAGE_KEY);
      if (saved) {
        setState(JSON.parse(saved) as LifeSyncState);
      } else {
        setState(createDemoState());
      }
    } catch {
      setState(createDemoState());
    }
    setRoute('dashboard');
  };

  const resetDemoMode = () => {
    const fresh = createDemoState();
    setIsDemoMode(true);
    setState(fresh);
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  };

  const exitToLanding = async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setRoute('landing');
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    const { uid: _ignoreUid, ...safeUpdates } = updates as Partial<UserProfile> & Record<string, unknown>;
    setState((prev) => ({ ...prev, profile: { ...prev.profile, ...safeUpdates } }));
    if (firebaseUser && !isDemoMode) {
      const uid = firebaseUser.uid;
      try {
        await updateDoc(
          doc(db, 'users', uid),
          stripUndefined({
            ...safeUpdates,
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    }
  };

  const saveProfileAvatar = async (dataUrl: string | null) => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        avatarUrl: dataUrl || undefined,
      },
    }));
    if (firebaseUser && !isDemoMode) {
      const uid = firebaseUser.uid;
      const pathStr = `users/${uid}/profileMedia/avatar`;
      const avatarRef = doc(db, pathStr);
      try {
        if (!dataUrl) {
          await deleteDoc(avatarRef);
        } else {
          const existing = await getDoc(avatarRef);
          if (existing.exists()) {
            await updateDoc(avatarRef, {
              dataUrl,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(avatarRef, {
              ownerId: uid,
              dataUrl,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, dataUrl ? OperationType.WRITE : OperationType.DELETE, pathStr);
      }
    }
  };

  const toggleTheme = () => {
    const next = state.profile.theme === 'dark' ? 'light' : 'dark';
    void updateProfile({ theme: next });
  };

  const completeOnboarding = async (updates: Partial<UserProfile>) => {
    await updateProfile({ ...updates, onboarded: true });
    await ingestPipelineEvent('user.onboarded', 'system', 'Completed workspace personalization');
    setRoute('dashboard');
  };

  const addTransaction = async (tx: Omit<Transaction, 'id' | 'ownerId'>) => {
    const id = newId('tx');
    const item: Transaction = { ...tx, id, ownerId: state.profile.uid };
    setState((prev) => ({
      ...prev,
      transactions: [item, ...prev.transactions],
      profile: { ...prev.profile, gamificationXp: prev.profile.gamificationXp + 15 },
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/transactions/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...tx,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('transaction.recorded', 'finance', `${tx.type} ${tx.amount} in ${tx.category} (${tx.wallet})`);
  };

  const deleteTransaction = async (id: string) => {
    setState((prev) => ({ ...prev, transactions: prev.transactions.filter((t) => t.id !== id) }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/transactions/${id}`;
      try {
        await deleteDoc(doc(db, pathStr));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathStr);
      }
    }
    await ingestPipelineEvent('transaction.deleted', 'finance', `Removed transaction ${id}`);
  };

  const addBudget = async (b: Omit<Budget, 'id' | 'ownerId'>) => {
    const id = newId('bdg');
    const item: Budget = { ...b, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, budgets: [item, ...prev.budgets] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/budgets/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...b,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('budget.created', 'finance', `Set ${b.period} budget ${b.limit} for ${b.category}`);
  };

  const deleteBudget = async (id: string) => {
    setState((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== id) }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/budgets/${id}`;
      try {
        await deleteDoc(doc(db, pathStr));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathStr);
      }
    }
  };

  const addGoal = async (g: Omit<FinancialGoal, 'id' | 'ownerId'>) => {
    const id = newId('goal');
    const item: FinancialGoal = { ...g, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, goals: [item, ...prev.goals] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/goals/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...g,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('goal.created', 'finance', `Created ${g.kind} goal: ${g.title}`);
  };

  const updateGoalProgress = async (id: string, currentAmount: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, currentAmount } : g)),
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/goals/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { currentAmount, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
  };

  const addCourse = async (c: Omit<Course, 'id' | 'ownerId'>) => {
    const id = newId('crs');
    const item: Course = { ...c, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, courses: [item, ...prev.courses] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/courses/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...c,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('course.added', 'education', `Enrolled ${c.code}: ${c.title}`);
  };

  const updateCourse = async (id: string, updates: Partial<Course>) => {
    const { id: _id, ownerId: _ownerId, ...safeUpdates } = updates;
    setState((prev) => ({
      ...prev,
      courses: prev.courses.map((c) => (c.id === id ? { ...c, ...safeUpdates } : c)),
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/courses/${id}`;
      try {
        await updateDoc(doc(db, pathStr), stripUndefined({ ...safeUpdates, updatedAt: serverTimestamp() }));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
  };

  const addAssignment = async (a: Omit<Assignment, 'id' | 'ownerId'>) => {
    const id = newId('asg');
    const item: Assignment = { ...a, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, assignments: [item, ...prev.assignments] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/assignments/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...a,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('assignment.created', 'education', `Added ${a.courseCode}: ${a.title}`);
  };

  const updateAssignmentStatus = async (id: string, status: Assignment['status']) => {
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, status } : a)),
      profile: {
        ...prev.profile,
        gamificationXp: prev.profile.gamificationXp + (status === 'completed' ? 35 : 5),
      },
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/assignments/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { status, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
    await ingestPipelineEvent('assignment.updated', 'education', `Assignment ${id} marked ${status}`);
  };

  const addTask = async (t: Omit<TaskItem, 'id' | 'ownerId'>) => {
    const id = newId('tsk');
    const item: TaskItem = { ...t, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, tasks: [item, ...prev.tasks] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/tasks/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...t,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('task.created', 'productivity', `Task added: ${t.title}`);
  };

  const updateTaskStatus = async (id: string, status: TaskItem['status']) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
      profile: {
        ...prev.profile,
        gamificationXp: prev.profile.gamificationXp + (status === 'done' ? 20 : 5),
      },
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/tasks/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { status, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
    await ingestPipelineEvent('task.status_changed', 'productivity', `Task ${id} moved to ${status}`);
  };

  const deleteTask = async (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/tasks/${id}`;
      try {
        await deleteDoc(doc(db, pathStr));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathStr);
      }
    }
  };

  const addHabit = async (h: Omit<HabitItem, 'id' | 'ownerId'>) => {
    const id = newId('hab');
    const item: HabitItem = { ...h, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, habits: [item, ...prev.habits] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/habits/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...h,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('habit.created', 'productivity', `Created habit: ${h.title}`);
  };

  const toggleHabitToday = async (id: string) => {
    const target = state.habits.find((h) => h.id === id);
    if (!target) return;
    const completedToday = !target.completedToday;
    const streak = completedToday ? target.streak + 1 : Math.max(0, target.streak - 1);
    setState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => (h.id === id ? { ...h, completedToday, streak } : h)),
      profile: {
        ...prev.profile,
        gamificationXp: prev.profile.gamificationXp + (completedToday ? 15 : 0),
      },
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/habits/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { completedToday, streak, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
    await ingestPipelineEvent('habit.logged', 'productivity', `${target.title} marked ${completedToday ? 'complete' : 'pending'}`);
  };

  const addCalendarEvent = async (ev: Omit<CalendarEvent, 'id' | 'ownerId'>) => {
    const id = newId('evt');
    const item: CalendarEvent = { ...ev, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, calendarEvents: [item, ...prev.calendarEvents] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/calendarEvents/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...ev,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('schedule.updated', 'calendar', `Scheduled ${ev.domain}: ${ev.title} on ${ev.date}`);
  };

  const toggleCalendarEvent = async (id: string) => {
    const target = state.calendarEvents.find((e) => e.id === id);
    if (!target) return;
    const completed = !target.completed;
    setState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.map((e) => (e.id === id ? { ...e, completed } : e)),
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/calendarEvents/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { completed, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
  };

  const addWellnessLog = async (log: Omit<WellnessLog, 'id' | 'ownerId'>) => {
    const id = newId('wl');
    const item: WellnessLog = { ...log, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, wellnessLogs: [item, ...prev.wellnessLogs] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/wellnessLogs/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...log,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('wellness.logged', 'wellness', `Logged ${log.sleepHours}h sleep, ${log.waterGlasses} glasses`);
  };

  const saveIslamicLog = async (log: Omit<IslamicLog, 'id' | 'ownerId'>) => {
    const existing = state.islamicLogs.find((l) => l.date === log.date);
    const id = existing?.id || newId('il');
    const item: IslamicLog = { ...log, id, ownerId: state.profile.uid };
    setState((prev) => ({
      ...prev,
      islamicLogs: existing
        ? prev.islamicLogs.map((l) => (l.id === id ? item : l))
        : [item, ...prev.islamicLogs],
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/islamicLogs/${id}`;
      try {
        if (existing) {
          await updateDoc(
            doc(db, pathStr),
            stripUndefined({
              ...log,
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          await setDoc(
            doc(db, pathStr),
            stripUndefined({
              ...log,
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      } catch (err) {
        handleFirestoreError(err, existing ? OperationType.UPDATE : OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('lifestyle.islamic_updated', 'lifestyle', `Updated daily prayers & Quran log for ${log.date}`);
  };

  const addDocument = async (d: Omit<VaultDocument, 'id' | 'ownerId'>) => {
    const id = newId('doc');
    const item: VaultDocument = { ...d, id, ownerId: state.profile.uid };
    setState((prev) => ({ ...prev, documents: [item, ...prev.documents] }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/documents/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...d,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('document.uploaded', 'vault', `Stored ${d.category}: ${d.title}`);
  };

  const deleteDocument = async (id: string) => {
    setState((prev) => ({ ...prev, documents: prev.documents.filter((d) => d.id !== id) }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/documents/${id}`;
      try {
        await deleteDoc(doc(db, pathStr));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, pathStr);
      }
    }
  };

  const markNotificationRead = async (id: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
    if (firebaseUser && !isDemoMode) {
      const pathStr = `users/${firebaseUser.uid}/notifications/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { read: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
  };

  const createFamilyWorkspace = async (name: string, monthlySharedBudget: number) => {
    const famId = newId('fam');
    const uid = state.profile.uid;
    const workspace: FamilyWorkspace = {
      id: famId,
      name,
      ownerId: uid,
      monthlySharedBudget,
      members: [{ uid, displayName: state.profile.displayName, role: 'admin', joinedAt: new Date().toISOString() }],
      items: [],
    };
    setState((prev) => ({ ...prev, family: workspace }));
    if (firebaseUser && !isDemoMode) {
      const batch = writeBatch(db);
      batch.set(doc(db, `families/${famId}`), {
        name,
        ownerId: firebaseUser.uid,
        monthlySharedBudget,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, `families/${famId}/members/${firebaseUser.uid}`), {
        uid: firebaseUser.uid,
        displayName: state.profile.displayName,
        role: 'admin',
        joinedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `families/${famId}`);
      }
    }
    await ingestPipelineEvent('family.created', 'family', `Created shared workspace: ${name}`);
  };

  const addFamilyItem = async (item: Omit<FamilyItem, 'id' | 'authorId'>) => {
    if (!state.family) return;
    const id = newId('fi');
    const newItem: FamilyItem = { ...item, id, authorId: state.profile.uid };
    setState((prev) =>
      prev.family ? { ...prev, family: { ...prev.family, items: [newItem, ...prev.family.items] } } : prev
    );
    if (firebaseUser && !isDemoMode) {
      const pathStr = `families/${state.family.id}/items/${id}`;
      try {
        await setDoc(
          doc(db, pathStr),
          stripUndefined({
            ...item,
            authorId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, pathStr);
      }
    }
    await ingestPipelineEvent('family.item_added', 'family', `Shared ${item.kind}: ${item.title}`);
  };

  const toggleFamilyItem = async (id: string) => {
    if (!state.family) return;
    const target = state.family.items.find((i) => i.id === id);
    if (!target) return;
    const completed = !target.completed;
    setState((prev) =>
      prev.family
        ? {
            ...prev,
            family: {
              ...prev.family,
              items: prev.family.items.map((i) => (i.id === id ? { ...i, completed } : i)),
            },
          }
        : prev
    );
    if (firebaseUser && !isDemoMode) {
      const pathStr = `families/${state.family.id}/items/${id}`;
      try {
        await updateDoc(doc(db, pathStr), { completed, updatedAt: serverTimestamp() });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, pathStr);
      }
    }
  };

  const runAiOrchestrator = useCallback(
    async (message: string, language: 'en' | 'ur' = 'en', agentFocus = 'Master Orchestration'): Promise<OrchestrationResult> => {
      if (!state.profile.aiConsent) {
        throw new Error('AI processing requires your consent. Enable AI Data Processing in Settings or Privacy Preferences first.');
      }
      const headers = await getAuthHeaders();
      const contextSnapshot = {
        profile: {
          displayName: state.profile.displayName,
          currency: state.profile.currency,
          city: state.profile.city,
          university: state.profile.university,
          semester: state.profile.semester,
        },
        wallets: state.wallets,
        budgets: state.budgets,
        recentTransactions: state.transactions.slice(0, 20),
        goals: state.goals,
        courses: state.courses,
        assignments: state.assignments,
        tasks: state.tasks.slice(0, 20),
        habits: state.habits,
        upcomingEventsAndBills: state.calendarEvents.slice(0, 15),
        familySummary: state.family ? { name: state.family.name, itemsCount: state.family.items.length, budget: state.family.monthlySharedBudget } : null,
      };

      const res = await fetch('/api/ai/orchestrate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message, language, contextSnapshot, agentFocus }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'AI orchestration failed.');
      }

      const runRecord: AgentRun = {
        id: newId('ar'),
        ownerId: state.profile.uid,
        agentName: (agentFocus || 'Master Orchestration').slice(0, 80),
        prompt: message.trim().slice(0, 1000) || 'Assistant query',
        recommendation: String(data.dailyBriefing || data.reply || 'Orchestration completed.').slice(0, 8000),
        latencyMs: Math.max(0, Math.min(600000, Number(data.latencyMs || 400))),
        createdAt: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        agentRuns: [runRecord, ...prev.agentRuns].slice(0, 40),
      }));

      if (firebaseUser && !isDemoMode) {
        try {
          const pathStr = `users/${firebaseUser.uid}/agentRuns/${runRecord.id}`;
          await setDoc(doc(db, pathStr), {
            ownerId: firebaseUser.uid,
            agentName: runRecord.agentName,
            prompt: runRecord.prompt,
            recommendation: runRecord.recommendation,
            latencyMs: runRecord.latencyMs,
            createdAt: serverTimestamp(),
          });
        } catch {
          // Non-blocking agent telemetry persistence
        }
      }

      await ingestPipelineEvent('ai.orchestration_completed', 'agents', `${agentFocus} coordinated ${data.involvedAgents?.length ?? 1} agents`);
      return data as OrchestrationResult;
    },
    [firebaseUser, getAuthHeaders, ingestPipelineEvent, isDemoMode, state]
  );

  const applyProposedAction = async (action: ProposedAiAction) => {
    const today = new Date().toISOString().slice(0, 10);
    if (action.actionType === 'add_task') {
      await addTask({
        title: action.title,
        status: 'todo',
        priority: action.priority || 'medium',
        category: action.categoryOrDomain || 'AI Planned',
        dueDate: action.date || today,
      });
    } else if (action.actionType === 'add_calendar_event') {
      const domain =
        action.categoryOrDomain === 'bill' ||
        action.categoryOrDomain === 'academic' ||
        action.categoryOrDomain === 'family' ||
        action.categoryOrDomain === 'wellness'
          ? action.categoryOrDomain
          : 'personal';
      await addCalendarEvent({
        title: action.title,
        domain,
        date: action.date || today,
        amount: action.amount,
        completed: false,
      });
    } else if (action.actionType === 'add_transaction') {
      await addTransaction({
        type: 'expense',
        amount: action.amount || 500,
        category: action.categoryOrDomain || 'General',
        wallet: 'Cash',
        description: action.title,
        date: action.date || today,
      });
    } else if (action.actionType === 'add_budget') {
      await addBudget({
        category: action.categoryOrDomain || action.title,
        limit: action.amount || 10000,
        period: 'monthly',
      });
    } else if (action.actionType === 'add_assignment') {
      await addAssignment({
        courseCode: action.categoryOrDomain || 'CS-401',
        title: action.title,
        kind: 'assignment',
        dueDate: action.date || today,
        status: 'pending',
        priority: action.priority || 'high',
      });
    }
  };

  const exportAllDataJson = () => JSON.stringify(state, null, 2);

  const deleteAllUserData = async () => {
    if (isDemoMode) {
      localStorage.removeItem(DEMO_STORAGE_KEY);
      resetDemoMode();
      return;
    }
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const subcollections = [
      'transactions',
      'budgets',
      'wallets',
      'goals',
      'courses',
      'assignments',
      'tasks',
      'habits',
      'calendarEvents',
      'wellnessLogs',
      'islamicLogs',
      'documents',
      'notifications',
      'pipelineEvents',
      'agentRuns',
      'profileMedia',
    ];
    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, `users/${uid}/${sub}`));
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    }
    await deleteDoc(doc(db, 'users', uid));
    await signOut(auth);
    setRoute('landing');
  };

  const value = useMemo<LifeSyncContextValue>(
    () => ({
      route,
      setRoute,
      authReady,
      firebaseUser,
      isDemoMode,
      loadingData,
      state,
      theme,
      toggleTheme,
      signInWithGoogle,
      enterDemoMode,
      exitToLanding,
      resetDemoMode,
      completeOnboarding,
      updateProfile,
      saveProfileAvatar,
      addTransaction,
      deleteTransaction,
      addBudget,
      deleteBudget,
      addGoal,
      updateGoalProgress,
      addCourse,
      updateCourse,
      addAssignment,
      updateAssignmentStatus,
      addTask,
      updateTaskStatus,
      deleteTask,
      addHabit,
      toggleHabitToday,
      addCalendarEvent,
      toggleCalendarEvent,
      addWellnessLog,
      saveIslamicLog,
      addDocument,
      deleteDocument,
      markNotificationRead,
      createFamilyWorkspace,
      addFamilyItem,
      toggleFamilyItem,
      runAiOrchestrator,
      applyProposedAction,
      ingestPipelineEvent,
      exportAllDataJson,
      deleteAllUserData,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [route, authReady, firebaseUser, isDemoMode, loadingData, state, theme]
  );

  return <LifeSyncContext.Provider value={value}>{children}</LifeSyncContext.Provider>;
};

export function useLifeSync() {
  const ctx = useContext(LifeSyncContext);
  if (!ctx) throw new Error('useLifeSync must be used inside LifeSyncProvider');
  return ctx;
}
