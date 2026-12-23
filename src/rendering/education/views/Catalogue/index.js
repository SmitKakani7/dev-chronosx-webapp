"use client";
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import classNames from 'classnames';
import { useApiData } from '@/rendering/recordedClasses/hooks/useApiData';
import { useQueryFilters } from '@/rendering/recordedClasses/hooks/useQueryFilters';
import { Pagination } from '@/rendering/recordedClasses/shared/ui';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import CourseCard from '../../components/CourseCard';
import Breadcrumbs from '../../components/Breadcrumbs';
import SceneSlot from '../../three/SceneSlot';
import EduIcon from '../../components/EduIcon';
import { CourseGridSkeleton, EmptyState, LoadError } from '../../components/Status';
import { COURSES_PER_PAGE, SEARCH_DELAY_MS, getSubjectPoster } from '../../constants';
import { CATEGORIES } from '../../data/categories';
import { useMyCourses } from '../../hooks/useMyCourses';
import { findCategory, toCategories } from '../../utils/subjects';
import LevelSelect from './LevelSelect';
import ChipScroller from './ChipScroller';
import ui from '../../styles/ui.module.scss';
import styles from './catalogue.module.scss';

const FILTERS = ['search', 'level', 'category'];

function SearchBox({ value, onChange }) {
  const [text, setText] = useState(value);
  const timer = useRef(null);
  useEffect(() => { setText(value); }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleChange = (next) => {
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => onChange(next.trim()), SEARCH_DELAY_MS);
  };

  return (
    <label className={styles.search}>
      <EduIcon name="search" />
      <input
        type="search"
        value={text}
        maxLength={100}
        onChange={(event) => handleChange(event.target.value)}
        placeholder="Search courses"
        aria-label="Search courses"
      />
    </label>
  );
}

/** One course from each of the other subjects. */
function OtherSubjects({ categories, category, byId }) {
  const others = categories.filter((item) => item.id !== category.id).slice(0, 3);
  const { data } = useApiData(
    others.length ? `others-${category.id}` : null,
    async () => ({
      data: (await Promise.all(others.map((item) => studentClassesApi.list({ category_id: item.id, limit: 1 }))))
        .flatMap((result) => result.data || []),
    }),
  );
  // A suggestion only: nothing is shown while it loads or if it fails.
  if (!data?.length) return null;
  return (
    <section className={ui.section} aria-labelledby="other-subjects">
      <div className={ui.sectionHead}>
        <h2 id="other-subjects" className={ui.h2}>From other <strong>subjects</strong></h2>
        <Link href="/education/courses" className={ui.textLink}>
          See all courses
          <EduIcon name="arrow" size={17} className={ui.arrow} />
        </Link>
      </div>
      <div className={ui.courseGrid}>
        {data.map((course) => <CourseCard key={course.id} course={course} enrollment={byId[course.id]} />)}
      </div>
    </section>
  );
}

