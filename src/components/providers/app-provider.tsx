'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { CourseId, Unit } from '@/lib/content/schema';
import {
  getDefaultLocalProfile,
  getLocalDb,
  type DailyGoalXp,
  type FontScalePreference,
  type LocalDailyActivityRecord,
  type LocalProfileRecord,
  type LocalReviewStateRecord,
  type LocalUnitProgressRecord,
  type SkillKey,
  type SpeechRatePreference,
  type ThemePreference,
} from '@/lib/db/dexie';
import type { UiLang } from '@/lib/i18n/types';
import { getSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import {
  deleteAccountAndLocalData,
  ensureLocalProfile,
  recordSkillSessionCompleted,
  recordWordsCompleted,
  reportExerciseIssue,
  resetLocalData,
  synchronizeWithCloud,
  updateLocalProfilePreferences,
  type SyncStatusReport,
} from '@/lib/sync/engine';
import { computeStreakDays, toLocalDayString } from '@/lib/sync/merge';

const UI_PREFS_STORAGE_KEY = 'konush_ui_prefs_v1';

interface CachedUiPrefs {
  theme?: ThemePreference;
  fontScale?: FontScalePreference;
  preferredCourse?: CourseId;
  uiLang?: UiLang;
}

function writeCachedUiPrefs(prefs: CachedUiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as CachedUiPrefs) : {};
    window.localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify({ ...prev, ...prefs }));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

export function readCachedPreferredCourse(): CourseId | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedUiPrefs;
    return parsed.preferredCourse === 'en' ? 'en' : parsed.preferredCourse === 'tr' ? 'tr' : null;
  } catch {
    return null;
  }
}

export function readCachedUiLang(): UiLang | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedUiPrefs;
    return parsed.uiLang === 'kk' ? 'kk' : parsed.uiLang === 'ru' ? 'ru' : null;
  } catch {
    return null;
  }
}

export interface AppContextValue {
  ready: boolean;
  isOnline: boolean;
  cloudSyncEnabled: boolean;
  uiLang: UiLang;
  profile: LocalProfileRecord;
  unitProgressMap: Record<string, LocalUnitProgressRecord>;
  reviewStateMap: Record<string, LocalReviewStateRecord>;
  dueReviews: LocalReviewStateRecord[];
  dailyActivities: LocalDailyActivityRecord[];
  todayXp: number;
  streakDays: number;
  syncStatus: SyncStatusReport;
  setUiLang: (lang: UiLang) => Promise<void>;
  setPreferredCourse: (course: CourseId) => Promise<void>;
  setDailyGoalXp: (goal: DailyGoalXp) => Promise<void>;
  setDisplayName: (name: string) => Promise<void>;
  setAvatarKey: (avatarKey: string) => Promise<void>;
  setTheme: (theme: ThemePreference) => Promise<void>;
  setSpeechRate: (rate: SpeechRatePreference) => Promise<void>;
  setFontScale: (scale: FontScalePreference) => Promise<void>;
  completeOnboarding: (params: {
    course: CourseId;
    dailyGoalXp: DailyGoalXp;
    displayName?: string;
    avatarKey?: string;
    awardStarterXp?: boolean;
  }) => Promise<void>;
  markWordsDone: (unitId: string, courseId: CourseId) => Promise<void>;
  completeSkillSession: (params: {
    unitId: string;
    courseId: CourseId;
    skill: SkillKey;
    scorePercent: number;
    xpEarned: number;
    durationSeconds: number;
    isBoss?: boolean;
  }) => Promise<void>;
  submitFeedback: (params: {
    courseId: CourseId;
    unitId: string;
    exerciseId: string;
    message: string;
  }) => Promise<void>;
  cacheUnitOffline: (unit: Unit) => Promise<void>;
  getCachedUnit: (unitId: string) => Promise<Unit | null>;
  triggerSync: () => Promise<void>;
  signOut: () => Promise<void>;
  clearLocalData: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [profile, setProfile] = useState<LocalProfileRecord>(() => getDefaultLocalProfile());
  const [unitProgressMap, setUnitProgressMap] = useState<Record<string, LocalUnitProgressRecord>>(
    {},
  );
  const [reviewStateMap, setReviewStateMap] = useState<Record<string, LocalReviewStateRecord>>({});
  const [dueReviews, setDueReviews] = useState<LocalReviewStateRecord[]>([]);
  const [dailyActivities, setDailyActivities] = useState<LocalDailyActivityRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatusReport>({
    state: 'idle',
    lastSyncedAt: null,
    pendingCount: 0,
    errorMessage: null,
  });

