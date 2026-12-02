'use client';

import {
  AlertTriangle,
  ArrowLeftRight,
  Cloud,
  CloudOff,
  Compass,
  Flame,
  Loader2,
  Monitor,
  Moon,
  RefreshCw,
  RotateCw,
  Settings,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BrandLogoMark, BrandLogoMono } from './icons/brand-logo';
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

  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);
  const [navPendingHref, setNavPendingHref] = useState<string | null>(null);
  const statusPopoverRef = useRef<HTMLDivElement | null>(null);

  // Clear pending route indicator as soon as pathname settles
  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setNavPendingHref(null);
    setStatusPopoverOpen(false);
  }

  // Close status popover on Escape or outside click
  useEffect(() => {
    if (!statusPopoverOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStatusPopoverOpen(false);
    };
    const onPointerDown = (e: MouseEvent) => {
      if (statusPopoverRef.current && !statusPopoverRef.current.contains(e.target as Node)) {
        setStatusPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [statusPopoverOpen]);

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
      setNavPendingHref(`/${nextCourse}`);
      router.push(`/${nextCourse}`);
    }
  };

  const handleNavClick = (href: string) => {
    if (href !== pathname) {
      setNavPendingHref(href);
    }
  };

  const syncTitle = !isOnline
    ? 'Офлайн-режим'
    : !profile.userId
      ? 'Гостевой режим — статус и уведомления'
      : syncStatus.state === 'syncing'
        ? 'Синхронизация…'
        : syncStatus.state === 'synced'
          ? 'Сохранено в облаке'
          : syncStatus.state === 'error'
            ? 'Ошибка синхронизации — нажмите для подробностей'
            : 'Статус облачной синхронизации';

  const currentTheme = profile.theme ?? 'system';
  const cycleTheme = () => {
    const next = currentTheme === 'light' ? 'dark' : currentTheme === 'dark' ? 'system' : 'light';
    void setTheme(next);
  };

  const isLearnActive =
    pathname === '/' ||
    pathname === '/lesson' ||
    pathname?.startsWith('/tr') ||
    pathname?.startsWith('/en');
  const isReviewActive = pathname === '/review';
  const isStreakActive = pathname === '/streak';
  const isGoalActive = pathname === '/goal';
  const isProfileActive = pathname === '/profile' || pathname === '/auth';
  const isSettingsActive =
    pathname === '/settings' ||
    pathname === '/welcome' ||
    pathname === '/about' ||
    pathname === '/privacy';

  const showPendingCloudBadge = Boolean(profile.userId) && syncStatus.pendingCount > 0;

  const navLinkClass = (active: boolean, pending: boolean) =>
    `inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
      active
        ? 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
        : pending
          ? 'bg-[var(--bg-elevated)] text-[var(--accent-primary)]'
          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
    }`;

  const mobileLinkClass = (active: boolean) =>
    `relative flex min-h-12 select-none flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-bold transition ${
      active
        ? 'text-[var(--accent-primary)]'
        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
    }`;

  const mobileIconWrapClass = (active: boolean) =>
    `flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
      active ? 'bg-[var(--accent-primary-soft)]' : ''
    }`;

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-xs focus:font-extrabold focus:text-[var(--accent-on-primary)]"
      >
        Перейти к содержимому
      </a>

      {/* Lightweight GPU top navigation progress indicator */}
      {navPendingHref && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-[var(--accent-primary-soft)]"
        >
          <div className="progress-sheen h-full w-full bg-[var(--accent-primary)]" />
        </div>
      )}

      {!isPlayerRoute && (
        <header className="pt-safe sticky top-0 z-30 select-none border-b border-[var(--border-default)] bg-[var(--bg-surface)]/94 backdrop-blur-md">
          <div className="mx-auto flex min-h-14 max-w-5xl items-center justify-between gap-2 px-3 py-1.5 sm:px-5">
            {/* Left: Brand + Calm Course Switcher */}
            <div className="flex min-w-0 shrink-0 items-center gap-2">
              <Link
                href="/"
                onClick={() => handleNavClick('/')}
                aria-label="Konuş! Обучение"
                className="flex min-h-11 items-center gap-2 font-display text-[var(--accent-primary)] transition hover:opacity-90"
              >
                <BrandLogoMark className="h-8 w-8 shrink-0" />
                <span className="hidden text-lg font-extrabold tracking-tight text-[var(--text-primary)] sm:inline">
                  Konuş!
                </span>
              </Link>

              <button
                type="button"
                onClick={handleToggleCourse}
                title="Переключить язык курса (Турецкий / Английский)"
                aria-label={`Текущий курс: ${activeCourse === 'tr' ? 'Турецкий' : 'Английский'}. Нажмите, чтобы переключить`}
                className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--text-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--bg-elevated)]"
              >
                {navPendingHref === '/tr' || navPendingHref === '/en' ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]"
                    strokeWidth={2.4}
                  />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
                )}
                <span>{activeCourse === 'tr' ? 'TR' : 'EN'}</span>
                <ArrowLeftRight className="h-3 w-3 opacity-60" strokeWidth={2.2} />
              </button>
            </div>

            {/* Center: Clear 4-Destination Desktop Navigation */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Основная навигация">
              <Link
                href="/"
                onClick={() => handleNavClick('/')}
                className={navLinkClass(isLearnActive, navPendingHref === '/')}
              >
                <Compass className="h-4 w-4" strokeWidth={2.2} />
                <span>Обучение</span>
              </Link>
              <Link
                href="/review"
                onClick={() => handleNavClick('/review')}
                className={navLinkClass(isReviewActive, navPendingHref === '/review')}
              >
                {navPendingHref === '/review' ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                ) : (
                  <RotateCw className="h-4 w-4" strokeWidth={2.2} />
                )}
                <span>Повтор</span>
                {dueReviews.length > 0 && (
                  <span className="rounded-full bg-[var(--accent-terracotta)] px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-white">
                    {dueReviews.length}
                  </span>
                )}
              </Link>
              <Link
                href="/profile"
                onClick={() => handleNavClick('/profile')}
                className={navLinkClass(isProfileActive, navPendingHref === '/profile')}
              >
                {navPendingHref === '/profile' ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                ) : (
                  <User className="h-4 w-4" strokeWidth={2.2} />
                )}
                <span>Профиль</span>
              </Link>
              <Link
                href="/settings"
                onClick={() => handleNavClick('/settings')}
                className={navLinkClass(isSettingsActive, navPendingHref === '/settings')}
              >
                {navPendingHref === '/settings' ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.2} />
                ) : (
                  <Settings className="h-4 w-4" strokeWidth={2.2} />
                )}
                <span>Настройки</span>
              </Link>
            </nav>

            {/* Right: Streak, Daily Goal, Status/Sync Popover & Theme Controls */}
            <div className="flex shrink-0 items-center gap-1.5 text-xs">
              <Link
                href="/streak"
                onClick={() => handleNavClick('/streak')}
                title="Серия дней подряд — открыть календарь"
                aria-label={`Серия дней: ${streakDays}`}
                className={`btn-3d inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 py-1.5 font-extrabold transition ${
                  isStreakActive
                    ? 'bg-[var(--accent-terracotta)] text-white ring-2 ring-[var(--accent-terracotta)]/35'
                    : 'bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta-text)] hover:opacity-90'
                }`}
              >
                <Flame className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                <span className="tabular-nums">{streakDays}</span>
              </Link>

              <Link
                href="/goal"
                onClick={() => handleNavClick('/goal')}
                title="Дневная цель XP — открыть прогресс и задачи"
                aria-label={`Цель дня: ${todayXp} из ${profile.dailyGoalXp} XP`}
                className={`btn-3d inline-flex min-h-11 items-center gap-1 rounded-full px-2.5 py-1.5 font-extrabold transition ${
                  isGoalActive
                    ? 'bg-[var(--accent-olive)] text-white ring-2 ring-[var(--accent-olive)]/35'
                    : 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)] hover:opacity-90'
                }`}
              >
                <Zap className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
                <span className="tabular-nums">
                  {todayXp}/{profile.dailyGoalXp}
                </span>
              </Link>

              {/* Status & Sync Popover Trigger (no fake badge for guests) */}
              <div ref={statusPopoverRef} className="relative">
                <button
                  type="button"
                  onClick={() => setStatusPopoverOpen((open) => !open)}
                  aria-expanded={statusPopoverOpen}
                  aria-haspopup="dialog"
                  title={syncTitle}
                  aria-label={syncTitle}
                  className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  {!isOnline ? (
                    <CloudOff className="h-4 w-4" strokeWidth={2.1} />
                  ) : syncStatus.state === 'syncing' ? (
                    <RefreshCw
                      className="h-4 w-4 animate-spin text-[var(--accent-primary)]"
                      strokeWidth={2.1}
                    />
                  ) : syncStatus.state === 'synced' ? (
                    <Cloud className="h-4 w-4 text-[var(--accent-olive)]" strokeWidth={2.1} />
                  ) : syncStatus.state === 'error' ? (
                    <AlertTriangle
                      className="h-4 w-4 text-[var(--accent-terracotta)]"
                      strokeWidth={2.1}
                    />
                  ) : (
                    <User className="h-4 w-4" strokeWidth={2.1} />
                  )}
                  {showPendingCloudBadge && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-black text-[var(--accent-on-primary)]">
                      {syncStatus.pendingCount}
                    </span>
                  )}
                </button>

                {statusPopoverOpen && (
                  <div
                    role="dialog"
                    aria-label="Статус профиля и уведомления"
                    className="surface-card animate-pop absolute right-0 top-13 z-50 w-72 rounded-2xl p-4 text-left shadow-lg"
                  >
                    <div className="font-display text-sm font-extrabold text-[var(--text-primary)]">
                      {!isOnline
                        ? 'Офлайн-режим'
                        : profile.userId
                          ? 'Облачная синхронизация'
                          : 'Гостевой режим'}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {!isOnline
                        ? 'Прогресс надёжно сохраняется в браузере и синхронизируется при подключении.'
                        : profile.userId
                          ? syncStatus.pendingCount > 0
                            ? `Ожидает отправки изменений: ${syncStatus.pendingCount}.`
                            : 'Все данные синхронизированы. Новых уведомлений нет.'
                          : 'Новых уведомлений нет. Прогресс хранится локально — войдите в аккаунт для синхронизации между устройствами.'}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {profile.userId ? (
                        <button
                          type="button"
                          onClick={() => {
                            void triggerSync();
                            setStatusPopoverOpen(false);
                          }}
                          className="btn-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl border-b-2 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" strokeWidth={2.3} />
                          <span>Синхронизировать</span>
                        </button>
                      ) : (
                        <Link
                          href="/auth"
                          onClick={() => {
                            setStatusPopoverOpen(false);
                            handleNavClick('/auth');
                          }}
                          className="btn-3d inline-flex min-h-10 items-center gap-1.5 rounded-xl border-b-2 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                        >
                          <span>Войти / Облако</span>
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={() => setStatusPopoverOpen(false)}
                        className="min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                      >
                        Закрыть
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={cycleTheme}
                aria-label="Переключить тему оформления"
                title={`Тема: ${currentTheme === 'light' ? 'Светлая' : currentTheme === 'dark' ? 'Тёмная' : 'Системная'}`}
                className="hidden h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:flex"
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

      <div id="main-content" className={`flex-1 ${!isPlayerRoute ? 'pb-6 md:pb-8' : ''}`}>
        {children}
      </div>

      {/* Minimalist, unobtrusive trust footer with dynamic PWA banner clearance */}
      {!isPlayerRoute && (
        <footer className="border-t border-[var(--border-default)]/80 bg-[var(--bg-primary)] pb-[calc(6rem+var(--pwa-banner-clearance,0px))] pt-5 md:pb-[calc(1.75rem+var(--pwa-banner-clearance,0px))]">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 text-xs text-[var(--text-muted)] sm:px-5">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <BrandLogoMono className="h-4 w-4 text-[var(--text-secondary)]" />
              <span>Konuş! · Практика без рекламы и штрафов</span>
            </span>
            <div className="flex flex-wrap items-center gap-4 font-bold">
              <Link
                href="/about"
                onClick={() => handleNavClick('/about')}
                className="transition hover:text-[var(--text-primary)]"
              >
                О проекте
              </Link>
              <Link
                href="/privacy"
                onClick={() => handleNavClick('/privacy')}
                className="transition hover:text-[var(--text-primary)]"
              >
                Приватность
              </Link>
              <Link
                href="/about#feedback"
                onClick={() => handleNavClick('/about')}
                className="transition hover:text-[var(--text-primary)]"
              >
                Обратная связь
              </Link>
            </div>
          </div>
        </footer>
      )}

      {/* Native-feeling 4-Tab Mobile Bottom Navigation Bar */}
      {!isPlayerRoute && (
        <nav
          aria-label="Мобильная навигация"
          className="pb-safe fixed inset-x-0 bottom-0 z-30 select-none border-t border-[var(--border-default)] bg-[var(--bg-surface)]/96 shadow-[0_-4px_20px_-10px_rgba(30,36,43,0.12)] backdrop-blur-md md:hidden"
        >
          <div className="mx-auto grid max-w-lg grid-cols-4 px-1 pt-1">
            <Link
              href="/"
              onClick={() => handleNavClick('/')}
              className={mobileLinkClass(isLearnActive)}
            >
              <span className={mobileIconWrapClass(isLearnActive)}>
                <Compass className="h-5 w-5" strokeWidth={isLearnActive ? 2.4 : 2} />
              </span>
              <span>Обучение</span>
            </Link>

            <Link
              href="/review"
              onClick={() => handleNavClick('/review')}
              className={mobileLinkClass(isReviewActive)}
            >
              <span className={mobileIconWrapClass(isReviewActive)}>
                <RotateCw className="h-5 w-5" strokeWidth={isReviewActive ? 2.4 : 2} />
              </span>
              <span>Повтор</span>
              {dueReviews.length > 0 && (
                <span className="absolute right-4 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-terracotta)] px-1 text-[9px] font-black text-white">
                  {dueReviews.length}
                </span>
              )}
            </Link>

            <Link
              href="/profile"
              onClick={() => handleNavClick('/profile')}
              className={mobileLinkClass(isProfileActive)}
            >
              <span className={mobileIconWrapClass(isProfileActive)}>
                <User className="h-5 w-5" strokeWidth={isProfileActive ? 2.4 : 2} />
              </span>
              <span>Профиль</span>
            </Link>

            <Link
              href="/settings"
              onClick={() => handleNavClick('/settings')}
              className={mobileLinkClass(isSettingsActive)}
            >
              <span className={mobileIconWrapClass(isSettingsActive)}>
                <Settings className="h-5 w-5" strokeWidth={isSettingsActive ? 2.4 : 2} />
              </span>
              <span>Настройки</span>
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
