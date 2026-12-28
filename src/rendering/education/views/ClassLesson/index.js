"use client";
import React, { useState } from 'react';
import { cleanOptional, lessonTitle, sectionTitle } from '@/rendering/recordedClasses/utils/displayText';
import Link from 'next/link';
import { toast } from '@/components/toast';
import Breadcrumbs from '../../components/Breadcrumbs';
import ClassCurriculum from '../../components/ClassCurriculum';
import ClassPurchase from '../../components/ClassPurchase';
import EduIcon from '../../components/EduIcon';
import ProgressBar from '../../components/ProgressBar';
import { LoadError, LoginPanel, Skeleton } from '../../components/LoadState';
import { useIsLoggedIn } from '@/hooks/useIsLoggedIn';
import { useLoad } from '@/hooks/useLoad';
import { getClass, getLessonPlayback, setLessonCompleted } from '@/services/recordedClassService';
import {
  CLASSES_PATH, applyLessonProgress, formatDuration, getClassHref, getClassProgress, getErrorText,
  getLessonHref, getLessons, isLessonDone, isWebUrl,
} from '@/utils/recordedClasses';
import ClassPlayer from './ClassPlayer';
import ui from '../../styles/ui.module.scss';
import lessonStyles from './lesson.module.scss';
import styles from './classLesson.module.scss';

function LockedLesson({ item, lessonId, message, reloadClass, isLoggedIn }) {
  return (
    <div className={styles.locked}>
      <span className={styles.lockIcon}><EduIcon name="lock" size={28} /></span>
      <h2 className={ui.h3}>This lesson is locked</h2>
      <p className={ui.muted}>{message || 'Get the class to watch every lesson.'}</p>
      <div className={styles.lockedAction}>
        <ClassPurchase item={item} reloadClass={reloadClass} isLoggedIn={isLoggedIn} lessonId={lessonId} />
      </div>
    </div>
  );
}

