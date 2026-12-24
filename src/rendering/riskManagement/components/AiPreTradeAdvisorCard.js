'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { useServerText } from '@/lib/i18n';

function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export default function AiPreTradeAdvisorCard({ data }) {
    const { t } = useLanguage();
    if (!data) return null;

    const rating = Number(data.overall_risk_rating ?? 80);
    const label = data.risk_rating_label || t('riskManagement.aiPreTradeAdvisorCard.healthy', 'Healthy');
    const summary = data.summary_banner || t('riskManagement.aiPreTradeAdvisorCard.defaultSummary', 'Trade setup is checked across 6 risk parameters.');
    const checks = Array.isArray(data.checks) ? data.checks : [];

    const getStatusIcon = (status) => {
        const s = (status || '').toUpperCase();
        if (s === 'GOOD') {
            return (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                </svg>
            );
        }
        if (s === 'WARNING') {
            return (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
            );
        }
        if (s === 'DANGER') {
            return (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            );
        }
        return (
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
            </svg>
        );
    };

    const getStatusBadge = (status) => {
        const s = (status || '').toUpperCase();
        if (s === 'GOOD') return commonStyles.badgeGood;
        if (s === 'WARNING') return commonStyles.badgeWarning;
        if (s === 'DANGER') return commonStyles.badgeDanger;
        return commonStyles.badgeInfo;
    };

    return (
        <div className={`${commonStyles.card} ${styles.fullWidthCard}`}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8z" />
                        <path d="M12 6v6l4 2" />
                    </svg>
                    {t('riskManagement.aiPreTradeAdvisorCard.title', 'AI Pre-Trade Advisor (Gemini Telemetry)')}
                </h3>
                <div className={styles.ratingBadgeGroup}>
                    <span className={`${commonStyles.headerBadge} ${commonStyles.badgeGood}`}>
                        {label} ({rating}/100)
                    </span>
                </div>
            </div>

            {/* Executive Summary Banner */}
            <div className={styles.aiSummaryBox}>
                <div className={styles.aiSummaryText}><ServerText text={summary} /></div>
            </div>

            {/* 6 Structured Checklist Items */}
            <div className={styles.checksGrid}>
                {checks.map((chk, i) => (
                    <div key={i} className={styles.checkCard}>
                        <div className={styles.checkHeader}>
                            <div className={styles.checkTitleRow}>
                                {getStatusIcon(chk.status)}
                                <span className={styles.checkName}><ServerText text={chk.name} /></span>
                            </div>
                            <span className={`${styles.checkStatusBadge} ${getStatusBadge(chk.status)}`}>
                                {chk.status}
                            </span>
                        </div>
                        <p className={styles.checkNote}><ServerText text={chk.note} /></p>
                    </div>
                ))}
            </div>
        </div>
    );
}
