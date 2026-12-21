import { EDUCATION_ROUTES } from '@/rendering/recordedClasses/constants';

/** One enrollment from the API as the numbers and links the course cards show. */
export function getEnrollmentState(course, enrollment) {
  const progress = enrollment?.progress;
  const isActive = enrollment?.enrollment_status === 'active';
  const isCompleted = Boolean(progress?.is_completed);
  const courseHref = EDUCATION_ROUTES.classPage(course.slug);
  return {
    isEnrolled: Boolean(enrollment),
    isActive,
    isExpired: enrollment?.enrollment_status === 'expired',
    isCompleted,
    hasStarted: Boolean(progress),
    completed: progress?.completed_lessons_count ?? 0,
    total: progress?.total_lessons_count ?? course.total_lessons_count ?? 0,
    percent: Math.round(Number(progress?.completion_percentage) || 0),
    courseHref,
    resumeHref: isActive && !isCompleted && progress?.last_lesson_id
      ? EDUCATION_ROUTES.lesson(course.slug, progress.last_lesson_id)
      : courseHref,
  };
}

export function getActionLabel({ isActive, isExpired, isCompleted, hasStarted }) {
  if (isExpired) return 'Renew access';
  if (!isActive) return 'View course';
  if (isCompleted) return 'Review course';
  return hasStarted ? 'Continue' : 'Start learning';
}
