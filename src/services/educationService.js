// Single access point for education content. Pages never import course data directly,
// so moving to a backend only means changing the functions in this file.
import { CATEGORIES } from '@/rendering/education/data/categories';
import { FOREX_COURSES } from '@/rendering/education/data/forexCourses';
import { ALGO_COURSES } from '@/rendering/education/data/algoCourses';
import { ARBITRAGE_COURSES } from '@/rendering/education/data/arbitrageCourses';
import { AI_COURSES } from '@/rendering/education/data/aiCourses';

const COURSES = [...FOREX_COURSES, ...ALGO_COURSES, ...ARBITRAGE_COURSES, ...AI_COURSES];
const WORDS_PER_MINUTE = 180;

function getReadMinutes(lesson) {
  const text = [lesson.summary, ...lesson.body, ...lesson.keyPoints, lesson.practice].join(' ');
  return Math.max(1, Math.ceil(text.split(/\s+/).length / WORDS_PER_MINUTE));
}

/** Course without lesson bodies, so list and detail pages stay light. */
function toSummary(course) {
  const sections = course.sections.map((section) => ({
    title: section.title,
    lessons: section.lessons.map((lesson) => ({
      slug: lesson.slug,
      title: lesson.title,
      summary: lesson.summary,
      readMinutes: getReadMinutes(lesson),
    })),
  }));
  const lessons = sections.flatMap((section) => section.lessons);

  return {
    ...course,
    sections,
    categoryName: CATEGORIES.find((category) => category.slug === course.categorySlug)?.name || '',
    lessonSlugs: lessons.map((lesson) => lesson.slug),
    totalReadMinutes: lessons.reduce((total, lesson) => total + lesson.readMinutes, 0),
  };
}

export async function getCourses() {
  return COURSES.map(toSummary);
}

export async function getCourse(slug) {
  const course = COURSES.find((item) => item.slug === slug);
  return course ? toSummary(course) : null;
}

/** Courses to suggest after this one: same subject first, then the same level. */
export async function getRelatedCourses(slug, limit = 3) {
  const source = COURSES.find((course) => course.slug === slug);
  if (!source) return [];
  const score = (course) =>
    (course.categorySlug === source.categorySlug ? 2 : 0) + (course.level === source.level ? 1 : 0);
  return COURSES
    .filter((course) => course !== source)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map(toSummary);
}

export async function getLesson(courseSlug, lessonSlug) {
  const source = COURSES.find((item) => item.slug === courseSlug);
  const lesson = source?.sections
    .flatMap((section) => section.lessons)
    .find((item) => item.slug === lessonSlug);
  if (!lesson) return null;
  return { course: toSummary(source), lesson: { ...lesson, readMinutes: getReadMinutes(lesson) } };
}

export async function getCategories() {
  return CATEGORIES.map((category) => ({
    ...category,
    courseCount: COURSES.filter((course) => course.categorySlug === category.slug).length,
  }));
}
