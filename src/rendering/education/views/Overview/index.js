"use client";
import React from 'react';
import { CourseGridSkeleton, EmptyState, LoadError } from '../../components/Status';
import { useMyCourses } from '../../hooks/useMyCourses';
import { useOverviewData } from '../../hooks/useOverviewData';
import { getEnrollmentState } from '../../utils/enrollment';
import Hero from './Hero';
import FeaturedCourses from './FeaturedCourses';
import SubjectShowcase from './SubjectShowcase';
import LessonShowcase from './LessonShowcase';
import RecordedClasses from './RecordedClasses';
// Certificate section is hidden for now; uncomment this import and the block below to show it again.
// import CertificateSection from '../CourseDetail/CertificateSection';
import ExamPrep from './ExamPrep';
import Testimonials from './Testimonials';
import ClosingCta from './ClosingCta';
import ui from '../../styles/ui.module.scss';

/** 1000 → "1K", below that the plain whole number, for the counting hero facts. */
const formatCompact = (value) => (value >= 1000 ? `${Math.floor(value / 1000)}K` : String(Math.round(value)));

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
    // Counts 0 → 999 and settles on "1K+".
    { label: 'Learners', value: 1000, suffix: '+', format: formatCompact, isStatic: true },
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
      {data?.total > 0 && <FeaturedCourses courses={data.featured} byId={byId} />}
      {preview && <LessonShowcase course={preview.course} lesson={preview.lesson} />}
      <RecordedClasses />
      {/* <div className={ui.section}>
        <CertificateSection isOpen headingId="overview-certificate" />
      </div> */}
      <ExamPrep enrollments={items} />
      <Testimonials />
      <ClosingCta startHref={startHref} />
    </>
  );
}
