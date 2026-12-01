'use client';

import type { Course, CourseId } from '@/lib/content/schema';
import { CoursePathClient, type CourseUnitSummary } from './course-path-client';
import { useAppState } from './providers/app-provider';

export function HomeMapClient({
  courses,
  unitsByCourse,
}: {
  courses: Record<CourseId, Course>;
  unitsByCourse: Record<CourseId, CourseUnitSummary[]>;
}) {
  const { profile } = useAppState();
  const activeCourse: CourseId = profile.preferredCourse === 'en' ? 'en' : 'tr';

  return <CoursePathClient course={courses[activeCourse]} units={unitsByCourse[activeCourse]} />;
}
