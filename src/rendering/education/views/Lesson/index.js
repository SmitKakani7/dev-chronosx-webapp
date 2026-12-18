"use client";
import React, { useEffect } from 'react';
import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import Curriculum from '../../components/Curriculum';
import EduIcon from '../../components/EduIcon';
import ProgressBar from '../../components/ProgressBar';
import { getCourseProgress, useEducationProgress } from '@/hooks/useEducationProgress';
import ui from '../../styles/ui.module.scss';
import styles from './lesson.module.scss';

export default function Lesson({ course, lesson }) {
  const { progress, isReady, visitLesson, setLessonCompleted } = useEducationProgress();
  const state = getCourseProgress(course, progress);
  const isDone = state.completed.includes(lesson.slug);

  const courseHref = `/education/courses/${course.slug}`;
  const lessons = course.sections.flatMap((section) => section.lessons);
  const index = course.lessonSlugs.indexOf(lesson.slug);
  const previous = lessons[index - 1];
  const next = lessons[index + 1];
  const isLastStep = state.isCompleted || !next;
  const unfinished = lessons.find((item) => !state.completed.includes(item.slug));

  useEffect(() => {
    visitLesson(course.slug, lesson.slug);
  }, [course.slug, lesson.slug, visitLesson]);

  return (
    <div className={styles.layout}>
      <article className={styles.article}>
        <Breadcrumbs
          items={[
            { label: 'Courses', href: '/education/courses' },
            { label: course.title, href: courseHref },
          ]}
          current={lesson.title}
        />
        <div className={styles.reader}>
          <div className={styles.steps} aria-hidden="true">
            {lessons.map((item) => (
              <span
                key={item.slug}
                data-done={state.completed.includes(item.slug) || undefined}
                data-current={item.slug === lesson.slug || undefined}
              />
            ))}
          </div>
          <h1 className={ui.title}>{lesson.title}</h1>
          <p className={styles.summary}>{lesson.summary}</p>
          <div className={ui.meta}>
            <span>Lesson {index + 1} of {state.total}</span>
            <span><EduIcon name="clock" size={15} />{lesson.readMinutes} min read</span>
          </div>

          {lesson.videoUrl && (
            <video className={styles.video} src={lesson.videoUrl} controls playsInline preload="metadata" />
          )}

          <div className={styles.prose}>
            {lesson.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </div>

          <section className={styles.keyPoints} aria-labelledby="key-points">
            <h2 id="key-points" className={ui.h3}><EduIcon name="star" size={20} />Remember</h2>
            <ul>
              {lesson.keyPoints.map((point) => (
                <li key={point}><EduIcon name="check" />{point}</li>
              ))}
            </ul>
          </section>

          <section className={styles.practice} aria-labelledby="practice">
            <h2 id="practice" className={ui.h3}><EduIcon name="target" size={20} />Try it yourself</h2>
            <p>{lesson.practice}</p>
          </section>

          {state.isCompleted && (
            <p className={styles.finished} role="status">
              <EduIcon name="trophy" size={22} />
              You have finished every lesson in this course.
            </p>
          )}

          <div className={styles.finish}>
            <button
              type="button"
              className={isDone ? ui.btnGlass : ui.btnPrimary}
              aria-pressed={isDone}
              disabled={!isReady}
              onClick={() => setLessonCompleted(course.slug, lesson.slug, !isDone)}
            >
              <EduIcon name="check" />
              {isDone ? 'Completed' : 'Mark as complete'}
            </button>
            {isDone && !isLastStep && (
              <Link href={`${courseHref}/lessons/${next.slug}`} className={ui.btnPrimary}>
                Next lesson
                <EduIcon name="arrow" className={ui.arrow} />
              </Link>
            )}
            {isDone && !next && unfinished && (
              <Link href={`${courseHref}/lessons/${unfinished.slug}`} className={ui.btnPrimary}>
                Go to unfinished lesson
                <EduIcon name="arrow" className={ui.arrow} />
              </Link>
            )}
            {state.isCompleted && (
              <Link href={courseHref} className={ui.btnPrimary}>
                Choose your next course
                <EduIcon name="arrow" className={ui.arrow} />
              </Link>
            )}
            {!state.isEnrolled && isReady && (
              <p className={ui.muted}>This also adds the course to My learning.</p>
            )}
          </div>
        </div>

        <nav className={styles.pager} aria-label="Lesson navigation">
          {previous ? (
            <Link href={`${courseHref}/lessons/${previous.slug}`}>
              <EduIcon name="back" className={ui.arrow} />
              <span><small>Previous</small>{previous.title}</span>
            </Link>
          ) : <span />}
          <Link href={next ? `${courseHref}/lessons/${next.slug}` : courseHref} className={styles.next}>
            <span><small>{next ? 'Next' : 'Finish'}</small>{next ? next.title : 'Back to course'}</span>
            <EduIcon name="arrow" className={ui.arrow} />
          </Link>
        </nav>
      </article>

      <aside className={`${ui.panel} ${styles.sidebar}`} aria-label="Course lessons">
        <h2 className={ui.h3}>
          <Link href={courseHref}>{course.title}</Link>
        </h2>
        <ProgressBar
          completed={state.completed.length}
          total={state.total}
          percent={state.percent}
          label={`${course.title} progress`}
        />
        <Curriculum course={course} completed={state.completed} currentLesson={lesson.slug} compact />
      </aside>
    </div>
  );
}
