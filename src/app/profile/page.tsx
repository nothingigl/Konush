'use client';

import type { LucideIcon } from 'lucide-react';
import {
  ArrowRight,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Cloud,
  Flame,
  Gem,
  Lock,
  RefreshCw,
  Settings,
  Share2,
  Sparkles,
  Sprout,
  Star,
  Trophy,
  User,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React, { useState } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import { ShareProgressModal } from '@/components/share-progress-modal';
import { CHARACTERS_MAP, getCharacterName, getCharacterPersona } from '@/lib/content/characters';
import { useI18n } from '@/lib/i18n/use-i18n';
import { toLocalDayString } from '@/lib/sync/merge';

const WEEKDAY_SHORT_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAY_SHORT_KK = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];

export default function ProfilePage() {
  const {
    profile,
    unitProgressMap,
    dueReviews,
    dailyActivities,
    todayXp,
    streakDays,
    syncStatus,
    setDisplayName,
    setAvatarKey,
    triggerSync,
    signOut,
  } = useAppState();
  const { lang, pick } = useI18n();

  const [nameOverride, setNameOverride] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);

  const nameInput = nameOverride ?? profile.displayName;
  const persona = getCharacterPersona(profile.avatarKey || 'elif');
  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';
  const weekdays = lang === 'kk' ? WEEKDAY_SHORT_KK : WEEKDAY_SHORT_RU;

  const completedUnitsCount = Object.values(unitProgressMap).filter(
    (u) => u.completedAt !== null,
  ).length;
  const totalXp = dailyActivities.reduce((acc, d) => acc + d.xp, 0);
  const totalLessons = dailyActivities.reduce((acc, d) => acc + d.lessons, 0);

  // Build 28-day habit calendar aligned to Monday..Sunday rows
  const activityByDay = new Map(dailyActivities.map((d) => [d.day, d]));
  const todayStr = toLocalDayString();
  const [ty, tm, td] = todayStr.split('-').map((n) => Number.parseInt(n, 10));
  const todayDate = new Date(ty!, tm! - 1, td!);
  // JS getDay(): 0=Sun..6=Sat -> Monday=0..Sunday=6
  const todayMondayIdx = (todayDate.getDay() + 6) % 7;
  // End of current week (Sunday) so the 4-week grid aligns cleanly under Пн..Вс / Дс..Жс
  const endOffsetFromToday = 6 - todayMondayIdx;
  const calendarDays = Array.from({ length: 28 }, (_, idx) => {
    const offsetFromToday = endOffsetFromToday - (27 - idx);
    const dt = new Date(ty!, tm! - 1, td! + offsetFromToday);
    const dayStr = toLocalDayString(dt);
    const act = activityByDay.get(dayStr);
    return {
      dayStr,
      dayNum: dt.getDate(),
      monthShort: dt.toLocaleDateString(dateLocale, { month: 'short' }),
      xp: act?.xp ?? 0,
      lessons: act?.lessons ?? 0,
      isToday: dayStr === todayStr,
      isFuture: offsetFromToday > 0,
    };
  });

  const badges: Array<{
    id: string;
    icon: LucideIcon;
    title: string;
    desc: string;
    earned: boolean;
  }> = [
    {
      id: 'first-lesson',
      icon: Sprout,
      title: pick('Первый шаг', 'Алғашқы қадам'),
      desc: pick('Пройти хотя бы 1 мини-игру', 'Кемінде 1 шағын ойынды өту'),
      earned: totalLessons >= 1 || totalXp > 0,
    },
    {
      id: 'streak-3',
      icon: Flame,
      title: pick('Серия 3 дня', '3 күндік серия'),
      desc: pick('Заниматься 3 дня подряд', 'Қатарынан 3 күн жаттығу'),
      earned: streakDays >= 3,
    },
    {
      id: 'streak-7',
      icon: Zap,
      title: pick('Серия 7 дней', '7 күндік серия'),
      desc: pick('Целая неделя без пропусков', 'Бір апта бойы үзбей жаттығу'),
      earned: streakDays >= 7,
    },
    {
      id: 'streak-14',
      icon: Star,
      title: pick('Серия 14 дней', '14 күндік серия'),
      desc: pick('Две недели стабильной практики', 'Екі апта тұрақты тәжірибе'),
      earned: streakDays >= 14,
    },
    {
      id: 'unit-master',
      icon: Trophy,
      title: pick('Первый юнит', 'Алғашқы юнит'),
      desc: pick('Закрыть все 4 навыка юнита', 'Юниттің барлық 4 дағдысын аяқтау'),
      earned: completedUnitsCount >= 1,
    },
    {
      id: 'xp-100',
      icon: Gem,
      title: '100 XP',
      desc: pick('Набрать 100 очков опыта', '100 тәжірибе ұпайын жинау'),
      earned: totalXp >= 100,
    },
  ];

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    await setDisplayName(nameInput);
    setNameOverride(null);
    setStatusMessage(pick('Профиль обновлён!', 'Профиль жаңартылды!'));
  };

  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  const handleSyncClick = () => {
    if (!profile.userId) {
      setSyncNotice(
        pick(
          'Войдите в аккаунт, чтобы синхронизировать прогресс с облаком.',
          'Прогресті бұлтпен синхрондау үшін аккаунтқа кіріңіз.',
        ),
      );
      return;
    }
    setSyncNotice(null);
    void triggerSync();
  };

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      {/* Profile header card */}
      <section className="surface-card rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="h-17 w-17 shrink-0 overflow-hidden rounded-[22px] border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-md">
              <Image
                src={persona.avatar}
                alt={getCharacterName(persona, lang)}
                width={68}
                height={68}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-primary)]">
                {profile.userId ? (
                  <>
                    <Cloud className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>{pick('Облачный профиль', 'Бұлттық профиль')}</span>
                  </>
                ) : (
                  <>
                    <User className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>{pick('Гостевой профиль', 'Қонақ профилі')}</span>
                  </>
                )}
              </span>
              <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[var(--text-primary)]">
                {profile.displayName}
              </h1>
              {profile.email && (
                <p className="text-xs text-[var(--text-secondary)]">{profile.email}</p>
              )}
            </div>
          </div>

          <div className="grid w-full grid-cols-[1fr_1fr_auto] gap-2 sm:flex sm:w-auto sm:flex-wrap">
            {profile.userId ? (
              <button
                type="button"
                onClick={() => void signOut()}
                className="btn-3d col-span-3 inline-flex min-h-11 items-center justify-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] sm:col-span-1"
              >
                {pick('Выйти', 'Шығу')}
              </button>
            ) : (
              <Link
                href="/auth"
                className="btn-3d btn-sheen col-span-3 inline-flex min-h-11 items-center justify-center rounded-xl border-b-3 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] sm:col-span-1"
              >
                {pick('Войти / Облако', 'Кіру / Бұлт')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="btn-3d inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-b-2 border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] px-3 py-2 text-xs font-extrabold text-[var(--accent-primary-text)] hover:opacity-90"
            >
              <Share2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.3} />
              <span>{pick('Поделиться', 'Бөлісу')}</span>
            </button>
            <button
              type="button"
              onClick={handleSyncClick}
              className="btn-3d inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <RefreshCw
                className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                strokeWidth={2.2}
              />
              <span>
                {profile.userId
                  ? `${pick('Синхр.', 'Синхр.')} (${syncStatus.pendingCount})`
                  : pick('Синхр.', 'Синхр.')}
              </span>
            </button>
            <Link
              href="/settings"
              aria-label={pick('Настройки', 'Баптаулар')}
              title={pick('Настройки', 'Баптаулар')}
              className="btn-3d inline-flex h-11 w-11 items-center justify-center rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] sm:w-auto sm:gap-1.5 sm:px-3.5"
            >
              <Settings className="h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span className="hidden text-xs font-bold sm:inline">
                {pick('Настройки', 'Баптаулар')}
              </span>
            </Link>
          </div>
        </div>

        {syncNotice && (
          <div
            role="status"
            className="animate-pop mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--accent-primary)]/30 bg-[var(--accent-primary-soft)] px-4 py-2.5 text-xs font-bold text-[var(--accent-primary-text)]"
          >
            <span>{syncNotice}</span>
            <Link href="/auth" className="underline underline-offset-2 hover:opacity-80">
              {pick('Войти →', 'Кіру →')}
            </Link>
          </div>
        )}

        {/* Stat tiles — clean numbers, no awkward wrapping */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#E06D3B]/25 bg-[#E06D3B]/8 p-4 dark:border-[#EB8558]/25 dark:bg-[#EB8558]/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#C45526] dark:text-[#F09A72]">
              <Flame className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Серия дней', 'Күндер сериясы')}</span>
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {streakDays}{' '}
              <span className="text-base font-bold text-[#5C636B] dark:text-[#A8B0B8]">
                {pick('дн.', 'күн')}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#2E9E6B]/25 bg-[#2E9E6B]/8 p-4 dark:border-[#44B983]/25 dark:bg-[#44B983]/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#217C52] dark:text-[#6CD1A2]">
              <Zap className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Сегодня XP', 'Бүгінгі XP')}</span>
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {todayXp}{' '}
              <span className="text-base font-bold text-[#5C636B] dark:text-[#A8B0B8]">
                / {profile.dailyGoalXp}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#0D7C7B]/25 bg-[#0D7C7B]/8 p-4 dark:border-[#2BB3B1]/25 dark:bg-[#2BB3B1]/10">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#0D7C7B] dark:text-[#4DD0CE]">
              <Trophy className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Всего XP', 'Барлық XP')}</span>
            </div>
            <div className="mt-2 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {totalXp}
            </div>
          </div>

          <div className="rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0] p-4 dark:border-[#2D3640] dark:bg-[#242D37]/60">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#5C636B] dark:text-[#A8B0B8]">
              <CheckCircle2
                className="h-3.5 w-3.5 text-[#2E9E6B] dark:text-[#44B983]"
                strokeWidth={2.3}
              />
              <span>{pick('Пройдено юнитов', 'Өтілген юниттер')}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
                {completedUnitsCount}
              </span>
              <span className="text-[11px] font-bold text-[#5C636B] dark:text-[#A8B0B8]">
                {pick('повтор:', 'қайталау:')} {dueReviews.length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* First-time Empty State CTA when user has not started yet */}
      {totalLessons === 0 && totalXp === 0 && (
        <section className="surface-card flex flex-col items-start justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
              <Sparkles className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                {pick('Ваш трекер ждёт первого урока', 'Трекеріңіз алғашқы сабақты күтіп тұр')}
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                {pick(
                  'Пройдите короткую мини-игру за 3 минуты — откроется первый значок и начнётся серия дней.',
                  '3 минуттық қысқа ойыннан өтіңіз — алғашқы белгіше ашылып, күндер сериясы басталады.',
                )}
              </p>
            </div>
          </div>
          <Link
            href="/lesson"
            className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            <span>{pick('Начать первый урок', 'Алғашқы сабақты бастау')}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
          </Link>
        </section>
      )}

      {/* 28-Day Habit Tracker Calendar */}
      <section className="surface-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]">
              <Calendar className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[var(--text-primary)]">
                {pick('Трекер практики (4 недели)', 'Жаттығу трекері (4 апта)')}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {pick(
                  'Сегодняшний день выделен тёплой рамкой.',
                  'Бүгінгі күн жылы жиекпен белгіленген.',
                )}
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)]">
            {pick('Уроков пройдено:', 'Өтілген сабақтар:')}{' '}
            <strong className="text-[var(--text-primary)]">{totalLessons}</strong>
          </span>
        </div>

        {/* Weekday header */}
        <div className="mt-5 grid grid-cols-7 gap-1.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] sm:gap-2">
          {weekdays.map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {calendarDays.map((item) => {
            const active = item.xp > 0;
            const goalMet = item.xp >= profile.dailyGoalXp;
            return (
              <div
                key={item.dayStr}
                title={pick(
                  `${item.dayNum} ${item.monthShort} (${item.dayStr}): ${item.xp} XP, уроков: ${item.lessons}`,
                  `${item.dayNum} ${item.monthShort} (${item.dayStr}): ${item.xp} XP, сабақ: ${item.lessons}`,
                )}
                className={`relative flex min-w-0 flex-col items-center justify-center rounded-xl border px-0.5 py-2 text-xs font-bold transition sm:rounded-2xl sm:py-2.5 ${
                  item.isFuture
                    ? 'border-dashed border-[var(--border-default)] bg-transparent text-[var(--text-muted)] opacity-55'
                    : goalMet
                      ? 'border-[var(--accent-olive-lip)] bg-[var(--accent-olive)] text-white shadow-xs'
                      : active
                        ? 'border-[var(--accent-olive)]/40 bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                } ${
                  item.isToday
                    ? 'ring-2 ring-[var(--accent-terracotta)] ring-offset-2 ring-offset-[var(--bg-surface)]'
                    : ''
                }`}
              >
                <span className="tabular-nums">{item.dayNum}</span>
                <span className="mt-0.5 max-w-full truncate text-[10px] font-extrabold opacity-85">
                  {item.isFuture ? '' : item.xp > 0 ? `${item.xp}` : item.isToday ? '•' : '·'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Badges — crisp unlocked vs locked depth */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E06D3B]/12 text-[#C45526] dark:bg-[#EB8558]/16 dark:text-[#F09A72]">
              <Award className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
              {pick('Значки достижений', 'Жетістік белгішелері')}
            </h2>
          </div>
          <span className="text-xs font-bold text-[#5C636B] dark:text-[#A8B0B8]">
            {pick(
              `Открыто ${badges.filter((b) => b.earned).length} из ${badges.length}`,
              `Ашылғаны: ${badges.filter((b) => b.earned).length} / ${badges.length}`,
            )}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {badges.map((b) => {
            const BadgeIcon = b.icon;
            return (
              <div
                key={b.id}
                className={`relative flex items-center gap-3.5 rounded-2xl border p-4 transition ${
                  b.earned
                    ? 'border-[#E06D3B]/45 border-b-4 bg-gradient-to-b from-[#FFFDF9] to-[#FDF4EB] shadow-xs dark:border-[#EB8558]/40 dark:from-[#242B33] dark:to-[#1F252C]'
                    : 'border-dashed border-[#DDD2C3] bg-[#FAF6F0]/60 dark:border-[#2D3640] dark:bg-[#14191F]/40'
                }`}
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    b.earned
                      ? 'bg-[#E06D3B] text-[#FFFDF9] shadow-xs dark:bg-[#EB8558] dark:text-[#14191F]'
                      : 'bg-[#EDE6DA] text-[#8E867B] dark:bg-[#242D37] dark:text-[#66707B]'
                  }`}
                >
                  <BadgeIcon className="h-5 w-5" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate font-display text-sm font-extrabold ${
                        b.earned
                          ? 'text-[#1E242B] dark:text-[#F1ECE4]'
                          : 'text-[#6C737B] dark:text-[#8F98A3]'
                      }`}
                    >
                      {b.title}
                    </span>
                    {b.earned ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#2E9E6B]" strokeWidth={2.8} />
                    ) : (
                      <Lock
                        className="h-3 w-3 shrink-0 text-[#9B9388] dark:text-[#66707B]"
                        strokeWidth={2.2}
                      />
                    )}
                  </div>
                  <div className="mt-0.5 text-xs leading-snug text-[#5C636B] dark:text-[#8F98A3]">
                    {b.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Avatar & Name Quick Editor */}
      <section className="surface-card rounded-3xl p-6">
        <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
          {pick('Персонаж и имя профиля', 'Кейіпкер және профиль аты')}
        </h2>

        <div className="mt-3 flex flex-wrap gap-2.5">
          {Object.values(CHARACTERS_MAP).map((c) => {
            const active = profile.avatarKey === c.id;
            const cName = getCharacterName(c, lang);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => void setAvatarKey(c.id)}
                className={`btn-3d flex min-h-11 items-center gap-2 rounded-2xl border border-b-3 px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? 'border-[#0D7C7B] bg-[#0D7C7B]/10 text-[#0D7C7B] dark:border-[#2BB3B1] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]'
                    : 'border-[#E6DDD0] bg-[#FAF6F0] text-[#1E242B] hover:border-[#D5C7B4] dark:border-[#2D3640] dark:bg-[#242D37] dark:text-[#E5E0D8]'
                }`}
              >
                <span className="h-8 w-8 shrink-0 overflow-hidden rounded-xl">
                  <Image
                    src={c.avatar}
                    alt={cName}
                    width={32}
                    height={32}
                    className="h-full w-full object-cover"
                  />
                </span>
                <span>{cName}</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => void handleSaveName(e)}
          className="mt-4 flex flex-wrap items-end gap-3"
        >
          <div className="min-w-52 flex-1">
            <label
              htmlFor="profileName"
              className="block text-xs font-bold uppercase tracking-wide text-[#5C636B] dark:text-[#A8B0B8]"
            >
              {pick('Отображаемое имя', 'Көрсетілетін есім')}
            </label>
            <input
              id="profileName"
              type="text"
              value={nameInput}
              onChange={(e) => setNameOverride(e.target.value)}
              className="mt-1.5 min-h-11 w-full rounded-xl border border-[#DDD2C3] bg-[#FAF6F0] px-3.5 py-2.5 text-base font-semibold text-[#1E242B] focus:border-[#0D7C7B] focus:bg-[#FFFDF9] dark:border-[#36414D] dark:bg-[#14191F] dark:text-[#F1ECE4] dark:focus:border-[#2BB3B1]"
            />
          </div>
          <button
            type="submit"
            className="btn-3d min-h-11 rounded-xl border-b-3 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            {pick('Сохранить', 'Сақтау')}
          </button>
        </form>

        {statusMessage && (
          <p role="status" className="mt-2.5 text-xs font-bold text-[#2E9E6B] dark:text-[#44B983]">
            {statusMessage}
          </p>
        )}
      </section>

      <ShareProgressModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        displayName={profile.displayName}
        course={profile.preferredCourse}
        persona={persona}
        streakDays={streakDays}
        totalXp={totalXp}
        completedUnitsCount={completedUnitsCount}
        earnedBadgesCount={badges.filter((b) => b.earned).length}
        totalBadgesCount={badges.length}
      />
    </main>
  );
}
