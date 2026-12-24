"use client";
import React from 'react';
import Link from 'next/link';
import { getCourseProgress } from '@/hooks/useEducationProgress';
import EduIcon from '../EduIcon';
import LiquidGlass from '../LiquidGlass';
import ProgressBar from '../ProgressBar';
import { LEVEL_LABELS, getCourseThumbnail } from '../../constants';
import ui from '../../styles/ui.module.scss';
import styles from './courseCard.module.scss';

function getCtaLabel({ isEnrolled, isCompleted, completed }) {
  if (isCompleted) return 'Review course';
  if (completed.length > 0) return 'Continue';
  return isEnrolled ? 'Start learning' : 'View course';
}

export default function CourseCard({ course, progress }) {
  const state = getCourseProgress(course, progress);
  const courseHref = `/education/courses/${course.slug}`;
  const href = state.isEnrolled && !state.isCompleted
    ? `${courseHref}/lessons/${state.nextLesson}`
    : courseHref;

  const image = getCourseThumbnail(course);

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <img src={image} alt="" width="800" height="500" loading="lazy" decoding="async" />
        {/* The same photo mirrored below itself, so the glass has something to show. */}
        <img src={image} alt="" width="800" height="500" loading="lazy" decoding="async" className={styles.reflection} />
        <span className={styles.level}><EduIcon name="level" size={14} />{LEVEL_LABELS[course.level]}</span>
      </div>
      <LiquidGlass className={styles.body} bezel={22} strength={52} blur={7}>
        <span className={styles.category}>{course.categoryName}</span>
        <h3 className={ui.h3}>
          <Link href={courseHref} className={styles.titleLink}>{course.title}</Link>
        </h3>
        <p className={styles.desc}>{course.shortDescription}</p>

        <div className={ui.meta}>
          {/* Shown only when real ratings are supplied with the course. */}
          {course.rating?.count > 0 && (
            <span aria-label={`Rated ${course.rating.average} out of 5 by ${course.rating.count} learners`}>
              <EduIcon name="star" size={15} />
              {course.rating.average} ({course.rating.count})
            </span>
          )}
          <span><EduIcon name="lessons" size={15} />{state.total} lessons</span>
          <span><EduIcon name="clock" size={15} />{course.totalReadMinutes} min read</span>
        </div>

        <div className={styles.footer}>
          {state.isEnrolled && (
            <ProgressBar
              completed={state.completed.length}
              total={state.total}
              percent={state.percent}
              label={`${course.title} progress`}
            />
          )}
          <Link href={href} className={styles.cta} aria-label={`${getCtaLabel(state)}: ${course.title}`}>
            {getCtaLabel(state)}
            <EduIcon name="arrow" size={17} className={ui.arrow} />
          </Link>
        </div>
      </LiquidGlass>
    </article>
  );
}
