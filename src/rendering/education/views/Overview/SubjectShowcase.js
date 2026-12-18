"use client";
import React, { useRef, useState } from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import CourseCard from '../../components/CourseCard';
import SceneSlot from '../../three/SceneSlot';
import useScrollTimeline from '../../useScrollTimeline';
import { LEVEL_LABELS, getCourseImage, getSubjectPoster } from '../../constants';
import ui from '../../styles/ui.module.scss';
import styles from './subjectShowcase.module.scss';

const FEATURED_COUNT = 3;

const pluralise = (total, noun) => `${total} ${noun}${total === 1 ? '' : 's'}`;

/**
 * Scrolling steps through the subjects: the object on one side, its courses on the other,
 * and the subject's name flying past behind them.
 * Where the layout isn't pinned, every subject is listed with a still of its object instead.
 */
export default function SubjectShowcase({ categories, courses, progress }) {
  const root = useRef(null);
  const wall = useRef(null);
  const [index, setIndex] = useState(0);
  const [isPinned, setIsPinned] = useState(false);
  const count = categories.length;
  const subjects = categories.map((category) => {
    const items = courses.filter((course) => course.categorySlug === category.slug);
    return { ...category, items, lessonCount: items.reduce((total, course) => total + course.lessonSlugs.length, 0) };
  });
  const featured = [...courses].sort((a, b) => Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured))).slice(0, FEATURED_COUNT);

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

  useScrollTimeline(wall, ({ gsap, ScrollTrigger }) => {
    const cards = gsap.utils.toArray(wall.current.children);
    gsap.set(cards, { y: 90, rotateX: -14, autoAlpha: 0, transformPerspective: 1200, transformOrigin: '50% 100%' });
    ScrollTrigger.batch(cards, {
      start: 'top 92%',
      once: true,
      onEnter: (batch) => gsap.to(batch, { y: 0, rotateX: 0, autoAlpha: 1, duration: 1.1, stagger: 0.12, ease: 'power3.out', clearProps: 'all' }),
    });
  });

  return (
    <section aria-labelledby="edu-categories">
    <div ref={root} className={styles.section} style={{ '--count': count }}>
      <div className={styles.stage}>
        <div className={styles.words} aria-hidden="true">
          {categories.map(({ slug, name }, i) => {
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
            poster={{ src: getSubjectPoster(categories[index].slug) }}
            subject={categories[index].slug}
            large
          />
        </div>

        <div className={styles.panels}>
          {subjects.map(({ slug, name, intro, items, lessonCount }, i) => (
            <div key={slug} className={styles.panel} data-on={i === index || undefined} inert={isPinned && i !== index}>
              <img className={styles.still} src={getSubjectPoster(slug)} alt="" loading="lazy" decoding="async" />
              <small>{pluralise(items.length, 'course')}, {pluralise(lessonCount, 'lesson')}</small>
              <h3>{name}</h3>
              <p>{intro}</p>
              <ul>
                {items.map((course) => (
                  <li key={course.slug}>
                    <Link href={`/education/courses/${course.slug}`}>
                      <img src={getCourseImage(course)} alt="" width={84} height={60} loading="lazy" decoding="async" />
                      <span>
                        {course.title}
                        <small>{LEVEL_LABELS[course.level]}, {pluralise(course.lessonSlugs.length, 'lesson')}</small>
                        <em>{course.shortDescription}</em>
                      </span>
                      <EduIcon name="arrow" size={18} className={ui.arrow} />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={`/education/categories/${slug}`} className={ui.btnPrimary}>
                Open {name}
                <EduIcon name="arrow" size={18} className={ui.arrow} />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>

    <div className={styles.courses}>
      <div className={`${ui.head} ${ui.headRow}`}>
        <h3 className={ui.display}>Featured <strong>courses</strong></h3>
        <Link href="/education/courses" className={ui.textLink}>
          View all {courses.length} courses
          <EduIcon name="arrow" size={18} className={ui.arrow} />
        </Link>
      </div>
      <div className={styles.wall} ref={wall}>
        {featured.map((course) => <CourseCard key={course.slug} course={course} progress={progress} />)}
      </div>
    </div>
    </section>
  );
}
