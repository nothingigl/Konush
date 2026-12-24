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
import { getCharacterName, getCharacterPersona, getCharacterRole } from '@/lib/content/characters';
import {
  getExerciseExplain,
  getExercisePrompt,
  getUnitTitle,
  getWordTranslation,
} from '@/lib/content/localize';
import type { Unit } from '@/lib/content/schema';
import type { SkillKey } from '@/lib/db/dexie';
import { getCourseName, getSkillLabel } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';
import { downloadUnitForOffline, isUnitCachedOffline } from '@/lib/pwa/offline';
import { useAppState } from './providers/app-provider';

const SKILL_META: Array<{
  key: SkillKey;
  icon: LucideIcon;
  desc_ru: string;
  desc_kk: string;
  iconBgClass: string;
}> = [
  {
    key: 'speaking',
    icon: Mic,
    desc_ru: 'Произношение вслух с проверкой голоса и подсветкой слов',
    desc_kk: 'Дауысты тексеру және сөздерді белгілеу арқылы дауыстап айту',
    iconBgClass: 'bg-[var(--accent-terracotta-soft)] text-[var(--accent-terracotta-text)]',
  },
  {
    key: 'listening',
    icon: Headphones,
    desc_ru: 'Понимание реплик и диалогов на слух',
    desc_kk: 'Сөйлемдер мен диалогтерді тыңдап түсіну',
    iconBgClass: 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]',
  },
  {
    key: 'writing',
    icon: PenLine,
    desc_ru: 'Кубики, исправление ошибок, пары и правописание окончаний',
    desc_kk: 'Сөз құрастыру, қате түзету, жұптарды табу және жалғаулар жазу',
    iconBgClass: 'bg-[var(--bg-elevated)] text-[var(--text-primary)]',
  },
  {
    key: 'reading',
    icon: BookOpen,
    desc_ru: 'Мини-истории и диалоги с вопросами на понимание',
    desc_kk: 'Түсінуге арналған сұрақтары бар шағын мәтіндер мен диалогтер',
    iconBgClass: 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]',
  },
];

