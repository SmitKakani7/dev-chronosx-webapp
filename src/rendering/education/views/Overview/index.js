"use client";
import React from 'react';
import { CourseGridSkeleton, EmptyState, LoadError } from '../../components/Status';
import { CATEGORIES } from '../../data/categories';
import { useMyCourses } from '../../hooks/useMyCourses';
import { useOverviewData } from '../../hooks/useOverviewData';
import { getEnrollmentState } from '../../utils/enrollment';
import Hero from './Hero';
import FeaturedCourses from './FeaturedCourses';
import SubjectShowcase from './SubjectShowcase';
import LessonShowcase from './LessonShowcase';
import RecordedClasses from './RecordedClasses';
import ExamPrep from './ExamPrep';
import Testimonials from './Testimonials';
import ClosingCta from './ClosingCta';
import ui from '../../styles/ui.module.scss';

/** Where "start" leads: the course in progress, or the course list. */
function getStartHref(items) {
  const states = items.map((item) => getEnrollmentState(item.class, item)).filter(({ isActive, isCompleted }) => isActive && !isCompleted);
  return (states.find(({ hasStarted }) => hasStarted) || states[0])?.resumeHref || '/education/courses';
}

export default function Overview() {
  const { items, byId } = useMyCourses();
  const { data, error, loading, reload, preview } = useOverviewData();
  const startHref = getStartHref(items);
  const facts = [
    { label: 'Courses', value: data?.total },
    { label: 'Free courses', value: data?.freeTotal },
    { label: 'Subjects', value: CATEGORIES.length },
  ];

  return (
    <>
      <Hero facts={facts} isLoading={loading} startHref={startHref} />
      <SubjectShowcase />
      {!data && (
        <div className={ui.section}>
          {error ? <LoadError error={error} onRetry={reload} /> : <CourseGridSkeleton count={3} />}
        </div>
      )}
      {data && data.total === 0 && (
        <div className={ui.section}>
          <EmptyState title="No courses yet" text="New courses will appear here once they are published." />
        </div>
      )}
      {data?.total > 0 && <FeaturedCourses courses={data.featured} total={data.total} byId={byId} />}
      {preview && <LessonShowcase course={preview.course} lesson={preview.lesson} />}
<<<<<<< Updated upstream
      <ExamPrep enrollments={items} />
=======
      <RecordedClasses />
      <ExamPrep courses={courses} categories={categories} progress={progress} />
>>>>>>> Stashed changes
      <Testimonials />
      <ClosingCta startHref={startHref} />
    </>
  );
}
