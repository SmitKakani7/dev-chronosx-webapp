'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { PAGE_SIZE, ROUTES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { useEnroll } from '../hooks/useEnroll';
import { useQueryFilters } from '../hooks/useQueryFilters';
import { VideoIcon } from '../shared/icons';
import { Badge, ErrorState, LoadingRegion, PageHeader, Pagination, ProgressBar, RcButton, RcLink, StateMessage } from '../shared/ui';
import { formatDate, formatPercent, formatPrice, formatStatus, getFinalPrice } from '../utils/format';
import { ClassCardSkeleton, ClassThumbnail } from './ClassCard';
import styles from '../styles/student.module.scss';

function MyClassCard({ item, enroll }) {
    const { t } = useLanguage();
    const { class: cls, progress } = item;
    const isExpired = item.enrollment_status === 'expired';
    const continueHref = progress?.last_lesson_id ? ROUTES.lesson(cls.slug, progress.last_lesson_id) : ROUTES.classPage(cls.slug);

    return (
        <article className={styles.card}>
            <RcLink href={ROUTES.classPage(cls.slug)} className={styles.cardLink}>
                <span className={styles.thumb}>
                    <ClassThumbnail url={cls.thumbnail_url} alt="" />
                    {isExpired && <span className={styles.thumbBadge}><Badge tone="warning">{formatStatus('expired')}</Badge></span>}
                </span>
                <span className={styles.cardBody}>
                    <h3>{cls.title}</h3>
                    <span className={styles.cardMeta}>{t('recordedClasses.byInstructor', 'By {{name}}', { name: cls.instructor_name })}</span>
                </span>
            </RcLink>
            <div className={styles.cardProgress}>
                <ProgressBar value={progress?.completion_percentage} label={t('recordedClasses.progress', 'Class progress')} />
                <p className={styles.cardMeta}>
                    {progress?.is_completed
                        ? t('recordedClasses.my.completed', 'Completed')
                        : t('recordedClasses.my.progressText', '{{percent}} · {{done}} of {{total}} lessons', {
                            percent: formatPercent(progress?.completion_percentage),
                            done: progress?.completed_lessons_count ?? 0,
                            total: progress?.total_lessons_count ?? cls.total_lessons_count ?? 0,
                        })}
                </p>
                {item.access_expires_at && (
                    <p className={styles.cardMeta}>
                        {isExpired
                            ? t('recordedClasses.access.endedOn', 'Access ended {{date}}', { date: formatDate(item.access_expires_at) })
                            : t('recordedClasses.access.until', 'Access until {{date}}', { date: formatDate(item.access_expires_at) })}
                    </p>
                )}
                {isExpired && enroll.unavailableMessage && !cls.is_free ? (
                    <p className={styles.notice}>{enroll.unavailableMessage}</p>
                ) : isExpired ? (
                    <RcButton isLoading={enroll.enrollingId === cls.id} onClick={() => enroll.enroll(cls.id)}>
                        {cls.is_free
                            ? t('recordedClasses.enroll.again', 'Enroll again')
                            : t('recordedClasses.enroll.renew', 'Renew access ({{price}})', { price: formatPrice(getFinalPrice(cls)) })}
                    </RcButton>
                ) : (
                    <RcButton href={continueHref}>
                        {progress
                            ? t('recordedClasses.enroll.continue', 'Continue learning')
                            : t('recordedClasses.enroll.start', 'Start learning')}
                    </RcButton>
                )}
            </div>
        </article>
    );
}

export default function MyClasses() {
    const { t } = useLanguage();
    const { filters, setFilters } = useQueryFilters([]);
    const { data, meta, error, loading, reload, refresh } = useApiData(
        `page-${filters.page}`,
        () => studentClassesApi.mine({ page: filters.page, limit: PAGE_SIZE })
    );
    const enroll = useEnroll(refresh);

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.my.title', 'My classes')}
                subtitle={t('recordedClasses.my.subtitle', 'Pick up where you left off.')}
            >
                <RcButton variant="secondary" href={ROUTES.catalog}>{t('recordedClasses.browse', 'Browse classes')}</RcButton>
            </PageHeader>
            {loading && (
                <LoadingRegion className={styles.grid}>
                    {Array.from({ length: 3 }, (_, index) => <ClassCardSkeleton key={index} />)}
                </LoadingRegion>
            )}
            {error && <ErrorState error={error} onRetry={reload} />}
            {data?.length === 0 && (
                <StateMessage
                    icon={<VideoIcon size={24} />}
                    title={t('recordedClasses.my.empty', 'You have no classes yet')}
                    text={t('recordedClasses.my.emptyText', 'Classes you enroll in or buy will appear here.')}
                >
                    <RcButton href={ROUTES.catalog}>{t('recordedClasses.browse', 'Browse classes')}</RcButton>
                </StateMessage>
            )}
            {data?.length > 0 && (
                <div className={styles.grid}>
                    {data.map((item) => <MyClassCard key={item.class.id} item={item} enroll={enroll} />)}
                </div>
            )}
            <Pagination meta={meta} onPage={(page) => setFilters({ page })} />
        </div>
    );
}
