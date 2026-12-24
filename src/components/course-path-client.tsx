'use client';

import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Download,
  Loader2,
  Lock,
  Play,
  RotateCw,
  Sparkles,
  Trophy,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  getCharacterName,
  getCharacterPersona,
  type CharacterPersona,
} from '@/lib/content/characters';
import { getSectionTitle, getUnitTitle } from '@/lib/content/localize';
import type { Course, CourseId } from '@/lib/content/schema';
import type { UiLang } from '@/lib/i18n';
import { useI18n } from '@/lib/i18n/use-i18n';
import { downloadSectionForOffline, getPersistedOfflineSections } from '@/lib/pwa/offline';
import { getUnitIcon } from './icons/unit-icon';
import { useAppState } from './providers/app-provider';

export interface CourseUnitSummary {
  id: string;
  section: number;
  order: number;
  slug: string;
  title_ru: string;
  title_kk?: string;
  boss: boolean;
  wordCount: number;
  exerciseCount: number;
}

interface SectionTheme {
  bannerBg: string;
  bannerBorder: string;
  badgeBg: string;
  nodeActive: string;
  ring: string;
  mascot: string;
}

const SECTION_THEMES: SectionTheme[] = [
  {
    bannerBg: 'bg-[#0D7C7B] dark:bg-[#115E5E]',
    bannerBorder: 'border-[#095E5D] dark:border-[#1E7C7B]',
    badgeBg: 'bg-[#FFFDF9]/18 text-[#FFFDF9]',
    nodeActive:
      'border-[#085453] bg-[#0D7C7B] text-[#FFFDF9] dark:border-[#1B7D7C] dark:bg-[#2BB3B1] dark:text-[#14191F]',
    ring: 'ring-[#0D7C7B]/25 dark:ring-[#2BB3B1]/30',
    mascot: 'elif',
  },
  {
    bannerBg: 'bg-[#C85C32] dark:bg-[#9C4422]',
    bannerBorder: 'border-[#9F4523] dark:border-[#BD5B35]',
    badgeBg: 'bg-[#FFFDF9]/18 text-[#FFFDF9]',
    nodeActive:
      'border-[#9F4523] bg-[#E06D3B] text-[#FFFDF9] dark:border-[#B6532A] dark:bg-[#EB8558] dark:text-[#14191F]',
    ring: 'ring-[#E06D3B]/25 dark:ring-[#EB8558]/30',
    mascot: 'kemal',
  },
  {
    bannerBg: 'bg-[#2B6E57] dark:bg-[#215543]',
    bannerBorder: 'border-[#1E503F] dark:border-[#2F755D]',
    badgeBg: 'bg-[#FFFDF9]/18 text-[#FFFDF9]',
    nodeActive:
      'border-[#1E503F] bg-[#2E9E6B] text-[#FFFDF9] dark:border-[#247D55] dark:bg-[#44B983] dark:text-[#14191F]',
    ring: 'ring-[#2E9E6B]/25 dark:ring-[#44B983]/30',
    mascot: 'zeynep',
  },
  {
    bannerBg: 'bg-[#2563EB] dark:bg-[#1E4FBC]',
    bannerBorder: 'border-[#1E3A8A] dark:border-[#3B82F6]',
    badgeBg: 'bg-[#FFFDF9]/18 text-[#FFFDF9]',
    nodeActive:
      'border-[#1E3A8A] bg-[#2563EB] text-[#FFFDF9] dark:border-[#2456BA] dark:bg-[#5B93F7] dark:text-[#14191F]',
    ring: 'ring-[#2563EB]/25 dark:ring-[#5B93F7]/30',
    mascot: 'zeynep',
  },
];

// Mobile-safe winding sine-wave horizontal offsets (px) for the stepping-stone path
const PATH_OFFSETS = [0, 34, 52, 34, 0, -34, -52, -34];

const noopSubscribe = () => () => {};
const EMPTY_PERSISTED_SECTIONS: Record<string, boolean> = {};
let cachedPersistedSnapshotRaw: string | null = null;
let cachedPersistedSnapshot: Record<string, boolean> = EMPTY_PERSISTED_SECTIONS;

function getClientPersistedSections(): Record<string, boolean> {
  if (typeof window === 'undefined') return EMPTY_PERSISTED_SECTIONS;
  try {
    const raw = window.localStorage.getItem('konush_offline_sections_v1');
    if (raw === cachedPersistedSnapshotRaw) return cachedPersistedSnapshot;
    cachedPersistedSnapshotRaw = raw;
    cachedPersistedSnapshot = getPersistedOfflineSections();
    return cachedPersistedSnapshot;
  } catch {
    return EMPTY_PERSISTED_SECTIONS;
  }
}

