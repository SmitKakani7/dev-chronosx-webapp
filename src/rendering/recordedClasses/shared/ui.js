'use client';
import React from 'react';
import Link from 'next/link';
import classNames from 'classnames';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { useLanguage } from '@/context/LanguageContext';
import { AlertIcon } from './icons';
import styles from '../styles/shared.module.scss';

/** Button, or a localized link when `href` is given. */
export function RcButton({ variant = 'primary', size, href, isLoading = false, disabled, className, children, ...props }) {
    const { language } = useLanguage();
    const classes = classNames(styles.button, styles[variant], size && styles[size], className);
    if (href) {
        return <Link href={getLocalizedHref(href, language)} className={classes} {...props}>{children}</Link>;
    }
    return (
        <button type="button" className={classes} disabled={disabled || isLoading} aria-busy={isLoading || undefined} {...props}>
            {isLoading && <span className={styles.spinner} aria-hidden="true" />}
            {children}
        </button>
    );
}

export function RcLink({ href, ...props }) {
    const { language } = useLanguage();
    return <Link href={getLocalizedHref(href, language)} {...props} />;
}

export function Badge({ tone = 'neutral', children }) {
    return <span className={classNames(styles.badge, styles[`tone_${tone}`])}>{children}</span>;
}

const STATUS_TONES = {
    published: 'success', active: 'success', draft: 'neutral', archived: 'warning', expired: 'warning', revoked: 'danger',
};
export const getStatusTone = (status) => STATUS_TONES[status] || 'neutral';

export function ProgressBar({ value, label, isThin = false }) {
    const percent = Math.min(100, Math.max(0, Number(value) || 0));
    return (
        <div
            className={classNames(styles.progress, isThin && styles.progressThin)}
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(percent)}
        >
            <span style={{ width: `${percent}%` }} />
        </div>
    );
}

export function Skeleton({ width = '100%', height = 14, radius = 6, className }) {
    return <span className={classNames(styles.skeleton, className)} style={{ width, height, borderRadius: radius }} aria-hidden="true" />;
}

/** Wraps skeletons so screen readers hear one "Loading" message. */
export function LoadingRegion({ className, children }) {
    const { t } = useLanguage();
    return (
        <div className={className} role="status" aria-busy="true">
            <span className={styles.srOnly}>{t('recordedClasses.loading', 'Loading…')}</span>
            {children}
        </div>
    );
}

export function TableSkeleton({ rows = 6 }) {
    return (
        <LoadingRegion className={styles.tableSkeleton}>
            {Array.from({ length: rows }, (_, index) => <Skeleton key={index} height={44} radius={10} />)}
        </LoadingRegion>
    );
}

/** Empty, error and not-found message with optional actions. */
export function StateMessage({ tone = 'neutral', icon, title, text, children }) {
    return (
        <div className={classNames(styles.state, tone === 'danger' && styles.stateDanger)} role={tone === 'danger' ? 'alert' : undefined}>
            <span className={styles.stateIcon}>{icon || <AlertIcon size={24} />}</span>
            <h3>{title}</h3>
            {text && <p>{text}</p>}
            {children && <div className={styles.stateActions}>{children}</div>}
        </div>
    );
}

export function ErrorState({ error, onRetry }) {
    const { t } = useLanguage();
    return (
        <StateMessage tone="danger" title={t('recordedClasses.errors.title', 'This could not be loaded')} text={error?.message}>
            {onRetry && <RcButton variant="secondary" onClick={() => onRetry()}>{t('recordedClasses.retry', 'Try again')}</RcButton>}
        </StateMessage>
    );
}

export function Pagination({ meta, onPage }) {
    const { t } = useLanguage();
    if (!meta || meta.pages <= 1) return null;
    return (
        <nav className={styles.pagination} aria-label={t('recordedClasses.pages', 'Pages')}>
            <RcButton variant="secondary" size="small" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
                {t('common.previous', 'Previous')}
            </RcButton>
            <span>{t('recordedClasses.pageOf', 'Page {{page}} of {{pages}}', { page: meta.page, pages: meta.pages })}</span>
            <RcButton variant="secondary" size="small" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
                {t('common.next', 'Next')}
            </RcButton>
        </nav>
    );
}

export function PageHeader({ title, subtitle, back, children }) {
    return (
        <header className={styles.pageHeader}>
            <div>
                {back}
                <h1>{title}</h1>
                {subtitle && <p>{subtitle}</p>}
            </div>
            {children && <div className={styles.pageActions}>{children}</div>}
        </header>
    );
}
