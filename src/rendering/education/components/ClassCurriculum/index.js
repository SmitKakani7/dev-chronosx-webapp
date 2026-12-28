import React from 'react';
import Link from 'next/link';
import classNames from 'classnames';
import EduIcon from '../EduIcon';
import { cleanOptional, lessonTitle, sectionTitle } from '@/rendering/recordedClasses/utils/displayText';
import { formatDuration, getLessonHref, getLessons, isLessonDone } from '@/utils/recordedClasses';
import styles from './curriculum.module.scss';

/** Sections and lessons of a recorded class. `compact` is the player page sidebar version. */
export default function ClassCurriculum({ item, currentLesson, compact = false }) {
  const order = getLessons(item).map((lesson) => lesson.id);

  return (
    <div className={classNames(styles.wrap, compact && styles.compact)}>
      {(item.sections || []).filter((section) => section.lessons?.length).map((section, sectionIndex) => (
        <div key={section.id} className={styles.section}>
          <h3>{sectionTitle(section, sectionIndex)}</h3>
          <ul>
            {section.lessons.map((lesson) => {
              const isDone = isLessonDone(lesson);
              const isCurrent = lesson.id === currentLesson;
              const files = Number(lesson.resources_count) || 0;
              return (
                <li key={lesson.id}>
                  <Link
                    href={getLessonHref(item, lesson.id)}
                    className={classNames(styles.lesson, isCurrent && styles.current)}
                    aria-current={isCurrent ? 'page' : undefined}
                  >
                    <span className={styles.status} data-done={isDone || undefined}>
                      {lesson.is_locked && <EduIcon name="lock" size={15} />}
                      {!lesson.is_locked && (isDone ? <EduIcon name="check" size={15} /> : order.indexOf(lesson.id) + 1)}
                    </span>
                    <span className={styles.text}>
                      <strong>{lessonTitle(lesson, item.sections)}</strong>
                      {!compact && files > 0 && <span>{files} {files === 1 ? 'file' : 'files'} to download</span>}
                      {isDone && <span className={styles.srOnly}>Completed</span>}
                      {lesson.is_locked && <span className={styles.srOnly}>Locked</span>}
                    </span>
                    {!compact && lesson.is_free_preview && item.enrollment_status !== 'active' && (
                      <span className={styles.nextTag}>Free preview</span>
                    )}
                    <span className={styles.time}>{formatDuration(lesson.duration_seconds)}</span>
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
