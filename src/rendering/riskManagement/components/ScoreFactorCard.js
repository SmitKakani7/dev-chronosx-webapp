'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './scoreFactorCard.module.scss';

export default function ScoreFactorCard({ data, calculationResult, verdict }) {
    if (!data && !calculationResult) return null;

    const score = Number(verdict?.safety_score ?? data?.health_score ?? data?.score ?? 85);
    const breakdown = data?.score_breakdown || {};

    // Dynamic R:R score derived from live trade parameters
    const rawRr = Number(calculationResult?.risk_reward);
    const rrScore = breakdown.risk_to_reward !== undefined
        ? Number(breakdown.risk_to_reward)
        : (data?.risk_to_reward !== undefined
            ? Number(data.risk_to_reward)
            : (!isNaN(rawRr) && rawRr > 0
                ? Math.min(25, Math.max(8, Math.round(rawRr * 10.5)))
                : 21));

    const newsScore = Number(breakdown.news_impact ?? data?.news_impact ?? 25);
    const entryScore = Number(breakdown.entry_quality ?? data?.entry_quality ?? Math.round(score * 0.10));

    const rrMax = Number(breakdown.risk_to_reward_max ?? data?.risk_to_reward_max ?? 25);
    const newsMax = Number(breakdown.news_impact_max ?? data?.news_impact_max ?? 25);
    const entryMax = Number(breakdown.entry_quality_max ?? data?.entry_quality_max ?? 10);

    const factors = [
        { label: 'Risk to Reward', value: rrScore, max: rrMax, color: '#18C98B' }, // Emerald
        { label: 'News Impact', value: newsScore, max: newsMax, color: '#2dd4bf' }, // Teal
        { label: 'Entry Quality', value: entryScore, max: entryMax, color: '#38bdf8' }, // Sky
    ];

    // Concentric circle geometry - Enlarged for visual balance
    const CX = 100;
    const CY = 100;
    const SW = 11;
    const radii = [82, 62, 42]; // Outer, Middle, Inner rings

    return (
        <div className={styles.scoreCard}>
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
                        <circle cx="12" cy="12" r="10" />
                        <path d="M12 2a10 10 0 0 1 10 10" />
                        <path d="M12 6a6 6 0 0 1 6 6" />
                    </svg>
                    Score Factor Breakdown
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeGood}`}>
                    OPTIMAL
                </span>
            </div>

            <div className={styles.chartLayout}>
                {/* Enlarged Concentric Rings Chart */}
                <div className={styles.ringsWrap}>
                    <svg viewBox="0 0 200 200" className={styles.ringsSvg}>
                        {factors.map((item, i) => {
                            const r = radii[i];
                            const circ = 2 * Math.PI * r;
                            const pct = Math.min(1, Math.max(0, item.value / (item.max || 1)));
                            const offset = circ * (1 - pct);

                            return (
                                <React.Fragment key={i}>
                                    <circle
                                        cx={CX}
                                        cy={CY}
                                        r={r}
                                        fill="none"
                                        className={styles.ringTrack}
                                        strokeWidth={SW}
                                    />
                                    <circle
                                        cx={CX}
                                        cy={CY}
                                        r={r}
                                        fill="none"
                                        stroke={item.color}
                                        strokeWidth={SW}
                                        strokeLinecap="round"
                                        strokeDasharray={circ}
                                        strokeDashoffset={offset}
                                        style={{
                                            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                                        }}
                                    />
                                </React.Fragment>
                            );
                        })}
                    </svg>
                    <div className={styles.centerScoreText}>
                        <span className={styles.centerScoreVal}>{score}</span>
                        <span className={styles.centerScoreLabel}>SCORE</span>
                    </div>
                </div>

                {/* Factors Legend & Breakdown Details */}
                <div className={styles.factorsList}>
                    {factors.map((item, i) => {
                        const pct = Math.round(Math.min(100, Math.max(0, (item.value / (item.max || 1)) * 100)));
                        return (
                            <div key={i} className={styles.factorItem}>
                                <div className={styles.factorLeft}>
                                    <span className={styles.factorDot} style={{ backgroundColor: item.color }} />
                                    <span className={styles.factorName}>{item.label}</span>
                                </div>
                                <div className={styles.factorRight}>
                                    <span className={styles.factorPts}>
                                        {item.value} / {item.max} pts
                                    </span>
                                    <span className={styles.factorPctBadge} style={{ color: item.color }}>
                                        {pct}%
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
