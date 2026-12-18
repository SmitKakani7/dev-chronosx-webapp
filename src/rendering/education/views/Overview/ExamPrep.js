"use client";
import React, { useRef } from 'react';
import { getCourseProgress } from '@/hooks/useEducationProgress';
import EduIcon from '../../components/EduIcon';
import { LEARNING_PATH } from '../../constants';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import LearningPath from './LearningPath';
import SkillRadar from './SkillRadar';
import TestConsole from './TestConsole';
import usePracticeTest from './usePracticeTest';
import styles from './examPrep.module.scss';

const PLAN_LENGTH = 4;
const PASS_SHARE = 0.75;

/** Courses behind missed questions come first, then the usual order. */
function getPlan(courses, missed) {
  const steps = [
    ...missed.map(({ courseSlug }) => ({ slug: courseSlug, reason: 'You missed a question here' })),
    ...LEARNING_PATH,
  ];
  return steps
    .filter((step, i) => steps.findIndex(({ slug }) => slug === step.slug) === i)
    .map((step) => ({ ...step, course: courses.find(({ slug }) => slug === step.slug) }))
    .filter(({ course }) => course)
    .slice(0, PLAN_LENGTH);
}

function getScores(categories, marked, correct) {
  return categories.map(({ slug, name }) => {
    const inSubject = ({ categorySlug }) => categorySlug === slug;
    const asked = marked.filter(inSubject).length;
    return { slug, name, share: asked ? correct.filter(inSubject).length / asked : null };
  });
}

/** A working test: answers shape the skill profile, the study plan and the milestones. */
export default function ExamPrep({ courses, categories, progress }) {
  const root = useRef(null);
  const test = usePracticeTest();
  const { marked, correct, missed, total } = test;
  const scores = getScores(categories, marked, correct);
  const plan = getPlan(courses, missed);
  const lessonsDone = courses.reduce((sum, course) => sum + getCourseProgress(course, progress).completed.length, 0);
  const milestones = [
    { label: 'First right answer', isReached: correct.length > 0 },
    { label: 'Every subject tested', isReached: scores.every(({ share }) => share !== null) },
    { label: `${PASS_SHARE * 100}% on a full test`, isReached: marked.length === total && correct.length / total >= PASS_SHARE },
    { label: 'First lesson finished', isReached: lessonsDone > 0 },
  ];

  useScrollTimeline(root, ({ gsap, pinned }) => {
    const scrub = (trigger, end = 'top 35%') => ({ trigger, start: 'top 95%', end, scrub: 0.6 });
    gsap.from('[data-exam="head"] > *', { y: 70, autoAlpha: 0, stagger: 0.15, ease: 'power2.out', scrollTrigger: scrub('[data-exam="head"]', 'top 50%') });
    gsap.from('[data-exam="console"]', {
      ...(pinned ? { x: -160, rotateY: 34, z: -260 } : { y: 60 }),
      autoAlpha: 0,
      ease: 'power2.out',
      scrollTrigger: scrub('[data-exam="cockpit"]'),
    });
    gsap.from('[data-exam="profile"]', {
      ...(pinned ? { x: 160, rotateY: -38, z: -260 } : { y: 60 }),
      autoAlpha: 0,
      ease: 'power2.out',
      scrollTrigger: scrub(pinned ? '[data-exam="cockpit"]' : '[data-exam="profile"]', pinned ? 'top 28%' : 'top 60%'),
    });
  });

  return (
    <section ref={root} className={styles.section} aria-labelledby="edu-exam">
      <LearningPath plan={plan} progress={progress} isPersonal={missed.length > 0} />

      <div className={`${ui.head} ${styles.head}`} data-exam="head">
        <h2 id="edu-exam" className={ui.display}>Know where <strong>you stand</strong></h2>
        <p className={ui.displayLead}>{total} questions across {categories.length} subjects. Your answers shape the path above as you go.</p>
      </div>

      <div className={styles.cockpit} data-exam="cockpit">
        <div className={styles.console} data-exam="console"><TestConsole test={test} /></div>
        <div className={styles.profile} data-exam="profile">
          <h3>Score by subject</h3>
          <SkillRadar scores={scores} />
          <ul className={styles.milestones} aria-label="Milestones">
            {milestones.map(({ label, isReached }) => (
              <li key={label} data-on={isReached || undefined}>
                <EduIcon name={isReached ? 'trophy' : 'target'} size={19} />
                {label}
                <span className={ui.srOnly}>{isReached ? ', reached' : ', not reached yet'}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
