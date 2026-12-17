'use client';

import {
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import { useI18n } from '@/lib/i18n/use-i18n';
import { toLocalDayString } from '@/lib/sync/merge';

const WEEKDAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const WEEKDAYS_KK = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];

function computeLongestStreak(activeDays: string[]): number {
  if (activeDays.length === 0) return 0;
  const sorted = [...new Set(activeDays)].sort();
  let best = 1;
  let current = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prevParts = sorted[i - 1]!.split('-').map((n) => Number.parseInt(n, 10));
    const currParts = sorted[i]!.split('-').map((n) => Number.parseInt(n, 10));
    const prevDate = Date.UTC(prevParts[0]!, prevParts[1]! - 1, prevParts[2]!);
    const currDate = Date.UTC(currParts[0]!, currParts[1]! - 1, currParts[2]!);
    const diffDays = Math.round((currDate - prevDate) / 86_400_000);
    if (diffDays === 1) {
      current++;
      if (current > best) best = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return best;
}

export default function StreakPage() {
  const { profile, dailyActivities, todayXp, streakDays } = useAppState();
  const { lang, pick } = useI18n();
  const todayStr = toLocalDayString();
  const [ty, tm, td] = todayStr.split('-').map((n) => Number.parseInt(n, 10));

  const [viewYear, setViewYear] = useState(ty!);
  const [viewMonth, setViewMonth] = useState(tm! - 1); // 0..11
  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);

  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';
  const weekdays = lang === 'kk' ? WEEKDAYS_KK : WEEKDAYS_RU;

  const activityByDay = useMemo(
    () => new Map(dailyActivities.map((d) => [d.day, d])),
    [dailyActivities],
  );

  const activeDayStrings = useMemo(
    () => dailyActivities.filter((d) => d.xp > 0).map((d) => d.day),
    [dailyActivities],
  );

  const longestStreak = useMemo(
    () => Math.max(streakDays, computeLongestStreak(activeDayStrings)),
    [activeDayStrings, streakDays],
  );

  const isTodayDone = todayXp > 0;

  // Build full monthly calendar grid (Monday-first)
  const firstOfMonth = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const leadingBlanks = (firstOfMonth.getDay() + 6) % 7; // Mon=0..Sun=6
  const monthLabel = firstOfMonth.toLocaleDateString(dateLocale, {
    month: 'long',
    year: 'numeric',
  });

  const isCurrentMonth = viewYear === ty! && viewMonth === tm! - 1;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const monthCells = Array.from({ length: leadingBlanks + daysInMonth }, (_, idx) => {
    if (idx < leadingBlanks) return null;
    const dayNum = idx - leadingBlanks + 1;
    const dt = new Date(viewYear, viewMonth, dayNum);
    const dayStr = toLocalDayString(dt);
    const act = activityByDay.get(dayStr);
    const isFuture =
      viewYear > ty! ||
      (viewYear === ty! && (viewMonth > tm! - 1 || (viewMonth === tm! - 1 && dayNum > td!)));
    return {
      dayStr,
      dayNum,
      xp: act?.xp ?? 0,
      lessons: act?.lessons ?? 0,
      isToday: dayStr === todayStr,
      isFuture,
    };
  });

  const selectedAct = activityByDay.get(selectedDayStr);
  const selectedParts = selectedDayStr.split('-').map((n) => Number.parseInt(n, 10));
  const selectedDateLabel = new Date(
    selectedParts[0]!,
    selectedParts[1]! - 1,
    selectedParts[2]!,
  ).toLocaleDateString(dateLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const streakDaysLabel =
    lang === 'kk'
      ? `${streakDays} күн`
      : `${streakDays} ${
          streakDays === 1 ? 'день' : streakDays >= 2 && streakDays <= 4 ? 'дня' : 'дней'
        }`;

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <div className="flex items-center justify-between gap-2 text-sm">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-1.5 font-bold text-[#0D7C7B] hover:underline dark:text-[#4DD0CE]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.3} />
          <span>{pick('Назад к карте уроков', 'Сабақтар картасына оралу')}</span>
        </Link>
        <Link
          href="/goal"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[#5C636B] hover:text-[#1E242B] dark:text-[#A8B0B8] dark:hover:text-[#F1ECE4]"
        >
          <Zap className="h-3.5 w-3.5 text-[#2E9E6B]" strokeWidth={2.3} />
          <span>{pick('Цель дня', 'Күндік мақсат')}</span>
        </Link>
      </div>

      {/* Hero Streak Summary */}
      <header className="surface-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-b-4 border-[#A84A22] bg-[#E06D3B] text-[#FFFDF9] shadow-sm">
              <Flame className="h-8 w-8" strokeWidth={2.2} />
            </div>
            <div>
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#C45526] dark:text-[#F09A72]">
                {pick('Серия дней подряд', 'Қатарынан күндер сериясы')}
              </div>
              <h1 className="mt-0.5 font-display text-3xl font-extrabold tabular-nums text-[#1E242B] sm:text-4xl dark:text-[#F1ECE4]">
                {streakDaysLabel}
              </h1>
              <p className="mt-1 text-xs font-semibold text-[#5C636B] dark:text-[#A8B0B8]">
                {isTodayDone
                  ? pick(
                      'Отлично! Сегодняшний день уже засчитан в серию.',
                      'Тамаша! Бүгінгі күн серияға есептелді.',
                    )
                  : pick(
                      'Пройдите хотя бы 1 урок сегодня, чтобы продлить серию.',
                      'Серияны жалғастыру үшін бүгін кемінде 1 сабақ өтіңіз.',
                    )}
              </p>
            </div>
          </div>

          <Link
            href="/lesson"
            className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2.3} />
            <span>
              {isTodayDone
                ? pick('Ещё один урок', 'Тағы бір сабақ')
                : pick('Продлить серию', 'Серияны жалғастыру')}
            </span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-[#E06D3B]/25 bg-[#E06D3B]/8 p-3.5 dark:border-[#EB8558]/25 dark:bg-[#EB8558]/10">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#C45526] dark:text-[#F09A72]">
              <Flame className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Текущая', 'Ағымдағы')}</span>
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {streakDays} {pick('дн.', 'күн')}
            </div>
          </div>

          <div className="rounded-2xl border border-[#0D7C7B]/25 bg-[#0D7C7B]/8 p-3.5 dark:border-[#2BB3B1]/25 dark:bg-[#2BB3B1]/10">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0D7C7B] dark:text-[#4DD0CE]">
              <Trophy className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Рекорд', 'Рекорд')}</span>
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {longestStreak} {pick('дн.', 'күн')}
            </div>
          </div>

          <div className="rounded-2xl border border-[#2E9E6B]/25 bg-[#2E9E6B]/8 p-3.5 dark:border-[#44B983]/25 dark:bg-[#44B983]/10">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#217C52] dark:text-[#6CD1A2]">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>{pick('Активных дней', 'Белсенді күндер')}</span>
            </div>
            <div className="mt-1 font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
              {activeDayStrings.length}
            </div>
          </div>
        </div>
      </header>

      {/* Interactive Monthly Calendar */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E06D3B]/12 text-[#C45526] dark:bg-[#EB8558]/16 dark:text-[#F09A72]">
              <CalendarIcon className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h2 className="font-display text-lg font-extrabold capitalize text-[#1E242B] dark:text-[#F1ECE4]">
              {monthLabel}
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label={pick('Предыдущий месяц', 'Алдыңғы ай')}
              className="btn-3d flex h-11 w-11 items-center justify-center rounded-xl border border-b-2 border-[#DDD2C3] bg-[#FAF6F0] text-[#1E242B] hover:bg-[#F3ECE1] dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2.3} />
            </button>
            <button
              type="button"
              disabled={isCurrentMonth}
              onClick={handleNextMonth}
              aria-label={pick('Следующий месяц', 'Келесі ай')}
              className="btn-3d flex h-11 w-11 items-center justify-center rounded-xl border border-b-2 border-[#DDD2C3] bg-[#FAF6F0] text-[#1E242B] hover:bg-[#F3ECE1] disabled:opacity-40 dark:border-[#36414D] dark:bg-[#242D37] dark:text-[#F1ECE4]"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2.3} />
            </button>
          </div>
        </div>

        {/* Weekday labels */}
        <div className="mt-5 grid grid-cols-7 gap-2 text-center text-[11px] font-extrabold uppercase tracking-wider text-[#838A92] dark:text-[#7D8792]">
          {weekdays.map((day) => (
            <div key={day}>{day}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="mt-2 grid grid-cols-7 gap-2">
          {monthCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`blank-${idx}`} className="h-12" />;
            }

            const active = cell.xp > 0;
            const goalMet = cell.xp >= profile.dailyGoalXp;
            const isSelected = cell.dayStr === selectedDayStr;

            return (
              <button
                key={cell.dayStr}
                type="button"
                onClick={() => setSelectedDayStr(cell.dayStr)}
                className={`flex h-12 flex-col items-center justify-center rounded-2xl border text-xs font-bold transition ${
                  cell.isFuture
                    ? 'border-dashed border-[#E6DDD0]/60 bg-transparent text-[#B8AFA3] dark:border-[#2D3640]/50 dark:text-[#4E5863]'
                    : goalMet
                      ? 'border-[#B6532A] bg-[#E06D3B] text-[#FFFDF9] shadow-xs'
                      : active
                        ? 'border-[#E06D3B]/45 bg-[#E06D3B]/18 text-[#963E1B] dark:border-[#EB8558]/40 dark:bg-[#EB8558]/20 dark:text-[#FAD0BC]'
                        : 'border-[#E6DDD0] bg-[#FAF6F0] text-[#5C636B] hover:border-[#D5C7B4] dark:border-[#2D3640] dark:bg-[#14191F]/70 dark:text-[#8F98A3]'
                } ${
                  isSelected
                    ? 'ring-2 ring-[#0D7C7B] ring-offset-2 ring-offset-[#FFFDF9] dark:ring-[#4DD0CE] dark:ring-offset-[#1C232B]'
                    : cell.isToday
                      ? 'ring-2 ring-[#E06D3B]/70 ring-offset-1 ring-offset-[#FFFDF9] dark:ring-offset-[#1C232B]'
                      : ''
                }`}
              >
                <span className="tabular-nums">{cell.dayNum}</span>
                {active && (
                  <span className="text-[9px] font-extrabold opacity-90">{cell.xp} XP</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected day details */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E6DDD0] bg-[#FAF6F0]/80 px-4 py-3 text-xs dark:border-[#2D3640] dark:bg-[#14191F]/60">
          <div>
            <div className="font-display text-sm font-extrabold capitalize text-[#1E242B] dark:text-[#F1ECE4]">
              {selectedDateLabel}
            </div>
            <div className="mt-0.5 text-[#5C636B] dark:text-[#A8B0B8]">
              {selectedAct && selectedAct.xp > 0
                ? pick(
                    `Набрано ${selectedAct.xp} XP · пройдено уроков: ${selectedAct.lessons}`,
                    `Жиналғаны: ${selectedAct.xp} XP · өтілген сабақ: ${selectedAct.lessons}`,
                  )
                : pick('В этот день занятий ещё не было', 'Бұл күні әлі жаттығу болмаған')}
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px] font-bold text-[#5C636B] dark:text-[#A8B0B8]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md bg-[#E06D3B]" />
              <span>{pick('Цель дня', 'Күндік мақсат')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-md border border-[#E06D3B]/50 bg-[#E06D3B]/25" />
              <span>{pick('Практика', 'Жаттығу')}</span>
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
