'use client';

import { Download, RefreshCw, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const INSTALL_DISMISS_KEY = 'konush_pwa_install_dismissed_v1';

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches === true
  );
}

function isIosSafariBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIos = /iPad|iPhone|iPod/.test(ua);
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return isIos && isSafari;
}

export function PwaRegister() {
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstallTip, setShowIosInstallTip] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Service Worker registration & update detection
    let removeControllerListener: (() => void) | null = null;
    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let refreshing = false;
      const handleControllerChange = () => {
        if (!hadController || refreshing) return;
        refreshing = true;
        window.location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
      removeControllerListener = () =>
        navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);

      navigator.serviceWorker
        .register('/sw.js')
        .then((registration) => {
          if (registration.waiting) {
            waitingWorkerRef.current = registration.waiting;
            setUpdateAvailable(true);
          }

          registration.addEventListener('updatefound', () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                waitingWorkerRef.current = installing;
                setUpdateAvailable(true);
              }
            });
          });
        })
        .catch(() => {
          // Service worker registration may be skipped in some dev setups
        });
    }

    // 2. PWA install prompt (Android Chrome / Edge) & iOS Safari tip
    const dismissed = (() => {
      try {
        return window.localStorage.getItem(INSTALL_DISMISS_KEY) === '1';
      } catch {
        return false;
      }
    })();

    const handleBeforeInstallPrompt = (e: Event) => {
      if (dismissed || isRunningStandalone()) return;
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setShowIosInstallTip(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    let iosTipTimer: number | null = null;
    if (!dismissed && !isRunningStandalone() && isIosSafariBrowser()) {
      iosTipTimer = window.setTimeout(() => {
        setShowIosInstallTip(true);
      }, 1500);
    }

    return () => {
      removeControllerListener?.();
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      if (iosTipTimer !== null) window.clearTimeout(iosTipTimer);
    };
  }, []);

  const dismissInstallBanner = () => {
    setDeferredPrompt(null);
    setShowIosInstallTip(false);
    try {
      window.localStorage.setItem(INSTALL_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    } else {
      dismissInstallBanner();
    }
  };

  const handleApplyUpdate = () => {
    if (waitingWorkerRef.current) {
      waitingWorkerRef.current.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  };

  return (
    <>
      {/* Update Available Toast — positioned above mobile bottom nav */}
      {updateAvailable && (
        <div
          role="status"
          className="animate-pop fixed inset-x-3 bottom-20 z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#0D7C7B]/35 bg-[#FFFDF9] px-4 py-3 text-xs font-bold text-[#1E242B] shadow-lg md:inset-x-auto md:right-5 md:bottom-5 dark:border-[#2BB3B1]/40 dark:bg-[#1C232B] dark:text-[#F1ECE4]"
        >
          <span className="inline-flex items-center gap-2">
            <RefreshCw
              className="h-4 w-4 shrink-0 text-[#0D7C7B] dark:text-[#4DD0CE]"
              strokeWidth={2.3}
            />
            <span>Доступна новая версия Konuş!</span>
          </span>
          <button
            type="button"
            onClick={handleApplyUpdate}
            className="btn-3d shrink-0 rounded-xl border-b-2 border-[#085453] bg-[#0D7C7B] px-3 py-1.5 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#0A6766]"
          >
            Обновить
          </button>
        </div>
      )}

      {/* Install PWA Banner (Android / Chrome) */}
      {!updateAvailable && deferredPrompt && (
        <div
          role="region"
          aria-label="Установить приложение Konuş!"
          className="animate-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9]/98 px-3.5 py-3 shadow-lg backdrop-blur-md md:inset-x-auto md:right-5 md:bottom-5 dark:border-[#2D3640] dark:bg-[#1C232B]/98"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
              <Smartphone className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                Установите Konuş!
              </div>
              <div className="truncate text-[11px] text-[#5C636B] dark:text-[#A8B0B8]">
                Быстрый запуск и уроки офлайн
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="btn-3d inline-flex items-center gap-1 rounded-xl border-b-2 border-[#085453] bg-[#0D7C7B] px-3 py-1.5 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#0A6766]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>Установить</span>
            </button>
            <button
              type="button"
              onClick={dismissInstallBanner}
              aria-label="Скрыть предложение установки"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Add to Home Screen Tip */}
      {!updateAvailable && !deferredPrompt && showIosInstallTip && (
        <div
          role="region"
          aria-label="Установка на iPhone"
          className="animate-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md items-center justify-between gap-2.5 rounded-2xl border border-[#E6DDD0] bg-[#FFFDF9]/98 px-3.5 py-3 shadow-lg backdrop-blur-md md:hidden dark:border-[#2D3640] dark:bg-[#1C232B]/98"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
              <Share className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-[11px] font-semibold leading-snug text-[#1E242B] dark:text-[#F1ECE4]">
              Установите <strong>Konuş!</strong> как приложение: нажмите <strong>Поделиться</strong>{' '}
              → <strong>На экран «Домой»</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={dismissInstallBanner}
            aria-label="Закрыть подсказку"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#838A92] hover:bg-[#F3ECE1] dark:hover:bg-[#242D37]"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
      )}
    </>
  );
}