export function UnitDetailClient({ unit }: { unit: Unit }) {
  const { profile, unitProgressMap, reviewStateMap, markWordsDone, cacheUnitOffline } =
    useAppState();
  const { lang, pick } = useI18n();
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
  const unitTitle = getUnitTitle(unit, lang);
  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';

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
      title: `${unitTitle} — Konuş!`,
      text: pick(
        `Практикуем юнит «${unitTitle}» (${unit.words.length} слов и 4 навыка) в Konuş!`,
        `Konuş! қосымшасында «${unitTitle}» юнитін (${unit.words.length} сөз және 4 дағды) жаттықтырамыз!`,
      ),
      url: shareUrl,
    };

    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        showNotice(
          pick('Ссылка скопирована в буфер обмена!', 'Сілтеме алмасу буферіне көшірілді!'),
          3000,
        );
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
      const result = await downloadUnitForOffline(unit, lang);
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

  const sampleExplain = sampleExercise ? getExerciseExplain(sampleExercise, lang) : null;

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 px-3.5 py-4 sm:gap-6 sm:px-4 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <Link
          href={`/${unit.course}`}
          className="inline-flex min-h-11 items-center gap-1.5 font-bold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2.3} />
          <span>
            {pick('Карта курса', 'Курс картасы')} ({getCourseName(unit.course, lang, true)})
          </span>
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
                ? pick('Сохраняем…', 'Сақталуда…')
                : offlineSaved
                  ? pick('Доступен офлайн', 'Офлайн қолжетімді')
                  : pick('Скачать для офлайна', 'Офлайнға жүктеу')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--text-secondary)]" strokeWidth={2.2} />
            <span>{pick('Поделиться', 'Бөлісу')}</span>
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
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[20px] border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-md">
              <Image
                src={persona.avatar}
                alt={getCharacterName(persona, lang)}
                width={64}
                height={64}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div>
              <span className="inline-block rounded-full bg-[var(--accent-primary-soft)] px-3 py-0.5 text-xs font-extrabold text-[var(--accent-primary)]">
                {getCourseName(unit.course, lang, true)} ·{' '}
                {pick(`Секция ${unit.section}`, `${unit.section}-бөлім`)} ·{' '}
                {unit.boss
                  ? pick('Босс', 'Босс')
                  : `${pick('Юнит', 'Юнит')} ${unit.section}.${unit.order}`}
              </span>
              <h1 className="mt-1.5 font-display text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                {unitTitle}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">
                {pick('Ведёт урок:', 'Сабақты жүргізеді:')}{' '}
                <strong className="text-[var(--text-primary)]">
                  {getCharacterName(persona, lang)}
                </strong>{' '}
                — {getCharacterRole(persona, lang)}
              </p>
            </div>
          </div>

          {review && (
            <div className="rounded-2xl border border-[var(--accent-terracotta)]/35 bg-[var(--accent-terracotta-soft)] px-4 py-2.5 text-xs text-[var(--accent-terracotta-text)]">
              <div className="font-extrabold">
                {pick(
                  `Повторение 1/3/7/14 дн.: шаг ${review.step}/4`,
                  `1/3/7/14 күн қайталау: ${review.step}/4-қадам`,
                )}
              </div>
              <div>
                {pick('Следующее:', 'Келесі:')}{' '}
                {new Date(review.dueAt).toLocaleDateString(dateLocale)}
              </div>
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
                {pick(
                  `1. Слова юнита (${unit.words.length}) — 2 минуты`,
                  `1. Юнит сөздері (${unit.words.length}) — 2 минут`,
                )}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {pick(
                  `Прочитайте список вслух два раза. Нажмите на карточку, чтобы прослушать произношение (скорость ${speechRate}x).`,
                  `Тізімді екі рет дауыстап оқыңыз. Айтылуын тыңдау үшін карточканы басыңыз (жылдамдық ${speechRate}x).`,
                )}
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
                  ? pick('Слова прочитаны вслух', 'Сөздер дауыстап оқылды')
                  : pick(
                      'Отметить слова прочитанными (2 раза)',
                      'Сөздерді оқылды деп белгілеу (2 рет)',
                    )}
              </span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 md:grid-cols-3">
            {unit.words.map((word) => {
              const wordKey = `word:${word.id}`;
              const isLoading = audioState.status === 'loading' && audioState.key === wordKey;
              const isPlaying = audioState.status === 'playing' && audioState.key === wordKey;
              const translation = getWordTranslation(word, lang);
              return (
                <button
                  key={word.id}
                  type="button"
                  aria-label={pick(
                    `Прослушать ${word.text} — ${translation}`,
                    `${word.text} — ${translation} сөзін тыңдау`,
                  )}
                  onClick={() =>
                    void playReferenceAudio({
                      text: word.text,
                      course: unit.course,
                      audioRelPath: word.audio,
                      rate: speechRate,
                      key: wordKey,
                    })
                  }
                  className={`btn-3d flex min-h-14 items-center justify-between gap-2 rounded-2xl border border-b-3 px-3 py-2.5 text-left transition ${
                    isPlaying
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)]'
                      : 'border-[var(--border-default)] bg-[var(--bg-subtle)] hover:border-[var(--accent-primary)]/60 hover:bg-[var(--bg-elevated)]'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      lang={unit.course}
                      className="truncate text-sm font-extrabold text-[var(--text-primary)]"
                    >
                      {word.text}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-secondary)]">
                      {translation}
                    </div>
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
      <section className="space-y-3" aria-label={pick('Навыки юнита', 'Юнит дағдылары')}>
        <h2 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
          {hasWordsSection ? '2.' : '1.'}{' '}
          {pick('Четыре навыка (по 2–3 минуты на игру)', 'Төрт дағды (әрқайсысы 2–3 минут)')}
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
                      {best !== null
                        ? pick(`Лучший: ${best}%`, `Үздік: ${best}%`)
                        : pick('Не начато', 'Басталмаған')}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-extrabold text-[var(--text-primary)]">
                    {getSkillLabel(sk.key, lang)}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {pick(sk.desc_ru, sk.desc_kk)}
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
                          ? pick(
                              `Повторить (${exercises.length} упр.)`,
                              `Қайталау (${exercises.length} тапс.)`,
                            )
                          : pick(
                              `Начать без регистрации (${exercises.length} упр.)`,
                              `Тіркелусіз бастау (${exercises.length} тапс.)`,
                            )}
                      </span>
                      <ArrowRight className="h-4 w-4" strokeWidth={2.4} />
                    </Link>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-[var(--border-strong)] py-2.5 text-center text-xs text-[var(--text-secondary)]">
                      {pick('Упражнения скоро появятся', 'Жаттығулар жақында қосылады')}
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
                {pick('Пример задания из этого юнита', 'Осы юниттегі тапсырма үлгісі')}
              </span>
              <h2 className="mt-1 font-display text-lg font-extrabold text-[var(--text-primary)]">
                {getExercisePrompt(sampleExercise, lang)}
              </h2>
            </div>
            <Link
              href={`/${unit.course}/units/${unit.slug}/play/speaking`}
              className="btn-3d inline-flex min-h-11 items-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-olive-lip)] bg-[var(--accent-olive)] px-4 py-2 text-xs font-extrabold text-white hover:opacity-95"
            >
              <span>{pick('Начать практику', 'Жаттығуды бастау')}</span>
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
            </Link>
          </div>
          {sampleExplain && (
            <p className="mt-2 text-xs text-[var(--text-secondary)]">
              {pick('Подсказка:', 'Кеңес:')} {sampleExplain}
            </p>
          )}
        </section>
      )}
    </main>
  );
}
