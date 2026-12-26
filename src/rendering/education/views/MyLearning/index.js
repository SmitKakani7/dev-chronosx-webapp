"use client";
import React from 'react';
import Link from 'next/link';
import { useApiData } from '@/rendering/recordedClasses/hooks/useApiData';
import { formatDate } from '@/rendering/recordedClasses/utils/format';
import { goToLogin } from '@/services/recordedClasses/client';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import CourseCard from '../../components/CourseCard';
import CourseImage from '../../components/CourseImage';
import Breadcrumbs from '../../components/Breadcrumbs';
import EduIcon from '../../components/EduIcon';
import ProgressBar from '../../components/ProgressBar';
import ProgressRing from '../../components/ProgressRing';
import { EmptyState, LoadError } from '../../components/Status';
import { useMyCourses } from '../../hooks/useMyCourses';
import { getActionLabel, getEnrollmentState } from '../../utils/enrollment';
import ui from '../../styles/ui.module.scss';
import styles from './myLearning.module.scss';

const SUGGESTED_COUNT = 3;
const SUGGESTED_FETCH = 12;

function ContinuePanel({ course, state }) {
  return (
    <section className={styles.resume} aria-labelledby="resume">
      <CourseImage course={course} />
      <div className={styles.resumeBody}>
        <span className={ui.tag}>{state.hasStarted ? 'Continue learning' : 'Ready to start'}</span>
        <h2 id="resume" className={ui.titleSmall}>{course.title}</h2>
        <p className={ui.muted}>{course.short_description}</p>
        <ProgressBar
          completed={state.completed}
          total={state.total}
          percent={state.percent}
          label={`${course.title} progress`}
        />
        <Link href={state.resumeHref} className={ui.btnPrimary}>
          {getActionLabel(state)}
          <EduIcon name="arrow" className={ui.arrow} />
        </Link>
      </div>
    </section>
  );
}

function EnrolledRow({ course, state, expiresAt }) {
  const label = getActionLabel(state);
  const access = expiresAt && `${state.isExpired ? 'Access ended' : 'Access until'} ${formatDate(expiresAt)}`;

  return (
    <li className={styles.row}>
      <CourseImage course={course} />
      <div className={styles.rowText}>
        <h3 className={ui.h3}><Link href={state.courseHref}>{course.title}</Link></h3>
        <p className={ui.muted}>{[course.recorded_class_categories?.name, access].filter(Boolean).join(' · ')}</p>
      </div>
      <ProgressBar
        completed={state.completed}
        total={state.total}
        percent={state.percent}
        label={`${course.title} progress`}
      />
      <Link
        href={state.resumeHref}
        className={ui.btnGlass}
        aria-label={`${label}: ${course.title}`}
      >
        {label}
        <EduIcon name="arrow" size={17} className={ui.arrow} />
      </Link>
    </li>
  );
}

export default function MyLearning() {
  const { items, byId, isSignedIn, isLoading, error, reload } = useMyCourses({ requireLogin: true });
  const popular = useApiData('suggested', () => studentClassesApi.list({ sort: 'most_enrolled', limit: SUGGESTED_FETCH }));

  const enrolled = items.map((item) => ({
    course: item.class,
    state: getEnrollmentState(item.class, item),
    expiresAt: item.access_expires_at,
  }));
  const isReady = !isLoading && !error;
  const open = enrolled.filter(({ state }) => state.isActive && !state.isCompleted);
  const current = open.find(({ state }) => state.hasStarted) || open[0];
  // The current course already has its own panel, so it is not repeated below.
  const others = enrolled.filter((item) => item !== current);
  const lessonsDone = enrolled.reduce((sum, { state }) => sum + state.completed, 0);
  const lessonsTotal = enrolled.reduce((sum, { state }) => sum + state.total, 0);
  const overall = lessonsTotal ? Math.round((lessonsDone / lessonsTotal) * 100) : 0;
  const suggested = (popular.data || []).filter((course) => !byId[course.id]).slice(0, SUGGESTED_COUNT);
  const stats = [
    { label: 'Courses enrolled', value: enrolled.length },
    { label: 'Lessons completed', value: lessonsDone },
    { label: 'Courses completed', value: enrolled.filter(({ state }) => state.isCompleted).length },
  ];

  return (
    <>
      <Breadcrumbs current="My learning" />
      <h1 className={ui.h1}>My <strong>learning</strong></h1>
<<<<<<< Updated upstream
      <p className={ui.lead}>Your courses and progress.</p>
=======
      <p className={ui.lead}>Your courses and progress, saved in this browser.</p>
      <Link href="/education/my-classes" className={ui.textLink}>
        My recorded classes
        <EduIcon name="arrow" size={17} className={ui.arrow} />
      </Link>
>>>>>>> Stashed changes

      <div className={styles.content}>
        {isLoading && <div className={ui.skeleton} role="status" aria-busy="true" aria-label="Loading your courses" />}
        {!isLoading && error && <LoadError error={error} onRetry={reload} />}

        {isSignedIn === false && (
          <EmptyState title="Log in to see your courses" text="Your enrolled courses and progress are saved to your account.">
            <button type="button" className={ui.btnPrimary} onClick={goToLogin}>
              Log in
              <EduIcon name="arrow" className={ui.arrow} />
            </button>
          </EmptyState>
        )}

        {isReady && isSignedIn && enrolled.length === 0 && (
          <div className={ui.empty}>
            <h2 className={ui.h2}>You have not enrolled in a course yet</h2>
            <p>Courses you enroll in or buy will appear here.</p>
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
                  {others.map(({ course, state, expiresAt }) => (
                    <EnrolledRow key={course.id} course={course} state={state} expiresAt={expiresAt} />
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
                See all courses
                <EduIcon name="arrow" size={17} className={ui.arrow} />
              </Link>
            </div>
            <div className={ui.courseGrid}>
              {suggested.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
