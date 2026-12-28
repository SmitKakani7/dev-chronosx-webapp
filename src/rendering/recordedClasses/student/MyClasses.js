'use client';
import React, { useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import { useSearchParams } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { ENROLLED_PARAM, PAGE_SIZE, ROUTES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { removeQueryParam } from '../hooks/useBuyIntent';
import { useEnroll } from '../hooks/useEnroll';
import { useQueryFilters } from '../hooks/useQueryFilters';
import { CloseIcon, VideoIcon } from '../shared/icons';
import { Badge, ErrorState, LoadingRegion, PageHeader, Pagination, ProgressBar, RcButton, RcLink, StateMessage } from '../shared/ui';
import { formatDate, formatPercent, formatPrice, formatStatus, getFinalPrice } from '../utils/format';
import { ClassCardSkeleton, ClassThumbnail } from './ClassCard';
import { cleanOptional } from '../utils/displayText';
import sharedStyles from '../styles/shared.module.scss';
import styles from '../styles/student.module.scss';

const getContinueHref = ({ class: cls, progress }) =>
    progress?.last_lesson_id ? ROUTES.lesson(cls.slug, progress.last_lesson_id) : ROUTES.classPage(cls.slug);

/** Welcome banner after a purchase, with a direct way into the class. */
function EnrolledNotice({ item }) {
    const { t } = useLanguage();
    const [isOpen, setIsOpen] = useState(true);
    if (!isOpen) return null;

    const close = () => {
        removeQueryParam(ENROLLED_PARAM);
        setIsOpen(false);
    };

    return (
        <div className={classNames(styles.payment, styles.payment_confirmed)} role="status">
            <div>
                <strong>{t('recordedClasses.my.addedTitle', '“{{title}}” is now in your classes', { title: item.class.title })}</strong>
                <p>{t('recordedClasses.my.addedText', 'You have full access. Start whenever you are ready.')}</p>
            </div>
            <RcButton href={getContinueHref(item)}>{t('recordedClasses.enroll.start', 'Start learning')}</RcButton>
            <button type="button" className={sharedStyles.iconButton} onClick={close} aria-label={t('common.close', 'Close')}>
                <CloseIcon />
            </button>
        </div>
    );
}

function MyClassCard({ item, enroll, isNew }) {
    const { t } = useLanguage();
    const { class: cls, progress } = item;
    const isExpired = item.enrollment_status === 'expired';
    const continueHref = getContinueHref(item);
    const cardRef = useRef(null);

    // Bring the class just bought into view.
    useEffect(() => {
        if (isNew) cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, [isNew]);

    return (
        <article ref={cardRef} className={classNames(styles.card, isNew && styles.cardNew)}>
            {isNew && <span className={styles.newBadge}>{t('recordedClasses.my.newBadge', 'Just added')}</span>}
            <RcLink href={ROUTES.classPage(cls.slug)} className={styles.cardLink}>
                <span className={styles.thumb}>
                    <ClassThumbnail url={cls.thumbnail_url} alt="" />
                    {isExpired && <span className={styles.thumbBadge}><Badge tone="warning">{formatStatus('expired')}</Badge></span>}
                </span>
                <span className={styles.cardBody}>
                    <h3>{cls.title}</h3>
                    {cleanOptional(cls.instructor_name) && <span className={styles.cardMeta}>{t('recordedClasses.byInstructor', 'By {{name}}', { name: cls.instructor_name })}</span>}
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
    // Set after a purchase (?enrolled=<slug>): that class is shown first and highlighted.
    const newSlug = useSearchParams().get(ENROLLED_PARAM) || '';
    const newItem = newSlug ? data?.find((item) => item.class.slug === newSlug || String(item.class.id) === newSlug) : null;
    const items = newItem ? [newItem, ...data.filter((item) => item !== newItem)] : data;

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.my.title', 'My classes')}
                subtitle={t('recordedClasses.my.subtitle', 'Pick up where you left off.')}
            >
                <RcButton variant="secondary" href={ROUTES.catalog}>{t('recordedClasses.browse', 'Browse classes')}</RcButton>
            </PageHeader>
            {newItem && <EnrolledNotice item={newItem} />}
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
                    {items.map((item) => <MyClassCard key={item.class.id} item={item} enroll={enroll} isNew={item === newItem} />)}
                </div>
            )}
            <Pagination meta={meta} onPage={(page) => setFilters({ page })} />
        </div>
    );
}
