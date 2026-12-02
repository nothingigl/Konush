'use client';

import {
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  Loader2,
  Sparkles,
  Sprout,
  Volume2,
  Zap,
} from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';
import { playReferenceAudio, stopReferenceAudio, useAudioPlaybackState } from '@/lib/audio/speech';
import { getCharacterPersona } from '@/lib/content/characters';
import type { CourseId } from '@/lib/content/schema';
import { useAppState } from './providers/app-provider';

interface ChoiceMiniTask {
  kind: 'choice';
  id: string;
  prompt: string;
  phrase: string;
  options: string[];
  correctIndex: number;
  explain: string;
}

interface BuildMiniTask {
  kind: 'build';
  id: string;
  prompt: string;
  sourceRu: string;
  bank: string[];
  answer: string[];
  phrase: string;
  explain: string;
}

type MiniTask = ChoiceMiniTask | BuildMiniTask;

const MINI_TASKS: Record<CourseId, MiniTask[]> = {
  tr: [
    {
      kind: 'choice',
      id: 'onb-tr-1',
      prompt: 'Послушай и выбери перевод приветствия:',
      phrase: 'Merhaba',
      options: ['Привет', 'Спасибо', 'До свидания'],
      correctIndex: 0,
      explain: 'Merhaba — универсальное тёплое приветствие в любое время дня.',
    },
    {
      kind: 'choice',
      id: 'onb-tr-2',
      prompt: 'Как поблагодарить бариста в Стамбуле?',
      phrase: 'Teşekkürler',
      options: ['Пожалуйста', 'Спасибо', 'Извините'],
      correctIndex: 1,
      explain: 'Teşekkürler — естественное и дружелюбное «Спасибо».',
    },
    {
      kind: 'build',
      id: 'onb-tr-3',
      prompt: 'Собери фразу для заказа в кофейне:',
      sourceRu: 'Один кофе, пожалуйста',
      bank: ['lütfen', 'Bir', 'kahve', 'su'],
      answer: ['Bir', 'kahve', 'lütfen'],
      phrase: 'Bir kahve, lütfen',
      explain: 'Bir (один) + kahve (кофе) + lütfen (пожалуйста).',
    },
  ],
  en: [
    {
      kind: 'choice',
      id: 'onb-en-1',
      prompt: 'Послушай и выбери перевод фразы:',
      phrase: 'Good morning',
      options: ['Доброе утро', 'Спокойной ночи', 'До встречи'],
      correctIndex: 0,
      explain: 'Good morning используется для приветствия утром.',
    },
    {
      kind: 'choice',
      id: 'onb-en-2',
      prompt: 'Что означает эта вежливая фраза?',
      phrase: 'Thank you',
      options: ['Пожалуйста', 'Спасибо', 'Извините'],
      correctIndex: 1,
      explain: 'Thank you — базовый способ поблагодарить в любой ситуации.',
    },
    {
      kind: 'build',
      id: 'onb-en-3',
      prompt: 'Собери фразу для заказа в кафе:',
      sourceRu: 'Один кофе, пожалуйста',
      bank: ['please', 'One', 'coffee', 'tea'],
      answer: ['One', 'coffee', 'please'],
      phrase: 'One coffee, please',
      explain: 'One (один) + coffee (кофе) + please (пожалуйста).',
    },
  ],
};

