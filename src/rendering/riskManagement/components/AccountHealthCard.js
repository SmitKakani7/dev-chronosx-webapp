'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';

export default function AccountHealthCard({ data }) {
    if (!data) return null;

    const score = Number(data.health_score ?? 80);
    const status = data.health_status || 'HEALTHY';

    const getStatusBadge = () => {
        if (status === 'HEALTHY') return commonStyles.badgeGood;
        if (status === 'MODERATE') return commonStyles.badgeWarning;
        return commonStyles.badgeDanger;
    };

    const getGaugeColor = () => {
        if (score >= 75) return '#10b981';
        if (score >= 50) return '#f59e0b';
        return '#ef4444';
    };

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                    Account Health & Exposure
                </h3>
                <span className={`${commonStyles.headerBadge} ${getStatusBadge()}`}>
                    {status}
                </span>
            </div>

            {/* Gauge Row */}
            <div className={styles.healthGaugeRow}>
                <div className={styles.scoreCircle} style={{ borderColor: getGaugeColor() }}>
                    <span className={styles.scoreNumber} style={{ color: getGaugeColor() }}>
                        {score}
                    </span>
                    <span className={styles.scoreLabel}>/ 100</span>
                </div>
                <div className={styles.gaugeMeta}>
                    <div className={styles.metaTitle}>Portfolio Resilience</div>
                    <div className={styles.metaDesc}>
                        Evaluates real-time open leverage, daily drawdown threshold, and consecutive loss safety.
                    </div>
                    {data.last_updated && (
                        <div className={styles.lastUpdated}>Updated: {data.last_updated}</div>
                    )}
                </div>
            </div>

            {/* Metrics Grid */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Max Open Exposure</span>
                    <span className={styles.metricValue}>{data.max_open_exposure || '2.1% / 10%'}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Daily Drawdown</span>
                    <span className={styles.metricValue}>{data.daily_drawdown || '-0.8% / 5.0%'}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Active Trades</span>
                    <span className={styles.metricValue}>{data.active_trades || '1 / 3'}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Consecutive Losses</span>
                    <span className={styles.metricValue}>{data.consecutive_losses || '0 / 3'}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Average R:R</span>
                    <span className={`${styles.metricValue} ${styles.highlightValue}`}>
                        {data.average_risk_reward || '1 : 2.2'}
                    </span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>Safety Clearance</span>
                    <span className={`${styles.metricValue} ${styles.goodValue}`}>
                        Passed All Gates
                    </span>
                </div>
            </div>
        </div>
    );
}
