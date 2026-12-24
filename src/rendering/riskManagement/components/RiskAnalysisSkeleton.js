'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './riskAnalysisSkeleton.module.scss';
import HistoryButton from '@/components/historyButton';
import { useLanguage } from '@/context/LanguageContext';

export default function RiskAnalysisSkeleton({ onToggleHistory }) {
    const { t } = useLanguage();
    return (
        <div className={commonStyles.fullResultsView}>
            {/* Header Bar */}
            <div className={commonStyles.resultsHeaderBar}>
                <div className={styles.loadingBadge}>
                    <div className={styles.spinner} />
                    <span>{t('riskManagement.riskAnalysisSkeleton.running', 'Running Deep Institutional Risk Audit...')}</span>
                </div>
                {onToggleHistory && (
                    <HistoryButton
                        text={t('riskManagement.riskAnalysisSkeleton.history', 'History')}
                        onClick={onToggleHistory}
                    />
                )}
            </div>

            {/* Verdict Hero Banner Skeleton */}
            <div className={styles.heroSkeleton}>
                <div className={styles.heroLeft}>
                    <div className={styles.heroTopRow}>
                        <div className={`${styles.heroIcon} ${styles.shimmer}`} />
                        <div className={styles.heroTitles}>
                            <div className={styles.heroBadges}>
                                <div className={styles.shimmer} style={{ width: 110, height: 22, borderRadius: 6 }} />
                                <div className={styles.shimmer} style={{ width: 65, height: 22, borderRadius: 6 }} />
                            </div>
                            <div className={styles.shimmer} style={{ width: 260, height: 26, borderRadius: 6 }} />
                            <div className={styles.shimmer} style={{ width: 380, height: 16, borderRadius: 4 }} />
                        </div>
                    </div>

                    <div className={styles.shimmer} style={{ width: '60%', height: 14, borderRadius: 4 }} />

                    {/* AI Advisory Box Skeleton */}
                    <div className={styles.heroAdvisoryBox}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className={styles.shimmer} style={{ width: 18, height: 18, borderRadius: 4 }} />
                            <div className={styles.shimmer} style={{ width: 140, height: 14, borderRadius: 4 }} />
                        </div>
                        <div className={styles.shimmer} style={{ width: '92%', height: 14, borderRadius: 4 }} />
                        <div className={styles.shimmer} style={{ width: '75%', height: 14, borderRadius: 4 }} />
                        <div className={styles.shimmer} style={{ width: 120, height: 11, borderRadius: 4, marginTop: 4 }} />
                    </div>
                </div>

                {/* Right Semicircle Speedometer Skeleton */}
                <div className={styles.heroGaugeWrap}>
                    <div className={`${styles.heroGaugeArc} ${styles.shimmer}`} />
                    <div className={styles.shimmer} style={{ width: 50, height: 26, borderRadius: 6 }} />
                    <div className={styles.shimmer} style={{ width: 100, height: 12, borderRadius: 4 }} />
                </div>
            </div>

            {/* Row 1: 3 Cards */}
            <div className={commonStyles.resultsRow3}>
                {/* 1. Score Factor Breakdown Skeleton */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 140, height: 18 }} />
                        <div className={styles.shimmer} style={{ width: 60, height: 20, borderRadius: 12 }} />
                    </div>
                    <div className={styles.circleMetricRow}>
                        <div className={`${styles.circleRing} ${styles.shimmer}`} />
                        <div className={styles.metricRows}>
                            <div className={styles.shimmer} style={{ width: '100%', height: 18 }} />
                            <div className={styles.shimmer} style={{ width: '100%', height: 18 }} />
                            <div className={styles.shimmer} style={{ width: '80%', height: 18 }} />
                        </div>
                    </div>
                </div>

                {/* 2. Position Sizing & Margins Skeleton */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 160, height: 18 }} />
                        <div className={styles.shimmer} style={{ width: 90, height: 20, borderRadius: 12 }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                            <div className={styles.shimmer} style={{ width: 120, height: 12, marginBottom: 6 }} />
                            <div className={styles.shimmer} style={{ width: 90, height: 28 }} />
                        </div>
                        <div className={styles.shimmer} style={{ width: 70, height: 42, borderRadius: 8 }} />
                    </div>
                    <div className={styles.grid2x2}>
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                    </div>
                </div>

                {/* 3. Account Health & Exposure Skeleton */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 170, height: 18 }} />
                    </div>
                    <div className={styles.grid3x2}>
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                        <div className={`${styles.statTile} ${styles.shimmer}`} />
                    </div>
                </div>
            </div>

            {/* Row 2: 2 Cards */}
            <div className={commonStyles.resultsRow2}>
                {/* 1. Volatility ATR Card */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 180, height: 18 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <div className={styles.shimmer} style={{ flex: 1, height: 50, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ flex: 1, height: 50, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ flex: 1, height: 50, borderRadius: 8 }} />
                    </div>
                    <div className={styles.shimmer} style={{ width: '100%', height: 12, borderRadius: 6 }} />
                </div>

                {/* 2. Technical Context Card */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 200, height: 18 }} />
                        <div className={styles.shimmer} style={{ width: 70, height: 18, borderRadius: 10 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 10 }}>
                        <div className={styles.shimmer} style={{ flex: 1, height: 50, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ flex: 1, height: 50, borderRadius: 8 }} />
                    </div>
                    <div className={styles.shimmer} style={{ width: '100%', height: 12, borderRadius: 6 }} />
                </div>
            </div>

            {/* Row 3: Institutional Speedometers & Telemetry Warnings Skeleton (2 Cards) */}
            <div className={commonStyles.resultsRow2}>
                {/* 1. Speedometers Card Skeleton */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 220, height: 18 }} />
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', justifyContent: 'space-around', height: 160 }}>
                        <div className={styles.shimmer} style={{ width: '28%', height: 120, borderRadius: 10 }} />
                        <div className={styles.shimmer} style={{ width: '34%', height: 145, borderRadius: 10 }} />
                        <div className={styles.shimmer} style={{ width: '28%', height: 120, borderRadius: 10 }} />
                    </div>
                </div>

                {/* 2. Telemetry & Warnings Card Skeleton */}
                <div className={styles.cardSkeleton}>
                    <div className={styles.cardHeader}>
                        <div className={styles.shimmer} style={{ width: 200, height: 18 }} />
                    </div>
                    <div className={styles.grid2x2}>
                        <div className={styles.shimmer} style={{ height: 48, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ height: 48, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ height: 48, borderRadius: 8 }} />
                        <div className={styles.shimmer} style={{ height: 48, borderRadius: 8 }} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
                        <div className={styles.shimmer} style={{ width: '100%', height: 32, borderRadius: 6 }} />
                        <div className={styles.shimmer} style={{ width: '100%', height: 32, borderRadius: 6 }} />
                    </div>
                </div>
            </div>
        </div>
    );
}
