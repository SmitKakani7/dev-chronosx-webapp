"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import classNames from 'classnames';
import CourseCard from '../../components/CourseCard';
import Breadcrumbs from '../../components/Breadcrumbs';
import SceneSlot from '../../three/SceneSlot';
import EduIcon from '../../components/EduIcon';
import { getSubjectPoster } from '../../constants';
import { useEducationProgress } from '@/hooks/useEducationProgress';
import LevelSelect from './LevelSelect';
import ui from '../../styles/ui.module.scss';
import styles from './catalogue.module.scss';

/** Course listing. Pass `category` to show a single category. */
export default function Catalogue({ courses, categories, category = null }) {
  const { progress } = useEducationProgress();
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('');

  const term = query.trim().toLowerCase();
  const visible = courses.filter((course) => {
    if (category && course.categorySlug !== category.slug) return false;
    if (level && course.level !== level) return false;
    return !term || `${course.title} ${course.shortDescription} ${course.categoryName}`.toLowerCase().includes(term);
  });

  // One course from each of the other subjects, the featured one where there is one.
  const others = !category ? [] : categories
    .filter((item) => item.slug !== category.slug)
    .map((item) => {
      const inSubject = courses.filter((course) => course.categorySlug === item.slug);
      return inSubject.find((course) => course.isFeatured) || inSubject[0];
    })
    .filter(Boolean);

  const clearFilters = () => {
    setQuery('');
    setLevel('');
  };

  return (
    <>
      <div className={classNames(category && styles.subjectHead)}>
        {category && (
          <SceneSlot
            name="subjects"
            poster={{ src: getSubjectPoster(category.slug) }}
            priority
            className={styles.subjectScene}
            subject={category.slug}
          />
        )}
        <Breadcrumbs
          items={category ? [{ label: 'Courses', href: '/education/courses' }] : []}
          current={category ? category.name : 'Courses'}
        />
        <h1 className={ui.h1}>
          {category ? <>{category.name} <strong>courses</strong></> : <>All <strong>courses</strong></>}
        </h1>
        <p className={ui.lead}>
          {category
            ? category.description
            : 'Pick a subject, or search for the skill you want to work on next.'}
        </p>
      </div>

      <div className={styles.toolbar}>
        <nav className={styles.chips} aria-label="Course categories">
          <Link
            href="/education/courses"
            className={classNames(styles.chip, !category && styles.chipActive)}
            aria-current={!category ? 'page' : undefined}
          >
            All
          </Link>
          {categories.map((item) => {
            const isActive = item.slug === category?.slug;
            return (
              <Link
                key={item.slug}
                href={`/education/categories/${item.slug}`}
                className={classNames(styles.chip, isActive && styles.chipActive)}
                aria-current={isActive ? 'page' : undefined}
              >
                <EduIcon name={item.icon} size={17} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className={styles.filters}>
          <label className={styles.search}>
            <EduIcon name="search" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search courses"
              aria-label="Search courses"
            />
          </label>
          <LevelSelect value={level} onChange={setLevel} />
        </div>
      </div>

      <p className={styles.count} role="status">
        {visible.length} {visible.length === 1 ? 'course' : 'courses'}
      </p>

      {visible.length > 0 ? (
        <div className={classNames(ui.courseGrid, category && ui.courseGridTwo)}>
          {visible.map((course) => (
            <CourseCard key={course.slug} course={course} progress={progress} />
          ))}
        </div>
      ) : (
        <div className={ui.empty}>
          <h2 className={ui.h3}>No courses match those filters</h2>
          <p>Try a broader search term or a different level.</p>
          <div className={ui.actions}>
            <button type="button" className={ui.btnGlass} onClick={clearFilters}>Clear filters</button>
          </div>
        </div>
      )}

      {others.length > 0 && (
        <section className={ui.section} aria-labelledby="other-subjects">
          <div className={ui.sectionHead}>
            <h2 id="other-subjects" className={ui.h2}>From other <strong>subjects</strong></h2>
            <Link href="/education/courses" className={ui.textLink}>
              See all {courses.length} courses
              <EduIcon name="arrow" size={17} className={ui.arrow} />
            </Link>
          </div>
          <div className={ui.courseGrid}>
            {others.map((course) => (
              <CourseCard key={course.slug} course={course} progress={progress} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
