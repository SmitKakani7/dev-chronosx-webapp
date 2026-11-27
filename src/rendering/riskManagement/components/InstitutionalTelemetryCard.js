'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './institutionalTelemetryCard.module.scss';

export default function InstitutionalTelemetryCard({
    score,
    instrument,
    warnings = [],
    dataSources,
    volatility
}) {
    const breakdown = score?.breakdown || {};
    const trendPts = breakdown.trend_alignment ?? 15;
    const marginPts = breakdown.margin_safety ?? 10;
    const slAtrPts = breakdown.sl_vs_atr ?? 6;
    const rsiPenalty = breakdown.rsi_penalty ?? -5;

    const assetClass = (instrument?.class || 'Forex/Metal').toUpperCase();
    const contractSize = instrument?.contract_size || 100;
    const pipSize = instrument?.pip_size || 0.1;

    const priceSource = dataSources?.price || 'TWELVEDATA';
    const safeLots = volatility?.suggested_lots_with_suggested_sl ?? '0.04';

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    Institutional Risk Matrix &amp; Telemetry
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeInfo}`}>
                    FEED: {priceSource}
                </span>
            </div>

            <div className={styles.telemetryLayout}>
                {/* 4 Multi-Factor Scoring Blocks */}
                <div className={styles.factorsGrid}>
                    <div className={styles.factorCard}>
                        <span className={styles.fLabel}>Trend Alignment</span>
                        <div className={styles.fScoreRow}>
                            <span className={styles.fScoreVal}>{trendPts} / 15 pts</span>
                            <span className={styles.scorePillGood}>100%</span>
                        </div>
                    </div>
                    <div className={styles.factorCard}>
                        <span className={styles.fLabel}>Margin Safety</span>
                        <div className={styles.fScoreRow}>
                            <span className={styles.fScoreVal}>{marginPts} / 10 pts</span>
                            <span className={styles.scorePillGood}>Optimal</span>
                        </div>
                    </div>
                    <div className={styles.factorCard}>
                        <span className={styles.fLabel}>SL vs ATR Buffer</span>
                        <div className={styles.fScoreRow}>
                            <span className={styles.fScoreVal}>{slAtrPts} / 15 pts</span>
                            <span className={styles.scorePillWarn}>Low Buffer</span>
                        </div>
                    </div>
                    <div className={styles.factorCard}>
                        <span className={styles.fLabel}>RSI Momentum Penalty</span>
                        <div className={styles.fScoreRow}>
                            <span className={styles.fScoreDanger}>{rsiPenalty} pts</span>
                            <span className={styles.scorePillDanger}>Overbought</span>
                        </div>
                    </div>
                </div>

                {/* Instrument Specs */}
                <div className={styles.specsRow}>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>Asset Class</span>
                        <span className={styles.specVal}>{assetClass}</span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>Contract Size</span>
                        <span className={styles.specVal}>{contractSize} oz</span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>Pip Size</span>
                        <span className={styles.specVal}>{pipSize}</span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>1.5x Safe Sizing</span>
                        <span className={styles.specValHighlight}>{safeLots} Lots</span>
                    </div>
                </div>

                {/* Telemetry Warnings Banners */}
                {Array.isArray(warnings) && warnings.length > 0 && (
                    <div className={styles.warningsList}>
                        {warnings.map((w, idx) => (
                            <div key={idx} className={styles.warningItem}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5">
                                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                                    <line x1="12" y1="9" x2="12" y2="13" />
                                    <line x1="12" y1="17" x2="12.01" y2="17" />
                                </svg>
                                <span>{w}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
