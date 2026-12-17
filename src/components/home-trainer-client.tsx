'use client';

import { Loader2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { CourseId, Unit } from '@/lib/content/schema';
import type { LocalUnitProgressRecord, SkillKey } from '@/lib/db/dexie';
import { useI18n } from '@/lib/i18n/use-i18n';
import { LessonPlayerClient } from './lesson-player-client';
import { useAppState } from './providers/app-provider';

const SKILL_ORDER: SkillKey[] = ['writing', 'listening', 'speaking', 'reading'];

function pickNextSkill(progress: LocalUnitProgressRecord | undefined): SkillKey {
  if (!progress) return 'writing';
  if (progress.writingBest === null) return 'writing';
  if (progress.listeningBest === null) return 'listening';
  if (progress.speakingBest === null) return 'speaking';
  if (progress.readingBest === null) return 'reading';
  return 'writing';
}

export function HomeTrainerClient({
  starterUnits,
  courseUnitOrder,
}: {
  starterUnits: Record<CourseId, Unit>;
  courseUnitOrder: Record<CourseId, string[]>;
}) {
  const { ready, profile, unitProgressMap, getCachedUnit, cacheUnitOffline } = useAppState();
  const { pick } = useI18n();
  const activeCourse: CourseId = profile.preferredCourse === 'en' ? 'en' : 'tr';

  const [loadedUnits, setLoadedUnits] = useState<Record<string, Unit>>(() => ({
    [starterUnits.tr.id]: starterUnits.tr,
    [starterUnits.en.id]: starterUnits.en,
  }));
  const [failedUnitIds, setFailedUnitIds] = useState<Record<string, boolean>>({});
  const fetchedIdsRef = useRef<Set<string>>(new Set([starterUnits.tr.id, starterUnits.en.id]));

  const [manualSkill, setManualSkill] = useState<{
    course: CourseId;
    unitId: string;
    skill: SkillKey;
  } | null>(null);
  const [sessionNonce, setSessionNonce] = useState(0);

  const recommendedUnitId = useMemo(() => {
    const orderedIds = courseUnitOrder[activeCourse] ?? [];
    const nextUnfinished = orderedIds.find((id) => !unitProgressMap[id]?.completedAt);
    return nextUnfinished ?? starterUnits[activeCourse].id;
  }, [activeCourse, courseUnitOrder, starterUnits, unitProgressMap]);

  useEffect(() => {
    if (!ready) return;
    if (fetchedIdsRef.current.has(recommendedUnitId)) return;
    fetchedIdsRef.current.add(recommendedUnitId);

    let cancelled = false;
    const loadUnit = async () => {
      try {
        const res = await fetch(`/api/units/${activeCourse}/${recommendedUnitId}`);
        if (res.ok) {
          const data = (await res.json()) as Unit | null;
          if (!cancelled && data && data.id) {
            setLoadedUnits((prev) => ({ ...prev, [data.id]: data }));
            void cacheUnitOffline(data);
            return;
          }
        }
      } catch {
        // Offline or network error — try Dexie cache below
      }

      const cached = await getCachedUnit(recommendedUnitId);
      if (!cancelled && cached) {
        setLoadedUnits((prev) => ({ ...prev, [cached.id]: cached }));
        return;
      }

      if (!cancelled) {
        setFailedUnitIds((prev) => ({ ...prev, [recommendedUnitId]: true }));
      }
    };

    void loadUnit();

    return () => {
      cancelled = true;
    };
  }, [activeCourse, cacheUnitOffline, getCachedUnit, ready, recommendedUnitId]);

  const isLoadingRecommended =
    ready && !loadedUnits[recommendedUnitId] && !failedUnitIds[recommendedUnitId];

  if (!ready || isLoadingRecommended) {
    return (
      <main className="mx-auto flex min-h-[50dvh] w-full max-w-2xl items-center justify-center px-4 py-12">
        <div className="surface-card flex items-center gap-3 rounded-2xl px-5 py-4 text-sm font-bold text-[#5C636B] dark:text-[#A8B0B8]">
          <Loader2
            className="h-4 w-4 animate-spin text-[#0D7C7B] dark:text-[#4DD0CE]"
            strokeWidth={2.4}
          />
          <span>{pick('Подготавливаем урок…', 'Сабақ дайындалуда…')}</span>
        </div>
      </main>
    );
  }

  const activeUnit: Unit = loadedUnits[recommendedUnitId] ?? starterUnits[activeCourse];

  const activeSkill: SkillKey =
    manualSkill && manualSkill.course === activeCourse && manualSkill.unitId === activeUnit.id
      ? manualSkill.skill
      : pickNextSkill(unitProgressMap[activeUnit.id]);

  const handleSelectSkill = (skill: SkillKey) => {
    setManualSkill({ course: activeCourse, unitId: activeUnit.id, skill });
  };

  const handleContinueNext = () => {
    const currentIdx = SKILL_ORDER.indexOf(activeSkill);
    const nextSkill = SKILL_ORDER[(currentIdx + 1) % SKILL_ORDER.length]!;
    setManualSkill({ course: activeCourse, unitId: activeUnit.id, skill: nextSkill });
    setSessionNonce((n) => n + 1);
  };

  return (
    <LessonPlayerClient
      key={`${activeUnit.id}-${activeSkill}-${sessionNonce}`}
      unit={activeUnit}
      skill={activeSkill}
      embeddedOnHome
      onSelectSkill={handleSelectSkill}
      onContinueNext={handleContinueNext}
    />
  );
}
