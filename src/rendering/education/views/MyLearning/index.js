"use client";
import React from 'react';
import Link from 'next/link';
import CourseCard from '../../components/CourseCard';
import Breadcrumbs from '../../components/Breadcrumbs';
import EduIcon from '../../components/EduIcon';
import ProgressBar from '../../components/ProgressBar';
import ProgressRing from '../../components/ProgressRing';
import { LEARNING_PATH, getCourseImage } from '../../constants';
import { getCourseProgress, useEducationProgress } from '@/hooks/useEducationProgress';
import ui from '../../styles/ui.module.scss';
import styles from './myLearning.module.scss';

function ContinuePanel({ course, state }) {
  const lesson = course.sections.flatMap((section) => section.lessons).find((item) => item.slug === state.nextLesson);

  return (
    <section className={styles.resume} aria-labelledby="resume">
      <img src={getCourseImage(course)} alt="" width="800" height="500" />
      <div className={styles.resumeBody}>
        <span className={ui.tag}>{state.completed.length > 0 ? 'Continue learning' : 'Ready to start'}</span>
        <h2 id="resume" className={ui.titleSmall}>{lesson.title}</h2>
        <p className={ui.muted}>{course.title}</p>
        <ProgressBar
          completed={state.completed.length}
          total={state.total}
          percent={state.percent}
          label={`${course.title} progress`}
        />
        <Link href={`/education/courses/${course.slug}/lessons/${lesson.slug}`} className={ui.btnPrimary}>
          Open lesson
          <EduIcon name="arrow" className={ui.arrow} />
        </Link>
      </div>
    </section>
  );
}

function EnrolledRow({ course, state }) {
  const courseHref = `/education/courses/${course.slug}`;
  const label = state.isCompleted ? 'Review course' : state.completed.length > 0 ? 'Continue' : 'Start learning';

  return (
    <li className={styles.row}>
      <img src={getCourseImage(course)} alt="" width="800" height="500" loading="lazy" decoding="async" />
      <div className={styles.rowText}>
        <h3 className={ui.h3}><Link href={courseHref}>{course.title}</Link></h3>
        <p className={ui.muted}>{course.categoryName}</p>
      </div>
      <ProgressBar
        completed={state.completed.length}
        total={state.total}
        percent={state.percent}
        label={`${course.title} progress`}
      />
      <Link
        href={state.isCompleted ? courseHref : `${courseHref}/lessons/${state.nextLesson}`}
        className={ui.btnGlass}
        aria-label={`${label}: ${course.title}`}
      >
        {label}
        <EduIcon name="arrow" size={17} className={ui.arrow} />
      </Link>
    </li>
  );
}

export default function MyLearning({ courses }) {
  const { progress, isReady } = useEducationProgress();
  const enrolled = courses
    .map((course) => ({ course, state: getCourseProgress(course, progress) }))
    .filter(({ state }) => state.isEnrolled)
    .sort((a, b) => b.state.lastAccessedAt.localeCompare(a.state.lastAccessedAt));

  const current = enrolled.find(({ state }) => !state.isCompleted);
  // The current course already has its own panel, so it is not repeated below.
  const others = enrolled.filter((item) => item !== current);
  const lessonsDone = enrolled.reduce((sum, { state }) => sum + state.completed.length, 0);
  const lessonsTotal = enrolled.reduce((sum, { state }) => sum + state.total, 0);
  const overall = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;
  const suggested = LEARNING_PATH
    .map(({ slug }) => courses.find((course) => course.slug === slug))
    .filter((course) => course && !enrolled.some((item) => item.course === course))
    .slice(0, 3);
  const stats = [
    { label: 'Courses enrolled', value: enrolled.length },
    { label: 'Lessons completed', value: lessonsDone },
    { label: 'Courses completed', value: enrolled.filter(({ state }) => state.isCompleted).length },
  ];

  return (
    <>
      <Breadcrumbs current="My learning" />
      <h1 className={ui.h1}>My <strong>learning</strong></h1>
      <p className={ui.lead}>Your courses and progress, saved in this browser.</p>

      <div className={styles.content}>
        {!isReady && <div className={ui.skeleton} role="status" aria-label="Loading your courses" />}

        {isReady && enrolled.length === 0 && (
          <div className={ui.empty}>
            <h2 className={ui.h2}>You have not enrolled in a course yet</h2>
            <p>Enroll in a course, or mark any lesson as complete, and it will appear here.</p>
            <div className={ui.actions}>
              <Link href="/education/courses" className={ui.btnPrimary}>
                Browse courses
                <EduIcon name="arrow" className={ui.arrow} />
              </Link>
            </div>
          </div>
        )}

        {isReady && enrolled.length > 0 && (
          <>
            <div className={styles.summary}>
              <div className={styles.overall}>
                <ProgressRing percent={overall} />
                <p><strong>{overall}%</strong>of your enrolled lessons finished</p>
              </div>
              <dl className={styles.stats}>
                {stats.map((stat) => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {current && <ContinuePanel course={current.course} state={current.state} />}

            {others.length > 0 && (
              <section aria-labelledby="enrolled">
                <div className={ui.sectionHead}>
                  <h2 id="enrolled" className={ui.h2}>{current ? 'Your other' : 'Your'} <strong>courses</strong></h2>
                </div>
                <ul className={styles.enrolled}>
                  {others.map(({ course, state }) => (
                    <EnrolledRow key={course.slug} course={course} state={state} />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}

        {isReady && suggested.length > 0 && (
          <section aria-labelledby="suggested">
            <div className={ui.sectionHead}>
              <h2 id="suggested" className={ui.h2}>Suggested <strong>for you</strong></h2>
              <Link href="/education/courses" className={ui.textLink}>
                See all {courses.length} courses
                <EduIcon name="arrow" size={17} className={ui.arrow} />
              </Link>
            </div>
            <div className={ui.courseGrid}>
              {suggested.map((course) => (
                <CourseCard key={course.slug} course={course} progress={progress} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