/** Course listing. Pass `categorySlug` to show a single category. */
export default function Catalogue({ categorySlug = null }) {
  const { byId } = useMyCourses();
  const { filters, setFilters, clearFilters, hasFilters } = useQueryFilters(FILTERS);
  const categoryData = useApiData('education-categories', studentClassesApi.categories);
  const categories = toCategories(categoryData.data);
  const category = categorySlug ? findCategory(categories, categorySlug) : null;
  const isMissing = Boolean(categorySlug && categoryData.data && !category);

  // On "All courses" a chip filters the list in place; on a subject page the subject is fixed.
  const picked = !categorySlug && filters.category ? findCategory(categories, filters.category) : null;
  const activeId = category?.id ?? picked?.id ?? null;
  const isPickPending = Boolean(!categorySlug && filters.category && categoryData.loading);

  const params = {
    search: filters.search,
    level: filters.level,
    page: filters.page,
    category_id: activeId || undefined,
    limit: COURSES_PER_PAGE,
  };
  const canLoad = categorySlug ? Boolean(category) : !isPickPending;
  const { data: courses, meta, error, reload } = useApiData(
    canLoad ? JSON.stringify(params) : null,
    () => studentClassesApi.list(params),
  );
  const failure = error || (categorySlug ? categoryData.error : null);
  const total = meta?.total ?? courses?.length ?? 0;

  if (isMissing) {
    const planned = CATEGORIES.find(({ slug }) => slug === categorySlug);
    return (
      <>
        <Breadcrumbs items={[{ label: 'Courses', href: '/education/courses' }]} current={planned ? planned.name : 'Not found'} />
        <EmptyState
          title={planned ? `No ${planned.name} courses yet` : 'Subject not found'}
          text={planned ? 'New courses will appear here once they are published.' : 'It may have been renamed or removed.'}
        >
          <Link href="/education/courses" className={ui.btnPrimary}>Browse all courses</Link>
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <div className={classNames(category && styles.subjectHead)}>
        {category && (
          <SceneSlot
            name="subjects"
            poster={{ src: getSubjectPoster(category.subject) }}
            priority
            className={styles.subjectScene}
            subject={category.subject}
          />
        )}
        <Breadcrumbs
          items={categorySlug ? [{ label: 'Courses', href: '/education/courses' }] : []}
          current={category ? category.name : 'Courses'}
        />
        <h1 className={ui.h1}>
          {category ? <>{category.name} <strong>courses</strong></> : <>{categorySlug ? '' : 'All '}<strong>courses</strong></>}
        </h1>
        {!categorySlug && (
          <p className={ui.lead}>Pick a subject, or search for the skill you want to work on next.</p>
        )}
      </div>

      <div className={styles.toolbar}>
        <ChipScroller label="Course categories" busy={categoryData.loading}>
          {categorySlug ? (
            <Link href="/education/courses" className={styles.chip}>All</Link>
          ) : (
            <button
              type="button"
              className={classNames(styles.chip, !activeId && styles.chipActive)}
              aria-pressed={!activeId}
              onClick={() => setFilters({ category: '' })}
            >
              All
            </button>
          )}
          {categories.map((item) => {
            const isActive = item.id === activeId;
            const content = (
              <>
                <EduIcon name={item.icon} size={17} />
                {item.name}
              </>
            );
            return categorySlug ? (
              <Link
                key={item.id}
                href={`/education/categories/${encodeURIComponent(item.slug)}`}
                className={classNames(styles.chip, isActive && styles.chipActive)}
                aria-current={isActive ? 'page' : undefined}
              >
                {content}
              </Link>
            ) : (
              <button
                key={item.id}
                type="button"
                className={classNames(styles.chip, isActive && styles.chipActive)}
                aria-pressed={isActive}
                onClick={() => setFilters({ category: item.slug })}
              >
                {content}
              </button>
            );
          })}
        </ChipScroller>

        <div className={styles.filters}>
          <SearchBox value={filters.search} onChange={(search) => setFilters({ search })} />
          <LevelSelect value={filters.level} onChange={(level) => setFilters({ level })} />
        </div>
      </div>

      <p className={styles.count} role="status">
        {courses && `${total} ${total === 1 ? 'course' : 'courses'}`}
      </p>

      {failure && <LoadError error={failure} onRetry={error ? reload : categoryData.reload} />}
      {!failure && !courses && <CourseGridSkeleton className={category && ui.courseGridTwo} />}
      {courses?.length === 0 && (hasFilters ? (
        <EmptyState title="No courses match those filters" text="Try a broader search term or a different level.">
          <button type="button" className={ui.btnGlass} onClick={clearFilters}>Clear filters</button>
        </EmptyState>
      ) : (
        <EmptyState title="No courses yet" text="New courses will appear here once they are published." />
      ))}
      {courses?.length > 0 && (
        <div className={classNames(ui.courseGrid, category && ui.courseGridTwo)}>
          {courses.map((course) => <CourseCard key={course.id} course={course} enrollment={byId[course.id]} />)}
        </div>
      )}
      <Pagination
        meta={meta}
        onPage={(page) => {
          setFilters({ page });
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {category && <OtherSubjects key={category.id} categories={categories} category={category} byId={byId} />}
    </>
  );
}
