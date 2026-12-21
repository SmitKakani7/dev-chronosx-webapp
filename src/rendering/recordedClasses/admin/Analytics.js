'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { useApiData } from '../hooks/useApiData';
import { ErrorState, LoadingRegion, Skeleton, StateMessage } from '../shared/ui';
import { formatDuration, formatPercent, formatPrice } from '../utils/format';
import { useAdminClass } from './AdminClassShell';
import styles from '../styles/admin.module.scss';

export default function Analytics() {
    const { t } = useLanguage();
    const { cls } = useAdminClass();
    const { data, error, loading, reload } = useApiData(`analytics-${cls.id}`, () => adminClassesApi.analytics(cls.id));

    if (loading) {
        return (
            <LoadingRegion className={styles.sections}>
                <div className={styles.stats}>
                    {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} height={92} radius={14} />)}
                </div>
                <Skeleton height={260} radius={14} />
            </LoadingRegion>
        );
    }
    if (error) return <ErrorState error={error} onRetry={reload} />;

    const stats = [
        [t('recordedClasses.admin.enrollments', 'Enrollments'), data.total_enrollments ?? 0],
        [t('recordedClasses.admin.activeEnrollments', 'Active enrollments'), data.active_enrollments ?? 0],
        [t('recordedClasses.admin.revenue', 'Revenue (USD)'), formatPrice(data.total_revenue)],
        [t('recordedClasses.admin.avgCompletion', 'Average completion'), formatPercent(data.average_completion_percentage)],
        [t('recordedClasses.admin.completedStudents', 'Students completed'), data.completed_students ?? 0],
    ];

    return (
        <div className={styles.sections}>
            <dl className={styles.stats}>
                {stats.map(([label, value]) => <div key={label} className={styles.stat}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
            {data.lessons?.length ? (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>{t('recordedClasses.admin.lesson', 'Lesson')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.class.length', 'Length')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.admin.views', 'Views')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.admin.started', 'Started')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.my.completed', 'Completed')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.admin.completionRate', 'Completion rate')}</th>
                                <th className={styles.numeric}>{t('recordedClasses.admin.avgWatched', 'Average watched')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.lessons.map((lesson) => (
                                <tr key={lesson.lesson_id}>
                                    <td><strong>{lesson.title}</strong><small>{lesson.section_title}</small></td>
                                    <td className={styles.numeric}>{formatDuration(lesson.duration_seconds)}</td>
                                    <td className={styles.numeric}>{lesson.total_views ?? 0}</td>
                                    <td className={styles.numeric}>{lesson.students_started ?? 0}</td>
                                    <td className={styles.numeric}>{lesson.students_completed ?? 0}</td>
                                    <td className={styles.numeric}>{formatPercent(lesson.completion_rate)}</td>
                                    <td className={styles.numeric}>{formatPercent(lesson.average_watch_percentage)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <StateMessage title={t('recordedClasses.class.noLessons', 'No lessons yet')} />
            )}
        </div>
    );
}
