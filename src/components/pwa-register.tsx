'use client';

import { Download, RefreshCw, Share, Smartphone, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from '@/lib/i18n/use-i18n';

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
  const { m } = useI18n();
  const [updateAvailable, setUpdateAvailable] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosInstallTip, setShowIosInstallTip] = useState(false);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);

  const hasVisibleBanner = Boolean(updateAvailable || deferredPrompt || showIosInstallTip);

  // Reserve bottom scroll clearance on documentElement whenever a PWA bar is shown
  // so it never permanently covers chapter counters or lesson CTA buttons.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (hasVisibleBanner) {
      root.style.setProperty('--pwa-banner-clearance', '5.5rem');
    } else {
      root.style.removeProperty('--pwa-banner-clearance');
    }
    return () => {
      root.style.removeProperty('--pwa-banner-clearance');
    };
  }, [hasVisibleBanner]);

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
      {/* Update Available Toast — positioned cleanly with bottom clearance */}
      {updateAvailable && (
        <div
          role="status"
          className="animate-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl border border-[var(--accent-primary)]/40 bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] shadow-lg md:inset-x-auto md:bottom-4 md:left-4"
        >
          <span className="inline-flex items-center gap-2">
            <RefreshCw
              className="h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              strokeWidth={2.3}
            />
            <span>{m.pwa.updateAvailable}</span>
          </span>
          <button
            type="button"
            onClick={handleApplyUpdate}
            className="btn-3d min-h-10 shrink-0 rounded-xl border-b-2 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            {m.pwa.updateBtn}
          </button>
        </div>
      )}

      {/* Compact Non-Blocking Install PWA Bar (left-anchored on desktop so right-side badges & CTAs stay clear) */}
      {!updateAvailable && deferredPrompt && (
        <div
          role="region"
          aria-label={m.pwa.installAria}
          className="animate-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-sm items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/96 px-3.5 py-2.5 shadow-lg backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-4"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Smartphone className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div className="min-w-0">
              <div className="truncate font-display text-xs font-extrabold text-[var(--text-primary)]">
                {m.pwa.installTitle}
              </div>
              <div className="truncate text-[11px] text-[var(--text-secondary)]">
                {m.pwa.installSubtitle}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => void handleInstallClick()}
              className="btn-3d inline-flex min-h-10 items-center gap-1 rounded-xl border-b-2 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
            >
              <Download className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{m.pwa.installBtn}</span>
            </button>
            <button
              type="button"
              onClick={dismissInstallBanner}
              aria-label={m.pwa.dismissAria}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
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
          aria-label={m.pwa.iosAria}
          className="animate-pop fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-sm items-center justify-between gap-2.5 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/96 px-3.5 py-2.5 shadow-lg backdrop-blur-md md:hidden"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Share className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <p className="text-[11px] font-semibold leading-snug text-[var(--text-primary)]">
              {m.pwa.iosTipPrefix} <strong>Konuş!</strong> {m.pwa.iosTipMid}{' '}
              <strong>{m.pwa.iosShare}</strong> → <strong>{m.pwa.iosHome}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={dismissInstallBanner}
            aria-label={m.pwa.closeTipAria}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--text-muted)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>
      )}
    </>
  );
}
