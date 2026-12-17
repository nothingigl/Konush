import type { CourseUnitSummary } from '@/components/course-path-client';
import { HomeMapClient } from '@/components/home-map-client';
import { getAllUnitsForCourse, getCourseData } from '@/lib/content/loader';
import type { Course, CourseId } from '@/lib/content/schema';

function buildUnitSummaries(courseId: CourseId): CourseUnitSummary[] {
  return getAllUnitsForCourse(courseId).map((u) => ({
    id: u.id,
    section: u.section,
    order: u.order,
    slug: u.slug,
    title_ru: u.title_ru,
    title_kk: u.title_kk,
    boss: u.boss,
    wordCount: u.words.length,
    exerciseCount:
      u.skills.speaking.exercises.length +
      u.skills.listening.exercises.length +
      u.skills.writing.exercises.length +
      u.skills.reading.exercises.length,
  }));
}

export default function HomePage() {
  const courses: Record<CourseId, Course> = {
    tr: getCourseData('tr'),
    en: getCourseData('en'),
  };

  const unitsByCourse: Record<CourseId, CourseUnitSummary[]> = {
    tr: buildUnitSummaries('tr'),
    en: buildUnitSummaries('en'),
  };

  return <HomeMapClient courses={courses} unitsByCourse={unitsByCourse} />;
}
