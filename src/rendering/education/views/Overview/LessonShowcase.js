"use client";
import React, { useRef } from 'react';
import Link from 'next/link';
import { flattenLessons } from '@/rendering/recordedClasses/utils/curriculum';
import { formatDuration, formatLessonCount } from '@/rendering/recordedClasses/utils/format';
import EduIcon from '../../components/EduIcon';
import LiquidGlass from '../../components/LiquidGlass';
import ProgressRing from '../../components/ProgressRing';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import LessonPlayer from './LessonPlayer';
import styles from './lessonShowcase.module.scss';

// Enough to show how a course is built without a very long list.
const MAX_LESSONS = 6;

/** A lesson as it looks in the course: the walkthrough, with its lesson list and exercise beside it. */
export default function LessonShowcase({ course, lesson }) {
  const root = useRef(null);
  const allLessons = flattenLessons(course.sections);
  const lessons = allLessons.slice(0, MAX_LESSONS);
  const courseHref = `/education/courses/${encodeURIComponent(course.slug)}`;
  // Progress is the student's own; visitors without access only see the lesson list.
  const isEnrolled = course.enrollment_status === 'active';
  const done = allLessons.filter((item) => item.progress?.is_completed).length;
  const percent = Math.round((done / allLessons.length) * 100);
  const isComplete = isEnrolled && done === allLessons.length;

  useScrollTimeline(root, ({ gsap, pinned }) => {
    gsap.utils.toArray('[data-show="title"], [data-show="player"]', root.current).forEach((element) => {
      gsap.from(element, { y: 32, autoAlpha: 0, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: element, start: 'top 90%' } });
    });

    // The side panels swing out from behind the screen as it scrolls up, or rise where they sit below it.
    const hidden = pinned
      ? { x: -200, rotateY: -45, transformPerspective: 1500, transformOrigin: '0% 50%' }
      : { y: 56 };
    gsap.utils.toArray('[data-show="curriculum"], [data-show="remember"]', root.current).forEach((element, i) => {
      gsap.from(element, {
        ...hidden,
        autoAlpha: 0,
        ease: 'power2.out',
        scrollTrigger: pinned
          ? { trigger: '[data-show="player"]', start: `top ${88 - i * 10}%`, end: `top ${58 - i * 10}%`, scrub: 0.5 }
          : { trigger: element, start: 'top 95%', end: 'top 70%', scrub: 0.5 },
      });
    });
  });

  return (
    <section ref={root} className={styles.section} aria-labelledby="edu-lesson">
      <div className={styles.stage}>
        <div className={ui.head} data-show="title">
          <h2 id="edu-lesson" className={ui.display}>Inside a <strong>lesson</strong></h2>
          <p className={ui.displayLead}>Watch a free lesson before you enroll.</p>
        </div>

        <div className={styles.track}>
          <div className={styles.board}>
            <div className={styles.player} data-show="player">
              <LessonPlayer course={course} lesson={lesson} />
            </div>

            <LiquidGlass className={styles.curriculum} data-show="curriculum" data-complete={isComplete || undefined}>
              <div className={styles.summary}>
                <div>
                  <h3>Course lessons</h3>
                  <p>{isComplete ? 'Course complete' : isEnrolled ? `${done} of ${allLessons.length} complete` : formatLessonCount(allLessons.length)}</p>
                </div>
                {isEnrolled && <div className={styles.ring}>
                  <ProgressRing percent={percent} size={56} />
                  <span>{isComplete ? <EduIcon name="trophy" size={22} /> : `${percent}%`}</span>
                </div>}
              </div>
              <ul>
                {lessons.map((item) => {
                  const isDone = Boolean(item.progress?.is_completed);
                  return (
                    <li key={item.id}>
                      <Link href={item.is_locked ? courseHref : `${courseHref}/lessons/${item.id}`} data-done={isDone || undefined}>
                        <span className={styles.tick}><EduIcon name="check" size={15} /></span>
                        <span>{item.title}<small>{formatDuration(item.duration_seconds)}</small></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </LiquidGlass>

            <LiquidGlass className={styles.remember} data-show="remember">
              <h3>In this lesson</h3>
              <p>{lesson.description || course.short_description}</p>
              <Link href={`${courseHref}/lessons/${lesson.id}`} className={ui.textLink}>
                Open this lesson
                <EduIcon name="arrow" size={18} className={ui.arrow} />
              </Link>
            </LiquidGlass>
          </div>
        </div>
      </div>
    </section>
  );
}
