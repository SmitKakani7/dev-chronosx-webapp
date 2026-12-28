'use client';
import React, { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { ROUTES } from '../constants';
import { VideoIcon } from '../shared/icons';
import { Badge, RcLink, Skeleton } from '../shared/ui';
import { formatLessonCount, formatLevel, formatPrice, formatTotalDuration, getFinalPrice } from '../utils/format';
import { cleanOptional } from '../utils/displayText';
import styles from '../styles/student.module.scss';

export function ClassThumbnail({ url, alt }) {
    const [failedUrl, setFailedUrl] = useState(null);
    if (!url || failedUrl === url) {
        return <span className={styles.thumbFallback}><VideoIcon size={36} /></span>;
    }
    return <img src={url} alt={alt} loading="lazy" onError={() => setFailedUrl(url)} />;
}

export function ClassPrice({ cls }) {
    const { t } = useLanguage();
    if (cls.is_free) return <span className={styles.price}>{t('recordedClasses.free', 'Free')}</span>;
    const hasDiscount = cls.discount_price !== null && cls.discount_price !== undefined;
    return (
        <span className={styles.price}>
            {formatPrice(getFinalPrice(cls))}
            {hasDiscount && (
                <>
                    {' '}
                    <s aria-label={t('recordedClasses.priceBefore', 'Price before discount: {{price}}', { price: formatPrice(cls.price) })}>
                        {formatPrice(cls.price)}
                    </s>
                </>
            )}
        </span>
    );
}

export default function ClassCard({ cls }) {
    const { t } = useLanguage();
    return (
        <article className={styles.card}>
            <RcLink href={ROUTES.classPage(cls.slug)} className={styles.cardLink}>
                <span className={styles.thumb}>
                    <ClassThumbnail url={cls.thumbnail_url} alt="" />
                    {cls.is_free && <span className={styles.thumbBadge}><Badge tone="success">{t('recordedClasses.free', 'Free')}</Badge></span>}
                </span>
                <span className={styles.cardBody}>
                    <span className={styles.cardMeta}>
                        {[cls.recorded_class_categories?.name, formatLevel(cls.level)].filter(Boolean).join(' · ')}
                    </span>
                    <h3>{cls.title}</h3>
                    <span className={styles.cardText}>{cls.short_description}</span>
                    {cleanOptional(cls.instructor_name) && <span className={styles.cardMeta}>{t('recordedClasses.byInstructor', 'By {{name}}', { name: cls.instructor_name })}</span>}
                    <span className={styles.cardFooter}>
                        <ClassPrice cls={cls} />
                        <span className={styles.cardMeta}>
                            {formatLessonCount(cls.total_lessons_count)} · {formatTotalDuration(cls.total_duration_seconds)}
                        </span>
                    </span>
                </span>
            </RcLink>
        </article>
    );
}

export function ClassCardSkeleton() {
    return (
        <div className={styles.card}>
            <Skeleton className={styles.thumb} height="auto" radius={0} />
            <div className={styles.cardBody}>
                <Skeleton width="45%" height={12} />
                <Skeleton width="85%" height={20} />
                <Skeleton height={12} />
                <Skeleton width="60%" height={12} />
                <Skeleton width="35%" height={22} />
            </div>
        </div>
    );
}
