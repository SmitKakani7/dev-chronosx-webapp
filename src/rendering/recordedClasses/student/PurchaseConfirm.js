'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import Modal from '../shared/Modal';
import { RcButton } from '../shared/ui';
import { formatAccess, formatLessonCount, formatLevel, formatPrice, formatTotalDuration, getFinalPrice } from '../utils/format';
import { cleanOptional } from '../utils/displayText';
import { ClassPrice, ClassThumbnail } from './ClassCard';
import styles from '../styles/student.module.scss';

/** Final check before paying or enrolling: the class, what it costs and what is included. */
export default function PurchaseConfirm({ cls, enroll, label, onClose }) {
    const { t } = useLanguage();
    const isBusy = Boolean(enroll.enrollingId);
    const hasDiscount = !cls.is_free && cls.discount_price !== null && cls.discount_price !== undefined;

    const rows = [
        [t('recordedClasses.confirm.price', 'Price'), <ClassPrice key="price" cls={cls} />],
        hasDiscount && [t('recordedClasses.confirm.saving', 'You save'), formatPrice(Number(cls.price) - Number(cls.discount_price))],
        [t('recordedClasses.confirm.access', 'Access'), formatAccess(cls.access_duration_days)],
        cls.total_lessons_count > 0 && [t('recordedClasses.class.lessons', 'Lessons'), formatLessonCount(cls.total_lessons_count)],
        cls.total_duration_seconds > 0 && [t('recordedClasses.class.length', 'Length'), formatTotalDuration(cls.total_duration_seconds)],
        cls.level && [t('recordedClasses.filters.level', 'Level'), formatLevel(cls.level)],
        cleanOptional(cls.instructor_name) && [t('recordedClasses.class.instructor', 'Instructor'), cls.instructor_name],
    ].filter(Boolean);

    return (
        <Modal
            title={cls.is_free ? t('recordedClasses.confirm.enrollTitle', 'Confirm enrollment') : t('recordedClasses.confirm.title', 'Confirm your purchase')}
            onClose={onClose}
            isLocked={isBusy}
            footer={(
                <>
                    <RcButton variant="secondary" onClick={onClose} disabled={isBusy}>{t('common.cancel', 'Cancel')}</RcButton>
                    <RcButton isLoading={isBusy} onClick={() => enroll.enroll(cls.id)}>{label}</RcButton>
                </>
            )}
        >
            <div className={styles.purchaseConfirm}>
                <div className={styles.purchaseHead}>
                    <span className={styles.purchaseThumb}><ClassThumbnail url={cls.thumbnail_url} alt="" /></span>
                    <div>
                        <h3>{cls.title}</h3>
                        {cls.short_description && <p className={styles.cardMeta}>{cls.short_description}</p>}
                    </div>
                </div>
                <dl className={styles.purchaseRows}>
                    {rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}
                </dl>
                {!cls.is_free && (
                    <div className={styles.purchaseTotal}>
                        <span>{t('recordedClasses.confirm.total', 'Total')}</span>
                        <strong>{formatPrice(getFinalPrice(cls))}</strong>
                    </div>
                )}
                {!cls.is_free && (
                    <p className={styles.cardMeta}>{t('recordedClasses.confirm.note', 'You will be taken to a secure payment page to finish.')}</p>
                )}
            </div>
        </Modal>
    );
}
