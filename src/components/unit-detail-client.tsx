'use client';

import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Download,
  Headphones,
  Loader2,
  Mic,
  PenLine,
  Share2,
  Volume2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  playReferenceAudio,
  preloadReferenceAudio,
  stopReferenceAudio,
  useAudioPlaybackState,
} from '@/lib/audio/speech';
import { getCharacterPersona } from '@/lib/content/characters';
import type { Unit } from '@/lib/content/schema';
import type { SkillKey } from '@/lib/db/dexie';
import { downloadUnitForOffline, isUnitCachedOffline } from '@/lib/pwa/offline';
import { useAppState } from './providers/app-provider';

const SKILL_META: Array<{
  key: SkillKey;
  icon: LucideIcon;
  title_ru: string;
  desc_ru: string;
  iconBgClass: string;
}> = [
  {
    key: 'speaking',
    icon: Mic,
    title_ru: 'Говорение',
    desc_ru: 'Произношение вслух с проверкой голоса и подсветкой слов',
    iconBgClass: 'bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta-text)]',
  },
  {
    key: 'listening',
    icon: Headphones,
    title_ru: 'Слушание',
    desc_ru: 'Понимание реплик и диалогов на слух',
    iconBgClass: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]',
  },
  {
    key: 'writing',
    icon: PenLine,
    title_ru: 'Письмо',
    desc_ru: 'Кубики, исправление ошибок, пары и правописание окончаний',
    iconBgClass: 'bg-[var(--bg-elevated)] text-[var(--text-primary)]',
  },
  {
    key: 'reading',
    icon: BookOpen,
    title_ru: 'Чтение',
    desc_ru: 'Мини-истории и диалоги с вопросами на понимание',
    iconBgClass: 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]',
  },
];