  const cloudSyncEnabled = isSupabaseConfigured();
  const profileUserIdRef = useRef<string | null>(null);
  const syncInFlightRef = useRef(false);

  // Apply theme (light/dark/system), font-scale, and html lang to document.documentElement
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    const theme = profile.theme ?? 'system';
    const fontScale = profile.fontScale ?? 'normal';
    const uiLang = profile.uiLang === 'kk' ? 'kk' : 'ru';

    root.lang = uiLang;
    root.setAttribute('data-font-scale', fontScale);

    const applyDark = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    if (theme === 'dark') {
      applyDark(true);
      return;
    }
    if (theme === 'light') {
      applyDark(false);
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    applyDark(media.matches);
    const listener = (e: MediaQueryListEvent) => applyDark(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [profile.theme, profile.fontScale, profile.uiLang]);

  const reloadFromDexie = useCallback(async () => {
    const db = getLocalDb();
    const [prof, units, reviews, days, pendingCount] = await Promise.all([
      ensureLocalProfile(db),
      db.unitProgress.toArray(),
      db.reviewState.toArray(),
      db.dailyActivity.toArray(),
      db.syncQueue.count(),
    ]);

    const cachedLang = readCachedUiLang();
    let effectiveProfile = prof;
    if (cachedLang && cachedLang !== prof.uiLang && new Date(prof.updatedAt).getTime() === 0) {
      effectiveProfile = { ...prof, uiLang: cachedLang };
      await db.localProfile.put(effectiveProfile);
    }

    profileUserIdRef.current = effectiveProfile.userId;
    writeCachedUiPrefs({
      theme: effectiveProfile.theme ?? 'system',
      fontScale: effectiveProfile.fontScale ?? 'normal',
      preferredCourse: effectiveProfile.preferredCourse,
      uiLang: effectiveProfile.uiLang === 'kk' ? 'kk' : 'ru',
    });

    const nowMs = Date.now();
    setProfile(effectiveProfile);
    setUnitProgressMap(Object.fromEntries(units.map((u) => [u.unitId, u])));
    setReviewStateMap(Object.fromEntries(reviews.map((r) => [r.unitId, r])));
    setDueReviews(reviews.filter((r) => new Date(r.dueAt).getTime() <= nowMs));
    setDailyActivities(days);
    setSyncStatus((prev) =>
      prev.pendingCount === pendingCount ? prev : { ...prev, pendingCount },
    );
  }, []);

  const triggerSync = useCallback(
    async (options?: { force?: boolean }) => {
      if (syncInFlightRef.current) return;
      // Avoid unnecessary full-tree re-renders in guest mode when cloud sync is inactive
      if (!options?.force && (!cloudSyncEnabled || !profileUserIdRef.current)) {
        return;
      }

      syncInFlightRef.current = true;
      setSyncStatus((prev) => (prev.state === 'syncing' ? prev : { ...prev, state: 'syncing' }));
      try {
        const report = await synchronizeWithCloud();
        setSyncStatus(report);
        if (report.state === 'synced') {
          await reloadFromDexie();
        }
      } finally {
        syncInFlightRef.current = false;
      }
    },
    [cloudSyncEnabled, reloadFromDexie],
  );

  const triggerSyncPublic = useCallback(async () => {
    await triggerSync({ force: true });
  }, [triggerSync]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const db = getLocalDb();
    let disposed = false;

    const init = async () => {
      setIsOnline(navigator.onLine);
      await reloadFromDexie();
      if (disposed) return;
      setReady(true);
      if (cloudSyncEnabled && profileUserIdRef.current) {
        await triggerSync({ force: true });
      }
    };

    void init();

    const handleOnline = () => {
      setIsOnline(true);
      void triggerSync();
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus((prev) => ({ ...prev, state: 'offline' }));
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void triggerSync();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void triggerSync();
      }
    }, 60_000);

    let unsubscribeAuth: (() => void) | null = null;

