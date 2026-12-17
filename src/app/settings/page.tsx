'use client';

import {
  Gauge,
  Globe,
  HardDrive,
  Monitor,
  Moon,
  Settings,
  Shield,
  Sliders,
  Sun,
  Volume2,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import React, { useEffect, useState } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import type {
  DailyGoalXp,
  FontScalePreference,
  SpeechRatePreference,
  ThemePreference,
} from '@/lib/db/dexie';
import type { UiLang } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';
import {
  clearOfflineMediaCacheOnly,
  getOfflineCacheBreakdown,
  type OfflineCacheBreakdown,
} from '@/lib/pwa/offline';

export default function SettingsPage() {
  const {
    uiLang,
    profile,
    unitProgressMap,
    setUiLang,
    setDailyGoalXp,
    setTheme,
    setSpeechRate,
    setFontScale,
    clearLocalData,
    deleteAccount,
    signOut,
  } = useAppState();
  const { m, t } = useI18n();

  const [storageInfo, setStorageInfo] = useState<OfflineCacheBreakdown | null>(null);
  const [isPersisted, setIsPersisted] = useState<boolean | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshStorageInfo = async () => {
    const breakdown = await getOfflineCacheBreakdown();
    setStorageInfo(breakdown);
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      try {
        setIsPersisted(await navigator.storage.persisted());
      } catch {
        setIsPersisted(null);
      }
    }
  };

  useEffect(() => {
    let active = true;
    void getOfflineCacheBreakdown().then((breakdown) => {
      if (active) setStorageInfo(breakdown);
    });
    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      void navigator.storage
        .persisted()
        .then((granted) => {
          if (active) setIsPersisted(granted);
        })
        .catch(() => {
          // Ignore persisted() check errors
        });
    }
    return () => {
      active = false;
    };
  }, [unitProgressMap]);

  const handleClearMediaCacheOnly = async () => {
    await clearOfflineMediaCacheOnly();
    await refreshStorageInfo();
    setStatusMessage(m.settings.clearCacheDone);
  };

  const handleClearAllOfflineData = async () => {
    await clearOfflineMediaCacheOnly();
    await clearLocalData();
    await refreshStorageInfo();
    setStatusMessage(m.settings.clearAllDone);
  };

  const optionBtnClass = (active: boolean) =>
    `btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-3 px-4 py-2 text-sm font-bold transition ${
      active
        ? 'border-[#0D7C7B] bg-[#0D7C7B]/12 text-[#0A5352] dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]'
        : 'border-[#DDD2C3] bg-[#FAF6F0] text-[#1E242B] hover:border-[#0D7C7B]/50 dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#E5E0D8]'
    }`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <header className="space-y-1.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
            <Settings className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <h1 className="font-display text-2xl font-extrabold text-[#1E242B] sm:text-3xl dark:text-[#F1ECE4]">
            {m.settings.title}
          </h1>
        </div>
        <p className="text-sm text-[#5C636B] dark:text-[#A8B0B8]">{m.settings.subtitle}</p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="animate-pop rounded-2xl border border-[#2E9E6B]/35 bg-[#2E9E6B]/12 px-4 py-3 text-xs font-bold text-[#1D6342] dark:border-[#44B983]/35 dark:bg-[#44B983]/15 dark:text-[#8EE0B9]"
        >
          {statusMessage}
        </div>
      )}

      {/* 1. Interface & Instruction Language */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">1. {m.settings.languageSection}</h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#5C636B] dark:text-[#A8B0B8]">
          {m.settings.languageDesc}
        </p>
        <div
          className="mt-3.5 flex flex-wrap gap-2.5"
          role="radiogroup"
          aria-label={m.settings.languageSection}
        >
          {(
            [
              { code: 'ru' as UiLang, label: m.settings.langRu, badge: 'RU' },
              { code: 'kk' as UiLang, label: m.settings.langKk, badge: 'KK' },
            ] as const
          ).map((item) => {
            const active = uiLang === item.code;
            return (
              <button
                key={item.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  void setUiLang(item.code);
                  setStatusMessage(
                    item.code === 'kk' ? m.settings.langChangedKk : m.settings.langChangedRu,
                  );
                }}
                className={optionBtnClass(active)}
              >
                <span className="rounded-md bg-black/8 px-1.5 py-0.5 text-[11px] font-black tracking-wide dark:bg-white/10">
                  {item.badge}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Daily Goal */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#2E9E6B] dark:text-[#44B983]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">2. {m.settings.dailyGoalSection}</h2>
        </div>
        <p className="mt-1 text-xs text-[#5C636B] dark:text-[#A8B0B8]">
          {m.settings.dailyGoalDesc}
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          {([10, 20, 30] as DailyGoalXp[]).map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => {
                void setDailyGoalXp(goal);
                setStatusMessage(t('settings.dailyGoalUpdated', { goal }));
              }}
              className={optionBtnClass(profile.dailyGoalXp === goal)}
            >
              <Zap className="h-3.5 w-3.5 text-[#2E9E6B] dark:text-[#44B983]" strokeWidth={2.3} />
              <span>{t('settings.dailyGoalOption', { goal })}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. Theme & Font scale */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">3. {m.settings.appearanceSection}</h2>
        </div>

        <div className="mt-4">
          <div className="text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]">
            {m.settings.themeLabel}
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { key: 'light' as ThemePreference, label: m.settings.themeLight, icon: Sun },
                { key: 'dark' as ThemePreference, label: m.settings.themeDark, icon: Moon },
                { key: 'system' as ThemePreference, label: m.settings.themeSystem, icon: Monitor },
              ] as const
            ).map((themeItem) => {
              const Icon = themeItem.icon;
              return (
                <button
                  key={themeItem.key}
                  type="button"
                  onClick={() => void setTheme(themeItem.key)}
                  className={optionBtnClass((profile.theme ?? 'system') === themeItem.key)}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                  <span>{themeItem.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]">
            {m.settings.fontScaleLabel}
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { key: 'normal' as FontScalePreference, label: m.settings.fontNormal },
                { key: 'large' as FontScalePreference, label: m.settings.fontLarge },
                { key: 'xlarge' as FontScalePreference, label: m.settings.fontXlarge },
              ] as const
            ).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => void setFontScale(f.key)}
                className={optionBtnClass((profile.fontScale ?? 'normal') === f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]">
            {m.settings.speechRateLabel}
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { rate: 0.75 as SpeechRatePreference, label: m.settings.rateSlow, icon: Gauge },
                { rate: 1.0 as SpeechRatePreference, label: m.settings.rateNormal, icon: Volume2 },
                { rate: 1.15 as SpeechRatePreference, label: m.settings.rateFast, icon: Zap },
              ] as const
            ).map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.rate}
                  type="button"
                  onClick={() => void setSpeechRate(s.rate)}
                  className={optionBtnClass((profile.speechRate ?? 1.0) === s.rate)}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                  <span>{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Offline storage */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">4. {m.settings.offlineSection}</h2>
        </div>
        <p className="mt-1.5 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
          {m.settings.storageUsed}{' '}
          <strong className="text-[#1E242B] dark:text-[#F1ECE4]">
            {storageInfo === null
              ? m.settings.storageCalculating
              : storageInfo.quotaMb > 0
                ? t('settings.storageUsageValue', {
                    used: storageInfo.usedMb.toFixed(2),
                    quota: storageInfo.quotaMb.toFixed(0),
                  })
                : m.settings.storageBrowserManaged}
          </strong>
        </p>
        {storageInfo && (
          <p className="mt-1 text-xs text-[#5C636B] dark:text-[#A8B0B8]">
            {t('settings.cacheBreakdown', {
              pages: storageInfo.contentEntries,
              audio: storageInfo.audioEntries,
            })}
          </p>
        )}
        {storageInfo?.quotaLow && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#E06D3B]/40 bg-[#E06D3B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#963E1B] dark:border-[#EB8558]/40 dark:bg-[#EB8558]/12 dark:text-[#FAD0BC]"
          >
            {m.settings.quotaLowWarning}
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={isPersisted === true}
            onClick={() => {
              if (navigator.storage?.persist) {
                void navigator.storage
                  .persist()
                  .then((granted) => {
                    setIsPersisted(granted);
                    setStatusMessage(granted ? m.settings.persistGranted : m.settings.persistAuto);
                  })
                  .catch(() => {
                    setStatusMessage(m.settings.persistDenied);
                  });
              } else {
                setStatusMessage(m.settings.persistUnsupported);
              }
            }}
            className="btn-3d min-h-11 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-65 dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
          >
            {isPersisted === true ? m.settings.persistActive : m.settings.persistRequest}
          </button>

          <button
            type="button"
            onClick={() => void handleClearMediaCacheOnly()}
            className="btn-3d min-h-11 rounded-xl border border-b-2 border-[#0D7C7B]/35 bg-[#0D7C7B]/10 px-4 py-2 text-xs font-bold text-[#0A5352] hover:bg-[#0D7C7B]/15 dark:border-[#2BB3B1]/35 dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]"
          >
            {m.settings.clearCacheOnly}
          </button>

          <button
            type="button"
            onClick={() => void handleClearAllOfflineData()}
            className="btn-3d min-h-11 rounded-xl border border-b-2 border-[#E06D3B]/35 bg-[#E06D3B]/10 px-4 py-2 text-xs font-bold text-[#963E1B] hover:bg-[#E06D3B]/15 dark:border-[#EB8558]/35 dark:bg-[#EB8558]/15 dark:text-[#FAD0BC]"
          >
            {m.settings.clearAllLocal}
          </button>
        </div>
      </section>

      {/* 5. Account & Deletion */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">5. {m.settings.accountSection}</h2>
        </div>
        <p className="mt-1.5 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
          {m.settings.statusLabel}{' '}
          <strong className="text-[#1E242B] dark:text-[#F1ECE4]">
            {profile.userId
              ? t('settings.statusSignedIn', {
                  identity: profile.email ?? profile.displayName,
                })
              : m.settings.statusGuest}
          </strong>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!profile.userId ? (
            <Link
              href="/auth"
              className="btn-3d inline-flex min-h-11 items-center rounded-xl border-b-3 border-[#085453] bg-[#0D7C7B] px-4 py-2 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
            >
              {m.settings.signInOrCreate}
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-3d min-h-11 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
              >
                {m.settings.signOut}
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn-3d min-h-11 rounded-xl border border-b-2 border-[#D14949]/40 bg-[#D14949]/10 px-4 py-2 text-xs font-bold text-[#9E2F2F] hover:bg-[#D14949]/15 dark:border-[#E46B6B]/40 dark:bg-[#E46B6B]/15 dark:text-[#F4A6A6]"
                >
                  {m.settings.deleteAccount}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void deleteAccount().then(() => {
                        setConfirmDelete(false);
                        setStatusMessage(m.settings.accountDeleted);
                      });
                    }}
                    className="btn-3d min-h-11 rounded-xl border-b-3 border-[#A53232] bg-[#D14949] px-4 py-2 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#BC3D3D]"
                  >
                    {m.settings.confirmDeleteAccount}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-11 px-2 text-xs font-bold text-[#5C636B] underline dark:text-[#A8B0B8]"
                  >
                    {m.nav.cancel}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
