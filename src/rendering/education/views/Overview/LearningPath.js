"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import LiquidGlass from '../../components/LiquidGlass';
import { LEVEL_LABELS } from '../../constants';
import { CATEGORIES } from '../../data/categories';
import { LEARNING_PATH, getShowcaseImage, getSubjectHref } from '../../data/showcase';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import styles from './learningPath.module.scss';

const getSubjectName = ({ category }) => CATEGORIES.find(({ slug }) => slug === category).name;

/** Fixed steps in the order they build on each other. The artwork follows the step being read. */
export default function LearningPath() {
  const root = useRef(null);
  const [active, setActive] = useState(0);
  const current = LEARNING_PATH[active];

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
        <h2 className={ui.display}>One path, <strong>four steps</strong></h2>
        <Link href="/education/my-learning" className={ui.textLink}>
          My learning
          <EduIcon name="arrow" size={18} className={ui.arrow} />
        </Link>
      </div>

      <div className={styles.spread}>
        <div className={styles.view} data-path="view" aria-hidden="true">
          <div className={styles.art}>
            {LEARNING_PATH.map((step, i) => (
              <img key={step.slug} src={getShowcaseImage(step)} alt="" width="800" height="500" loading="lazy" decoding="async" data-on={i === active || undefined} />
            ))}
          </div>
          <LiquidGlass className={styles.caption} bezel={22} strength={52}>
            <strong>{current.title}</strong>
            <span>{getSubjectName(current)}, {current.readMinutes} min read</span>
          </LiquidGlass>
        </div>

        <ol className={styles.steps}>
          {LEARNING_PATH.map((step, i) => (
            <li key={step.slug} data-path="step" data-on={i === active || undefined} onPointerEnter={() => setActive(i)}>
              <Link href={getSubjectHref(step.category)} onFocus={() => setActive(i)}>
                <span className={styles.index}>{i + 1}</span>
                <span className={styles.text}>
                  <strong>{step.reason}</strong>
                  <span>{step.title}</span>
                  <small>{LEVEL_LABELS[step.level]}, {step.lessons} lessons</small>
                </span>
                <img src={getShowcaseImage(step)} alt="" width="800" height="500" loading="lazy" decoding="async" />
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
