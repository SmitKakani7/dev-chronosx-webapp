'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { ROUTES } from '../constants';
import { useClassDetail } from '../hooks/useClassDetail';
import { useClassRoutes } from '../hooks/useClassRoutes';
import IntroVideo from '../shared/IntroVideo';
import { Badge, ErrorState, LoadingRegion, RcButton, RcLink, Skeleton, StateMessage } from '../shared/ui';
import { capitalize, formatAccess, formatDate, formatLessonCount, formatLevel, formatTotalDuration } from '../utils/format';
import { cleanOptional } from '../utils/displayText';
import { ClassPrice, ClassThumbnail } from './ClassCard';
import ClassDialogs from './ClassDialogs';
import CurriculumList from './CurriculumList';
import { EnrollAction } from './EnrollAction';
import PaymentNotice from './PaymentNotice';
import styles from '../styles/student.module.scss';

export function ClassNotFound() {
    const { t } = useLanguage();
    const routes = useClassRoutes();
    return (
        <StateMessage
            title={t('recordedClasses.class.notFound', 'Class not found')}
            text={t('recordedClasses.class.notFoundText', 'It may have been removed or is not published.')}
        >
            <RcButton href={routes.catalog}>{t('recordedClasses.browse', 'Browse classes')}</RcButton>
        </StateMessage>
    );
}

export function ClassPageSkeleton() {
    return (
        <LoadingRegion className={styles.classLayout}>
            <div className={styles.classMain}>
                <Skeleton className={styles.heroMedia} height="auto" radius={16} />
                <Skeleton width="70%" height={32} />
                <Skeleton height={14} />
                <Skeleton width="90%" height={14} />
                {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={52} radius={12} />)}
            </div>
            <Skeleton height={280} radius={16} />
        </LoadingRegion>
    );
}

export function AccessInfo({ cls }) {
    const { t } = useLanguage();
    if (cls.enrollment_status === 'active' && cls.access_expires_at) {
        return t('recordedClasses.access.until', 'Access until {{date}}', { date: formatDate(cls.access_expires_at) });
    }
    if (cls.enrollment_status === 'active') return formatAccess(null);
    if (cls.enrollment_status === 'expired') {
        return cls.access_expires_at
            ? t('recordedClasses.access.endedOn', 'Access ended {{date}}', { date: formatDate(cls.access_expires_at) })
            : t('recordedClasses.access.ended', 'Your access has expired');
    }
    return formatAccess(cls.access_duration_days);
}

export default function ClassPage({ slug }) {
    const { t } = useLanguage();
    const detail = useClassDetail(slug);
    const { cls, error, loading, reload, payment, enroll, openLesson } = detail;

    if (loading) return <div className={styles.page}><ClassPageSkeleton /></div>;
    if (error) {
        return (
            <div className={styles.page}>
                {error.status === 404 ? <ClassNotFound /> : <ErrorState error={error} onRetry={reload} />}
            </div>
        );
    }

    const details = [
        [t('recordedClasses.class.instructor', 'Instructor'), cleanOptional(cls.instructor_name)],
        [t('recordedClasses.filters.level', 'Level'), formatLevel(cls.level)],
        [t('recordedClasses.filters.language', 'Language'), capitalize(cls.language)],
        [t('recordedClasses.class.lessons', 'Lessons'), cls.total_lessons_count],
        [t('recordedClasses.class.length', 'Length'), formatTotalDuration(cls.total_duration_seconds)],
    ];

    return (
        <div className={styles.page}>
            <PaymentNotice payment={payment} cls={cls} enroll={enroll} />
            <div className={styles.classLayout}>
                <div className={styles.classMain}>
                    <div className={styles.heroMedia}>
                        {cls.preview_video_url
                            ? <IntroVideo src={cls.preview_video_url} poster={cls.thumbnail_url} label={t('recordedClasses.class.trailer', 'Class trailer')} />
                            : <ClassThumbnail url={cls.thumbnail_url} alt={cls.title} />}
                    </div>
                    <div className={styles.classIntro}>
                        <RcLink href={ROUTES.catalog} className={styles.backLink}>{t('recordedClasses.catalog.title', 'Recorded classes')}</RcLink>
                        <h1>{cls.title}</h1>
                        <p className={styles.lead}>{cls.short_description}</p>
                        <div className={styles.tags}>
                            {cls.recorded_class_categories?.name && <Badge tone="info">{cls.recorded_class_categories.name}</Badge>}
                            {(cls.tags || []).map((tag) => <Badge key={tag}>{tag}</Badge>)}
                        </div>
                    </div>
                    <section className={styles.section}>
                        <h2>{t('recordedClasses.class.about', 'About this class')}</h2>
                        <p className={styles.description}>{cls.description}</p>
                    </section>
                    <section className={styles.section}>
                        <h2>{t('recordedClasses.class.curriculum', 'Curriculum')}</h2>
                        <p className={styles.cardMeta}>
                            {formatLessonCount(cls.total_lessons_count)} · {formatTotalDuration(cls.total_duration_seconds)}
                        </p>
                        {cls.sections?.length
                            ? <CurriculumList sections={cls.sections} showPreview={cls.enrollment_status !== 'active'} onSelect={openLesson} />
                            : <StateMessage title={t('recordedClasses.class.noLessons', 'No lessons yet')} />}
                    </section>
                </div>

                <aside className={styles.priceBox}>
                    {cls.enrollment_status !== 'active' && <ClassPrice cls={cls} />}
                    <p><AccessInfo cls={cls} /></p>
                    <EnrollAction cls={cls} enroll={enroll} />
                    <dl>
                        {details.filter(([, value]) => value).map(([label, value]) => (
                            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                        ))}
                    </dl>
                </aside>
            </div>

            <ClassDialogs detail={detail} />
        </div>
    );
}
