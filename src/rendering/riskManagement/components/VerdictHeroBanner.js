'use client';

import React from 'react';
import styles from './verdictHeroBanner.module.scss';

export default function VerdictHeroBanner({ verdict, responseTimeMs }) {
    if (!verdict) return null;

    const decision = verdict.decision || 'WAIT';
    const confidence = verdict.confidence || 'MEDIUM';
    const reasons = Array.isArray(verdict.reasons) ? verdict.reasons : [];

    const config = {
        ENTER_NOW: {
            title: 'TRADE AUDIT: APPROVED',
            subtitle: 'Risk metrics aligned with institutional safety parameters.',
            badgeText: 'ENTER NOW',
            badgeClass: styles.badgeApproved,
            cardClass: styles.approvedCard,
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            )
        },
        WAIT: {
            title: 'TRADE AUDIT: CAUTION ADVISED',
            subtitle: 'Market conditions or impending economic release suggest waiting.',
            badgeText: 'WAIT / MONITOR',
            badgeClass: styles.badgeWait,
            cardClass: styles.waitCard,
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                </svg>
            )
        },
        AVOID: {
            title: 'TRADE AUDIT: HIGH HAZARD REJECTED',
            subtitle: 'Trade setup violates safe volatility or counter-trend guidelines.',
            badgeText: 'AVOID TRADE',
            badgeClass: styles.badgeAvoid,
            cardClass: styles.avoidCard,
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            )
        }
    }[decision] || config.WAIT;

    return (
        <div className={`${styles.heroCard} ${config.cardClass}`}>
            <div className={styles.topRow}>
                <div className={styles.iconAndTitle}>
                    <div className={styles.iconBadge}>{config.icon}</div>
                    <div>
                        <div className={styles.badgeRow}>
                            <span className={`${styles.verdictBadge} ${config.badgeClass}`}>
                                {config.badgeText}
                            </span>
                            <span className={styles.confidenceBadge}>
                                {confidence} CONFIDENCE
                            </span>
                            {responseTimeMs ? (
                                <span className={styles.latencyBadge}>
                                    ⚡ {responseTimeMs}ms
                                </span>
                            ) : null}
                        </div>
                        <h2 className={styles.title}>{config.title}</h2>
                        <p className={styles.subtitle}>{config.subtitle}</p>
                    </div>
                </div>
            </div>

            {reasons.length > 0 && (
                <div className={styles.reasonsList}>
                    {reasons.map((reason, idx) => (
                        <div key={idx} className={styles.reasonItem}>
                            <span className={styles.bulletDot} />
                            <span>{reason}</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
