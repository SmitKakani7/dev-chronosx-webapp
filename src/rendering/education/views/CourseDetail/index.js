"use client";
import React from 'react';
import Breadcrumbs from '../../components/Breadcrumbs';
import CourseCard from '../../components/CourseCard';
import Curriculum from '../../components/Curriculum';
import EduIcon from '../../components/EduIcon';
import EnrollPanel from './EnrollPanel';
import { LEVEL_LABELS } from '../../constants';
import { getCourseProgress, useEducationProgress } from '@/hooks/useEducationProgress';
import ui from '../../styles/ui.module.scss';
import styles from './courseDetail.module.scss';

export default function CourseDetail({ course, related = [] }) {
  const { progress, isReady, enroll } = useEducationProgress();
  const state = getCourseProgress(course, progress);

  return (
    <>
      <div className={styles.layout}>
        <header className={styles.header}>
          <Breadcrumbs
            items={[
              { label: 'Courses', href: '/education/courses' },
              { label: course.categoryName, href: `/education/categories/${course.categorySlug}` },
            ]}
            current={course.title}
          />
          <h1 className={ui.title}>{course.title}</h1>
          <p className={ui.lead}>{course.shortDescription}</p>
          <div className={`${ui.meta} ${styles.meta}`}>
            <span><EduIcon name="level" size={16} />{LEVEL_LABELS[course.level]}</span>
            <span><EduIcon name="lessons" size={16} />{state.total} lessons</span>
            <span><EduIcon name="clock" size={16} />{course.totalReadMinutes} min reading, plus exercises</span>
          </div>
        </header>

        <EnrollPanel course={course} state={state} isReady={isReady} onEnroll={() => enroll(course.slug)} />

        <div className={styles.content}>
          <section className={ui.panel} aria-labelledby="outcomes">
            <h2 id="outcomes" className={ui.h2}>What you will be <strong>able to do</strong></h2>
            <ul className={styles.outcomes}>
              {course.outcomes.map((outcome) => (
                <li key={outcome}><EduIcon name="check" />{outcome}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="curriculum">
            <h2 id="curriculum" className={ui.h2}>Lessons</h2>
            <div className={styles.curriculum}>
              <Curriculum
                course={course}
                completed={state.completed}
                nextLesson={state.isEnrolled && !state.isCompleted ? state.nextLesson : undefined}
              />
            </div>
          </section>

          <p className={ui.muted}>
            This course is for education only and is not financial advice. Trading leveraged products can lose you
            more than you expect, so practise on a demo account first.
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className={ui.section} aria-labelledby="related">
          <div className={ui.sectionHead}>
            <h2 id="related" className={ui.h2}>Where to go <strong>next</strong></h2>
          </div>
          <div className={ui.courseGrid}>
            {related.map((item) => (
              <CourseCard key={item.slug} course={item} progress={progress} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
