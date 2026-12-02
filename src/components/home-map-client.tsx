'use client';

import type { Course, CourseId } from '@/lib/content/schema';
import { CoursePathClient, type CourseUnitSummary } from './course-path-client';
import { GuestOnboarding } from './guest-onboarding';
import { readCachedPreferredCourse, useAppState } from './providers/app-provider';

export function HomeMapClient({
  courses,
  unitsByCourse,
}: {
  courses: Record<CourseId, Course>;
  unitsByCourse: Record<CourseId, CourseUnitSummary[]>;
}) {
  const { ready, profile, unitProgressMap, dailyActivities } = useAppState();
  const cachedCourse = !ready ? readCachedPreferredCourse() : null;
  const activeCourse: CourseId =
    (ready ? profile.preferredCourse : cachedCourse) === 'en' ? 'en' : 'tr';

  const isBrandNewGuest =
    ready &&
    !profile.onboardingDone &&
    Object.keys(unitProgressMap).length === 0 &&
    dailyActivities.length === 0;

  if (isBrandNewGuest) {
    return <GuestOnboarding />;
  }

  return <CoursePathClient course={courses[activeCourse]} units={unitsByCourse[activeCourse]} />;
}
