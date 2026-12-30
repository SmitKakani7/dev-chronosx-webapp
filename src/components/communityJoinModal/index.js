'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { filterRequiredChannels, hasUnverifiedChannels } from '@/services/communitiesService';
import Loader from '@/components/loader';
import styles from './communityJoinModal.module.scss';

function TelegramIcon({ size = 20 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
                d="M22.26 2.27a1.6 1.6 0 0 0-1.63-.22L2.1 9.55a1.6 1.6 0 0 0 .1 3.01l4.08 1.35 1.56 4.9a1 1 0 0 0 1.7.4l2.46-2.46 4.35 3.25a1.6 1.6 0 0 0 2.49-1.02l2.9-15.2a1.6 1.6 0 0 0-.58-1.51ZM10.2 15.2l-.9 2.66-.97-3.02 8.44-7.3-6.57 7.66Z"
                fill="currentColor"
            />
        </svg>
    );
}

function CloseIcon() {
    return (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6L6 18M6 6l12 12" />
        </svg>
    );
}

function CheckIcon({ size = 11 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
        </svg>
    );
}

function ExternalLinkIcon({ size = 14 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
    );
}

function RefreshIcon({ spinning = false }) {
    return (
        <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={spinning ? styles.spinIcon : undefined}
            aria-hidden="true"
        >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <polyline points="21 3 21 9 15 9" />
        </svg>
    );
}

function AlertIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    );
}

function StatusBadge({ joined, isNotConfigured, t }) {
    const isJoined = joined === true;
    const isUnverified = joined === null;
    return (
        <span
            className={`${styles.statusBadge} ${
                isJoined
                    ? styles.badgeJoined
                    : isNotConfigured || isUnverified
                        ? styles.badgePending
                        : styles.badgeNotJoined
            }`}
        >
            {isJoined ? (
                <>
                    <CheckIcon />
                    {t('communityGate.joined', 'Joined')}
                </>
            ) : isNotConfigured ? (
                t('communityGate.configuring', 'Configuring')
            ) : isUnverified ? (
                t('communityGate.unverified', 'Unverified')
            ) : (
                t('communityGate.notJoined', 'Not Joined')
            )}
        </span>
    );
}

