'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSpotlight } from '@/rendering/education/views/Overview/useSpotlight';
import {
    STRATEGY_FALLBACK_IMAGE,
    getActiveSortedPlans,
} from '@/utils/marketplaceHelpers';
import styles from '../styles/eaMarketplace.module.scss';

/**
 * Clean, uniform EA Marketplace card:
 * Cover media + Category/Execution badges -> Title & short description -> Request Now / View.
 * Plans are selected inside the Request Modal or on the Strategy Detail page.
 */
export default function StrategyCard({ strategy, onRequest }) {
    const [imgError, setImgError] = useState(false);
    const cardRef = useSpotlight();

    const plans = useMemo(() => getActiveSortedPlans(strategy), [strategy]);
    const firstAvailablePlan = plans.find((p) => !p.is_requested) || null;
    const isRequested = Boolean(strategy?.is_requested) || plans.some((p) => p.is_requested);
    const detailHref = `/ea-marketplace/${encodeURIComponent(strategy.slug || strategy.id)}`;
    const imageSrc = !imgError && strategy.image_url ? strategy.image_url : STRATEGY_FALLBACK_IMAGE;

    return (
        <article ref={cardRef} className={styles.strategyCard}>
            <Link href={detailHref} className={styles.cardMediaLink} aria-label={strategy.strategy_name}>
                <img
                    src={imageSrc}
                    alt={strategy.strategy_name || 'EA Strategy'}
                    loading="lazy"
                    onError={() => setImgError(true)}
                />

                <div className={styles.cardBadgesBottom}>
                    {strategy.category?.name ? (
                        <span className={styles.categoryPill}>{strategy.category.name}</span>
                    ) : <span />}

                    {strategy.execution_type ? (
                        <span className={styles.executionPill}>
                            <span className={styles.executionDot} aria-hidden="true" />
                            {strategy.execution_type}
                        </span>
                    ) : null}
                </div>
            </Link>

            <div className={styles.cardBody}>
                <div className={styles.cardTitleGroup}>
                    <Link href={detailHref} className={styles.cardTitleLink}>
                        <h3 title={strategy.strategy_name}>{strategy.strategy_name}</h3>
                    </Link>
                    <p className={styles.cardSubtitle}>
                        {strategy.short_description || 'Automated trading strategy engineered for structured execution.'}
                    </p>
                </div>

                <div className={styles.cardFooterActions}>
                    <Link href={detailHref} className={styles.detailsLinkBtn}>
                        View Details
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </Link>

                    <button
                        type="button"
                        className={`${styles.requestBtn} ${isRequested ? styles.requestBtnDone : ''}`}
                        disabled={isRequested}
                        onClick={() => onRequest?.(strategy, firstAvailablePlan || plans[0] || null)}
                    >
                        {isRequested ? (
                            <>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                                Requested
                            </>
                        ) : (
                            <>
                                Request Now
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <line x1="7" y1="17" x2="17" y2="7" />
                                    <polyline points="7 7 17 7 17 17" />
                                </svg>
                            </>
                        )}
                    </button>
                </div>
            </div>
        </article>
    );
}