export function UnitDetailClient({ unit }: { unit: Unit }) {
  const { profile, unitProgressMap, reviewStateMap, markWordsDone, cacheUnitOffline } =
    useAppState();
  const audioState = useAudioPlaybackState();
  const [shareMsg, setShareMsg] = useState<string | null>(null);
  const [offlineSaved, setOfflineSaved] = useState(false);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  const progress = unitProgressMap[unit.id];
  const review = reviewStateMap[unit.id];
  const persona = getCharacterPersona(unit.character, unit.course);
  const speechRate = profile.speechRate ?? 1.0;
  const hasWordsSection = !unit.boss && unit.words.length > 0;

  const showNotice = (msg: string, ms = 3500) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setShareMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setShareMsg(null);
    }, ms);
  };

  useEffect(() => {
    let active = true;
    void cacheUnitOffline(unit);
    void isUnitCachedOffline(unit).then((cached) => {
      if (active) setOfflineSaved(cached);
    });
    preloadReferenceAudio(unit.words.slice(0, 6).map((w) => w.audio));

    return () => {
      active = false;
      stopReferenceAudio();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, [cacheUnitOffline, unit]);

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareData = {
      title: `${unit.title_ru} — Konuş!`,
      text: `Практикуем юнит «${unit.title_ru}» (${unit.words.length} слов и 4 навыка) в Konuş!`,
      url: shareUrl,
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showNotice('Ссылка скопирована в буфер обмена!', 3000);
      }
    } catch {
      // Ignore share cancellation
    }
  };

  const handleOfflineDownload = async () => {
    if (downloadingOffline) return;
    setDownloadingOffline(true);
    try {
      await cacheUnitOffline(unit);
      const result = await downloadUnitForOffline(unit);
      setOfflineSaved(!result.quotaExceeded && result.pagesCached > 0);
      showNotice(result.messageRu, 4000);
    } finally {
      setDownloadingOffline(false);
    }
  };

  const getBestScore = (skill: SkillKey): number | null => {
    if (!progress) return null;
    switch (skill) {
      case 'speaking':
        return progress.speakingBest;
      case 'listening':
        return progress.listeningBest;
      case 'writing':
        return progress.writingBest;
      case 'reading':
        return progress.readingBest;
    }
  };

  const sampleExercise =
    unit.skills.writing.exercises[0] ??
    unit.skills.speaking.exercises[0] ??
    unit.skills.reading.exercises[0] ??
    null;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href={`/${unit.course}`}
          className="inline-flex min-h-11 items-center gap-1.5 font-bold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.3} />
          <span>Карта курса ({unit.course === 'tr' ? 'Турецкий' : 'Английский'})</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={downloadingOffline}
            onClick={() => void handleOfflineDownload()}
            className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-60"
          >
            {downloadingOffline ? (
              <Loader2
                className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]"
                strokeWidth={2.4}
              />
            ) : offlineSaved ? (
              <Check className="h-3.5 w-3.5 text-[var(--accent-olive)]" strokeWidth={2.6} />
            ) : (
              <Download className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={2.2} />
            )}
            <span>
              {downloadingOffline
                ? 'Сохраняем…'
                : offlineSaved
                  ? 'Доступен офлайн'
                  : 'Скачать для офлайна'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={2.2} />
            <span>Поделиться</span>
          </button>
        </div>
      </div>

      {shareMsg && (
        <div
          role="status"
          className="animate-pop rounded-xl border border-[var(--accent-olive)]/35 bg-[var(--accent-olive-soft)] px-4 py-2.5 text-xs font-bold text-[var(--accent-olive-text)]"
        >
          {shareMsg}
        </div>
      )}

      {/* Unit Header with Course-Appropriate Character Guide */}
      <header className="surface-card rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-full border-2 border-[var(--border-default)] bg-[var(--bg-subtle)] p-1">
              <Image
                src={persona.avatar}
                alt={persona.name_ru}
                width={60}
                height={60}
                className="rounded-full"
              />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[var(--accent-primary-soft)] px-3 py-0.5 text-xs font-extrabold text-[var(--accent-primary)]">
                {unit.course === 'tr' ? 'Турецкий' : 'Английский'} · Секция {unit.section} ·{' '}
                {unit.boss ? 'Босс' : `Юнит ${unit.section}.${unit.order}`}
              </span>
              <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {unit.title_ru}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Ведёт урок:{' '}
                <strong className="text-[var(--text-primary)]">{persona.name_ru}</strong> —{' '}
                {persona.role_ru}
              </p>
            </div>
          </div>

          {review && (
            <div className="rounded-2xl border border-[var(--accent-terracotta)]/35 bg-[var(--accent-terracotta-soft)] px-4 py-2.5 text-xs text-[var(--accent-terracotta-text)]">
              <div className="font-extrabold">Повторение 1/3/7/14 дн.: шаг {review.step}/4</div>
              <div>Следующее: {new Date(review.dueAt).toLocaleDateString('ru-RU')}</div>
            </div>
          )}
        </div>
      </header>

      {/* 12 Words Section */}
      {hasWordsSection && (
        <section className="surface-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
                1. Слова юнита ({unit.words.length}) — 2 минуты
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Прочитайте список вслух два раза. Нажмите на карточку, чтобы прослушать произношение
                (скорость {speechRate}x).
              </p>
            </div>

            <button
              type="button"
              onClick={() => void markWordsDone(unit.id, unit.course)}
              className={`btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border-b-3 px-4 py-2 text-xs font-extrabold transition ${
                progress?.wordsDone
                  ? 'border-[var(--accent-olive)]/30 bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]'
                  : 'border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]'
              }`}
            >
              {progress?.wordsDone && <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />}
              <span>
                {progress?.wordsDone
                  ? 'Слова прочитаны вслух'
                  : 'Отметить слова прочитанными (2 раза)'}
              </span>
            </button>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {unit.words.map((word) => {
              const wordKey = `word:${word.id}`;
              const isLoading = audioState.status === 'loading' && audioState.key === wordKey;
              const isPlaying = audioState.status === 'playing' && audioState.key === wordKey;
              return (
                <button
                  key={word.id}
                  type="button"
                  aria-label={`Прослушать ${word.text} — ${word.ru}`}
                  onClick={() =>
                    void playReferenceAudio({
                      text: word.text,
                      course: unit.course,
                      audioRelPath: word.audio,
                      rate: speechRate,
                      key: wordKey,
                    })
                  }
                  className={`btn-3d flex min-h-14 items-center justify-between rounded-2xl border border-b-3 px-3.5 py-2.5 text-left transition ${
                    isPlaying
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div>
                    <div lang={unit.course} className="font-extrabold text-[var(--text-primary)]">
                      {word.text}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">{word.ru}</div>
                  </div>
                  {isLoading ? (
                    <Loader2
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 animate-spin text-[var(--accent-primary)]"
                      strokeWidth={2.3}
                    />
                  ) : (
                    <Volume2
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 text-[var(--accent-primary)] transition-transform ${
                        isPlaying ? 'scale-115' : ''
                      }`}
                      strokeWidth={2.2}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* 4 Skills Grid (dynamic section numbering: 1. when no words block, 2. otherwise) */}
      <section className="space-y-3" aria-label="Навыки юнита">
        <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
          {hasWordsSection ? '2.' : '1.'} Четыре навыка (по 2–3 минуты на игру)
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          {SKILL_META.map((sk) => {
            const exercises = unit.skills[sk.key].exercises;
            const best = getBestScore(sk.key);
            const hasExercises = exercises.length > 0;
            const SkillIcon = sk.icon;

            return (
              <div
                key={sk.key}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl ${sk.iconBgClass}`}
                    >
                      <SkillIcon className="h-5 w-5" strokeWidth={2.2} />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
                        best !== null
                          ? 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {best !== null ? `Лучший: ${best}%` : 'Не начато'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-extrabold text-[var(--text-primary)]">
                    {sk.title_ru}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {sk.desc_ru}
                  </p>
                </div>

                <div className="mt-5">
                  {hasExercises ? (
                    <Link
                      href={`/${unit.course}/units/${unit.slug}/play/${sk.key}`}
                      className="btn-3d inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-2xl border-b-4 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] py-2.5 text-sm font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
                    >
                      <span>
                        {best !== null
                          ? `Повторить (${exercises.length} упр.)`
                          : `Начать без регистрации (${exercises.length} упр.)`}
                      </span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
                    </Link>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] py-2.5 text-center text-xs text-[var(--text-secondary)]">
                      Упражнения скоро появятся
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Public SEO Example Exercise Preview */}
      {sampleExercise && (
        <section className="surface-card rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                Пример задания из этого юнита
              </span>
              <h2 className="mt-1 font-display text-lg font-extrabold text-[var(--text-primary)]">
                {sampleExercise.prompt_ru}
              </h2>
            </div>
            <Link
              href={`/${unit.course}/units/${unit.slug}/play/speaking`}
              className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-olive-lip)] bg-[var(--accent-olive)] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
            >
              <span>Начать практику</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
            </Link>
          </div>
          {sampleExercise.explain_ru && (
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              Подсказка: {sampleExercise.explain_ru}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