function Resources({ files }) {
  // Only web links: the address comes from outside and must not run as a script.
  const visible = (files || []).filter((file) => isWebUrl(file.url));
  if (!visible.length) return null;
  return (
    <section className={lessonStyles.practice} aria-labelledby="resources">
      <h2 id="resources" className={ui.h3}><EduIcon name="download" size={20} />Lesson files</h2>
      <ul className={styles.files}>
        {visible.map((file) => (
          <li key={file.url}>
            <a href={file.url} target="_blank" rel="noopener noreferrer">
              {file.title}
              {file.file_type && <small>{file.file_type}</small>}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

function LessonMedia({ item, lesson, reloadClass, isLoggedIn, onProgress, restarts }) {
  const isActive = item.enrollment_status === 'active';
  const { data: playback, error, reload } = useLoad(
    lesson.is_locked ? null : `${item.id}:${lesson.id}:${isActive}:${restarts}`,
    () => getLessonPlayback(item.id, lesson.id),
  );

  if (lesson.is_locked) {
    return <LockedLesson item={item} lessonId={lesson.id} reloadClass={reloadClass} isLoggedIn={isLoggedIn} />;
  }
  if (playback) {
    return (
      <>
        <ClassPlayer
          key={`${lesson.id}:${restarts}`}
          classId={item.id}
          lesson={lesson}
          playback={playback}
          isTracked={isActive}
          onProgress={onProgress}
        />
        <Resources files={playback.resources} />
      </>
    );
  }
  if (!error) return <Skeleton label="Loading video" />;
  if (error.status === 401) {
    return <LoginPanel returnTo={getLessonHref(item, lesson.id)}>You need an account to watch this lesson.</LoginPanel>;
  }
  if (error.status === 403) {
    return (
      <LockedLesson
        item={item}
        lessonId={lesson.id}
        message={error.message}
        reloadClass={reloadClass}
        isLoggedIn={isLoggedIn}
      />
    );
  }
  return <LoadError error={error} onRetry={reload} />;
}

export default function ClassLesson({ slug, lessonId }) {
  const isLoggedIn = useIsLoggedIn();
  const [isSaving, setIsSaving] = useState(false);
  const [restarts, setRestarts] = useState(0);
  const key = isLoggedIn === null ? null : `${slug}:${isLoggedIn}`;
  const { data: item, error, reload, setData } = useLoad(key, () => getClass(slug));

  const lessons = getLessons(item);
  const index = lessons.findIndex((entry) => String(entry.id) === lessonId);
  const lesson = lessons[index];

  if (!lesson) {
    const failure = error || (item && { status: 404 });
    return (
      <>
        <Breadcrumbs items={[{ label: 'Recorded classes', href: CLASSES_PATH }]} current="Lesson" />
        {failure ? <LoadError error={failure} onRetry={reload} /> : <Skeleton label="Loading lesson" />}
      </>
    );
  }

  const classHref = getClassHref(item);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const isActive = item.enrollment_status === 'active';
  const isDone = isLessonDone(lesson);
  const { total, completed, percent } = getClassProgress(item);
  const saveProgress = (id, reply) => setData((current) => applyLessonProgress(current, id, reply));

  const toggleDone = async () => {
    setIsSaving(true);
    try {
      const reply = await setLessonCompleted(item.id, lesson.id, !isDone);
      saveProgress(lesson.id, { ...reply, lesson: { is_completed: !isDone, ...reply?.lesson } });
      // "Not done" starts the lesson again, so the player goes back to the beginning.
      if (isDone) setRestarts((count) => count + 1);
    } catch (failure) {
      toast.error(getErrorText(failure));
      if (failure.status === 403) reload();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className={lessonStyles.layout}>
      <article className={lessonStyles.article}>
        <Breadcrumbs
          items={[{ label: 'Recorded classes', href: CLASSES_PATH }, { label: item.title, href: classHref }]}
          current={lessonTitle(lesson, item.sections)}
        />
        <div className={`${lessonStyles.reader} ${styles.reader}`}>
          <h1 className={ui.titleSmall}>{lessonTitle(lesson, item.sections)}</h1>
          <div className={`${ui.meta} ${styles.meta}`}>
            <span>Lesson {index + 1} of {lessons.length}</span>
            <span><EduIcon name="clock" size={15} />{formatDuration(lesson.duration_seconds)}</span>
          </div>
          <LessonMedia
            item={item}
            lesson={lesson}
            reloadClass={reload}
            isLoggedIn={isLoggedIn}
            onProgress={saveProgress}
            restarts={restarts}
          />
          {cleanOptional(lesson.description) && <p className={styles.description}>{lesson.description}</p>}
          {isActive && (
            <div className={lessonStyles.finish}>
              <button
                type="button"
                className={isDone ? ui.btnGlass : ui.btnPrimary}
                aria-pressed={isDone}
                disabled={isSaving}
                onClick={toggleDone}
              >
                <EduIcon name="check" />
                {isDone ? 'Completed' : 'Mark as complete'}
              </button>
              {isDone && <p className={ui.muted}>Press again to restart this lesson.</p>}
            </div>
          )}
        </div>

        <nav className={lessonStyles.pager} aria-label="Lesson navigation">
          {previous ? (
            <Link href={getLessonHref(item, previous.id)}>
              <EduIcon name="back" className={ui.arrow} />
              <span><small>Previous</small>{previous.title}</span>
            </Link>
          ) : <span />}
          <Link href={next ? getLessonHref(item, next.id) : classHref} className={lessonStyles.next}>
            <span><small>{next ? 'Next' : 'Finish'}</small>{next ? next.title : 'Back to class'}</span>
            <EduIcon name="arrow" className={ui.arrow} />
          </Link>
        </nav>
      </article>

      <aside className={`${ui.panel} ${lessonStyles.sidebar}`} aria-label="Class lessons">
        <h2 className={ui.h3}><Link href={classHref}>{item.title}</Link></h2>
        {isActive && <ProgressBar completed={completed} total={total} percent={percent} label={`${item.title} progress`} />}
        <ClassCurriculum item={item} currentLesson={lesson.id} compact />
      </aside>
    </div>
  );
}
