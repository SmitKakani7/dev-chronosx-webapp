import React from 'react';
import Link from 'next/link';
import classNames from 'classnames';
import EduIcon from '../EduIcon';
import styles from './curriculum.module.scss';

/** Sections and lessons of a course. `compact` is the lesson page sidebar version. */
export default function Curriculum({ course, completed, currentLesson, nextLesson, compact = false }) {
  return (
    <div className={classNames(styles.wrap, compact && styles.compact)}>
      {course.sections.map((section) => (
        <div key={section.title} className={styles.section}>
          <h3>{section.title}</h3>
          <ul>
            {section.lessons.map((lesson) => {
              const isDone = completed.includes(lesson.slug);
              const isCurrent = lesson.slug === currentLesson;
              const isNext = lesson.slug === nextLesson;
              return (
                <li key={lesson.slug}>
                  <Link
                    href={`/education/courses/${course.slug}/lessons/${lesson.slug}`}
                    className={classNames(styles.lesson, isCurrent && styles.current, isNext && styles.next)}
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    <span className={styles.status} data-done={isDone || undefined}>
                      {isDone ? <EduIcon name="check" size={15} /> : course.lessonSlugs.indexOf(lesson.slug) + 1}
                    </span>
                    <span className={styles.text}>
                      <strong>{lesson.title}</strong>
                      {!compact && <span>{lesson.summary}</span>}
                      {isDone && <span className={styles.srOnly}>Completed</span>}
                    </span>
                    {isNext && <span className={styles.nextTag}>Up next</span>}
                    <span className={styles.time}>{lesson.readMinutes} min</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
