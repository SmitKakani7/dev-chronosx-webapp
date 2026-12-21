'use client';
import React, { createContext, useContext, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { ROUTES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { Badge, ErrorState, getStatusTone, PageHeader, RcButton, RcLink, Skeleton, StateMessage, TableSkeleton } from '../shared/ui';
import { formatStatus } from '../utils/format';
import styles from '../styles/admin.module.scss';

const AdminClassContext = createContext(null);
/** { cls, refresh, setCls } for the class being managed. */
export const useAdminClass = () => useContext(AdminClassContext);

/** Title, status and tabs shared by Details, Curriculum, Analytics and Students. */
export default function AdminClassShell({ classId, children }) {
    const { t } = useLanguage();
    const pathname = usePathname();
    const { data: cls, error, loading, reload, refresh, setData } = useApiData(classId, () => adminClassesApi.get(classId));
    const value = useMemo(() => ({ cls, refresh, reload, setCls: setData }), [cls, refresh, reload, setData]);

    const tabs = [
        ['edit', t('recordedClasses.admin.details', 'Details')],
        ['curriculum', t('recordedClasses.class.curriculum', 'Curriculum')],
        ['analytics', t('recordedClasses.admin.analytics', 'Analytics')],
        ['students', t('recordedClasses.admin.students', 'Students')],
    ];

    if (error?.status === 404) {
        return (
            <div className={styles.page}>
                <StateMessage title={t('recordedClasses.class.notFound', 'Class not found')}>
                    <RcButton href={ROUTES.admin}>{t('recordedClasses.admin.allClasses', 'All classes')}</RcButton>
                </StateMessage>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            <PageHeader
                title={cls ? cls.title : loading ? <Skeleton width={260} height={28} /> : t('recordedClasses.admin.class', 'Class')}
                back={<RcLink href={ROUTES.admin} className={styles.backLink}>{t('recordedClasses.admin.allClasses', 'All classes')}</RcLink>}
            >
                {cls && <Badge tone={getStatusTone(cls.status)}>{formatStatus(cls.status)}</Badge>}
            </PageHeader>
            <nav className={styles.tabs} aria-label={t('recordedClasses.admin.classPages', 'Class pages')}>
                {tabs.map(([tab, label]) => (
                    <RcLink key={tab} href={ROUTES.adminClass(classId, tab)} aria-current={pathname.endsWith(`/${tab}`) ? 'page' : undefined}>
                        {label}
                    </RcLink>
                ))}
            </nav>
            {loading && <TableSkeleton />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {cls && <AdminClassContext.Provider value={value}>{children}</AdminClassContext.Provider>}
        </div>
    );
}
