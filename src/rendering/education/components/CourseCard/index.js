"use client";
import React from 'react';
import Link from 'next/link';
import { ClassPrice } from '@/rendering/recordedClasses/student/ClassCard';
import { formatLessonCount, formatTotalDuration } from '@/rendering/recordedClasses/utils/format';
import CourseImage from '../CourseImage';
import EduIcon from '../EduIcon';
import LiquidGlass from '../LiquidGlass';
import ProgressBar from '../ProgressBar';
import { LEVEL_LABELS } from '../../constants';
import { getActionLabel, getEnrollmentState } from '../../utils/enrollment';
import ui from '../../styles/ui.module.scss';
import styles from './courseCard.module.scss';

/** Long text is cut short on the card, so hovering shows all of it. */
function showFullText({ currentTarget: link }, course) {
  const heading = link.parentElement;
  const isCut = [heading, heading.nextElementSibling].some((el) => el.scrollHeight > el.clientHeight + 1);
  link.title = isCut ? `${course.title}\n\n${course.short_description}` : '';
}

/** `enrollment` is the visitor's own entry for this course, if they have one. */
export default function CourseCard({ course, enrollment }) {
  const state = getEnrollmentState(course, enrollment);
  const label = getActionLabel(state);

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        <CourseImage course={course} />
        {/* The same photo mirrored below itself, so the glass has something to show. */}
        <CourseImage course={course} className={styles.reflection} style={undefined} />
        <span className={styles.level}><EduIcon name="level" size={14} />{LEVEL_LABELS[course.level] || course.level}</span>
      </div>
      <LiquidGlass className={styles.body} bezel={22} strength={52} blur={7}>
        <span className={styles.category}>{course.recorded_class_categories?.name}</span>
        <h3 className={ui.h3}>
          <Link href={state.courseHref} className={styles.titleLink} onPointerEnter={(event) => showFullText(event, course)}>
            {course.title}
          </Link>
        </h3>
        <p className={styles.desc}>{course.short_description}</p>

        <div className={styles.facts}>
          {!state.isEnrolled && <ClassPrice cls={course} />}
          <div className={ui.meta}>
            <span><EduIcon name="lessons" size={15} />{formatLessonCount(course.total_lessons_count)}</span>
            <span><EduIcon name="clock" size={15} />{formatTotalDuration(course.total_duration_seconds)}</span>
          </div>
        </div>

        <div className={styles.footer}>
          {state.isEnrolled && (
            <ProgressBar
              completed={state.completed}
              total={state.total}
              percent={state.percent}
              label={`${course.title} progress`}
            />
          )}
          <Link href={state.resumeHref} className={styles.cta} aria-label={`${label}: ${course.title}`}>
            {label}
            <EduIcon name="arrow" size={17} className={ui.arrow} />
          </Link>
        </div>
      </LiquidGlass>
    </article>
  );
}
