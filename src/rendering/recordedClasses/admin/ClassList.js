'use client';
import React, { useState } from 'react';
import ConfirmModal from '@/components/confirmModal';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { ADMIN_PAGE_SIZE, ROUTES, SORTS, STATUSES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { useClassStatus } from '../hooks/useClassStatus';
import { useQueryFilters } from '../hooks/useQueryFilters';
import { DebouncedInput, FilterSelect, usePriceOptions } from '../shared/fields';
import { PlusIcon, VideoIcon } from '../shared/icons';
import { Badge, ErrorState, getStatusTone, PageHeader, Pagination, RcButton, RcLink, StateMessage, TableSkeleton } from '../shared/ui';
import { ClassPrice, ClassThumbnail } from '../student/ClassCard';
import { formatLessonCount, formatSort, formatStatus } from '../utils/format';
import { ClassStatusActions, PublishProblemsModal } from './ClassStatusActions';
import styles from '../styles/admin.module.scss';

const FILTERS = ['search', 'status', 'category_id', 'is_free', 'sort'];

function ClassRow({ cls, statusControl, onDelete }) {
    const { t } = useLanguage();
    return (
        <tr>
            <td>
                <div className={styles.classCell}>
                    <span className={styles.classThumb}><ClassThumbnail url={cls.thumbnail_url} alt="" /></span>
                    <span>
                        <RcLink href={ROUTES.adminClass(cls.id, 'curriculum')}>{cls.title}</RcLink>
                        <small>{cls.instructor_name} · {formatLessonCount(cls.total_lessons_count)}</small>
                    </span>
                </div>
            </td>
            <td><Badge tone={getStatusTone(cls.status)}>{formatStatus(cls.status)}</Badge></td>
            <td><ClassPrice cls={cls} /></td>
            <td className={styles.numeric}>{cls.enrollment_count ?? 0}</td>
            <td>
                <div className={styles.rowActions}>
                    <RcButton variant="secondary" size="small" href={ROUTES.adminClass(cls.id, 'edit')}>{t('recordedClasses.edit', 'Edit')}</RcButton>
                    <ClassStatusActions cls={cls} statusControl={statusControl} size="small" />
                    <RcButton variant="danger" size="small" onClick={() => onDelete(cls)}>{t('recordedClasses.delete', 'Delete')}</RcButton>
                </div>
            </td>
        </tr>
    );
}

export default function ClassList() {
    const { t } = useLanguage();
    const priceOptions = usePriceOptions();
    const { filters, setFilters, clearFilters, hasFilters } = useQueryFilters(FILTERS);
    const categories = useApiData('admin-categories', adminClassesApi.listCategories);
    const params = { ...filters, limit: ADMIN_PAGE_SIZE };
    const { data: classes, meta, error, loading, reload, refresh } = useApiData(
        JSON.stringify(params),
        () => adminClassesApi.list(params)
    );
    const statusControl = useClassStatus(refresh);
    const [deleting, setDeleting] = useState(null);

    const confirmDelete = async () => {
        const { cls, hasStudents } = deleting;
        setDeleting((prev) => ({ ...prev, isBusy: true, error: '' }));
        if (hasStudents) {
            await statusControl.changeStatus(cls, 'archived');
            setDeleting(null);
            return;
        }
        try {
            await adminClassesApi.remove(cls.id);
            setDeleting(null);
            toast.success(t('recordedClasses.admin.classDeleted', 'Class deleted'));
            // Do not stay on a page that has just become empty.
            if (classes.length === 1 && filters.page > 1) setFilters({ page: filters.page - 1 });
            else refresh();
        } catch (failure) {
            setDeleting({
                cls,
                error: failure.message,
                hasStudents: failure.code === 'CLASS_HAS_STUDENTS' && cls.status !== 'archived',
            });
        }
    };

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.catalog.title', 'Recorded classes')}
                subtitle={t('recordedClasses.admin.listSubtitle', 'Create, publish and manage video classes.')}
            >
                <RcButton variant="secondary" href={ROUTES.adminCategories}>{t('recordedClasses.admin.categories', 'Categories')}</RcButton>
                <RcButton href={ROUTES.adminNew}><PlusIcon size={16} />{t('recordedClasses.admin.newClass', 'New class')}</RcButton>
            </PageHeader>

            <div className={styles.filters} role="search">
                <DebouncedInput
                    isSearch
                    value={filters.search}
                    label={t('recordedClasses.admin.searchClasses', 'Search title or instructor')}
                    onChange={(search) => setFilters({ search })}
                />
                <FilterSelect
                    label={t('recordedClasses.admin.status', 'Status')}
                    value={filters.status}
                    placeholder={t('recordedClasses.admin.anyStatus', 'Any status')}
                    options={STATUSES.map((status) => ({ value: status, label: formatStatus(status) }))}
                    onChange={(value) => setFilters({ status: value })}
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
                    label={t('recordedClasses.filters.sort', 'Sort by')}
                    value={filters.sort || SORTS[0]}
                    options={SORTS.map((sort) => ({ value: sort, label: formatSort(sort) }))}
                    onChange={(value) => setFilters({ sort: value === SORTS[0] ? '' : value })}
                />
                {hasFilters && <RcButton variant="ghost" onClick={clearFilters}>{t('recordedClasses.filters.clear', 'Clear filters')}</RcButton>}
            </div>

            {loading && <TableSkeleton />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {classes?.length === 0 && (
                <StateMessage
                    icon={<VideoIcon size={24} />}
                    title={hasFilters
                        ? t('recordedClasses.catalog.noMatch', 'No classes match your filters')
                        : t('recordedClasses.catalog.empty', 'No classes yet')}
                >
                    {hasFilters
                        ? <RcButton variant="secondary" onClick={clearFilters}>{t('recordedClasses.filters.clear', 'Clear filters')}</RcButton>
                        : <RcButton href={ROUTES.adminNew}>{t('recordedClasses.admin.newClass', 'New class')}</RcButton>}
                </StateMessage>
            )}
            {classes?.length > 0 && (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>{t('recordedClasses.admin.class', 'Class')}</th>
                                <th>{t('recordedClasses.admin.status', 'Status')}</th>
                                <th>{t('recordedClasses.filters.price', 'Price')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.admin.enrollments', 'Enrollments')}</th>
                                <th className={styles.alignEnd}>{t('recordedClasses.admin.actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {classes.map((cls) => (
                                <ClassRow key={cls.id} cls={cls} statusControl={statusControl} onDelete={(target) => setDeleting({ cls: target })} />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Pagination meta={meta} onPage={(page) => setFilters({ page })} />

            <PublishProblemsModal statusControl={statusControl} />
            <ConfirmModal
                isOpen={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={confirmDelete}
                isLoading={Boolean(deleting?.isBusy)}
                variant={deleting?.hasStudents ? 'info' : 'danger'}
                title={deleting?.hasStudents
                    ? t('recordedClasses.admin.archiveInstead', 'Archive this class instead?')
                    : t('recordedClasses.admin.deleteClass', 'Delete class?')}
                description={deleting?.hasStudents
                    ? t('recordedClasses.admin.archiveText', 'Archiving hides the class from the catalog. Students who have it keep access.')
                    : t('recordedClasses.admin.deleteClassText', 'This deletes the class with its sections and lessons. It cannot be undone.')}
                itemLabel={deleting?.cls.title}
                errorMessage={deleting?.error}
                confirmText={deleting?.hasStudents ? t('recordedClasses.admin.archive', 'Archive') : t('recordedClasses.delete', 'Delete')}
                loadingText={t('recordedClasses.working', 'Working…')}
                cancelText={t('common.cancel', 'Cancel')}
            />
        </div>
    );
}