    if (cloudSyncEnabled) {
      void getSupabaseBrowserClient().then((supabase) => {
        if (!supabase || disposed) return;
        const authSub = supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
            void triggerSync({ force: true });
          } else if (event === 'SIGNED_OUT') {
            void (async () => {
              const current = await ensureLocalProfile(db);
              await db.localProfile.put({
                ...current,
                userId: null,
                email: null,
                displayName: 'Гость',
              });
              await reloadFromDexie();
            })();
          }
        });
        unsubscribeAuth = () => authSub.data.subscription.unsubscribe();
      });
    }

    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(intervalId);
      unsubscribeAuth?.();
    };
  }, [cloudSyncEnabled, reloadFromDexie, triggerSync]);

  const setUiLang = useCallback(
    async (lang: UiLang) => {
      setProfile((prev) => ({ ...prev, uiLang: lang }));
      writeCachedUiPrefs({ uiLang: lang });
      if (typeof document !== 'undefined') {
        document.documentElement.lang = lang;
      }
      await updateLocalProfilePreferences({ uiLang: lang });
      void triggerSync();
    },
    [triggerSync],
  );

  const setPreferredCourse = useCallback(
    async (course: CourseId) => {
      // Optimistic update for instant TR <-> EN switching
      setProfile((prev) => ({ ...prev, preferredCourse: course }));
      writeCachedUiPrefs({ preferredCourse: course });
      await updateLocalProfilePreferences({ preferredCourse: course });
      void triggerSync();
    },
    [triggerSync],
  );

  const setDailyGoalXp = useCallback(
    async (goal: DailyGoalXp) => {
      setProfile((prev) => ({ ...prev, dailyGoalXp: goal }));
      await updateLocalProfilePreferences({ dailyGoalXp: goal });
      void triggerSync();
    },
    [triggerSync],
  );

  const setDisplayName = useCallback(
    async (name: string) => {
      const trimmed = name.trim().slice(0, 80) || 'Ученик';
      setProfile((prev) => ({ ...prev, displayName: trimmed }));
      await updateLocalProfilePreferences({ displayName: trimmed });
      void triggerSync();
    },
    [triggerSync],
  );

  const setAvatarKey = useCallback(
    async (avatarKey: string) => {
      setProfile((prev) => ({ ...prev, avatarKey }));
      await updateLocalProfilePreferences({ avatarKey });
      void triggerSync();
    },
    [triggerSync],
  );

  const setTheme = useCallback(async (theme: ThemePreference) => {
    setProfile((prev) => ({ ...prev, theme }));
    writeCachedUiPrefs({ theme });
    await updateLocalProfilePreferences({ theme });
  }, []);

  const setSpeechRate = useCallback(async (speechRate: SpeechRatePreference) => {
    setProfile((prev) => ({ ...prev, speechRate }));
    await updateLocalProfilePreferences({ speechRate });
  }, []);

  const setFontScale = useCallback(async (fontScale: FontScalePreference) => {
    setProfile((prev) => ({ ...prev, fontScale }));
    writeCachedUiPrefs({ fontScale });
    await updateLocalProfilePreferences({ fontScale });
  }, []);

  const completeOnboarding = useCallback(
    async (params: {
      course: CourseId;
      dailyGoalXp: DailyGoalXp;
      displayName?: string;
      avatarKey?: string;
      awardStarterXp?: boolean;
    }) => {
      writeCachedUiPrefs({ preferredCourse: params.course });
      await updateLocalProfilePreferences({
        preferredCourse: params.course,
        dailyGoalXp: params.dailyGoalXp,
        ...(params.displayName ? { displayName: params.displayName.trim().slice(0, 80) } : {}),
        ...(params.avatarKey ? { avatarKey: params.avatarKey } : {}),
        onboardingDone: true,
      });

      if (params.awardStarterXp) {
        const db = getLocalDb();
        const today = toLocalDayString();
        const existing = await db.dailyActivity.get(today);
        const nowIso = new Date().toISOString();
        await db.dailyActivity.put({
          day: today,
          xp: (existing?.xp ?? 0) + 10,
          lessons: (existing?.lessons ?? 0) + 1,
          seconds: (existing?.seconds ?? 0) + 30,
          updatedAt: nowIso,
        });
      }

      await reloadFromDexie();
      void triggerSync();
    },
    [reloadFromDexie, triggerSync],
  );

  const markWordsDone = useCallback(
    async (unitId: string, courseId: CourseId) => {
      await recordWordsCompleted(unitId, courseId);
      await reloadFromDexie();
      void triggerSync();
    },
    [reloadFromDexie, triggerSync],
  );

  const completeSkillSession = useCallback(
    async (params: {
      unitId: string;
      courseId: CourseId;
      skill: SkillKey;
      scorePercent: number;
      xpEarned: number;
      durationSeconds: number;
      isBoss?: boolean;
    }) => {
      await recordSkillSessionCompleted(params);
      await reloadFromDexie();
      void triggerSync();
    },
    [reloadFromDexie, triggerSync],
  );

  const submitFeedback = useCallback(
    async (params: { courseId: CourseId; unitId: string; exerciseId: string; message: string }) => {
      await reportExerciseIssue(params);
      await reloadFromDexie();
      void triggerSync();
    },
    [reloadFromDexie, triggerSync],
  );

  const cacheUnitOffline = useCallback(async (unit: Unit) => {
    const db = getLocalDb();
    await db.cachedUnits.put({
      unitId: unit.id,
      courseId: unit.course,
      slug: unit.slug,
      data: unit,
      cachedAt: new Date().toISOString(),
    });
  }, []);

  const getCachedUnit = useCallback(async (unitId: string): Promise<Unit | null> => {
    const db = getLocalDb();
    const record = await db.cachedUnits.get(unitId);
    return record?.data ?? null;
  }, []);

  const signOut = useCallback(async () => {
    const supabase = await getSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    const db = getLocalDb();
    const current = await ensureLocalProfile(db);
    await db.localProfile.put({
      ...current,
      userId: null,
      email: null,
    });
    await reloadFromDexie();
  }, [reloadFromDexie]);

  const clearLocalData = useCallback(async () => {
    await resetLocalData();
    await reloadFromDexie();
  }, [reloadFromDexie]);

  const deleteAccount = useCallback(async () => {
    await deleteAccountAndLocalData();
    await reloadFromDexie();
  }, [reloadFromDexie]);

  // Hydration-safe: only compute local day stats after client mount (`ready`)
  const { todayXp, streakDays } = useMemo(() => {
    if (!ready || dailyActivities.length === 0) {
      return { todayXp: 0, streakDays: 0 };
    }
    const todayStr = toLocalDayString();
    return {
      todayXp: dailyActivities.find((d) => d.day === todayStr)?.xp ?? 0,
      streakDays: computeStreakDays(dailyActivities, todayStr),
    };
  }, [dailyActivities, ready]);

  const uiLang: UiLang = profile.uiLang === 'kk' ? 'kk' : 'ru';

  const contextValue = useMemo<AppContextValue>(
    () => ({
      ready,
      isOnline,
      cloudSyncEnabled,
      uiLang,
      profile,
      unitProgressMap,
      reviewStateMap,
      dueReviews,
      dailyActivities,
      todayXp,
      streakDays,
      syncStatus,
      setUiLang,
      setPreferredCourse,
      setDailyGoalXp,
      setDisplayName,
      setAvatarKey,
      setTheme,
      setSpeechRate,
      setFontScale,
      completeOnboarding,
      markWordsDone,
      completeSkillSession,
      submitFeedback,
      cacheUnitOffline,
      getCachedUnit,
      triggerSync: triggerSyncPublic,
      signOut,
      clearLocalData,
      deleteAccount,
    }),
    [
      ready,
      isOnline,
      cloudSyncEnabled,
      uiLang,
      profile,
      unitProgressMap,
      reviewStateMap,
      dueReviews,
      dailyActivities,
      todayXp,
      streakDays,
      syncStatus,
      setUiLang,
      setPreferredCourse,
      setDailyGoalXp,
      setDisplayName,
      setAvatarKey,
      setTheme,
      setSpeechRate,
      setFontScale,
      completeOnboarding,
      markWordsDone,
      completeSkillSession,
      submitFeedback,
      cacheUnitOffline,
      getCachedUnit,
      triggerSyncPublic,
      signOut,
      clearLocalData,
      deleteAccount,
    ],
  );

  return <AppContext.Provider value={contextValue}>{children}</AppContext.Provider>;
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside <AppProvider>');
  }
  return ctx;
}
