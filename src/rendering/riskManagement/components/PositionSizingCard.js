'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';

export default function PositionSizingCard({ data }) {
    const calc = data || {};

    const lots = Number(calc.position_size ?? calc.lot_size ?? calc.lots ?? 0.01).toFixed(2);
    const riskAmount = Number(calc.actual_risk_amount ?? calc.risk_amount ?? calc.actual_risk ?? 100).toFixed(2);
    const riskPercent = Number(calc.actual_risk_percent ?? calc.risk_percent ?? 1).toFixed(2);
    const potentialProfit = Number(calc.potential_profit ?? calc.potential_gain ?? 220).toFixed(2);
    const margin = Number(calc.margin_required ?? calc.margin ?? 733.16).toFixed(2);
    const pipValue = Number(calc.pip_value ?? calc.pip_value_per_lot ?? 10).toFixed(2);
    const rr = calc.risk_reward || calc.risk_reward_ratio || '1 : 2.2';
    const rrStatus = calc.risk_reward_status || 'Good';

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
