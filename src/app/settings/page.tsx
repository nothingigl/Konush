'use client';

import {
  Gauge,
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
import {
  clearOfflineMediaCacheOnly,
  getOfflineCacheBreakdown,
  type OfflineCacheBreakdown,
} from '@/lib/pwa/offline';

export default function SettingsPage() {
  const {
    profile,
    unitProgressMap,
    setDailyGoalXp,
    setTheme,
    setSpeechRate,
    setFontScale,
    clearLocalData,
    deleteAccount,
    signOut,
  } = useAppState();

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
    setStatusMessage('Офлайн-кэш страниц и аудио очищен. Ваш прогресс обучения сохранён.');
  };

  const handleClearAllOfflineData = async () => {
    await clearOfflineMediaCacheOnly();
    await clearLocalData();
    await refreshStorageInfo();
    setStatusMessage('Офлайн-кэш и локальные данные очищены.');
  };

  const optionBtnClass = (active: boolean) =>
    `btn-3d inline-flex items-center gap-1.5 rounded-xl border border-b-3 px-4 py-2 text-sm font-bold transition ${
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
            Настройки
          </h1>
        </div>
        <p className="text-sm text-[#5C636B] dark:text-[#A8B0B8]">
          Управляйте дневной целью, темой оформления, скоростью озвучки, размером шрифта и
          офлайн-памятью.
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="animate-pop rounded-2xl border border-[#2E9E6B]/35 bg-[#2E9E6B]/12 px-4 py-3 text-xs font-bold text-[#1D6342] dark:border-[#44B983]/35 dark:bg-[#44B983]/15 dark:text-[#8EE0B9]"
        >
          {statusMessage}
        </div>
      )}

      {/* 1. Daily Goal */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Zap className="h-4 w-4 text-[#2E9E6B] dark:text-[#44B983]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">1. Цель дня (XP)</h2>
        </div>
        <p className="mt-1 text-xs text-[#5C636B] dark:text-[#A8B0B8]">
          Мягкая мотивация без штрафов и без сгорания «сердец»:
        </p>
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          {([10, 20, 30] as DailyGoalXp[]).map((goal) => (
            <button
              key={goal}
              type="button"
              onClick={() => {
                void setDailyGoalXp(goal);
                setStatusMessage(`Дневная цель изменена на ${goal} XP.`);
              }}
              className={optionBtnClass(profile.dailyGoalXp === goal)}
            >
              <Zap className="h-3.5 w-3.5 text-[#2E9E6B] dark:text-[#44B983]" strokeWidth={2.3} />
              <span>{goal} XP в день</span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Theme & Font scale */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Sliders className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">2. Внешний вид и доступность</h2>
        </div>

        <div className="mt-4">
          <div className="text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]">
            Тема оформления
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { key: 'light' as ThemePreference, label: 'Светлая', icon: Sun },
                { key: 'dark' as ThemePreference, label: 'Тёмная', icon: Moon },
                { key: 'system' as ThemePreference, label: 'Системная', icon: Monitor },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => void setTheme(t.key)}
                  className={optionBtnClass((profile.theme ?? 'system') === t.key)}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.2} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]">
            Масштаб шрифта
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { key: 'normal' as FontScalePreference, label: '100% (Обычный)' },
                { key: 'large' as FontScalePreference, label: '112% (Крупный)' },
                { key: 'xlarge' as FontScalePreference, label: '125% (Очень крупный)' },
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
            Скорость озвучки
          </div>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {(
              [
                { rate: 0.75 as SpeechRatePreference, label: '0.75x (Медленно)', icon: Gauge },
                { rate: 1.0 as SpeechRatePreference, label: '1.0x (Нормально)', icon: Volume2 },
                { rate: 1.15 as SpeechRatePreference, label: '1.15x (Быстро)', icon: Zap },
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

      {/* 3. Offline storage */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">
            3. Офлайн-данные и память устройства
          </h2>
        </div>
        <p className="mt-1.5 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
          Занято в хранилище браузера:{' '}
          <strong className="text-[#1E242B] dark:text-[#F1ECE4]">
            {storageInfo === null
              ? 'Вычисляется…'
              : storageInfo.quotaMb > 0
                ? `${storageInfo.usedMb.toFixed(2)} МБ из ${storageInfo.quotaMb.toFixed(0)} МБ`
                : 'Определяется браузером'}
          </strong>
        </p>
        {storageInfo && (
          <p className="mt-1 text-xs text-[#5C636B] dark:text-[#A8B0B8]">
            В офлайн-кэше: страниц — <strong>{storageInfo.contentEntries}</strong>, аудиоклипов —{' '}
            <strong>{storageInfo.audioEntries}</strong>.
          </p>
        )}
        {storageInfo?.quotaLow && (
          <div
            role="alert"
            className="mt-3 rounded-xl border border-[#E06D3B]/40 bg-[#E06D3B]/10 px-3.5 py-2.5 text-xs font-semibold text-[#963E1B] dark:border-[#EB8558]/40 dark:bg-[#EB8558]/12 dark:text-[#FAD0BC]"
          >
            Свободное место в хранилище браузера почти закончилось. Вы можете очистить офлайн-кэш
            кнопкой ниже — ваш прогресс при этом сохранится.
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
                    setStatusMessage(
                      granted
                        ? 'Постоянное хранение офлайн-данных разрешено браузером.'
                        : 'Хранилище управляется браузером автоматически.',
                    );
                  })
                  .catch(() => {
                    setStatusMessage('Браузер не разрешил постоянное хранение.');
                  });
              } else {
                setStatusMessage(
                  'Этот браузер управляет постоянным хранилищем автоматически (API persist не поддерживается).',
                );
              }
            }}
            className="btn-3d rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-65 dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
          >
            {isPersisted === true
              ? 'Постоянное хранение активно'
              : 'Запросить постоянное хранение (persist)'}
          </button>

          <button
            type="button"
            onClick={() => void handleClearMediaCacheOnly()}
            className="btn-3d rounded-xl border border-b-2 border-[#0D7C7B]/35 bg-[#0D7C7B]/10 px-4 py-2 text-xs font-bold text-[#0A5352] hover:bg-[#0D7C7B]/15 dark:border-[#2BB3B1]/35 dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]"
          >
            Очистить офлайн-кэш (сохранить прогресс)
          </button>

          <button
            type="button"
            onClick={() => void handleClearAllOfflineData()}
            className="btn-3d rounded-xl border border-b-2 border-[#E06D3B]/35 bg-[#E06D3B]/10 px-4 py-2 text-xs font-bold text-[#963E1B] hover:bg-[#E06D3B]/15 dark:border-[#EB8558]/35 dark:bg-[#EB8558]/15 dark:text-[#FAD0BC]"
          >
            Очистить все локальные данные
          </button>
        </div>
      </section>

      {/* 4. Account & Deletion */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#0D7C7B] dark:text-[#4DD0CE]" strokeWidth={2.3} />
          <h2 className="font-display text-lg font-extrabold">4. Аккаунт и конфиденциальность</h2>
        </div>
        <p className="mt-1.5 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
          Статус:{' '}
          <strong className="text-[#1E242B] dark:text-[#F1ECE4]">
            {profile.userId
              ? `Авторизован (${profile.email ?? profile.displayName})`
              : 'Гостевой режим (без регистрации)'}
          </strong>
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          {!profile.userId ? (
            <Link
              href="/auth"
              className="btn-3d rounded-xl border-b-3 border-[#085453] bg-[#0D7C7B] px-4 py-2 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
            >
              Войти или создать облачный профиль
            </Link>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-3d rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
              >
                Выйти из аккаунта
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="btn-3d rounded-xl border border-b-2 border-[#D14949]/40 bg-[#D14949]/10 px-4 py-2 text-xs font-bold text-[#9E2F2F] hover:bg-[#D14949]/15 dark:border-[#E46B6B]/40 dark:bg-[#E46B6B]/15 dark:text-[#F4A6A6]"
                >
                  Удалить аккаунт навсегда
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      void deleteAccount().then(() => {
                        setConfirmDelete(false);
                        setStatusMessage('Ваш аккаунт и все данные полностью удалены.');
                      });
                    }}
                    className="btn-3d rounded-xl border-b-3 border-[#A53232] bg-[#D14949] px-4 py-2 text-xs font-extrabold text-[#FFFDF9] hover:bg-[#BC3D3D]"
                  >
                    Да, удалить аккаунт (delete_my_account)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="text-xs font-bold text-[#5C636B] underline dark:text-[#A8B0B8]"
                  >
                    Отмена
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