interface UnitPathNodeProps {
  courseId: CourseId;
  unit: CourseUnitSummary;
  lang: UiLang;
  idx: number;
  hasNext: boolean;
  isRecommended: boolean;
  isCompleted: boolean;
  isBossLocked: boolean;
  onLockedBossClick?: (unit: CourseUnitSummary) => void;
  theme: SectionTheme;
  mascot: CharacterPersona;
}

const UnitPathNode = React.memo(function UnitPathNode({
  courseId,
  unit,
  lang,
  idx,
  hasNext,
  isRecommended,
  isCompleted,
  isBossLocked,
  onLockedBossClick,
  theme,
  mascot,
}: UnitPathNodeProps) {
  const offsetX = PATH_OFFSETS[idx % PATH_OFFSETS.length]!;
  const nextOffsetX = hasNext ? PATH_OFFSETS[(idx + 1) % PATH_OFFSETS.length]! : offsetX;
  const unitTitle = getUnitTitle(unit, lang);
  const iconNode = useMemo(
    () =>
      React.createElement(getUnitIcon(unit.slug, unit.title_ru, unit.boss), {
        className: 'h-7 w-7',
        strokeWidth: 2.1,
      }),
    [unit.boss, unit.slug, unit.title_ru],
  );
  const showMascotHere = idx === 2 || (isRecommended && idx > 0);

  const nodeCircleClass = `btn-3d relative flex h-[74px] w-[74px] items-center justify-center rounded-full border-2 border-b-[6px] shadow-sm transition ${
    isRecommended
      ? `${theme.nodeActive} animate-pulse-halo ring-4 ${theme.ring}`
      : unit.boss && isBossLocked
        ? 'border-[var(--border-default)] border-b-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)] opacity-80'
        : unit.boss
          ? 'border-[#B6532A] bg-[#E06D3B] text-[#FFFDF9] dark:border-[#9E4520] dark:bg-[#EB8558] dark:text-[#14191F]'
          : isCompleted
            ? 'border-[#217C52] bg-[#2E9E6B] text-[#FFFDF9] dark:border-[#247D55] dark:bg-[#44B983] dark:text-[#14191F]'
            : 'border-[var(--accent-primary)]/45 border-b-[var(--accent-primary)]/65 bg-[var(--bg-surface)] text-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)]'
  }`;

  const nodeInner = (
    <>
      {isCompleted && !isRecommended ? (
        <Check className="h-7 w-7" strokeWidth={2.8} />
      ) : unit.boss && isBossLocked ? (
        <Lock className="h-6 w-6" strokeWidth={2.2} />
      ) : (
        iconNode
      )}
      <span
        className={`absolute -bottom-1 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-[10px] font-extrabold tabular-nums ${
          isRecommended || isCompleted || (unit.boss && !isBossLocked)
            ? 'border-[var(--bg-surface)] bg-[var(--text-primary)] text-[var(--bg-surface)]'
            : isBossLocked
              ? 'border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              : 'border-[var(--accent-primary)]/35 bg-[var(--bg-surface)] text-[var(--accent-primary)]'
        }`}
      >
        {unit.boss ? (
          isBossLocked ? (
            <Lock className="h-3 w-3" strokeWidth={2.4} />
          ) : (
            <Trophy className="h-3 w-3" strokeWidth={2.4} />
          )
        ) : (
          `${unit.section}.${unit.order}`
        )}
      </span>
    </>
  );

  return (
    <div
      className="relative flex flex-col items-center"
      style={{ transform: `translateX(${offsetX}px)` }}
    >
      {/* Floating START badge on recommended unit */}
      {isRecommended && (
        <div className="animate-float mb-2.5 inline-flex items-center gap-1 rounded-xl border border-b-2 border-[var(--accent-primary)]/35 bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--accent-primary)] shadow-xs">
          <Sparkles className="h-3 w-3" strokeWidth={2.4} />
          <span>{lang === 'kk' ? 'Бастау' : 'Старт'}</span>
        </div>
      )}

      {/* Circle + anchored connector SVG + cheering mascot */}
      <div className="relative flex items-center justify-center">
        {/* Connecting path segment anchored precisely to the circle center */}
        {hasNext && (
          <svg
            aria-hidden="true"
            width="140"
            height="86"
            viewBox="-70 0 140 86"
            className="pointer-events-none absolute top-[62px] -z-10 overflow-visible"
          >
            <path
              d={`M 0 0 C 0 43, ${nextOffsetX - offsetX} 43, ${nextOffsetX - offsetX} 86`}
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={isCompleted ? undefined : '7 8'}
              className={
                isCompleted ? 'text-[var(--accent-olive)]/75' : 'text-[var(--border-strong)]'
              }
            />
          </svg>
        )}

        {/* Matte-clay character cheerleader visible even on narrow phones */}
        {showMascotHere && (
          <div
            className={`pointer-events-none absolute top-1 z-0 ${
              offsetX >= 0 ? '-left-[74px] sm:-left-28' : '-right-[74px] sm:-right-28'
            }`}
          >
            <div className="animate-float h-13 w-13 overflow-hidden rounded-[18px] border-2 border-[var(--bg-surface)] bg-[var(--bg-elevated)] shadow-md sm:h-15 sm:w-15">
              <Image
                src={mascot.avatar}
                alt={getCharacterName(mascot, lang)}
                width={60}
                height={60}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Chunky 3D Circular Unit Node */}
        {unit.boss && isBossLocked ? (
          <button
            type="button"
            onClick={() => onLockedBossClick?.(unit)}
            aria-label={
              lang === 'kk'
                ? `${unitTitle} — бөлім сабақтарынан кейін ашылады`
                : `${unitTitle} — откроется после прохождения уроков секции`
            }
            className={nodeCircleClass}
          >
            {nodeInner}
          </button>
        ) : (
          <Link href={`/${courseId}/units/${unit.slug}`} className={nodeCircleClass}>
            {nodeInner}
          </Link>
        )}
      </div>

      {/* Crisp Short Title Below Node */}
      <span
        className={`mt-2.5 max-w-40 text-center text-xs font-bold leading-snug ${
          isBossLocked ? 'text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
        }`}
      >
        {unitTitle}
      </span>
    </div>
  );
});

interface MicroChapter {
  index: number;
  rangeLabel: string;
  topicSummary: string;
  units: CourseUnitSummary[];
  startIdx: number;
}

function splitIntoMicroChapters(sectionUnits: CourseUnitSummary[], lang: UiLang): MicroChapter[] {
  if (sectionUnits.length <= 6) {
    return [
      {
        index: 1,
        rangeLabel: '',
        topicSummary: '',
        units: sectionUnits,
        startIdx: 0,
      },
    ];
  }

  // Target 4–5 units per micro-chapter so long 27–31 unit sections feel calm and bite-sized
  const chapters: MicroChapter[] = [];
  const total = sectionUnits.length;
  const chapterCount = Math.ceil(total / 5);
  let cursor = 0;

  for (let c = 0; c < chapterCount; c++) {
    const remainingUnits = total - cursor;
    const remainingChapters = chapterCount - c;
    const size = Math.ceil(remainingUnits / remainingChapters);
    const slice = sectionUnits.slice(cursor, cursor + size);
    const first = slice[0]!;
    const last = slice[slice.length - 1]!;
    const bossLabel = lang === 'kk' ? 'Босс' : 'Босс';
    const firstNum = first.boss ? bossLabel : `${first.section}.${first.order}`;
    const lastNum = last.boss ? bossLabel : `${last.section}.${last.order}`;
    const firstTitle = getUnitTitle(first, lang);
    const lastTitle = getUnitTitle(last, lang);
    const topicSummary = slice.length === 1 ? firstTitle : `${firstTitle} → ${lastTitle}`;

    chapters.push({
      index: c + 1,
      rangeLabel: firstNum === lastNum ? firstNum : `${firstNum}–${lastNum}`,
      topicSummary,
      units: slice,
      startIdx: cursor,
    });
    cursor += size;
  }

  return chapters;
}

export function CoursePathClient({
  course,
  units,
}: {
  course: Course;
  units: CourseUnitSummary[];
}) {
  const { unitProgressMap, dueReviews, reviewStateMap } = useAppState();
  const { lang, pick } = useI18n();
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<
    Record<string, { state: 'progress' | 'saved' | 'quota'; text?: string }>
  >({});
  const [bossLockNotice, setBossLockNotice] = useState<string | null>(null);
  const persistedSections = useSyncExternalStore(
    noopSubscribe,
    getClientPersistedSections,
    () => EMPTY_PERSISTED_SECTIONS,
  );

  const unitById = useMemo(() => new Map(units.map((u) => [u.id, u])), [units]);

  const sectionsWithUnits = useMemo(
    () =>
      course.sections.map((sec, secIdx) => {
        const themeOffset = course.id === 'en' ? 3 : 0;
        const theme = SECTION_THEMES[(secIdx + themeOffset) % SECTION_THEMES.length]!;
        const mascot = getCharacterPersona(theme.mascot, course.id);
        const sectionUnits = sec.unit_ids
          .map((id) => unitById.get(id))
          .filter((u): u is CourseUnitSummary => Boolean(u));
        const chapters = splitIntoMicroChapters(sectionUnits, lang);
        return { sec, theme, mascot, sectionUnits, chapters };
      }),
    [course.id, course.sections, lang, unitById],
  );

  const recommendedUnit = useMemo(
    () => units.find((u) => u.exerciseCount > 0 && !unitProgressMap[u.id]?.completedAt) ?? units[0],
    [unitProgressMap, units],
  );
  const recommendedUnitId = recommendedUnit?.id;

  const courseDueReviews = useMemo(
    () => dueReviews.filter((r) => r.courseId === course.id),
    [course.id, dueReviews],
  );

  const nextScheduledReview = useMemo(() => {
    const courseScheduled = Object.values(reviewStateMap)
      .filter((r) => r.courseId === course.id)
      .sort((a, b) => new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime());
    return courseScheduled[0] ?? null;
  }, [course.id, reviewStateMap]);

  const firstDueUnit = courseDueReviews[0] ? unitById.get(courseDueReviews[0].unitId) : null;

  const handleDownloadSection = async (sectionNum: number, sectionUnits: CourseUnitSummary[]) => {
    const sectionKey = `${course.id}:${sectionNum}`;
    if (downloadingKey !== null || sectionUnits.length === 0) return;
    setDownloadingKey(sectionKey);
    setDownloadProgress((prev) => ({
      ...prev,
      [sectionKey]: { state: 'progress', text: `0/${sectionUnits.length}` },
    }));

    const result = await downloadSectionForOffline({
      courseId: course.id,
      unitSlugs: sectionUnits.map((u) => u.slug),
      unitIds: sectionUnits.map((u) => u.id),
      sectionNum,
      lang,
      onProgress: (completed, total) => {
        setDownloadProgress((prev) => ({
          ...prev,
          [sectionKey]: { state: 'progress', text: `${completed}/${total}` },
        }));
      },
    });

    setDownloadingKey(null);
    setDownloadProgress((prev) => ({
      ...prev,
      [sectionKey]: { state: result.quotaExceeded ? 'quota' : 'saved' },
    }));
  };

  const dateLocale = lang === 'kk' ? 'kk-KZ' : 'ru-RU';

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-6 overflow-x-hidden px-3.5 py-4 sm:gap-8 sm:px-4 sm:py-6">
      {/* Compact 1-tap Continue bar */}
      {recommendedUnit && (
        <div className="surface-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
              {pick('Текущий урок', 'Ағымдағы сабақ')} ·{' '}
              {recommendedUnit.boss
                ? pick('Босс', 'Босс')
                : `${recommendedUnit.section}.${recommendedUnit.order}`}
            </div>
            <div className="truncate font-display text-sm font-extrabold text-[var(--text-primary)] sm:text-base">
              {getUnitTitle(recommendedUnit, lang)}
            </div>
          </div>
          <Link
            href={`/${course.id}/units/${recommendedUnit.slug}`}
            className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-b-3 border-[var(--accent-primary-lip)] bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2.3} />
            <span>{pick('Продолжить', 'Жалғастыру')}</span>
          </Link>
        </div>
      )}

      {/* Compact "Повтор за 60 секунд" widget on the main map */}
      {(courseDueReviews.length > 0 || nextScheduledReview) && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            courseDueReviews.length > 0
              ? 'border-[var(--accent-terracotta)]/35 bg-[var(--accent-terracotta-soft)]'
              : 'surface-subtle'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                courseDueReviews.length > 0
                  ? 'bg-[var(--accent-terracotta)] text-white'
                  : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]'
              }`}
            >
              <RotateCw className="h-4 w-4" strokeWidth={2.3} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-terracotta-text)]">
                {pick('Повтор за 60 секунд', '60 секундта қайталау')}
              </div>
              {courseDueReviews.length > 0 ? (
                <div className="truncate text-xs font-bold text-[var(--text-primary)] sm:text-sm">
                  {firstDueUnit
                    ? `${getUnitTitle(firstDueUnit, lang)}${
                        courseDueReviews.length > 1
                          ? pick(
                              ` и ещё ${courseDueReviews.length - 1}`,
                              ` және тағы ${courseDueReviews.length - 1}`,
                            )
                          : ''
                      }`
                    : pick(
                        `Готово к повтору: ${courseDueReviews.length}`,
                        `Қайталауға дайын: ${courseDueReviews.length}`,
                      )}
                </div>
              ) : (
                <div className="truncate text-xs font-semibold text-[var(--text-secondary)]">
                  {pick('Следующий повтор:', 'Келесі қайталау:')}{' '}
                  {new Date(nextScheduledReview!.dueAt).toLocaleDateString(dateLocale)}
                </div>
              )}
            </div>
          </div>

          <Link
            href={
              courseDueReviews.length > 0 && firstDueUnit
                ? `/${course.id}/units/${firstDueUnit.slug}`
                : '/review'
            }
            className={`btn-3d inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-extrabold ${
              courseDueReviews.length > 0
                ? 'border-b-3 border-[var(--accent-terracotta-lip)] bg-[var(--accent-terracotta)] text-white hover:opacity-95'
                : 'border border-b-2 border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
            }`}
          >
            <span>
              {courseDueReviews.length > 0
                ? pick('Повторить', 'Қайталау')
                : pick('График', 'Кесте')}
            </span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </Link>
        </div>
      )}

      {bossLockNotice && (
        <div
          role="status"
          className="surface-card animate-pop flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-terracotta)]/35 bg-[var(--accent-terracotta-soft)] px-4 py-3 text-xs font-bold text-[var(--accent-terracotta-text)]"
        >
          <span>{bossLockNotice}</span>
          <button
            type="button"
            onClick={() => setBossLockNotice(null)}
            className="shrink-0 rounded-lg px-2 py-1 text-[11px] font-extrabold underline"
          >
            {pick('Понятно', 'Түсінікті')}
          </button>
        </div>
      )}

      {sectionsWithUnits.map(({ sec, theme, mascot, sectionUnits, chapters }) => {
        const sectionKey = `${course.id}:${sec.section}`;
        const completedCount = sectionUnits.filter((u) =>
          Boolean(unitProgressMap[u.id]?.completedAt),
        ).length;
        const regularUnits = sectionUnits.filter((u) => !u.boss);
        const regularCompletedCount = regularUnits.filter((u) =>
          Boolean(unitProgressMap[u.id]?.completedAt),
        ).length;
        const sectionPct =
          sectionUnits.length > 0 ? Math.round((completedCount / sectionUnits.length) * 100) : 0;
        const dlEntry = downloadProgress[sectionKey];
        const isSaved = dlEntry?.state === 'saved' || (!dlEntry && persistedSections[sectionKey]);
        const isDownloadingThis = downloadingKey === sectionKey;
        const statusText =
          dlEntry?.state === 'progress'
            ? dlEntry.text
            : dlEntry?.state === 'quota'
              ? pick('Память заполнена', 'Жад толды')
              : isSaved
                ? pick('Сохранено', 'Сақталды')
                : undefined;
        const hasMicroChapters = chapters.length > 1;

        return (
          <section key={sectionKey} className="cv-auto space-y-6">
            {/* Warm Editorial Section Banner */}
            <div
              className={`rounded-3xl border border-b-4 p-5 text-[#FFFDF9] shadow-sm ${theme.bannerBg} ${theme.bannerBorder}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span
                      className={`rounded-lg px-2.5 py-0.5 uppercase tracking-wide ${theme.badgeBg}`}
                    >
                      {sec.cefr}
                    </span>
                    <span className="tabular-nums text-[#FFFDF9]/90">
                      {pick(
                        `${completedCount} из ${sectionUnits.length} пройдено`,
                        `${completedCount} / ${sectionUnits.length} өтілді`,
                      )}
                    </span>
                  </div>
                  <h2 className="mt-2 font-display text-xl font-extrabold leading-snug text-[#FFFDF9] sm:text-2xl">
                    {getSectionTitle(sec, lang)}
                  </h2>
                </div>

                {sectionUnits.length > 0 && (
                  <button
                    type="button"
                    disabled={downloadingKey !== null}
                    onClick={() => void handleDownloadSection(sec.section, sectionUnits)}
                    title={pick('Скачать секцию для офлайна', 'Бөлімді офлайнға жүктеу')}
                    className="btn-3d inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-b-2 border-black/15 bg-[var(--bg-surface)] px-3 py-2 text-xs font-extrabold text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-elevated)] disabled:opacity-60"
                  >
                    {isDownloadingThis ? (
                      <Loader2
                        className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]"
                        strokeWidth={2.4}
                      />
                    ) : isSaved ? (
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-[var(--accent-olive)]"
                        strokeWidth={2.4}
                      />
                    ) : (
                      <Download
                        className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                        strokeWidth={2.3}
                      />
                    )}
                    <span>{statusText ?? pick('Офлайн', 'Офлайн')}</span>
                  </button>
                )}
              </div>

              {sectionUnits.length > 0 && (
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-black/20">
                  <div
                    className="h-full rounded-full bg-[#FFFDF9]/90 transition-all duration-500"
                    style={{ width: `${Math.max(sectionPct > 0 ? 4 : 0, sectionPct)}%` }}
                  />
                </div>
              )}
            </div>

            {/* Winding Stepping-Stone Path grouped into 4-5 unit micro-chapters */}
            {sectionUnits.length > 0 ? (
              <div className="space-y-8">
                {chapters.map((chapter) => {
                  const chapterCompleted = chapter.units.filter((u) =>
                    Boolean(unitProgressMap[u.id]?.completedAt),
                  ).length;
                  const chapterPct = Math.round((chapterCompleted / chapter.units.length) * 100);

                  return (
                    <div key={`${sectionKey}-ch-${chapter.index}`} className="space-y-6">
                      {hasMicroChapters && (
                        <div className="surface-subtle rounded-2xl px-4 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wide text-[var(--accent-primary)]">
                                <span>
                                  {pick(`Глава ${chapter.index}`, `${chapter.index}-тарау`)}
                                </span>
                                <span className="text-[var(--text-muted)]">·</span>
                                <span className="tabular-nums text-[var(--text-secondary)]">
                                  {chapter.rangeLabel}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate text-xs font-bold text-[var(--text-primary)]">
                                {chapter.topicSummary}
                              </div>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums ${
                                chapterCompleted === chapter.units.length
                                  ? 'bg-[var(--accent-olive-soft)] text-[var(--accent-olive-text)]'
                                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {chapterCompleted}/{chapter.units.length}
                            </span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                            <div
                              className="h-full rounded-full bg-[var(--accent-olive)] transition-all duration-500"
                              style={{ width: `${chapterPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="relative flex flex-col items-center gap-7 py-1">
                        {chapter.units.map((u, localIdx) => {
                          const globalIdx = chapter.startIdx + localIdx;
                          const unitCompleted = Boolean(unitProgressMap[u.id]?.completedAt);
                          const isBossLocked =
                            u.boss &&
                            !unitCompleted &&
                            regularUnits.length > 0 &&
                            regularCompletedCount < regularUnits.length;
                          return (
                            <UnitPathNode
                              key={u.id}
                              courseId={course.id}
                              unit={u}
                              lang={lang}
                              idx={globalIdx}
                              hasNext={localIdx + 1 < chapter.units.length}
                              isRecommended={u.id === recommendedUnitId && !isBossLocked}
                              isCompleted={unitCompleted}
                              isBossLocked={isBossLocked}
                              onLockedBossClick={(lockedBoss) =>
                                setBossLockNotice(
                                  pick(
                                    `«${getUnitTitle(lockedBoss, 'ru')}» откроется после прохождения всех уроков секции (пройдено ${regularCompletedCount} из ${regularUnits.length}).`,
                                    `«${getUnitTitle(lockedBoss, 'kk')}» бөлімнің барлық сабағынан өткен соң ашылады (өтілгені: ${regularCompletedCount} / ${regularUnits.length}).`,
                                  ),
                                )
                              }
                              theme={theme}
                              mascot={mascot}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/60 p-5 text-center text-xs font-bold text-[var(--text-secondary)]">
                <Compass className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.1} />
                <span>
                  {pick(
                    `Скоро откроются новые темы (${sec.planned_topics?.length ?? 0})`,
                    `Жаңа тақырыптар жақында ашылады (${sec.planned_topics?.length ?? 0})`,
                  )}
                </span>
              </div>
            )}
          </section>
        );
      })}
    </main>
  );
}
