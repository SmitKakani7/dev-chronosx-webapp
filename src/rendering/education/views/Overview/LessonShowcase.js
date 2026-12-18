"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import LiquidGlass from '../../components/LiquidGlass';
import ProgressRing from '../../components/ProgressRing';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import LessonPlayer from './LessonPlayer';
import styles from './lessonShowcase.module.scss';

/** A lesson as it looks in the course: the walkthrough, with its lesson list and exercise beside it. */
export default function LessonShowcase({ course, lesson }) {
  const root = useRef(null);
  const lessons = course.sections.flatMap((section) => section.lessons);
  const [done, setDone] = useState([]);
  const percent = Math.round((done.length / lessons.length) * 100);
  const isComplete = done.length === lessons.length;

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

    // Then the board holds still while each bit of scroll ticks off one lesson, and back again.
    const [track] = gsap.utils.toArray('[data-show="track"]', root.current);
    const board = track.firstElementChild;
    const counter = { value: 0 };
    let counted = 0;
    gsap.to(counter, {
      value: lessons.length,
      ease: 'none',
      onUpdate: () => {
        const next = Math.round(counter.value);
        if (next === counted) return;
        counted = next;
        setDone(lessons.slice(0, next).map((item) => item.slug));
      },
      scrollTrigger: pinned
        ? {
          trigger: track,
          start: () => `top ${parseFloat(getComputedStyle(board).top)}px`,
          end: () => `+=${track.offsetHeight - board.offsetHeight}`,
          scrub: 0.4,
          invalidateOnRefresh: true,
        }
        : { trigger: '[data-show="curriculum"]', start: 'top 60%', end: 'top 12%', scrub: 0.4 },
    });
  });

  const handleToggle = (slug) => {
    setDone((current) => (current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]));
  };

  return (
    <section ref={root} className={styles.section} aria-labelledby="edu-lesson">
      <div className={styles.stage}>
        <div className={ui.head} data-show="title">
          <h2 id="edu-lesson" className={ui.display}>Inside a <strong>lesson</strong></h2>
          <p className={ui.displayLead}>Watch the idea, keep what matters, then try it on your own chart.</p>
        </div>

        <div className={styles.track} data-show="track" style={{ '--count': lessons.length }}>
          <div className={styles.board}>
            <div className={styles.player} data-show="player">
              <LessonPlayer course={course} lesson={lesson} />
            </div>

            <LiquidGlass className={styles.curriculum} data-show="curriculum" data-complete={isComplete || undefined}>
              <div className={styles.summary}>
                <div>
                  <h3>Course lessons</h3>
                  <p>{isComplete ? 'Course complete' : `${done.length} of ${lessons.length} complete`}</p>
                </div>
                <div className={styles.ring}>
                  <ProgressRing percent={percent} size={56} />
                  <span>{isComplete ? <EduIcon name="trophy" size={22} /> : `${percent}%`}</span>
                </div>
              </div>
              <ul>
                {lessons.map((item) => {
                  const isDone = done.includes(item.slug);
                  return (
                    <li key={item.slug}>
                      <button type="button" aria-pressed={isDone} onClick={() => handleToggle(item.slug)}>
                        <span className={styles.tick}><EduIcon name="check" size={15} /></span>
                        <span>{item.title}<small>{item.readMinutes} min read</small></span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </LiquidGlass>

            <LiquidGlass className={styles.remember} data-show="remember">
              <h3>Try it yourself</h3>
              <p>{lesson.practice}</p>
              <Link href={`/education/courses/${course.slug}/lessons/${lesson.slug}`} className={ui.textLink}>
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
