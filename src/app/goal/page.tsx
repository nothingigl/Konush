'use client';

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Flame,
  RotateCw,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import type { DailyGoalXp } from '@/lib/db/dexie';
import { useI18n } from '@/lib/i18n/use-i18n';
import { toLocalDayString } from '@/lib/sync/merge';

const GOAL_TIERS: Array<{
  xp: DailyGoalXp;
  name_ru: string;
  name_kk: string;
  desc_ru: string;
  desc_kk: string;
}> = [
  {
    xp: 10,
    name_ru: 'Лёгкий темп',
    name_kk: 'Жеңіл қарқын',
    desc_ru: '1 мини-урок · 3–5 минут в день',
    desc_kk: '1 шағын сабақ · күніне 3–5 минут',
  },
  {
    xp: 20,
    name_ru: 'Оптимально',
    name_kk: 'Оңтайлы',
    desc_ru: '2 мини-урока · 7–10 минут в день',
    desc_kk: '2 шағын сабақ · күніне 7–10 минут',
  },
  {
    xp: 30,
    name_ru: 'Интенсив',
    name_kk: 'Қарқынды',
    desc_ru: '3 мини-урока · 15 минут в день',
    desc_kk: '3 шағын сабақ · күніне 15 минут',
  },
];

export default function GoalPage() {
  const { profile, dailyActivities, dueReviews, todayXp, streakDays, setDailyGoalXp } =
    useAppState();
  const { lang, pick } = useI18n();
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const todayStr = toLocalDayString();
  const activityByDay = useMemo(
    () => new Map(dailyActivities.map((d) => [d.day, d])),
    [dailyActivities],
  );
  const todayLessons = activityByDay.get(todayStr)?.lessons ?? 0;

  const goalXp = profile.dailyGoalXp;
  const pct = goalXp > 0 ? Math.min(100, Math.round((todayXp / goalXp) * 100)) : 0;
  const remainingXp = Math.max(0, goalXp - todayXp);
  const goalReached = todayXp >= goalXp;
  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';

  // Build last 7 days bar chart data
  const [ty, tm, td] = todayStr.split('-').map((n) => Number.parseInt(n, 10));
  const last7Days = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const offset = 6 - idx;
      const dt = new Date(ty!, tm! - 1, td! - offset);
      const dayStr = toLocalDayString(dt);
      const act = activityByDay.get(dayStr);
      return {
        dayStr,
        label: dt.toLocaleDateString(dateLocale, { weekday: 'short' }),
        xp: act?.xp ?? 0,
        isToday: dayStr === todayStr,
      };
    });
  }, [activityByDay, dateLocale, td, tm, todayStr, ty]);

  const chartMax = Math.max(goalXp, ...last7Days.map((d) => d.xp), 10);

  // SVG Ring dimensions
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  const quests = [
    {
      id: 'lesson',
      title: pick('Пройти хотя бы 1 урок сегодня', 'Бүгін кемінде 1 сабақ өту'),
      progressText: `${Math.min(1, todayLessons)} / 1`,
      done: todayLessons >= 1 || todayXp > 0,
      href: '/lesson',
      cta: pick('К уроку', 'Сабаққа'),
    },
    {
      id: 'xp-goal',
      title: pick(`Набрать дневную цель (${goalXp} XP)`, `Күндік мақсатты орындау (${goalXp} XP)`),
      progressText: `${todayXp} / ${goalXp} XP`,
      done: goalReached,
      href: '/lesson',
      cta: pick('Набрать XP', 'XP жинау'),
    },
    {
      id: 'reviews',
      title: pick('Закрыть срочные повторения на сегодня', 'Бүгінгі шұғыл қайталауларды аяқтау'),
      progressText:
        dueReviews.length === 0
          ? pick('Готово', 'Дайын')
          : pick(`Осталось: ${dueReviews.length}`, `Қалғаны: ${dueReviews.length}`),
      done: dueReviews.length === 0,
      href: '/review',
      cta: pick('Повторить', 'Қайталау'),
    },
  ];

  const handleSelectGoal = async (xp: DailyGoalXp) => {
    await setDailyGoalXp(xp);
    setSavedNotice(
      pick(`Дневная цель обновлена: ${xp} XP в день`, `Күндік мақсат жаңартылды: күніне ${xp} XP`),
    );
    setTimeout(() => setSavedNotice(null), 2600);
  };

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
          href="/streak"
          className="inline-flex min-h-11 items-center gap-1 text-xs font-bold text-[#5C636B] hover:text-[#1E242B] dark:text-[#A8B0B8] dark:hover:text-[#F1ECE4]"
        >
          <Flame className="h-3.5 w-3.5 text-[#E06D3B]" strokeWidth={2.3} />
          <span>{pick(`Серия: ${streakDays} дн.`, `Серия: ${streakDays} күн`)}</span>
        </Link>
      </div>

      {/* Hero Ring + Today Progress */}
      <header className="surface-card rounded-3xl p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            {/* Circular Progress Ring */}
            <div className="relative flex h-34 w-34 shrink-0 items-center justify-center">
              <svg className="h-34 w-34 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  className="stroke-[#EDE6DA] dark:stroke-[#242D37]"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="stroke-[#2E9E6B] transition-all duration-700 ease-out dark:stroke-[#44B983]"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-extrabold tabular-nums text-[#1E242B] dark:text-[#F1ECE4]">
                  {todayXp}
                </span>
                <span className="text-[11px] font-bold text-[#5C636B] dark:text-[#A8B0B8]">
                  {pick(`из ${goalXp} XP`, `/ ${goalXp} XP`)}
                </span>
              </div>
            </div>

            <div className="text-center sm:text-left">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#2E9E6B]/12 px-3 py-1 text-xs font-extrabold text-[#217C52] dark:bg-[#44B983]/16 dark:text-[#6CD1A2]">
                {goalReached ? (
                  <>
                    <Trophy className="h-3.5 w-3.5" strokeWidth={2.3} />
                    <span>{pick('Цель дня выполнена!', 'Күндік мақсат орындалды!')}</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-3.5 w-3.5" strokeWidth={2.3} />
                    <span>{pick('Цель на сегодня', 'Бүгінгі мақсат')}</span>
                  </>
                )}
              </div>

              <h1 className="mt-2 font-display text-2xl font-extrabold text-[#1E242B] sm:text-3xl dark:text-[#F1ECE4]">
                {goalReached
                  ? todayXp > goalXp
                    ? pick(
                        `Сверх плана: +${todayXp - goalXp} XP`,
                        `Жоспардан тыс: +${todayXp - goalXp} XP`,
                      )
                    : pick('Отличный темп сегодня!', 'Бүгінгі қарқыныңыз тамаша!')
                  : pick(`Осталось ${remainingXp} XP`, `${remainingXp} XP қалды`)}
              </h1>
              <p className="mt-1 text-sm text-[#5C636B] dark:text-[#A8B0B8]">
                {goalReached
                  ? pick(
                      'Вы уже выполнили дневную норму. Можно закрепить слова или отдохнуть до завтра.',
                      'Сіз күндік межені орындадыңыз. Сөздерді бекітуге немесе ертеңге дейін демалуға болады.',
                    )
                  : pick(
                      'Каждый завершённый навык даёт +10 XP и укрепляет привычку.',
                      'Әр аяқталған дағды +10 XP береді және дағдыны нығайтады.',
                    )}
              </p>
            </div>
          </div>

          <Link
            href="/lesson"
            className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-2 rounded-2xl border-b-4 border-[#085453] bg-[#0D7C7B] px-5 py-3 text-sm font-extrabold text-[#FFFDF9] hover:bg-[#0A6766] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]"
          >
            <Sparkles className="h-4 w-4" strokeWidth={2.3} />
            <span>{pick('К уроку', 'Сабаққа')}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
          </Link>
        </div>
      </header>

      {/* Daily Quests Checklist */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0D7C7B]/12 text-[#0D7C7B] dark:bg-[#2BB3B1]/15 dark:text-[#4DD0CE]">
            <Target className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
            {pick('Задачи на сегодня', 'Бүгінгі тапсырмалар')}
          </h2>
        </div>

        <div className="mt-4 space-y-2.5">
          {quests.map((q) => (
            <div
              key={q.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 transition ${
                q.done
                  ? 'border-[#2E9E6B]/35 bg-[#2E9E6B]/8 dark:border-[#44B983]/30 dark:bg-[#44B983]/10'
                  : 'border-[#E6DDD0] bg-[#FAF6F0]/70 dark:border-[#2D3640] dark:bg-[#14191F]/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    q.done
                      ? 'bg-[#2E9E6B] text-[#FFFDF9]'
                      : 'border-2 border-[#D5C7B4] bg-[#FFFDF9] text-transparent dark:border-[#36414D] dark:bg-[#1C232B]'
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <div>
                  <div className="text-sm font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                    {q.title}
                  </div>
                  <div className="text-xs font-bold text-[#5C636B] dark:text-[#A8B0B8]">
                    {q.progressText}
                  </div>
                </div>
              </div>

              {!q.done && (
                <Link
                  href={q.href}
                  className="btn-3d inline-flex min-h-10 items-center gap-1 rounded-xl border border-b-2 border-[#DDD2C3] bg-[#FFFDF9] px-3 py-1.5 text-xs font-extrabold text-[#0D7C7B] hover:border-[#0D7C7B]/50 dark:border-[#36414D] dark:bg-[#1C232B] dark:text-[#4DD0CE]"
                >
                  <span>{q.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.3} />
                </Link>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 7-Day XP Bar Chart */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2E9E6B]/12 text-[#217C52] dark:bg-[#44B983]/15 dark:text-[#6CD1A2]">
              <Zap className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
              {pick('Опыт за последние 7 дней', 'Соңғы 7 күндегі тәжірибе')}
            </h2>
          </div>
          <span className="text-xs font-bold text-[#5C636B] dark:text-[#A8B0B8]">
            {pick(`Цель: ${goalXp} XP/день`, `Мақсат: күніне ${goalXp} XP`)}
          </span>
        </div>

        <div className="relative mt-6">
          {/* Dashed daily goal reference line */}
          <div
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#0D7C7B]/45 dark:border-[#4DD0CE]/40"
            style={{ bottom: `${Math.round((goalXp / chartMax) * 112) + 28}px` }}
          />

          <div className="grid grid-cols-7 items-end gap-2 sm:gap-3">
            {last7Days.map((day) => {
              const barPx = day.xp > 0 ? Math.max(12, Math.round((day.xp / chartMax) * 112)) : 6;
              const met = day.xp >= goalXp;
              return (
                <div key={day.dayStr} className="flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-extrabold tabular-nums text-[#5C636B] dark:text-[#A8B0B8]">
                    {day.xp > 0 ? day.xp : ''}
                  </span>
                  <div className="flex h-28 w-full items-end justify-center">
                    <div
                      style={{ height: `${barPx}px` }}
                      className={`w-full max-w-9 rounded-t-xl transition-all duration-500 ${
                        met
                          ? 'bg-[#2E9E6B] dark:bg-[#44B983]'
                          : day.xp > 0
                            ? 'bg-[#0D7C7B]/65 dark:bg-[#2BB3B1]/65'
                            : 'bg-[#EDE6DA] dark:bg-[#242D37]'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-extrabold uppercase ${
                      day.isToday
                        ? 'text-[#E06D3B] dark:text-[#F09A72]'
                        : 'text-[#6C737B] dark:text-[#8F98A3]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Change Daily Goal right here */}
      <section className="surface-card rounded-3xl p-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E06D3B]/12 text-[#C45526] dark:bg-[#EB8558]/16 dark:text-[#F09A72]">
              <RotateCw className="h-4 w-4" strokeWidth={2.2} />
            </span>
            <h2 className="font-display text-lg font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
              {pick('Изменить цель дня', 'Күндік мақсатты өзгерту')}
            </h2>
          </div>
          {savedNotice && (
            <span
              role="status"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#2E9E6B] dark:text-[#44B983]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.4} />
              <span>{savedNotice}</span>
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {GOAL_TIERS.map((tier) => {
            const active = profile.dailyGoalXp === tier.xp;
            return (
              <button
                key={tier.xp}
                type="button"
                onClick={() => void handleSelectGoal(tier.xp)}
                className={`btn-3d rounded-2xl border-2 border-b-4 p-4 text-left transition ${
                  active
                    ? 'border-[#0D7C7B] border-b-[#085453] bg-[#0D7C7B]/10 dark:border-[#2BB3B1] dark:border-b-[#1B7D7C] dark:bg-[#2BB3B1]/15'
                    : 'border-[#E6DDD0] border-b-[#D5C7B4] bg-[#FAF6F0]/70 hover:border-[#0D7C7B]/50 dark:border-[#2D3640] dark:border-b-[#1F2730] dark:bg-[#14191F]/60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display text-xl font-extrabold text-[#1E242B] dark:text-[#F1ECE4]">
                    {tier.xp} XP
                  </span>
                  {active && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0D7C7B] text-[#FFFDF9] dark:bg-[#2BB3B1] dark:text-[#14191F]">
                      <Check className="h-3 w-3" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <div className="mt-1 text-xs font-extrabold text-[#0D7C7B] dark:text-[#4DD0CE]">
                  {pick(tier.name_ru, tier.name_kk)}
                </div>
                <div className="mt-0.5 text-[11px] text-[#5C636B] dark:text-[#A8B0B8]">
                  {pick(tier.desc_ru, tier.desc_kk)}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
