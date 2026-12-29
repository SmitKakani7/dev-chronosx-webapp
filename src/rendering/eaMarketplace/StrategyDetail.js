'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useSpotlight } from '@/rendering/education/views/Overview/useSpotlight';
import MarketplaceStreaks from './components/MarketplaceStreaks';
import TutorialVideoSelector from './components/TutorialVideoSelector';
import RequestModal from './components/RequestModal';
import {
    getMarketplaceErrorCode,
    getMarketplaceErrorMessage,
    getMarketplaceStrategyBySlug,
} from '@/services/marketplaceService';
import {
    STRATEGY_FALLBACK_IMAGE,
    formatMarketplacePrice,
    getActiveSortedPlans,
    getPlanDiscount,
    getPlanFinalPrice,
    getPlanMrp,
    isMarketplaceUserLoggedIn,
    isSafeHttpUrl,
    sanitizeStrategyHtml,
} from '@/utils/marketplaceHelpers';
import listStyles from './styles/eaMarketplace.module.scss';
import styles from './styles/strategyDetail.module.scss';

function DetailPlanCard({ plan }) {
    const cardRef = useSpotlight();
    const mrp = getPlanMrp(plan);
    const discount = getPlanDiscount(plan);
    const finalPrice = getPlanFinalPrice(plan);
    const hasDiscount = discount > 0;

    return (
        <div ref={cardRef} className={styles.detailPlanCard}>
            <div className={styles.detailPlanTop}>
                <h3>{plan.plan_name}</h3>
                {hasDiscount && (
                    <span className={styles.planDiscountBadge}>-{discount}%</span>
                )}
            </div>

            <div className={styles.detailPlanMeta}>
                <span>
                    M.R.P.:{' '}
                    <em className={hasDiscount ? listStyles.mrpStrike : styles.mrpPlain}>
                        {formatMarketplacePrice(mrp)}
                    </em>
                </span>
            </div>

            <div className={styles.detailPlanBottom}>
                <div className={styles.detailPlanFinal}>
                    {formatMarketplacePrice(finalPrice, { forceDecimals: true })}
                </div>

                {(plan.bot_provider_company || plan.bot_name) && (
                    <div className={styles.detailPlanBotInfo}>
                        {[plan.bot_provider_company, plan.bot_name].filter(Boolean).join(' • ')}
                    </div>
                )}
            </div>
        </div>
    );
}

/**
 * Wide, open editorial Strategy Detail page (no heavy boxes, no empty side voids).
 * Flow: Back -> Title & Badges -> Cover Image -> Description -> Tutorial -> Plans.
 */