export function GuestOnboarding() {
  const { profile, setPreferredCourse, completeOnboarding } = useAppState();
  const audioState = useAudioPlaybackState();
  const elif = getCharacterPersona('elif');

  const [step, setStep] = useState<'language' | 'practice' | 'victory'>('language');
  const [course, setCourse] = useState<CourseId>(profile.preferredCourse === 'en' ? 'en' : 'tr');
  const [taskIdx, setTaskIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [selectedTiles, setSelectedTiles] = useState<number[]>([]);
  const [result, setResult] = useState<'correct' | 'incorrect' | null>(null);
  const [saving, setSaving] = useState(false);

  const tasks = MINI_TASKS[course];
  const currentTask = tasks[taskIdx]!;

  const handleSkip = async () => {
    if (saving) return;
    setSaving(true);
    stopReferenceAudio();
    await completeOnboarding({
      course,
      dailyGoalXp: profile.dailyGoalXp,
      awardStarterXp: false,
    });
  };

  const handleChooseCourse = (nextCourse: CourseId) => {
    setCourse(nextCourse);
    void setPreferredCourse(nextCourse);
    setTaskIdx(0);
    setSelectedChoice(null);
    setSelectedTiles([]);
    setResult(null);
    setStep('practice');
  };

  const canCheck =
    result === null &&
    (currentTask.kind === 'choice' ? selectedChoice !== null : selectedTiles.length > 0);

  const handleCheck = () => {
    if (!canCheck) return;
    if (currentTask.kind === 'choice') {
      setResult(selectedChoice === currentTask.correctIndex ? 'correct' : 'incorrect');
    } else {
      const assembled = selectedTiles.map((idx) => currentTask.bank[idx]!).join(' ');
      const expected = currentTask.answer.join(' ');
      setResult(assembled === expected ? 'correct' : 'incorrect');
    }
  };

  const handleNextTask = () => {
    stopReferenceAudio();
    if (taskIdx + 1 < tasks.length) {
      setTaskIdx((i) => i + 1);
      setSelectedChoice(null);
      setSelectedTiles([]);
      setResult(null);
    } else {
      setStep('victory');
    }
  };

  const handleFinishVictory = async () => {
    if (saving) return;
    setSaving(true);
    stopReferenceAudio();
    await completeOnboarding({
      course,
      dailyGoalXp: profile.dailyGoalXp,
      awardStarterXp: true,
    });
  };

  if (step === 'language') {
    return (
      <main className="mx-auto flex max-w-xl flex-col gap-5 px-4 py-6 sm:py-10">
        <div className="surface-card animate-pop rounded-3xl p-5 sm:p-7">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-primary)]">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={2.3} />
              <span>Быстрый старт · 30 сек</span>
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSkip()}
              className="min-h-10 rounded-xl px-3 py-1.5 text-xs font-bold text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Пропустить
            </button>
          </div>

          <div className="mt-5 flex items-center gap-3.5">
            <div className="shrink-0 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
              <Image
                src={elif.avatar}
                alt={elif.name_ru}
                width={52}
                height={52}
                className="rounded-xl"
              />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[var(--accent-primary)]">
                Элиф · наставник Konuş!
              </div>
              <h1 className="mt-0.5 font-display text-xl font-extrabold leading-snug text-[var(--text-primary)] sm:text-2xl">
                Какой язык попробуем прямо сейчас?
              </h1>
            </div>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            Пройдём 3 коротких задания вместе — без регистрации, без штрафов и с мгновенной первой
            наградой.
          </p>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleChooseCourse('tr')}
              className="btn-3d surface-subtle group flex min-h-24 flex-col items-start justify-between rounded-2xl border-2 border-b-4 p-4 text-left hover:border-[var(--accent-primary)]"
            >
              <div className="flex w-full items-center justify-between">
                <span className="rounded-lg bg-[var(--accent-primary-soft)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--accent-primary)]">
                  TR · A1
                </span>
                <ArrowRight
                  className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]"
                  strokeWidth={2.3}
                />
              </div>
              <div className="mt-3">
                <div className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  Турецкий язык
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  67 уроков · разговорная база с нуля
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleChooseCourse('en')}
              className="btn-3d surface-subtle group flex min-h-24 flex-col items-start justify-between rounded-2xl border-2 border-b-4 p-4 text-left hover:border-[var(--accent-primary)]"
            >
              <div className="flex w-full items-center justify-between">
                <span className="rounded-lg bg-[var(--accent-terracotta-soft)] px-2.5 py-0.5 text-xs font-extrabold text-[var(--accent-terracotta-text)]">
                  EN · Intro–A1
                </span>
                <ArrowRight
                  className="h-4 w-4 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-primary)]"
                  strokeWidth={2.3}
                />
              </div>
              <div className="mt-3">
                <div className="font-display text-base font-extrabold text-[var(--text-primary)]">
                  Английский язык
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  60 уроков · живые фразы на каждый день
                </div>
              </div>
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (step === 'victory') {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-5 px-4 py-10 text-center">
        <div className="surface-card animate-pop flex w-full flex-col items-center gap-5 rounded-3xl p-6 sm:p-8">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl border-b-4 border-[var(--accent-olive-lip)] bg-[var(--accent-olive)] text-white shadow-sm">
            <Sprout className="h-10 w-10" strokeWidth={2.1} />
          </div>

          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-olive-soft)] px-3 py-1 text-xs font-extrabold text-[var(--accent-olive-text)]">
              Первая победа!
            </span>
            <h1 className="mt-2 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
              Отличное начало!
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
              Элиф: «Ты уже собрал первую живую фразу на{' '}
              {course === 'tr' ? 'турецком' : 'английском'}. Впереди — спокойные короткие уроки по 4
              навыкам».
            </p>
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[var(--accent-terracotta)]/30 bg-[var(--accent-terracotta-soft)] p-3.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-terracotta-text)]">
                Опыт
              </div>
              <div className="mt-1 inline-flex items-center gap-1 font-display text-2xl font-extrabold text-[var(--accent-terracotta-text)]">
                <span>+10</span>
                <Zap className="h-5 w-5" strokeWidth={2.3} />
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--accent-olive)]/30 bg-[var(--accent-olive-soft)] p-3.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-olive-text)]">
                Значок
              </div>
              <div className="mt-1 font-display text-base font-extrabold text-[var(--accent-olive-text)]">
                Первый шаг
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleFinishVictory()}
            className="btn-3d inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] py-3 text-base font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-60"
          >
            <span>Открыть карту обучения</span>
            <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
          </button>
        </div>
      </main>
    );
  }

  const audioKey = `onb:${currentTask.id}`;
  const isAudioLoading = audioState.status === 'loading' && audioState.key === audioKey;
  const isAudioPlaying = audioState.status === 'playing' && audioState.key === audioKey;
  const progressPct = Math.round(((taskIdx + (result ? 1 : 0.2)) / tasks.length) * 100);

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-6 sm:py-10">
      <div className="surface-card overflow-hidden rounded-3xl">
        <header className="space-y-3 border-b border-[var(--border-default)] bg-[var(--bg-primary)]/90 px-5 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              Мини-знакомство · {taskIdx + 1} из {tasks.length}
            </span>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSkip()}
              className="min-h-10 rounded-xl px-2.5 py-1 text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              Пропустить
            </button>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)] p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-olive)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </header>

        <section className="space-y-5 p-5 sm:p-6">
          <div className="flex items-center gap-3">
            <div className="shrink-0 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
              <Image
                src={elif.avatar}
                alt={elif.name_ru}
                width={44}
                height={44}
                className="rounded-xl"
              />
            </div>
            <div className="surface-subtle flex-1 rounded-2xl px-4 py-2.5">
              <div className="text-[11px] font-bold text-[var(--accent-primary)]">Элиф</div>
              <h2 className="font-display text-base font-extrabold text-[var(--text-primary)]">
                {currentTask.prompt}
              </h2>
            </div>
          </div>

          {currentTask.kind === 'choice' ? (
            <div className="space-y-4">
              <div className="surface-subtle flex flex-col items-center gap-3 rounded-2xl p-5 text-center">
                <div
                  lang={course}
                  className="font-display text-3xl font-extrabold text-[var(--text-primary)]"
                >
                  {currentTask.phrase}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void playReferenceAudio({
                      text: currentTask.phrase,
                      course,
                      rate: profile.speechRate ?? 1.0,
                      key: audioKey,
                    })
                  }
                  className="btn-3d inline-flex min-h-11 items-center gap-2 rounded-xl border-b-3 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-on-primary)]"
                >
                  {isAudioLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2.4} />
                  ) : (
                    <Volume2 className="h-4 w-4" strokeWidth={2.3} />
                  )}
                  <span>{isAudioPlaying ? 'Звучит…' : 'Послушать'}</span>
                </button>
              </div>

              <div className="grid gap-2.5">
                {currentTask.options.map((opt, idx) => {
                  const active = selectedChoice === idx;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={result !== null}
                      onClick={() => setSelectedChoice(idx)}
                      className={`btn-3d flex min-h-12 items-center justify-between rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-sm font-bold transition ${
                        active
                          ? 'border-[var(--accent-primary)] border-b-[var(--accent-primary-lip)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)]'
                          : 'border-[var(--border-default)] border-b-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-primary)]/50'
                      }`}
                    >
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="surface-subtle rounded-2xl px-4 py-3.5 text-center font-display text-base font-extrabold text-[var(--text-primary)]">
                {currentTask.sourceRu}
              </div>

              <div className="min-h-20 rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
                {selectedTiles.length === 0 ? (
                  <div className="flex h-12 items-center justify-center text-xs font-bold text-[var(--text-muted)]">
                    Нажимай на кубики слов ниже
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {selectedTiles.map((bankIdx, pos) => (
                      <button
                        key={`${bankIdx}-${pos}`}
                        type="button"
                        disabled={result !== null}
                        onClick={() => setSelectedTiles((prev) => prev.filter((_, i) => i !== pos))}
                        lang={course}
                        className="tile-word-active animate-tile-spring text-sm"
                      >
                        {currentTask.bank[bankIdx]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-2.5">
                {currentTask.bank.map((word, idx) => {
                  const used = selectedTiles.includes(idx);
                  return (
                    <button
                      key={word}
                      type="button"
                      disabled={used || result !== null}
                      onClick={() => setSelectedTiles((prev) => [...prev, idx])}
                      lang={course}
                      aria-hidden={used}
                      className={`text-sm ${used ? 'tile-word-slot' : 'tile-word'}`}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <footer
          className={`space-y-3 border-t px-5 py-4 ${
            result === 'correct'
              ? 'border-[var(--accent-olive)]/30 bg-[var(--accent-olive-soft)]'
              : result === 'incorrect'
                ? 'border-[var(--accent-terracotta)]/30 bg-[var(--accent-terracotta-soft)]'
                : 'border-[var(--border-default)] bg-[var(--bg-primary)]/90'
          }`}
        >
          {result && (
            <div className="animate-pop flex items-start gap-2.5 text-sm">
              {result === 'correct' ? (
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-olive)]"
                  strokeWidth={2.4}
                />
              ) : (
                <Lightbulb
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-terracotta)]"
                  strokeWidth={2.4}
                />
              )}
              <div>
                <div className="font-display font-extrabold text-[var(--text-primary)]">
                  {result === 'correct'
                    ? 'Отлично! Так держать.'
                    : `Запомни: ${currentTask.phrase}`}
                </div>
                <div className="text-xs font-medium text-[var(--text-secondary)]">
                  {currentTask.explain}
                </div>
              </div>
            </div>
          )}

          {result === null ? (
            <button
              type="button"
              disabled={!canCheck}
              onClick={handleCheck}
              className={`btn-3d min-h-12 w-full rounded-2xl border-b-4 py-3 text-base font-extrabold transition ${
                canCheck
                  ? 'border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
                  : 'cursor-not-allowed border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
              }`}
            >
              Проверить
            </button>
          ) : (
            <button
              type="button"
              onClick={handleNextTask}
              className="btn-3d inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-b-4 border-[var(--accent-olive-lip)] bg-[var(--accent-olive)] py-3 text-base font-extrabold text-white hover:opacity-95"
            >
              <span>{taskIdx + 1 < tasks.length ? 'Дальше' : 'Забрать награду +10 XP'}</span>
              <ArrowRight className="h-5 w-5" strokeWidth={2.4} />
            </button>
          )}
        </footer>
      </div>
    </main>
  );
}
