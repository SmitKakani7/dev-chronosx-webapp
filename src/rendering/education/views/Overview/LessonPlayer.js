"use client";
import React, { useState } from 'react';
import { lessonTitle } from '@/rendering/recordedClasses/utils/displayText';
import { useEnroll } from '@/rendering/recordedClasses/hooks/useEnroll';
import PreviewModal from '@/rendering/recordedClasses/student/PreviewModal';
import { formatDuration } from '@/rendering/recordedClasses/utils/format';
import CourseImage from '../../components/CourseImage';
import styles from './lessonPlayer.module.scss';

const PlayIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" /></svg>
);

/** A real free-preview lesson. The video loads only when asked for, because each load counts as a view. */
export default function LessonPlayer({ course, lesson }) {
  const enroll = useEnroll();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.player}>
      <div className={styles.bar}>
        <span>{course.title}</span>
        <span>{formatDuration(lesson.duration_seconds)}</span>
      </div>
      <button type="button" className={styles.poster} onClick={() => setIsOpen(true)} aria-label={`Watch the free preview: ${lessonTitle(lesson, course.sections)}`}>
        <CourseImage course={course} style={undefined} />
        <span className={styles.play}><PlayIcon /></span>
        <strong>{lessonTitle(lesson, course.sections)}</strong>
      </button>
      {isOpen && <PreviewModal cls={course} lesson={lesson} enroll={enroll} onClose={() => setIsOpen(false)} />}
    </div>
  );
}