export default function StrategyDetail({ slug }) {
    const router = useRouter();

    const [strategy, setStrategy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [notFound, setNotFound] = useState(false);
    const [error, setError] = useState('');
    const [imgError, setImgError] = useState(false);
    const [safeDescription, setSafeDescription] = useState('');
    const [modalOpen, setModalOpen] = useState(false);

    const fetchDetail = useCallback(async () => {
        if (!slug) {
            setNotFound(true);
            setLoading(false);
            return;
        }
        setLoading(true);
        setNotFound(false);
        setError('');
        setImgError(false);

        try {
            const data = await getMarketplaceStrategyBySlug(slug);
            if (!data) {
                setNotFound(true);
                setStrategy(null);
                return;
            }
            setStrategy(data);
        } catch (err) {
            const code = getMarketplaceErrorCode(err);
            if (err?.status === 404 || code === 'STRATEGY_NOT_FOUND') {
                setNotFound(true);
                setStrategy(null);
                return;
            }
            setError(getMarketplaceErrorMessage(err, 'Failed to load strategy details.'));
        } finally {
            setLoading(false);
        }
    }, [slug]);

    useEffect(() => {
        fetchDetail();
    }, [fetchDetail]);

    useEffect(() => {
        if (!strategy?.description) {
            setSafeDescription('');
            return;
        }
        setSafeDescription(sanitizeStrategyHtml(strategy.description));
    }, [strategy?.description]);

    useEffect(() => {
        const onAuthChange = () => fetchDetail();
        window.addEventListener('user:updated', onAuthChange);
        window.addEventListener('auth:logout', onAuthChange);
        return () => {
            window.removeEventListener('user:updated', onAuthChange);
            window.removeEventListener('auth:logout', onAuthChange);
        };
    }, [fetchDetail]);

    const markStrategyRequested = useCallback(() => {
        setStrategy((prev) => (prev ? { ...prev, is_requested: true } : prev));
    }, []);

    const plans = getActiveSortedPlans(strategy);
    const isStrategyRequested = Boolean(strategy?.is_requested) || plans.some((p) => p.is_requested);
    const validVideos = Array.isArray(strategy?.tutorial_video_links)
        ? strategy.tutorial_video_links.filter((v) => v && isSafeHttpUrl(v.url))
        : [];
    const imageSrc = !imgError && strategy?.image_url ? strategy.image_url : STRATEGY_FALLBACK_IMAGE;

    const handleStrategyRequest = () => {
        if (isStrategyRequested) return;
        if (!isMarketplaceUserLoggedIn()) {
            const returnUrl = `/ea-marketplace/${encodeURIComponent(slug)}`;
            router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
            return;
        }
        setModalOpen(true);
    };

    const renderRequestButton = (extraClass = '') => (
        <button
            type="button"
            className={`${styles.actionRequestBtn} ${isStrategyRequested ? styles.actionRequestDone : ''} ${extraClass}`}
            disabled={isStrategyRequested}
            onClick={handleStrategyRequest}
        >
            {isStrategyRequested ? (
                <>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Requested
                </>
            ) : (
                <>
                    Request Now
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                    </svg>
                </>
            )}
        </button>
    );

    const topBar = (
        <div className={styles.topBar}>
            <Link href="/ea-marketplace" className={styles.backLink}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="19" y1="12" x2="5" y2="12" />
                    <polyline points="12 19 5 12 12 5" />
                </svg>
                Back
            </Link>

            {strategy ? renderRequestButton() : null}
        </div>
    );

    const ambientBg = (
        <div className={styles.detailAmbient} aria-hidden="true">
            <div className={styles.detailAmbientGrid} />
            <MarketplaceStreaks />
            <div className={styles.detailAmbientOrb} />
        </div>
    );

    if (loading) {
        return (
            <section className={styles.detailPage}>
                {ambientBg}
                <div className={styles.inner}>
                    {topBar}
                    <div className={listStyles.skeletonBlock} style={{ height: '42px', width: '48%', marginBottom: '22px' }} />
                    <div className={listStyles.skeletonBlock} style={{ aspectRatio: '16 / 9', maxHeight: '540px', width: '100%', borderRadius: '22px', marginBottom: '36px' }} />
                    <div className={listStyles.skeletonBlock} style={{ height: '220px', width: '100%', borderRadius: '18px' }} />
                </div>
            </section>
        );
    }

    if (notFound) {
        return (
            <section className={styles.detailPage}>
                {ambientBg}
                <div className={styles.inner}>
                    {topBar}
                    <div className={listStyles.stateCard}>
                        <div className={listStyles.stateIcon}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </div>
                        <h3>Strategy not found</h3>
                        <p>This strategy may have been removed or is no longer available in the marketplace.</p>
                        <Link href="/ea-marketplace" className={listStyles.primaryActionBtn}>
                            Browse All Strategies
                        </Link>
                    </div>
                </div>
            </section>
        );
    }

    if (error || !strategy) {
        return (
            <section className={styles.detailPage}>
                {ambientBg}
                <div className={styles.inner}>
                    {topBar}
                    <div className={listStyles.stateCard}>
                        <h3>Could not load strategy</h3>
                        <p>{error || 'An unexpected error occurred.'}</p>
                        <button type="button" className={listStyles.primaryActionBtn} onClick={fetchDetail}>
                            Retry
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section className={styles.detailPage}>
            {ambientBg}
            <div className={styles.inner}>
                {topBar}

                {/* 1. Title, Description & Unified Meta Bar */}
                <motion.header
                    className={styles.headerBlock}
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.48, ease: [0.2, 0.7, 0.1, 1] }}
                >
                    <h1 className={styles.title}>{strategy.strategy_name}</h1>
                    {strategy.short_description && (
                        <p className={styles.subtitle}>{strategy.short_description}</p>
                    )}

                    {(strategy.category?.name || strategy.execution_type || strategy.meta_no_required) && (
                        <div className={styles.metaStrip} aria-label="Strategy attributes">
                            {strategy.category?.name && (
                                <span className={styles.metaItem}>
                                    <span className={styles.metaLabel}>Category</span>
                                    <strong>{strategy.category.name}</strong>
                                </span>
                            )}
                            {strategy.execution_type && (
                                <span className={styles.metaItem}>
                                    <span className={styles.metaDot} aria-hidden="true" />
                                    <strong>{strategy.execution_type}</strong>
                                </span>
                            )}
                            {strategy.meta_no_required && (
                                <span className={`${styles.metaItem} ${styles.metaItemWarn}`}>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                    </svg>
                                    <strong>Meta Account Required</strong>
                                </span>
                            )}
                        </div>
                    )}
                </motion.header>

                {/* 2. Full-Width Cover Image */}
                <motion.div
                    className={styles.coverCard}
                    initial={{ opacity: 0, y: 20, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.55, delay: 0.08, ease: [0.2, 0.7, 0.1, 1] }}
                >
                    <img
                        src={imageSrc}
                        alt={strategy.strategy_name || 'Strategy Cover'}
                        onError={() => setImgError(true)}
                    />
                </motion.div>

                {/* 3. Open Full-Width Rich-Text Description (no heavy box!) */}
                {safeDescription && (
                    <motion.section
                        className={styles.openSection}
                        aria-label="Strategy Description"
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.06 }}
                        transition={{ duration: 0.5, ease: [0.2, 0.7, 0.1, 1] }}
                    >
                        <div
                            className={styles.prose}
                            dangerouslySetInnerHTML={{ __html: safeDescription }}
                        />
                    </motion.section>
                )}

                {/* 4. Open Full-Width Tutorial Video Section */}
                {validVideos.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.06 }}
                        transition={{ duration: 0.5, ease: [0.2, 0.7, 0.1, 1] }}
                    >
                        <TutorialVideoSelector
                            videoLinks={validVideos}
                            strategyName={strategy.strategy_name}
                        />
                    </motion.div>
                )}

                {/* 5. Plans Display Section (informational only — request is submitted from top button) */}
                {plans.length > 0 && (
                    <motion.section
                        className={styles.openSection}
                        aria-label="Available Plans"
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.06 }}
                        transition={{ duration: 0.5, ease: [0.2, 0.7, 0.1, 1] }}
                    >
                        <div className={styles.sectionHeaderRow}>
                            <h2 className={styles.sectionHeading}>Plans</h2>
                            {renderRequestButton()}
                        </div>

                        <div className={styles.plansGrid}>
                            {plans.map((plan) => (
                                <DetailPlanCard key={plan.id || plan.plan_name} plan={plan} />
                            ))}
                        </div>
                    </motion.section>
                )}
            </div>

            <RequestModal
                isOpen={modalOpen}
                strategy={strategy}
                onClose={() => setModalOpen(false)}
                onRequestSuccess={() => {
                    markStrategyRequested();
                    fetchDetail();
                }}
                onDuplicateDetected={markStrategyRequested}
            />
        </section>
    );
}
