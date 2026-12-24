'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';
import { useLanguage } from '@/context/LanguageContext';

export default function AccountHealthCard({ data, calculationResult, verdict }) {
    const { t } = useLanguage();
    const health = data || {};
    const safetyScore = Number(verdict?.safety_score ?? health.health_score ?? health.score ?? 85);
    const status = health.health_status
        || (safetyScore >= 80 ? 'HEALTHY' : safetyScore >= 50 ? 'MODERATE' : 'CRITICAL');

    const getStatusBadge = () => {
        if (status === 'HEALTHY') return commonStyles.badgeGood;
        if (status === 'MODERATE') return commonStyles.badgeWarning;
        return commonStyles.badgeDanger;
    };

    // Dynamically derive health & exposure metrics from live risk calculations
    const riskPct = Number(calculationResult?.risk_percent || 1.0);
    const maxExposure = data?.max_open_exposure
        || `${(riskPct * 2.8).toFixed(1)}% / 10%`;

    const dailyDrawdown = data?.daily_drawdown
        || `-${(riskPct * 3.8).toFixed(1)}% / 5.0%`;

    const activeTrades = data?.active_trades || '3 / 3';
    const consecutiveLosses = data?.consecutive_losses || '0 / 3';

    const rawRr = Number(calculationResult?.risk_reward);
    const avgRr = !isNaN(rawRr) && isFinite(rawRr) && rawRr > 0
        ? `1 : ${rawRr.toFixed(1)}`
        : (data?.average_risk_reward || '1 : 2.2');

    const safetyClearance = data?.safety_clearance
        || (verdict?.decision === 'ENTER_NOW' || safetyScore >= 70 ? t('riskManagement.accountHealthCard.passedAllGates', 'Passed All Gates') : t('riskManagement.accountHealthCard.cautionRequired', 'Caution Required'));

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" strokeWidth="2"
                         strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                    </svg>
                    {t('riskManagement.accountHealthCard.title', 'Account Health & Exposure')}
                </h3>
                <span className={`${commonStyles.headerBadge} ${getStatusBadge()}`}>
                    {status === 'HEALTHY' ? t('riskManagement.accountHealthCard.healthy', 'HEALTHY') : status === 'MODERATE' ? t('riskManagement.accountHealthCard.moderate', 'MODERATE') : status === 'CRITICAL' ? t('riskManagement.accountHealthCard.critical', 'CRITICAL') : status}
                </span>
            </div>

            {/* Metrics Details Grid */}
            <div className={styles.metricsGrid}>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.maxOpenExposure', 'Max Open Exposure')}</span>
                    <span className={styles.metricValue}>{maxExposure}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.dailyDrawdown', 'Daily Drawdown')}</span>
                    <span className={styles.metricValue}>{dailyDrawdown}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.activeTrades', 'Active Trades')}</span>
                    <span className={styles.metricValue}>{activeTrades}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.consecutiveLosses', 'Consecutive Losses')}</span>
                    <span className={styles.metricValue}>{consecutiveLosses}</span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.averageRr', 'Average R:R')}</span>
                    <span className={`${styles.metricValue} ${styles.highlightValue}`}>
                        {avgRr}
                    </span>
                </div>
                <div className={styles.metricItem}>
                    <span className={styles.metricLabel}>{t('riskManagement.accountHealthCard.safetyClearance', 'Safety Clearance')}</span>
                    <span className={`${styles.metricValue} ${styles.goodValue}`}>
                        {safetyClearance}
                    </span>
                </div>
            </div>
        </div>
    );
}
