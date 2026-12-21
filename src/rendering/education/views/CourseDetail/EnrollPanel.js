"use client";
import React from 'react';
import { ClassPrice } from '@/rendering/recordedClasses/student/ClassCard';
import { AccessInfo } from '@/rendering/recordedClasses/student/ClassPage';
import { EnrollAction } from '@/rendering/recordedClasses/student/EnrollAction';
import { flattenLessons, getLocalCompletion } from '@/rendering/recordedClasses/utils/curriculum';
import CourseImage from '../../components/CourseImage';
import ProgressBar from '../../components/ProgressBar';
import ui from '../../styles/ui.module.scss';
import styles from './courseDetail.module.scss';

export default function EnrollPanel({ course, enroll }) {
  const lessons = flattenLessons(course.sections);
  const completed = lessons.filter((lesson) => lesson.progress?.is_completed).length;
  const isActive = course.enrollment_status === 'active';
  const isFinished = lessons.length > 0 && completed === lessons.length;

  return (
    <aside className={styles.enroll} aria-label="Enrollment">
      {course.preview_video_url ? (
        <video
          className={styles.trailer}
          src={course.preview_video_url}
          poster={course.thumbnail_url || undefined}
          controls
          playsInline
          preload="metadata"
          aria-label="Course trailer"
        />
      ) : <CourseImage course={course} loading="eager" />}
      <div className={styles.enrollBody}>
        {isActive ? (
          <>
            <h2 className={ui.h3}>{isFinished ? 'Course completed' : 'You are enrolled'}</h2>
            <ProgressBar
              completed={completed}
              total={lessons.length}
              percent={Math.round(getLocalCompletion(course.sections))}
              label={`${course.title} progress`}
            />
          </>
        ) : <ClassPrice cls={course} />}
        <p className={ui.muted}><AccessInfo cls={course} /></p>
        <EnrollAction cls={course} enroll={enroll} />
      </div>
    </aside>
  );
}
