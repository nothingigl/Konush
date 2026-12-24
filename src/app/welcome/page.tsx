'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { useAppState } from '@/components/providers/app-provider';
import { CHARACTERS_MAP, getCharacterName } from '@/lib/content/characters';
import type { CourseId } from '@/lib/content/schema';
import type { DailyGoalXp } from '@/lib/db/dexie';
import { useI18n } from '@/lib/i18n/use-i18n';

export default function WelcomePage() {
  const router = useRouter();
  const { profile, completeOnboarding } = useAppState();
  const { lang, pick } = useI18n();

  const [course, setCourse] = useState<CourseId>(profile.preferredCourse);
  const [goal, setGoal] = useState<DailyGoalXp>(profile.dailyGoalXp);
  const [avatar, setAvatar] = useState<string>(profile.avatarKey || 'elif');
  const [name, setName] = useState<string>(
    profile.displayName === 'Гость' || profile.displayName === 'Қонақ' ? '' : profile.displayName,
  );

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    await completeOnboarding({
      course,
      dailyGoalXp: goal,
      displayName: name.trim() || pick('Гость', 'Қонақ'),
      avatarKey: avatar,
    });
    router.push(
      course === 'tr' ? '/tr/units/1-1-food-and-drinks' : '/en/units/1-1-learn-basic-phrases',
    );
  };

  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-10">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <span className="inline-block rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-900 dark:bg-sky-950 dark:text-sky-200">
          {pick('Добро пожаловать в Konuş!', 'Konuş! қолданбасына қош келдіңіз!')}
        </span>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {pick(
            'Настройте свой языковой путь за 30 секунд',
            'Тіл үйрену жолыңызды 30 секундта баптаңыз',
          )}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {pick(
            'Регистрация не обязательна — весь прогресс сохраняется в вашем браузере и работает без интернета.',
            'Тіркелу міндетті емес — барлық прогресс браузеріңізде сақталады және интернетсіз жұмыс істейді.',
          )}
        </p>

        <form onSubmit={(e) => void handleStart(e)} className="mt-6 space-y-6">
          {/* Step 1: Course */}
          <div>
            <div className="text-xs font-bold uppercase text-slate-500">
              {pick('1. Какой язык будем практиковать?', '1. Қай тілді жаттықтырамыз?')}
            </div>
            <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setCourse('tr')}
                className={`flex min-h-11 flex-col items-start rounded-2xl border p-4 text-left transition ${
                  course === 'tr'
                    ? 'border-sky-600 bg-sky-50/80 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/50'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800'
                }`}
              >
                <span className="text-2xl">🇹🇷</span>
                <span className="mt-2 font-bold">
                  {pick('Турецкий язык (A1)', 'Түрік тілі (A1)')}
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  {pick('67 юнитов + 3 босса · 803 слова', '67 юнит + 3 босс · 803 сөз')}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCourse('en')}
                className={`flex min-h-11 flex-col items-start rounded-2xl border p-4 text-left transition ${
                  course === 'en'
                    ? 'border-sky-600 bg-sky-50/80 ring-2 ring-sky-500/20 dark:border-sky-400 dark:bg-sky-950/50'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800'
                }`}
              >
                <span className="text-2xl">🇬🇧</span>
                <span className="mt-2 font-bold">
                  {pick('Английский язык (Intro–B2)', 'Ағылшын тілі (Intro–B2)')}
                </span>
                <span className="mt-0.5 text-xs text-slate-500">
                  {pick(
                    '60 активных юнитов + карта до 295 тем',
                    '60 белсенді юнит + 295 тақырыпқа дейінгі карта',
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Step 2: Daily Goal */}
          <div>
            <div className="text-xs font-bold uppercase text-slate-500">
              {pick('2. Выберите комфортную цель на день', '2. Күнге ыңғайлы мақсатты таңдаңыз')}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {(
                [
                  {
                    xp: 10 as DailyGoalXp,
                    label: pick('Спокойно', 'Жайлы'),
                    sub: pick('1 мини-игра (~3 мин)', '1 мини-ойын (~3 мин)'),
                  },
                  {
                    xp: 20 as DailyGoalXp,
                    label: pick('Оптимально', 'Оңтайлы'),
                    sub: pick('2 мини-игры (~7 мин)', '2 мини-ойын (~7 мин)'),
                  },
                  {
                    xp: 30 as DailyGoalXp,
                    label: pick('Уверенно', 'Сенімді'),
                    sub: pick('Полный юнит (~12 мин)', 'Толық юнит (~12 мин)'),
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.xp}
                  type="button"
                  onClick={() => setGoal(item.xp)}
                  className={`min-h-11 rounded-2xl border p-3 text-left transition ${
                    goal === item.xp
                      ? 'border-emerald-600 bg-emerald-50/80 dark:border-emerald-500 dark:bg-emerald-950/50'
                      : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                    ⚡ {item.xp} XP
                  </div>
                  <div className="mt-0.5 text-xs font-bold">{item.label}</div>
                  <div className="text-[11px] text-slate-500">{item.sub}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Character & Name */}
          <div>
            <div className="text-xs font-bold uppercase text-slate-500">
              {pick(
                '3. Выберите персонажа-наставника и ваше имя',
                '3. Тәлімгер кейіпкер мен есіміңізді таңдаңыз',
              )}
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {Object.values(CHARACTERS_MAP).map((char) => {
                const charName = getCharacterName(char, lang);
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setAvatar(char.id)}
                    className={`flex min-h-11 flex-col items-center rounded-2xl border p-3 text-center transition ${
                      avatar === char.id
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                        : 'border-[var(--border-default)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    <div className="h-14 w-14 overflow-hidden rounded-[18px] shadow-xs">
                      <Image
                        src={char.avatar}
                        alt={charName}
                        width={56}
                        height={56}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <span className="mt-1.5 text-xs font-bold">{charName}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-3">
              <label htmlFor="welcomeName" className="block text-xs font-semibold text-slate-500">
                {pick(
                  'Как к вам обращаться (необязательно):',
                  'Сізге қалай хабарласайық (міндетті емес):',
                )}
              </label>
              <input
                id="welcomeName"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={pick('Например, Тимур или Анна', 'Мысалы, Әлібек немесе Аружан')}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <button
            type="submit"
            className="min-h-12 w-full rounded-2xl bg-sky-600 py-3.5 text-base font-extrabold text-white shadow-sm hover:bg-sky-700"
          >
            {pick(
              `Начать первый урок (${course === 'tr' ? 'Турецкий 1.1' : 'Английский 1.1'}) →`,
              `Алғашқы сабақты бастау (${course === 'tr' ? 'Түрік тілі 1.1' : 'Ағылшын тілі 1.1'}) →`,
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
