'use client';
import React, { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { ACADEMY_CHANNEL_SLUG, useCommunityGateContext } from '@/context/CommunityGateContext';
import { getDashboardReturnPath, goToLogin, hasSession } from '@/services/recordedClasses/client';
import { useBuyIntent } from '../hooks/useBuyIntent';
import { useClassRoutes } from '../hooks/useClassRoutes';
import Modal from '../shared/Modal';
import { RcButton } from '../shared/ui';
import { formatAccess, formatPrice, getFinalPrice } from '../utils/format';
import { getResumeLesson, hasStarted } from '../utils/curriculum';
import { ClassPrice } from './ClassCard';
import PurchaseConfirm from './PurchaseConfirm';
import styles from '../styles/student.module.scss';

/** The one main action of a class, chosen by enrollment status and price. */
export function EnrollAction({ cls, enroll, shouldConfirm = true }) {
    const { t } = useLanguage();
    const routes = useClassRoutes();
    const { requireCommunityAccess, checkingAccess } = useCommunityGateContext();
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const status = cls.enrollment_status;
    const canBuy = status !== 'active' && status !== 'revoked' && !(enroll.unavailableMessage && !cls.is_free);
    // Back from login after pressing Buy: gate by Lunar Wolf Academy before showing the purchase popup.
    useBuyIntent(shouldConfirm && canBuy, () => {
        void requireCommunityAccess(() => setIsConfirmOpen(true), {
            requiredSlug: ACADEMY_CHANNEL_SLUG,
            featureName: 'Lunar Wolf Academy',
        });
    });

    if (status === 'revoked') {
        return (
            <p className={styles.notice}>
                {t('recordedClasses.enroll.revoked', 'Access removed — contact support')}
            </p>
        );
    }

    if (status === 'active') {
        const lesson = getResumeLesson(cls.sections);
        if (!lesson) return <p className={styles.notice}>{t('recordedClasses.enroll.noLessons', 'Lessons will appear here soon.')}</p>;
        return (
            <RcButton size="large" href={routes.lesson(cls.slug, lesson.id)}>
                {hasStarted(cls.sections)
                    ? t('recordedClasses.enroll.continue', 'Continue learning')
                    : t('recordedClasses.enroll.start', 'Start learning')}
            </RcButton>
        );
    }

    if (enroll.unavailableMessage && !cls.is_free) return <p className={styles.notice}>{enroll.unavailableMessage}</p>;

    const price = formatPrice(getFinalPrice(cls));
    const isExpired = status === 'expired';
    const label = cls.is_free
        ? (isExpired ? t('recordedClasses.enroll.again', 'Enroll again') : t('recordedClasses.enroll.free', 'Enroll free'))
        : (isExpired
            ? t('recordedClasses.enroll.renew', 'Renew access ({{price}})', { price })
            : t('recordedClasses.enroll.buy', 'Buy now ({{price}})', { price }));

    // Logged-out visitors go to login first; logged-in users must join Lunar Wolf Academy before enrolling/buying.
    const onClick = async () => {
        if (!hasSession()) {
            goToLogin(getDashboardReturnPath());
            return;
        }
        const proceed = () => {
            if (shouldConfirm) setIsConfirmOpen(true);
            else enroll.enroll(cls.id);
        };
        await requireCommunityAccess(proceed, {
            requiredSlug: ACADEMY_CHANNEL_SLUG,
            featureName: 'Lunar Wolf Academy',
        });
    };

    return (
        <>
            <RcButton size="large" isLoading={Boolean(enroll.enrollingId) || checkingAccess} onClick={onClick}>{label}</RcButton>
            {isConfirmOpen && (
                <PurchaseConfirm cls={cls} enroll={enroll} label={label} onClose={() => setIsConfirmOpen(false)} />
            )}
        </>
    );
}

/** Opened by a click on a locked lesson. */
export function EnrollPrompt({ cls, enroll, onClose }) {
    const { t } = useLanguage();
    return (
        <Modal title={t('recordedClasses.enroll.lockedTitle', 'This lesson is locked')} onClose={onClose}>
            <div className={styles.enrollPrompt}>
                <p>{t('recordedClasses.enroll.lockedText', 'Get access to “{{title}}” to watch every lesson.', { title: cls.title })}</p>
                <ClassPrice cls={cls} />
                <p className={styles.cardMeta}>{formatAccess(cls.access_duration_days)}</p>
                {/* This dialog already shows the price, so skip the second confirmation. */}
                <EnrollAction cls={cls} enroll={enroll} shouldConfirm={false} />
            </div>
        </Modal>
    );
}
