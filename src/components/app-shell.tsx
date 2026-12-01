'use client';

import {
  AlertTriangle,
  ArrowLeftRight,
  Cloud,
  CloudOff,
  Flame,
  Map as MapIcon,
  Monitor,
  Moon,
  RefreshCw,
  RotateCw,
  Settings,
  Sun,
  Target,
  User,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BrandLogoMark } from './icons/brand-logo';
import { useAppState } from './providers/app-provider';

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isOnline,
    profile,
    dueReviews,
    todayXp,
    streakDays,
    syncStatus,
    setTheme,
    setPreferredCourse,
    triggerSync,
  } = useAppState();

  const isPlayerRoute = pathname?.includes('/play/');

  const activeCourse: 'tr' | 'en' = pathname?.startsWith('/en')
    ? 'en'
    : pathname?.startsWith('/tr')
      ? 'tr'
      : profile.preferredCourse;

  const handleToggleCourse = () => {
    const nextCourse: 'tr' | 'en' = activeCourse === 'tr' ? 'en' : 'tr';
    void setPreferredCourse(nextCourse);
    if (pathname?.startsWith('/tr') || pathname?.startsWith('/en')) {
      router.push(`/${nextCourse}`);
    }
  };

  const syncTitle = !isOnline
    ? 'Офлайн-режим'
    : syncStatus.state === 'syncing'
      ? 'Синхронизация...'
      : syncStatus.state === 'synced'
        ? 'Сохранено в облаке'
        : syncStatus.state === 'error'
          ? 'Ошибка синхронизации — нажмите для повтора'
          : 'Гостевой режим (локально)';

  const currentTheme = profile.theme ?? 'system';
  const cycleTheme = () => {
    const next = currentTheme === 'light' ? 'dark' : currentTheme === 'dark' ? 'system' : 'light';
    void setTheme(next);
  };

  const isMapActive =
    pathname === '/' || pathname?.startsWith('/tr') || pathname?.startsWith('/en');
  const isLessonActive = pathname === '/lesson';
  const isReviewActive = pathname === '/review';
  const isStreakActive = pathname === '/streak';
  const isGoalActive = pathname === '/goal';
  const isProfileActive = pathname === '/profile' || pathname === '/auth';
  const isSettingsActive =
    pathname === '/settings' ||
    pathname === '/welcome' ||
    pathname === '/about' ||
    pathname === '/privacy';

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
      active
        ? 'bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]'
        : 'text-[#5C636B] hover:bg-[#F3ECE1] hover:text-[#1E242B] dark:text-[#A8B0B8] dark:hover:bg-[#242D37] dark:hover:text-[#F1ECE4]'
    }`;

  const mobileLinkClass = (active: boolean) =>
    `relative flex select-none flex-col items-center gap-0.5 py-1 text-[10px] font-bold transition ${
      active
        ? 'text-[#0D7C7B] dark:text-[#4DD0CE]'
        : 'text-[#6C737B] hover:text-[#1E242B] dark:text-[#8F98A3] dark:hover:text-[#F1ECE4]'
    }`;

  const mobileIconWrapClass = (active: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
      active ? 'bg-[#0D7C7B]/12 dark:bg-[#2BB3B1]/18' : ''
    }`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF6F0] text-[#1E242B] dark:bg-[#14191F] dark:text-[#F1ECE4]">
      {!isPlayerRoute && (
        <header className="pt-safe sticky top-0 z-30 select-none border-b border-[#E6DDD0]/90 bg-[#FFFDF9]/94 backdrop-blur-md dark:border-[#2D3640]/90 dark:bg-[#1C232B]/94">
          <div className="mx-auto flex h-14 max-w-5xl flex-nowrap items-center justify-between gap-1.5 px-3 sm:gap-2 sm:px-5">
            {/* Left: Cohesive Brand + Calm Course Switcher */}
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/"
                aria-label="Konuş! Карта уроков"
                className="flex items-center gap-2 font-display text-[#0D7C7B] transition hover:opacity-90 dark:text-[#2BB3B1]"
              >
                <BrandLogoMark className="h-8 w-8 shrink-0" />
                <span className="hidden text-lg font-extrabold tracking-tight text-[#1E242B] sm:inline dark:text-[#F1ECE4]">
                  Konuş!
                </span>
              </Link>

              <button
                type="button"
                onClick={handleToggleCourse}
                title="Переключить язык курса (Турецкий / Английский)"
                className="btn-3d inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-b-2 border-[#DDD2C3] bg-[#FAF6F0] px-2.5 py-1 text-xs font-extrabold text-[#1E242B] hover:border-[#0D7C7B]/50 hover:bg-[#F3ECE1] dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4] dark:hover:border-[#2BB3B1]/60"
              >
                <span className="h-2 w-2 rounded-full bg-[#0D7C7B] dark:bg-[#2BB3B1]" />
                <span>{activeCourse === 'tr' ? 'TR' : 'EN'}</span>
                <ArrowLeftRight className="h-3 w-3 opacity-60" strokeWidth={2.2} />
              </button>
            </div>

            {/* Center: Unified Desktop Navigation */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
              <Link href="/" className={navLinkClass(isMapActive)}>
                <MapIcon className="h-4 w-4" strokeWidth={2.2} />
                <span>Карта</span>
              </Link>
              <Link href="/lesson" className={navLinkClass(isLessonActive)}>
                <Target className="h-4 w-4" strokeWidth={2.2} />
                <span>Урок</span>
              </Link>
              <Link href="/review" className={navLinkClass(isReviewActive)}>
                <RotateCw className="h-4 w-4" strokeWidth={2.2} />
                <span>Повтор</span>
                {dueReviews.length > 0 && (
                  <span className="rounded-full bg-[#E06D3B] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white">
                    {dueReviews.length}
                  </span>
                )}
              </Link>
              <Link href="/profile" className={navLinkClass(isProfileActive)}>
                <User className="h-4 w-4" strokeWidth={2.2} />
                <span>Профиль</span>
              </Link>
              <Link
                href="/settings"
                aria-label="Настройки"
                className={navLinkClass(isSettingsActive)}
              >
                <Settings className="h-4 w-4" strokeWidth={2.2} />
              </Link>
            </nav>

            {/* Right: Interactive Streak, Daily Goal, Sync & Theme Controls */}
            <div className="flex shrink-0 items-center gap-1.5 text-xs">
              <Link
                href="/streak"
                title="Серия дней подряд — открыть календарь"
                aria-label={`Серия дней: ${streakDays}`}
                className={`btn-3d inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 py-1 font-extrabold transition ${
                  isStreakActive
                    ? 'bg-[#E06D3B] text-[#FFFDF9] ring-2 ring-[#E06D3B]/35'
                    : 'bg-[#E06D3B]/12 text-[#C45526] hover:bg-[#E06D3B]/20 dark:bg-[#EB8558]/16 dark:text-[#F09A72] dark:hover:bg-[#EB8558]/25'
                }`}
              >
                <Flame className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span className="tabular-nums">{streakDays}</span>
              </Link>

              <Link
                href="/goal"
                title="Дневная цель XP — открыть прогресс и задачи"
                aria-label={`Цель дня: ${todayXp} из ${profile.dailyGoalXp} XP`}
                className={`btn-3d inline-flex min-h-9 items-center gap-1 rounded-full px-2.5 py-1 font-extrabold transition ${
                  isGoalActive
                    ? 'bg-[#2E9E6B] text-[#FFFDF9] ring-2 ring-[#2E9E6B]/35'
                    : 'bg-[#2E9E6B]/12 text-[#217C52] hover:bg-[#2E9E6B]/20 dark:bg-[#44B983]/16 dark:text-[#6CD1A2] dark:hover:bg-[#44B983]/25'
                }`}
              >
                <Zap className="h-3.5 w-3.5" strokeWidth={2.3} />
                <span className="tabular-nums">
                  {todayXp}/{profile.dailyGoalXp}
                </span>
              </Link>

              <button
                type="button"
                onClick={() => void triggerSync()}
                title={syncTitle}
                aria-label={syncTitle}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] text-[#5C636B] transition hover:border-[#D5C7B4] hover:text-[#1E242B] dark:border-[#2D3640] dark:bg-[#242D37] dark:text-[#A8B0B8] dark:hover:text-[#F1ECE4]"
              >
                {!isOnline ? (
                  <CloudOff className="h-4 w-4" strokeWidth={2.1} />
                ) : syncStatus.state === 'syncing' ? (
                  <RefreshCw
                    className="h-4 w-4 animate-spin text-[#0D7C7B] dark:text-[#2BB3B1]"
                    strokeWidth={2.1}
                  />
                ) : syncStatus.state === 'synced' ? (
                  <Cloud className="h-4 w-4 text-[#2E9E6B] dark:text-[#44B983]" strokeWidth={2.1} />
                ) : syncStatus.state === 'error' ? (
                  <AlertTriangle className="h-4 w-4 text-[#E06D3B]" strokeWidth={2.1} />
                ) : (
                  <User className="h-4 w-4" strokeWidth={2.1} />
                )}
                {syncStatus.pendingCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D7C7B] px-1 text-[10px] font-black text-white dark:bg-[#2BB3B1] dark:text-[#14191F]">
                    {syncStatus.pendingCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={cycleTheme}
                aria-label="Переключить тему оформления"
                title={`Тема: ${currentTheme}`}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6DDD0] bg-[#FAF6F0] text-[#5C636B] transition hover:border-[#D5C7B4] hover:text-[#1E242B] dark:border-[#2D3640] dark:bg-[#242D37] dark:text-[#A8B0B8] dark:hover:text-[#F1ECE4]"
              >
                {currentTheme === 'dark' ? (
                  <Moon className="h-4 w-4" strokeWidth={2.1} />
                ) : currentTheme === 'light' ? (
                  <Sun className="h-4 w-4" strokeWidth={2.1} />
                ) : (
                  <Monitor className="h-4 w-4" strokeWidth={2.1} />
                )}
              </button>
            </div>
          </div>
        </header>
      )}

      <div className={`flex-1 ${!isPlayerRoute ? 'pb-24 md:pb-8' : ''}`}>{children}</div>

      {/* Native-feeling Mobile Bottom Navigation Bar */}
      {!isPlayerRoute && (
        <nav
          aria-label="Мобильная навигация"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 select-none border-t border-[#E6DDD0]/95 bg-[#FFFDF9]/96 shadow-[0_-4px_20px_-8px_rgba(30,36,43,0.1)] backdrop-blur-md md:hidden dark:border-[#2D3640]/95 dark:bg-[#1C232B]/96"
        >
          <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1.5">
            <Link href="/" className={mobileLinkClass(isMapActive)}>
              <span className={mobileIconWrapClass(isMapActive)}>
                <MapIcon className="h-5 w-5" strokeWidth={isMapActive ? 2.4 : 2} />
              </span>
              <span>Карта</span>
            </Link>

            <Link href="/lesson" className={mobileLinkClass(isLessonActive)}>
              <span className={mobileIconWrapClass(isLessonActive)}>
                <Target className="h-5 w-5" strokeWidth={isLessonActive ? 2.4 : 2} />
              </span>
              <span>Урок</span>
            </Link>

            <Link href="/review" className={mobileLinkClass(isReviewActive)}>
              <span className={mobileIconWrapClass(isReviewActive)}>
                <RotateCw className="h-5 w-5" strokeWidth={isReviewActive ? 2.4 : 2} />
              </span>
              <span>Повтор</span>
              {dueReviews.length > 0 && (
                <span className="absolute right-2.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E06D3B] px-1 text-[9px] font-black text-white">
                  {dueReviews.length}
                </span>
              )}
            </Link>

            <Link href="/profile" className={mobileLinkClass(isProfileActive)}>
              <span className={mobileIconWrapClass(isProfileActive)}>
                <User className="h-5 w-5" strokeWidth={isProfileActive ? 2.4 : 2} />
              </span>
              <span>Профиль</span>
            </Link>

            <Link href="/settings" className={mobileLinkClass(isSettingsActive)}>
              <span className={mobileIconWrapClass(isSettingsActive)}>
                <Settings className="h-5 w-5" strokeWidth={isSettingsActive ? 2.4 : 2} />
              </span>
              <span>Ещё</span>
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
