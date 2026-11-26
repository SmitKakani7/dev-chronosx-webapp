'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';

export default function PositionSizingCard({ data }) {
    if (!data) return null;

    const lots = Number(data.position_size ?? data.lot_size ?? 0.01).toFixed(2);
    const riskAmount = Number(data.actual_risk_amount ?? data.risk_amount ?? 0).toFixed(2);
    const riskPercent = Number(data.actual_risk_percent ?? 1).toFixed(2);
    const potentialProfit = Number(data.potential_profit ?? 0).toFixed(2);
    const margin = Number(data.margin_required ?? 0).toFixed(2);
    const pipValue = Number(data.pip_value ?? 0).toFixed(2);
    const rr = data.risk_reward || '1 : 2.0';
    const rrStatus = data.risk_reward_status || 'Good';

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="7" width="20" height="14" rx="2" />
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                    </svg>
                    Position Sizing & Margins
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeGood}`}>
                    FLOORED TO STEP
                </span>
            </div>

            {/* Hero Lot Size */}
            <div className={styles.lotHeroRow}>
                <div>
                    <span className={styles.lotLabel}>Recommended Precision Lots</span>
                    <div className={styles.lotValue}>
                        {lots} <span className={styles.lotUnit}>Lots</span>
                    </div>
                </div>
                <div className={styles.rrPill}>
                    <span className={styles.rrLabel}>R:R Ratio</span>
                    <span className={styles.rrValue}>{rr}</span>
                    <span className={styles.rrStatus}>({rrStatus})</span>
                </div>
            </div>

            {/* Key Metrics */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Actual Monetary Risk</span>
                    <span className={`${styles.metricValue} ${styles.dangerValue}`}>
                        ${riskAmount} ({riskPercent}%)
                    </span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Potential Profit (TP)</span>
                    <span className={`${styles.metricValue} ${styles.goodValue}`}>
                        +${potentialProfit}
                    </span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Required Broker Margin</span>
                    <span className={styles.metricValue}>${margin}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Pip Value Per Lot</span>
                    <span className={styles.metricValue}>${pipValue}</span>
                </div>
            </div>
        </div>
    );
}
