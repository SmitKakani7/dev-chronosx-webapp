"use client";
import React, { useRef } from 'react';
import Link from 'next/link';
import CourseCard from '../../components/CourseCard';
import EduIcon from '../../components/EduIcon';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import styles from './subjectShowcase.module.scss';

/** Published courses from the API. `byId` holds the visitor's own enrollments. */
export default function FeaturedCourses({ courses, total, byId }) {
  const wall = useRef(null);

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
    <section className={styles.courses} aria-labelledby="edu-featured">
      <div className={`${ui.head} ${ui.headRow}`}>
        <h2 id="edu-featured" className={ui.display}>Featured <strong>courses</strong></h2>
        <Link href="/education/courses" className={ui.textLink}>
          View all {total} {total === 1 ? 'course' : 'courses'}
          <EduIcon name="arrow" size={18} className={ui.arrow} />
        </Link>
      </div>
      <div className={styles.wall} ref={wall}>
        {courses.map((course) => <CourseCard key={course.id} course={course} enrollment={byId[course.id]} />)}
      </div>
    </section>
  );
}
