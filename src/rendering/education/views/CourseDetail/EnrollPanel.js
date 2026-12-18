"use client";
import React from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import ProgressBar from '../../components/ProgressBar';
import { getCourseImage } from '../../constants';
import ui from '../../styles/ui.module.scss';
import styles from './courseDetail.module.scss';

export default function EnrollPanel({ course, state, isReady, onEnroll }) {
  const lessonHref = (slug) => `/education/courses/${course.slug}/lessons/${slug}`;
  const hasStarted = state.completed.length > 0;

  return (
    <aside className={styles.enroll} aria-label="Enrollment">
      <img src={getCourseImage(course)} alt="" width="800" height="500" />
      <div className={styles.enrollBody} aria-busy={!isReady}>
        {state.isEnrolled ? (
          <>
            <h2 className={ui.h3}>{state.isCompleted ? 'Course completed' : 'You are enrolled'}</h2>
            <ProgressBar
              completed={state.completed.length}
              total={state.total}
              percent={state.percent}
              label={`${course.title} progress`}
            />
            <Link
              href={lessonHref(state.isCompleted ? course.lessonSlugs[0] : state.nextLesson)}
              className={`${ui.btnPrimary} ${ui.block}`}
            >
              {state.isCompleted ? 'Review from the start' : hasStarted ? 'Continue learning' : 'Start first lesson'}
              <EduIcon name="arrow" className={ui.arrow} />
            </Link>
          </>
        ) : (
          <>
            <h2 className={ui.h3}>Add this course to My learning</h2>
            <p className={ui.muted}>
              Track finished lessons and pick up where you left off. Progress is saved in this browser.
            </p>
            <button type="button" className={`${ui.btnPrimary} ${ui.block}`} onClick={onEnroll} disabled={!isReady}>
              Enroll
            </button>
            <Link href={lessonHref(course.lessonSlugs[0])} className={`${ui.btnGlass} ${ui.block}`}>
              Read the first lesson
            </Link>
          </>
        )}
      </div>
    </aside>
  );
}
