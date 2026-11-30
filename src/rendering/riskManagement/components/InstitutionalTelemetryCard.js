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

    const safetyScore = score?.safety_score ?? aiAdvisor?.overall_risk_rating ?? 71;
    const riskLabel = aiAdvisor?.risk_rating_label || (score?.rating ? score.rating.replace(/_/g, ' ') : 'MODERATE RISK');
    const confidenceText = verdict?.confidence ? `${verdict.confidence} CONFIDENCE` : 'HIGH';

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
            </div>

            <div className={styles.telemetryLayout}>
                {/* 3-Speedometer Cluster: Left (Trend Alignment), Center (Margin Safety - Bigger), Right (SL vs ATR Buffer) */}
                <div className={styles.speedometerCluster}>
                    {/* 1. Left Speedometer: Trend Alignment */}
                    <div className={styles.gaugeSideCol}>
                        <span className={styles.clusterGaugeTitle}>Trend Alignment</span>
                        <SpeedometerGauge
                            score={trendPts}
                            customMax={15}
                            label="BULLISH"
                            statusText="100% BULLISH"
                            mode="numeric"
                            showLabels={true}
                            tightViewBox={true}
                        />
                    </div>

                    {/* 2. Center Speedometer: Margin Safety (BIGGER) */}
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

                {/* Instrument Specs & Deductions Row */}
                <div className={styles.specsRow}>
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
