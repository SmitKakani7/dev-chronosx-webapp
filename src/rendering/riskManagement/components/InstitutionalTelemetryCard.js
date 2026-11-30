'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './institutionalTelemetryCard.module.scss';
import SpeedometerGauge from '@/rendering/aiStrategy/components/SpeedometerGauge';

export default function InstitutionalTelemetryCard({
    score,
    instrument,
    warnings = [],
    dataSources,
    volatility,
    verdict,
    aiAdvisor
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
        <div className={commonStyles.resultsRow2}>
            {/* Part 1: Speedometers Card */}
            <div className={`${commonStyles.card} ${styles.telemetryCard}`}>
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
                        Institutional Risk Speedometers
                    </h3>
                </div>

                <div className={styles.speedometerCardWrapper}>
                    <div className={styles.speedometerCluster}>
                        {/* 1. Left Speedometer: Trend Alignment */}
                        <div className={styles.gaugeSideCol}>
                            <span className={styles.clusterGaugeTitle}>Trend Alignment</span>
                            <SpeedometerGauge
                                score={trendPts}
                                customMax={15}
                                label="BULLISH"
                                statusText="BULLISH"
                                mode="numeric"
                                showLabels={true}
                                tightViewBox={true}
                            />
                        </div>

                        {/* 2. Center Speedometer: Margin Safety */}
                        <div className={styles.gaugeCenterCol}>
                            <span className={styles.clusterGaugeTitleMain}>Margin Safety</span>
                            <SpeedometerGauge
                                score={marginPts}
                                customMax={10}
                                label="OPTIMAL"
                                statusText="OPTIMAL"
                                mode="numeric"
                                showLabels={true}
                                tightViewBox={true}
                            />
                        </div>

                        {/* 3. Right Speedometer: SL vs ATR Buffer */}
                        <div className={styles.gaugeSideCol}>
                            <span className={styles.clusterGaugeTitle}>SL vs ATR Buffer</span>
                            <SpeedometerGauge
                                score={slAtrPts}
                                customMax={15}
                                label="BEARISH"
                                statusText="LOW BUFFER"
                                mode="numeric"
                                showLabels={true}
                                tightViewBox={true}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Part 2: System Telemetry & Warnings Card */}
            <div className={`${commonStyles.card} ${styles.telemetryCard}`}>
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
                            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                            <line x1="12" y1="9" x2="12" y2="13" />
                            <line x1="12" y1="17" x2="12.01" y2="17" />
                        </svg>
                        Telemetry &amp; Audit Warnings
                    </h3>
                </div>

                {/* 2x2 Specs Grid */}
                <div className={styles.specsGrid}>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>RSI Penalty</span>
                        <span className={rsiPenalty < 0 ? styles.specValDanger : styles.specValHighlight}>
                            {rsiPenalty} pts ({rsiPenalty < 0 ? 'Overbought' : 'Normal'})
                        </span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>1.5x Safe Sizing</span>
                        <span className={styles.specValHighlight}>{safeLots} Lots</span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>Asset Specs</span>
                        <span className={styles.specVal}>{assetClass} ({contractSize} oz)</span>
                    </div>
                    <div className={styles.specItem}>
                        <span className={styles.specLabel}>Pip Size &amp; Feed</span>
                        <span className={styles.specVal}>{pipSize} • {priceSource}</span>
                    </div>
                </div>

                {/* Warnings List */}
                {Array.isArray(warnings) && warnings.length > 0 ? (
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
                ) : (
                    <div className={styles.noWarningItem}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#18C98B" strokeWidth="2.5">
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                        </svg>
                        <span>All telemetry parameters cleared with zero critical warnings.</span>
                    </div>
                )}
            </div>
        </div>
    );
}
