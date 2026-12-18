"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { getCourseProgress } from '@/hooks/useEducationProgress';
import EduIcon from '../../components/EduIcon';
import LiquidGlass from '../../components/LiquidGlass';
import { LEVEL_LABELS, getCourseImage } from '../../constants';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import styles from './learningPath.module.scss';

const getStatus = ({ isCompleted, isEnrolled, percent }, course) => {
  if (isCompleted) return 'Completed';
  return isEnrolled ? `${percent}% done` : `${LEVEL_LABELS[course.level]}, ${course.lessonSlugs.length} lessons`;
};

/** Courses in the order they build on each other. The artwork follows the step being read. */
export default function LearningPath({ plan, progress, isPersonal }) {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const { course: current } = plan[Math.min(active, plan.length - 1)];

  useScrollTimeline(root, ({ gsap, ScrollTrigger, pinned }) => {
    const rows = gsap.utils.toArray('[data-path="step"]', root.current);
    rows.forEach((row, i) => {
      gsap.from(row, { y: 70, autoAlpha: 0, ease: 'power2.out', scrollTrigger: { trigger: row, start: 'top 98%', end: 'top 68%', scrub: 0.5 } });
      if (pinned) {
        ScrollTrigger.create({ trigger: row, start: 'top 58%', end: 'bottom 58%', onToggle: ({ isActive }) => isActive && setActive(i) });
      }
    });
    if (pinned) {
      gsap.from('[data-path="view"]', {
        clipPath: 'inset(0 0 100% 0)',
        ease: 'none',
        scrollTrigger: { trigger: '[data-path="view"]', start: 'top 85%', end: 'top 35%', scrub: 0.5 },
      });
    }
  });

  return (
    <div ref={root} className={styles.path}>
      <div className={`${ui.head} ${ui.headRow}`}>
        <h2 className={ui.display}>{isPersonal ? <>Your path, <strong>from your answers</strong></> : <>One path, <strong>four steps</strong></>}</h2>
        <Link href="/education/my-learning" className={ui.textLink}>
          My learning
          <EduIcon name="arrow" size={18} className={ui.arrow} />
        </Link>
      </div>

      <div className={styles.spread}>
        <div className={styles.view} data-path="view" aria-hidden="true">
          <div className={styles.art}>
            {plan.map(({ slug, course }, i) => (
              <img key={slug} src={getCourseImage(course)} alt="" width="800" height="500" loading="lazy" decoding="async" data-on={i === active || undefined} />
            ))}
          </div>
          <LiquidGlass className={styles.caption} bezel={22} strength={52}>
            <strong>{current.title}</strong>
            <span>{current.categoryName}, {current.totalReadMinutes} min read</span>
          </LiquidGlass>
        </div>

        <ol className={styles.steps}>
          {plan.map(({ slug, reason, course }, i) => {
            const state = getCourseProgress(course, progress);
            return (
              <li key={i} data-path="step" data-on={i === active || undefined} onPointerEnter={() => setActive(i)}>
                <Link href={`/education/courses/${slug}`} onFocus={() => setActive(i)}>
                  <span className={styles.index}>{state.isCompleted ? <EduIcon name="check" size={20} /> : i + 1}</span>
                  <span className={styles.text}>
                    <strong>{reason}</strong>
                    <span>{course.title}</span>
                    <small>{getStatus(state, course)}</small>
                  </span>
                  <img src={getCourseImage(course)} alt="" width="800" height="500" loading="lazy" decoding="async" />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
