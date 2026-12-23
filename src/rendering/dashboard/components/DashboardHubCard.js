'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useLogoLuminance } from '@/lib/useLogoLuminance';
import styles from '../dashboard.module.scss';

const ArrowRightIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="5" y1="12" x2="19" y2="12" />
        <polyline points="12 5 19 12 12 19" />
    </svg>
);

const ChevronRightIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="9 18 15 12 9 6" />
    </svg>
);

const ExternalLinkIcon = () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        <polyline points="15 3 21 3 21 9" />
        <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
);

/**
 * Compact horizontal banner card used on the dashboard
 * for partner brokers as well as Education and Community shortcuts.
 */
export default function DashboardHubCard({
    href,
    badge,
    title,
    subtitle,
    description,
    ctaLabel,
    icon,
    broker = null,
    externalUrl = '',
    externalLabel = '',
    variantClass = '',
}) {
    const router = useRouter();
    const [failedLogo, setFailedLogo] = useState(null);
    const needsLightBg = useLogoLuminance(broker);
    const logoUrl = broker?.logo || '';
    const showLogo = Boolean(logoUrl && failedLogo !== logoUrl);
    const isBrokerCard = Boolean(broker);

    const cardContent = (
        <>
            {!isBrokerCard && (
                <svg
                    className={styles.hubOrbitalDecor}
                    data-decor="true"
                    viewBox="0 0 120 120"
                    fill="none"
                    aria-hidden="true"
                >
                    <circle cx="72" cy="48" r="34" stroke="rgba(129, 217, 255, 0.22)" strokeWidth="1" strokeDasharray="4 6" />
                    <circle cx="72" cy="48" r="50" stroke="rgba(53, 94, 177, 0.22)" strokeWidth="0.9" />
                    <circle className={styles.orbitDotA} cx="42" cy="34" r="2" fill="#81d9ff" />
                    <circle className={styles.orbitDotB} cx="96" cy="24" r="1.6" fill="#5eead4" />
                    <circle className={styles.orbitDotC} cx="88" cy="78" r="1.8" fill="#60a5fa" />
                </svg>
            )}
            <div className={styles.bannerTopRow}>
                <div className={styles.bannerIdentity}>
                    {isBrokerCard ? (
                        <div
                            className={`${styles.bannerLogoBadge} ${
                                showLogo && needsLightBg ? styles.bannerLogoLight : ''
                            }`}
                        >
                            {showLogo ? (
                                <img
                                    src={logoUrl}
                                    alt={title || ''}
                                    onError={() => setFailedLogo(logoUrl)}
                                />
                            ) : (
                                <span className={styles.bannerLogoInitial}>
                                    {Array.from(title || 'B')[0]}
                                </span>
                            )}
                        </div>
                    ) : (
                        <div className={styles.bannerIconBadge}>{icon}</div>
                    )}

                    <div className={styles.bannerTitleGroup}>
                        <h3 className={styles.bannerCardTitle}>{title}</h3>
                        {subtitle && <span className={styles.bannerSubtitle}>{subtitle}</span>}
                    </div>
                </div>

                {badge && <span className={styles.bannerTag}>{badge}</span>}
            </div>

            {description && <p className={styles.bannerDescription}>{description}</p>}

            <div className={styles.bannerFooter}>
                {isBrokerCard ? (
                    <div className={styles.brokerButtonsRow}>
                        {externalUrl && (
                            <a
                                href={externalUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.brokerVisitBtn}
                                onClick={(e) => e.stopPropagation()}
                            >
                                <ExternalLinkIcon />
                                <span>{externalLabel}</span>
                            </a>
                        )}
                        <Link
                            href={href}
                            className={styles.brokerDetailsBtn}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <span>{ctaLabel}</span>
                            <ChevronRightIcon />
                        </Link>
                    </div>
                ) : (
                    <>
                        <span className={styles.bannerCtaText}>{ctaLabel}</span>
                        <div className={styles.bannerCtaRight}>
                            <span className={styles.bannerCtaArrow}>
                                <ArrowRightIcon />
                            </span>
                        </div>
                    </>
                )}
            </div>
        </>
    );

    if (isBrokerCard) {
        return (
            <div
                role="link"
                tabIndex={0}
                className={`${styles.hubCard} ${variantClass}`}
                data-component="dashboard-banner-card"
                onClick={() => router.push(href)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        router.push(href);
                    }
                }}
            >
                {cardContent}
            </div>
        );
    }

    return (
        <Link href={href} className={`${styles.hubCard} ${variantClass}`} data-component="dashboard-banner-card">
            {cardContent}
        </Link>
    );
}
