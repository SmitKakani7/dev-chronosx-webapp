'use client';
import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { LEVELS, PAGE_SIZE, ROUTES, SORTS } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { useQueryFilters } from '../hooks/useQueryFilters';
import { DebouncedInput, FilterSelect, usePriceOptions } from '../shared/fields';
import { VideoIcon } from '../shared/icons';
import { ErrorState, LoadingRegion, PageHeader, Pagination, RcButton, StateMessage } from '../shared/ui';
import { capitalize, formatLevel, formatSort } from '../utils/format';
import ClassCard, { ClassCardSkeleton } from './ClassCard';
import styles from '../styles/student.module.scss';

const FILTERS = ['search', 'category_id', 'is_free', 'level', 'language', 'sort'];

function CardGridSkeleton({ count = 6 }) {
    return (
        <LoadingRegion className={styles.grid}>
            {Array.from({ length: count }, (_, index) => <ClassCardSkeleton key={index} />)}
        </LoadingRegion>
    );
}

function FeaturedRow() {
    const { t } = useLanguage();
    const { data, error, loading, reload } = useApiData('featured', () => studentClassesApi.list({ featured: true, limit: 3 }));
    if (!loading && !error && !data?.length) return null;
    return (
        <section className={styles.section}>
            <h2>{t('recordedClasses.catalog.featured', 'Featured classes')}</h2>
            {loading && <CardGridSkeleton count={3} />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {data && <div className={styles.grid}>{data.map((cls) => <ClassCard key={cls.id} cls={cls} />)}</div>}
        </section>
    );
}

export default function Catalog() {
    const { t } = useLanguage();
    const priceOptions = usePriceOptions();
    const { filters, setFilters, clearFilters, hasFilters } = useQueryFilters(FILTERS);
    const categories = useApiData('categories', studentClassesApi.categories);
    const params = { ...filters, language: filters.language.toLowerCase(), limit: PAGE_SIZE };
    const { data: classes, meta, error, loading, reload } = useApiData(
        JSON.stringify(params),
        () => studentClassesApi.list(params)
    );

    // The API has no list of languages, so suggest the ones seen in the results.
    const languages = useMemo(
        () => [...new Set((classes || []).map((cls) => cls.language).filter(Boolean))].map(capitalize),
        [classes]
    );
    const showFeatured = !hasFilters && filters.page === 1 && !error;

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.catalog.title', 'Recorded classes')}
                subtitle={t('recordedClasses.catalog.subtitle', 'Learn at your own pace with video lessons.')}
            >
                <RcButton variant="secondary" href={ROUTES.myClasses}>{t('recordedClasses.my.title', 'My classes')}</RcButton>
            </PageHeader>

            <div className={styles.filters} role="search">
                <DebouncedInput
                    isSearch
                    value={filters.search}
                    label={t('recordedClasses.filters.search', 'Search classes')}
                    onChange={(search) => setFilters({ search })}
                />
                <FilterSelect
                    label={t('recordedClasses.filters.category', 'Category')}
                    value={filters.category_id}
                    placeholder={categories.error
                        ? t('recordedClasses.filters.categoriesFailed', 'Categories unavailable')
                        : t('recordedClasses.filters.allCategories', 'All categories')}
                    disabled={!categories.data}
                    options={(categories.data || []).map(({ id, name }) => ({ value: id, label: name }))}
                    onChange={(value) => setFilters({ category_id: value })}
                />
                <FilterSelect
                    label={t('recordedClasses.filters.price', 'Price')}
                    value={filters.is_free}
                    placeholder={t('recordedClasses.filters.anyPrice', 'Free and paid')}
                    options={priceOptions}
                    onChange={(value) => setFilters({ is_free: value })}
                />
                <FilterSelect
                    label={t('recordedClasses.filters.level', 'Level')}
                    value={filters.level}
                    placeholder={t('recordedClasses.filters.anyLevel', 'Any level')}
                    options={LEVELS.map((level) => ({ value: level, label: formatLevel(level) }))}
                    onChange={(value) => setFilters({ level: value })}
                />
                <DebouncedInput
                    value={filters.language}
                    label={t('recordedClasses.filters.language', 'Language')}
                    listOptions={languages}
                    maxLength={40}
                    onChange={(language) => setFilters({ language })}
                />
                <FilterSelect
                    label={t('recordedClasses.filters.sort', 'Sort by')}
                    value={filters.sort || SORTS[0]}
                    options={SORTS.map((sort) => ({ value: sort, label: formatSort(sort) }))}
                    onChange={(value) => setFilters({ sort: value === SORTS[0] ? '' : value })}
                />
                {hasFilters && (
                    <RcButton variant="ghost" onClick={clearFilters}>{t('recordedClasses.filters.clear', 'Clear filters')}</RcButton>
                )}
            </div>

            {showFeatured && <FeaturedRow />}

            <section className={styles.section}>
                {showFeatured && <h2>{t('recordedClasses.catalog.all', 'All classes')}</h2>}
                {loading && <CardGridSkeleton />}
                {error && <ErrorState error={error} onRetry={reload} />}
                {classes?.length === 0 && (hasFilters ? (
                    <StateMessage
                        icon={<VideoIcon size={24} />}
                        title={t('recordedClasses.catalog.noMatch', 'No classes match your filters')}
                    >
                        <RcButton variant="secondary" onClick={clearFilters}>{t('recordedClasses.filters.clear', 'Clear filters')}</RcButton>
                    </StateMessage>
                ) : (
                    <StateMessage
                        icon={<VideoIcon size={24} />}
                        title={t('recordedClasses.catalog.empty', 'No classes yet')}
                        text={t('recordedClasses.catalog.emptyText', 'New classes will appear here once they are published.')}
                    />
                ))}
                {classes?.length > 0 && <div className={styles.grid}>{classes.map((cls) => <ClassCard key={cls.id} cls={cls} />)}</div>}
                <Pagination
                    meta={meta}
                    onPage={(page) => {
                        setFilters({ page });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                />
            </section>
        </div>
    );
}
