"use client";
import React from 'react';
import { cleanOptional } from '@/rendering/recordedClasses/utils/displayText';
import IntroVideo from '@/rendering/recordedClasses/shared/IntroVideo';
import Breadcrumbs from '../../components/Breadcrumbs';
import ClassCurriculum from '../../components/ClassCurriculum';
import ClassPurchase from '../../components/ClassPurchase';
import EduIcon from '../../components/EduIcon';
import { getClassImage } from '../../components/ClassCard';
import { LoadError, Skeleton } from '../../components/LoadState';
import { CLASS_LEVEL_LABELS } from '../../constants';
import { useIsLoggedIn } from '@/hooks/useIsLoggedIn';
import { useLoad } from '@/hooks/useLoad';
import { getClass } from '@/services/recordedClassService';
import { CLASSES_PATH, formatDuration, getLessons } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from '../CourseDetail/courseDetail.module.scss';
import own from './classDetail.module.scss';

const CRUMBS = [{ label: 'Recorded classes', href: CLASSES_PATH }];

export default function ClassDetail({ slug }) {
  const isLoggedIn = useIsLoggedIn();
  // Logging in or out changes the button, so the class is loaded again.
  const key = isLoggedIn === null ? null : `${slug}:${isLoggedIn}`;
  const { data: item, error, reload } = useLoad(key, () => getClass(slug));

  if (!item) {
    return (
      <>
        <Breadcrumbs items={CRUMBS} current="Class" />
        {error ? <LoadError error={error} onRetry={reload} /> : <Skeleton label="Loading class" />}
      </>
    );
  }

  const lessons = getLessons(item);
  const seconds = lessons.reduce((total, lesson) => total + (Number(lesson.duration_seconds) || 0), 0);
  const image = getClassImage(item);

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <Breadcrumbs items={CRUMBS} current={item.title} />
        <h1 className={ui.title}>{item.title}</h1>
        <p className={ui.lead}>{item.short_description}</p>
        <div className={`${ui.meta} ${styles.meta}`}>
          {cleanOptional(item.instructor_name) && <span>By {item.instructor_name}</span>}
          {CLASS_LEVEL_LABELS[item.level] && (
            <span><EduIcon name="level" size={16} />{CLASS_LEVEL_LABELS[item.level]}</span>
          )}
          <span><EduIcon name="lessons" size={16} />{lessons.length} {lessons.length === 1 ? 'lesson' : 'lessons'}</span>
          {seconds > 0 && <span><EduIcon name="clock" size={16} />{formatDuration(seconds)}</span>}
          {item.language && <span>{item.language}</span>}
        </div>
      </header>

      <aside className={styles.enroll} aria-label="Enrollment">
        {item.preview_video_url
          ? <IntroVideo className={own.preview} src={item.preview_video_url} poster={image} label="Class trailer" />
          : image && <img src={image} alt="" width="800" height="500" />}
        <div className={styles.enrollBody}>
          <ClassPurchase item={item} reloadClass={reload} isLoggedIn={isLoggedIn} />
        </div>
      </aside>

      <div className={styles.content}>
        {item.description && (
          <section className={ui.panel} aria-labelledby="about">
            <h2 id="about" className={ui.h2}>About this <strong>class</strong></h2>
            <p className={own.description}>{item.description}</p>
          </section>
        )}
        <section aria-labelledby="curriculum">
          <h2 id="curriculum" className={ui.h2}>Lessons</h2>
          <div className={styles.curriculum}><ClassCurriculum item={item} /></div>
        </section>
        <p className={ui.muted}>
          This class is for education only and is not financial advice. Trading leveraged products can lose you
          more than you expect, so practise on a demo account first.
        </p>
      </div>
    </div>
  );
}
