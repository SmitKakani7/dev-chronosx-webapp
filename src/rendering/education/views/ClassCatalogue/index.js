"use client";
import React, { useEffect, useState } from 'react';
import classNames from 'classnames';
import Breadcrumbs from '../../components/Breadcrumbs';
import ClassCard from '../../components/ClassCard';
import EduIcon from '../../components/EduIcon';
import Pager from '../../components/Pager';
import { LoadError, Skeleton } from '../../components/LoadState';
import LevelSelect from '../Catalogue/LevelSelect';
import {
  CLASS_LANGUAGE_OPTIONS, CLASS_LEVEL_OPTIONS, CLASS_PRICE_OPTIONS, CLASS_SORT_OPTIONS,
} from '../../constants';
import { useLoad } from '@/hooks/useLoad';
import { getClassCategories, getClasses } from '@/services/recordedClassService';
import { buildQuery } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import catalogue from '../Catalogue/catalogue.module.scss';
import styles from './classCatalogue.module.scss';

const NO_FILTERS = {
  search: '', category_id: '', level: '', is_free: '', language: '', featured: '', sort: 'newest', page: 1,
};
const PAGE_SIZE = 12;
const TYPING_DELAY_MS = 350;

export default function ClassCatalogue() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState('');
  const request = { ...filters, limit: PAGE_SIZE };
  const { data, error, isLoading, reload } = useLoad(buildQuery(request), () => getClasses(request));
  const { data: categories } = useLoad('categories', getClassCategories);

  // Any change of filter goes back to the first page.
  const setFilter = (name, value) => setFilters((current) => ({ ...current, page: 1, [name]: value }));

  useEffect(() => {
    const search = query.trim();
    const timer = setTimeout(() => {
      setFilters((current) => (current.search === search ? current : { ...current, search, page: 1 }));
    }, TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const clearFilters = () => {
    setQuery('');
    setFilters(NO_FILTERS);
  };

  return (
    <>
      <Breadcrumbs current="Recorded classes" />
      <h1 className={ui.h1}>Recorded <strong>classes</strong></h1>
      <p className={ui.lead}>Video classes you can watch at your own pace. Paid classes are bought with your wallet.</p>

      <div className={catalogue.toolbar}>
        <div className={catalogue.chips} role="group" aria-label="Class categories">
          {[{ id: '', name: 'All' }, ...(categories || [])].map((category) => {
            const isActive = String(category.id) === filters.category_id;
            return (
              <button
                key={category.id}
                type="button"
                className={classNames(catalogue.chip, styles.chip, isActive && catalogue.chipActive)}
                aria-pressed={isActive}
                onClick={() => setFilter('category_id', String(category.id))}
              >
                {category.name}
              </button>
            );
          })}
        </div>
        <div className={classNames(catalogue.filters, styles.filters)}>
          <label className={catalogue.search}>
            <EduIcon name="search" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search classes"
              aria-label="Search classes"
            />
          </label>
          <LevelSelect label="level" options={CLASS_LEVEL_OPTIONS} value={filters.level} onChange={(value) => setFilter('level', value)} />
          <LevelSelect label="price" options={CLASS_PRICE_OPTIONS} value={filters.is_free} onChange={(value) => setFilter('is_free', value)} />
          <LevelSelect label="language" options={CLASS_LANGUAGE_OPTIONS} value={filters.language} onChange={(value) => setFilter('language', value)} />
          <LevelSelect label="order" options={CLASS_SORT_OPTIONS} value={filters.sort} onChange={(value) => setFilter('sort', value)} />
          <button
            type="button"
            className={classNames(catalogue.chip, styles.chip, filters.featured && catalogue.chipActive)}
            aria-pressed={Boolean(filters.featured)}
            onClick={() => setFilter('featured', filters.featured ? '' : 'true')}
          >
            <EduIcon name="star" size={16} />
            Featured
          </button>
        </div>
      </div>

      <p className={catalogue.count} role="status">
        {data && `${data.total} ${data.total === 1 ? 'class' : 'classes'}`}
      </p>

      {isLoading && <Skeleton label="Loading classes" />}
      {error && !data && <LoadError error={error} onRetry={reload} isMissing={false} />}
      {data && data.items.length > 0 && (
        <div className={ui.courseGrid}>
          {data.items.map((item) => <ClassCard key={item.id} item={item} />)}
        </div>
      )}
      {data && data.items.length === 0 && (
        <div className={ui.empty}>
          <h2 className={ui.h3}>No classes found</h2>
          <p>Try a broader search term or different filters.</p>
          <div className={ui.actions}>
            <button type="button" className={ui.btnGlass} onClick={clearFilters}>Clear filters</button>
          </div>
        </div>
      )}
      {data && (
        <Pager
          page={filters.page}
          pages={data.pages}
          onChange={(page) => setFilters((current) => ({ ...current, page }))}
          label="Class pages"
        />
      )}
    </>
  );
}
