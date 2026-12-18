"use client";
import React from 'react';
import { getCourseProgress, useEducationProgress } from '@/hooks/useEducationProgress';
import { LEARNING_PATH } from '../../constants';
import Hero from './Hero';
import SubjectShowcase from './SubjectShowcase';
import LessonShowcase from './LessonShowcase';
import ExamPrep from './ExamPrep';
import Testimonials from './Testimonials';
import ClosingCta from './ClosingCta';

/** Where "start" leads: the course in progress, or the first course of the path. */
function getStartHref(courses, progress) {
  const [current] = courses
    .map((course) => ({ course, state: getCourseProgress(course, progress) }))
    .filter(({ state }) => state.isEnrolled && !state.isCompleted)
    .sort((a, b) => b.state.lastAccessedAt.localeCompare(a.state.lastAccessedAt));
  return current
    ? `/education/courses/${current.course.slug}/lessons/${current.state.nextLesson}`
    : `/education/courses/${LEARNING_PATH[0].slug}`;
}

export default function Overview({ courses, categories, preview }) {
  const { progress } = useEducationProgress();
  const startHref = getStartHref(courses, progress);
  const facts = [
    { label: 'Courses', value: courses.length },
    { label: 'Lessons', value: courses.reduce((total, course) => total + course.lessonSlugs.length, 0) },
    { label: 'Subjects', value: categories.length },
  ];

  return (
    <>
      <Hero facts={facts} startHref={startHref} />
      <SubjectShowcase categories={categories} courses={courses} progress={progress} />
      {preview && <LessonShowcase course={preview.course} lesson={preview.lesson} />}
      <ExamPrep courses={courses} categories={categories} progress={progress} />
      <Testimonials />
      <ClosingCta startHref={startHref} />
    </>
  );
}