export default function CommunityJoinModal({
    isOpen,
    onClose,
    status,
    loading = false,
    verifying = false,
    error = null,
    requiredSlug,
    featureName,
    onVerify,
    onExternalAction,
}) {
    const { t } = useLanguage();
    const [mounted, setMounted] = useState(false);
    const [isLightMode, setIsLightMode] = useState(false);

    let themeFromCtx = 'dark';
    try {
        const themeCtx = useTheme();
        themeFromCtx = themeCtx?.theme || 'dark';
    } catch { /* ignore */ }

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const checkTheme = () => {
            if (typeof document === 'undefined') return;
            const root = document.documentElement;
            setIsLightMode(
                root.classList.contains('light') ||
                root.getAttribute('data-theme') === 'light' ||
                themeFromCtx === 'light'
            );
        };
        checkTheme();
        const observer = new MutationObserver(checkTheme);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'data-theme'],
        });
        return () => observer.disconnect();
    }, [themeFromCtx]);

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && onClose) onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    useEffect(() => {
        if (!isOpen) return;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [isOpen]);

    if (!mounted || !isOpen) return null;

    const visibleChannels = filterRequiredChannels(status, requiredSlug);
    const singleChannel = visibleChannels.length === 1 ? visibleChannels[0] : null;
    const singleJoined = singleChannel?.joined === true;
    const singleUnverified = singleChannel?.joined === null;
    const singleNotConfigured = singleChannel?.member_status === 'channel_id_not_configured';

    const hasUnverified = hasUnverifiedChannels(status, requiredSlug);
    const hasNotConfigured = visibleChannels.some(
        (c) => c?.member_status === 'channel_id_not_configured'
    );
    const hasChannelError = visibleChannels.some(
        (c) => c?.member_status === 'error' || c?.member_status === 'unavailable'
    );

    const featureLabel = featureName || t('communityGate.defaultFeature', 'this feature');

    const openExternal = (url) => {
        if (!url || typeof window === 'undefined') return;
        if (typeof onExternalAction === 'function') {
            onExternalAction();
        }
        window.open(url, '_blank', 'noopener,noreferrer');
    };

    const handleRetry = () => {
        if (verifying || !onVerify) return;
        onVerify(true);
    };

    const title = !status && loading
        ? t('communityGate.checkingTitle', 'Checking Community Access')
        : hasUnverified && !hasNotConfigured
            ? t('communityGate.retryTitle', 'Verification Needed')
            : singleChannel
                ? t('communityGate.joinSingleTitle', 'Join Our Telegram Channel')
                : t('communityGate.joinTitle', 'Join Telegram Community');

    const subtitle = hasUnverified && !hasNotConfigured
        ? t(
            'communityGate.retrySubtitle',
            `We could not confirm your Telegram membership for ${featureLabel}. Please retry verification.`
        )
        : singleChannel
            ? t(
                'communityGate.joinSingleSubtitle',
                `Join ${singleChannel.channel_name} to unlock ${featureLabel}.`
            )
            : t(
                'communityGate.joinSubtitle',
                `Join the required channels to unlock ${featureLabel}.`
            );

    const modalContent = (
        <div
            className={`${styles.overlay} ${isLightMode ? styles.light : ''}`}
            onClick={onClose}
            data-lenis-prevent="true"
        >
            <div
                className={`${styles.modal} ${isLightMode ? styles.light : ''}`}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="community-gate-title"
            >
                <button
                    type="button"
                    className={styles.closeBtn}
                    onClick={onClose}
                    aria-label={t('communityGate.close', 'Close')}
                >
                    <CloseIcon />
                </button>

                <div className={styles.heroHeader}>
                    <div className={styles.logoHalo}>
                        <div className={styles.logoWrap}>
                            <TelegramIcon size={26} />
                        </div>
                    </div>
                    <h3 id="community-gate-title" className={styles.title}>{title}</h3>
                    <p className={styles.subtitle}>{subtitle}</p>
                </div>

                {loading && !status ? (
                    <div className={styles.loadingState}>
                        <Loader size="md" />
                        <p>{t('communityGate.loading', 'Checking your Telegram community status…')}</p>
                    </div>
                ) : error && !status ? (
                    <div className={styles.errorState}>
                        <div className={styles.errorBanner}>
                            <AlertIcon />
                            <span>{error}</span>
                        </div>
                        <button
                            type="button"
                            className={styles.primaryBtn}
                            onClick={handleRetry}
                            disabled={verifying}
                        >
                            <RefreshIcon spinning={verifying} />
                            <span>
                                {verifying
                                    ? t('communityGate.retrying', 'Retrying…')
                                    : t('communityGate.retry', 'Retry Verification')}
                            </span>
                        </button>
                    </div>
                ) : (
                    <div className={styles.stepBody}>
                        {singleChannel ? (
                            <div
                                className={`${styles.channelHeroCard} ${
                                    singleJoined ? styles.channelJoined : ''
                                }`}
                            >
                                <div className={styles.channelAvatar}>
                                    <TelegramIcon size={20} />
                                </div>
                                <div className={styles.channelHeroInfo}>
                                    <div className={styles.channelHeroTop}>
                                        <span className={styles.channelName}>
                                            {singleChannel.channel_name}
                                        </span>
                                        <StatusBadge
                                            joined={singleChannel.joined}
                                            isNotConfigured={singleNotConfigured}
                                            t={t}
                                        />
                                    </div>
                                    <span className={styles.channelMeta}>
                                        {t(
                                            'communityGate.channelMeta',
                                            'Official Telegram Channel • Required for access'
                                        )}
                                    </span>
                                </div>
                            </div>
                        ) : visibleChannels.length > 0 ? (
                            <div className={styles.channelList}>
                                {visibleChannels.map((ch) => {
                                    const joined = ch?.joined === true;
                                    const isUnverified = ch?.joined === null;
                                    const isNotConfigured =
                                        ch?.member_status === 'channel_id_not_configured';
                                    return (
                                        <div
                                            key={ch.slug || ch.channel_name}
                                            className={`${styles.channelRow} ${
                                                joined ? styles.channelJoined : ''
                                            }`}
                                        >
                                            <div className={styles.channelInfo}>
                                                <span className={styles.channelName}>
                                                    {ch.channel_name}
                                                </span>
                                                <StatusBadge
                                                    joined={ch?.joined}
                                                    isNotConfigured={isNotConfigured}
                                                    t={t}
                                                />
                                            </div>
                                            {ch?.joined === false && ch.invite_url && !isNotConfigured && (
                                                <button
                                                    type="button"
                                                    className={styles.joinBtn}
                                                    onClick={() => openExternal(ch.invite_url)}
                                                >
                                                    <span>{t('communityGate.joinBtn', 'Join')}</span>
                                                    <ExternalLinkIcon size={13} />
                                                </button>
                                            )}
                                            {isUnverified && !isNotConfigured && (
                                                <button
                                                    type="button"
                                                    className={styles.joinBtn}
                                                    onClick={handleRetry}
                                                    disabled={verifying}
                                                >
                                                    <RefreshIcon spinning={verifying} />
                                                    <span>{t('communityGate.retryBtn', 'Retry')}</span>
                                                </button>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className={styles.infoBanner}>
                                <AlertIcon />
                                <span>
                                    {t(
                                        'communityGate.channelUnavailable',
                                        'Required channel details are currently unavailable. Please retry.'
                                    )}
                                </span>
                            </div>
                        )}

                        {hasNotConfigured && (
                            <div className={styles.infoBanner}>
                                <AlertIcon />
                                <span>
                                    {t(
                                        'communityGate.notConfiguredMsg',
                                        'Channel verification is being configured by admin.'
                                    )}
                                </span>
                            </div>
                        )}

                        {(hasChannelError || hasUnverified) && !hasNotConfigured && (
                            <div className={styles.warningBanner}>
                                <AlertIcon />
                                <span>
                                    {t(
                                        'communityGate.channelErrorMsg',
                                        'Could not verify with Telegram right now. Please retry in a moment.'
                                    )}
                                </span>
                            </div>
                        )}

                        {error && (
                            <div className={styles.errorBanner}>
                                <AlertIcon />
                                <span>{error}</span>
                            </div>
                        )}

                        {hasUnverified && !hasNotConfigured && (
                            <div className={styles.actions}>
                                <button
                                    type="button"
                                    className={styles.primaryBtn}
                                    onClick={handleRetry}
                                    disabled={verifying}
                                >
                                    <RefreshIcon spinning={verifying} />
                                    <span>
                                        {verifying
                                            ? t('communityGate.retrying', 'Retrying…')
                                            : t('communityGate.retry', 'Retry Verification')}
                                    </span>
                                </button>
                            </div>
                        )}

                        {singleChannel &&
                            !singleJoined &&
                            !singleUnverified &&
                            singleChannel.invite_url &&
                            !singleNotConfigured && (
                                <div className={styles.actions}>
                                    <button
                                        type="button"
                                        className={styles.primaryBtn}
                                        onClick={() => openExternal(singleChannel.invite_url)}
                                    >
                                        <TelegramIcon size={18} />
                                        <span>
                                            {t(
                                                'communityGate.joinChannelCta',
                                                `Join ${singleChannel.channel_name}`
                                            )}
                                        </span>
                                        <ExternalLinkIcon />
                                    </button>
                                </div>
                            )}

                        {!hasNotConfigured && !hasUnverified && visibleChannels.length > 0 && (
                            <div className={styles.pollingRow}>
                                {verifying && <span className={styles.pollingDot} />}
                                <span>
                                    {verifying
                                        ? t('communityGate.verifying', 'Verifying…')
                                        : t(
                                            'communityGate.returnToVerifyJoin',
                                            'After joining in Telegram, return to this tab to verify.'
                                        )}
                                </span>
                            </div>
                        )}

                        {!status?.is_telegram_linked && status?.connect_deep_link && (
                            <button
                                type="button"
                                className={styles.verifyLinkBtn}
                                onClick={() => openExternal(status.connect_deep_link)}
                            >
                                {t(
                                    'communityGate.linkBotFallback',
                                    'Telegram not linked? Connect bot to verify membership'
                                )}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );

    return createPortal(modalContent, document.body);
}
