"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import SceneSlot from '../../three/SceneSlot';
import useScrollTimeline from '../../useScrollTimeline';
import { LEVEL_LABELS, getSubjectPoster } from '../../constants';
import { CATEGORIES } from '../../data/categories';
import { SHOWCASE_COURSES, getShowcaseImage, getSubjectHref } from '../../data/showcase';
import ui from '../../styles/ui.module.scss';
import styles from './subjectShowcase.module.scss';

const pluralise = (total, noun) => `${total} ${noun}${total === 1 ? '' : 's'}`;

const SUBJECTS = CATEGORIES.map((category) => {
  const courses = SHOWCASE_COURSES.filter((course) => course.category === category.slug);
  return { ...category, courses, lessonCount: courses.reduce((total, course) => total + course.lessons, 0) };
});

/**
 * The four subjects, from fixed content.
 * Scrolling steps through the subjects: the object on one side, its courses on the other,
 * and the subject's name flying past behind them.
 * Where the layout isn't pinned, every subject is listed with a still of its object instead.
 */
export default function SubjectShowcase() {
  const root = useRef(null);
  const [index, setIndex] = useState(0);
  const [isPinned, setIsPinned] = useState(false);
  const count = SUBJECTS.length;
  const current = SUBJECTS[index];

  useScrollTimeline(root, ({ ScrollTrigger, pinned }) => {
    if (!pinned) return undefined;
    setIsPinned(true);
    ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: ({ progress: scrolled }) => setIndex(Math.min(count - 1, Math.floor(scrolled * count))),
    });
    return () => setIsPinned(false);
  });

  return (
    <section ref={root} className={styles.section} style={{ '--count': count }} aria-labelledby="edu-categories">
      <div className={styles.stage}>
        <div className={styles.words} aria-hidden="true">
          {SUBJECTS.map(({ slug, name }, i) => {
            const word = name.split(' ')[0];
            return (
              <span key={slug} data-state={i === index ? 'on' : i < index ? 'past' : 'next'} style={{ '--length': word.length }}>
                {word}
              </span>
            );
          })}
        </div>

        <h2 id="edu-categories" className={ui.display}>What will you <strong>learn first?</strong></h2>

        <div className={styles.view}>
          <SceneSlot
            name="subjects"
            poster={{ src: getSubjectPoster(current.slug) }}
            subject={current.slug}
            large
          />
        </div>

        <div className={styles.panels}>
          {SUBJECTS.map(({ slug, name, intro, courses, lessonCount }, i) => (
            <div key={slug} className={styles.panel} data-on={i === index || undefined} inert={isPinned && i !== index}>
              <img className={styles.still} src={getSubjectPoster(slug)} alt="" loading="lazy" decoding="async" />
              <small>{pluralise(courses.length, 'course')}, {pluralise(lessonCount, 'lesson')}</small>
              <h3>{name}</h3>
              <p>{intro}</p>
              <ul>
                {courses.map((course) => (
                  <li key={course.slug}>
                    <Link href={getSubjectHref(slug)}>
                      <img src={getShowcaseImage(course)} alt="" width={84} height={60} loading="lazy" decoding="async" />
                      <span>
                        {course.title}
                        <small>{LEVEL_LABELS[course.level]}, {pluralise(course.lessons, 'lesson')}</small>
                        <em>{course.description}</em>
                      </span>
                      <EduIcon name="arrow" size={18} className={ui.arrow} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={getSubjectHref(slug)} className={ui.btnPrimary}>
                Open {name}
                <EduIcon name="arrow" size={18} className={ui.arrow} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
