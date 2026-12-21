'use client';
import React from 'react';
import classNames from 'classnames';
import { useLanguage } from '@/context/LanguageContext';
import { goToLogin } from '@/services/recordedClasses/client';
import { useClassRoutes } from '../hooks/useClassRoutes';
import { CloseIcon } from '../shared/icons';
import { RcButton } from '../shared/ui';
import { getResumeLesson } from '../utils/curriculum';
import sharedStyles from '../styles/shared.module.scss';
import styles from '../styles/student.module.scss';

/** Banner shown after the student returns from the payment page. */
export default function PaymentNotice({ payment, cls, enroll }) {
    const { t } = useLanguage();
    const routes = useClassRoutes();
    const { state, orderId, dismiss } = payment;
    if (!state) return null;

    const content = {
        login: {
            title: t('recordedClasses.payment.login', 'Log in to see your class'),
            text: t('recordedClasses.payment.loginText', 'Your session has ended. Log in and we will check your payment.'),
            action: <RcButton onClick={goToLogin}>{t('recordedClasses.login', 'Log in')}</RcButton>,
        },
        confirming: {
            title: t('recordedClasses.payment.confirming', 'Confirming your payment…'),
            text: t('recordedClasses.payment.confirmingText', 'This can take up to 2 minutes. You can stay on this page.'),
        },
        confirmed: {
            title: t('recordedClasses.payment.confirmed', 'Payment received — start learning'),
            action: getResumeLesson(cls.sections) && (
                <RcButton href={routes.lesson(cls.slug, getResumeLesson(cls.sections).id)}>
                    {t('recordedClasses.enroll.start', 'Start learning')}
                </RcButton>
            ),
        },
        delayed: {
            title: t('recordedClasses.payment.delayed', 'Your payment is being confirmed'),
            text: t(
                'recordedClasses.payment.delayedText',
                'Access will appear in My Classes shortly. Contact support with order ID {{orderId}} if it does not.',
                { orderId: orderId || '—' }
            ),
            action: <RcButton variant="secondary" href={routes.myClasses}>{t('recordedClasses.my.title', 'My classes')}</RcButton>,
        },
        failed: {
            title: t('recordedClasses.payment.failed', 'Payment was not completed'),
            text: orderId ? t('recordedClasses.payment.orderId', 'Order ID: {{orderId}}', { orderId }) : '',
            action: cls.enrollment_status !== 'revoked' && !enroll.unavailableMessage && (
                <RcButton isLoading={Boolean(enroll.enrollingId)} onClick={() => enroll.enroll(cls.id)}>
                    {t('recordedClasses.retry', 'Try again')}
                </RcButton>
            ),
        },
    }[state];

    return (
        <div className={classNames(styles.payment, styles[`payment_${state}`])} role="status">
            {state === 'confirming' && <span className={sharedStyles.spinner} aria-hidden="true" />}
            <div>
                <strong>{content.title}</strong>
                {content.text && <p>{content.text}</p>}
            </div>
            {content.action}
            {['confirmed', 'delayed', 'failed'].includes(state) && (
                <button type="button" className={sharedStyles.iconButton} onClick={dismiss} aria-label={t('common.close', 'Close')}>
                    <CloseIcon />
                </button>
            )}
        </div>
    );
}
