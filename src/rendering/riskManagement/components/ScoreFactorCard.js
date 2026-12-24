'use client';

import React, { useState, useEffect } from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './scoreFactorCard.module.scss';
import { useLanguage } from '@/context/LanguageContext';

export default function ScoreFactorCard({ data, calculationResult, verdict, scoreData }) {
    const { t } = useLanguage();
    const [hoveredIndex, setHoveredIndex] = useState(null);
    const [animProgress, setAnimProgress] = useState(0);

    if (!data && !calculationResult && !verdict && !scoreData) return null;

    // Dynamically resolve safety score from scoreData, verdict reasons, or verdict properties
    let parsedSafetyScore = scoreData?.safety_score ?? verdict?.safety_score ?? verdict?.score;
    if (parsedSafetyScore === undefined && Array.isArray(verdict?.reasons)) {
        for (const r of verdict.reasons) {
            const m = String(r).match(/safety score\s*(\d+)/i);
            if (m) {
                parsedSafetyScore = Number(m[1]);
                break;
            }
        }
    }
    const score = Number(parsedSafetyScore ?? data?.health_score ?? data?.score ?? 85);

    const breakdown = scoreData?.breakdown || data?.score_breakdown || {};

    // Dynamic R:R score derived from backend score breakdown or live trade parameters
    const rawRr = Number(calculationResult?.risk_reward);
    const rrScore = breakdown.risk_reward !== undefined
        ? Number(breakdown.risk_reward)
        : (breakdown.risk_to_reward !== undefined
            ? Number(breakdown.risk_to_reward)
            : (data?.risk_to_reward !== undefined
                ? Number(data.risk_to_reward)
                : (!isNaN(rawRr) && rawRr > 0
                    ? Math.min(25, Math.max(8, Math.round((rawRr / 2.5) * 25)))
                    : 21)));

    const newsScore = Number(breakdown.news ?? breakdown.news_impact ?? data?.news_impact ?? 25);
    const entryScore = Number(breakdown.entry_quality ?? data?.entry_quality ?? Math.round(score * 0.10));

    const rrMax = Number(breakdown.risk_to_reward_max ?? data?.risk_to_reward_max ?? 25);
    const newsMax = Number(breakdown.news_max ?? breakdown.news_impact_max ?? data?.news_impact_max ?? 25);
    const entryMax = Number(breakdown.entry_quality_max ?? data?.entry_quality_max ?? 10);

    const factors = [
        { label: t('riskManagement.scoreFactorCard.riskToReward', 'Risk to Reward'), value: rrScore, max: rrMax, color: '#00B7FF' }, // Emerald
        { label: t('riskManagement.scoreFactorCard.newsImpact', 'News Impact'), value: newsScore, max: newsMax, color: '#69cdff' }, // Teal
        { label: t('riskManagement.scoreFactorCard.entryQuality', 'Entry Quality'), value: entryScore, max: entryMax, color: '#38bdf8' }, // Sky
    ];

    useEffect(() => {
        setAnimProgress(0);
        const timer = setTimeout(() => setAnimProgress(1), 60);
        return () => clearTimeout(timer);
    }, [score, rrScore, newsScore, entryScore]);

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
                    {t('riskManagement.scoreFactorCard.title', 'Score Factor Breakdown')}
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeGood}`}>
                    {t('riskManagement.scoreFactorCard.optimal', 'OPTIMAL')}
                </span>
            </div>

            <div className={styles.chartLayout}>
                {/* Enlarged Concentric Rings Chart with Hover Zoom & Value readout */}
                <div className={styles.ringsWrap}>
                    <svg viewBox="0 0 200 200" className={styles.ringsSvg}>
                        {factors.map((item, i) => {
                            const r = radii[i];
                            const circ = 2 * Math.PI * r;
                            const pct = Math.min(1, Math.max(0, item.value / (item.max || 1)));
                            const offset = circ * (1 - pct * animProgress);
                            const isHovered = hoveredIndex === i;
                            const isDimmed = hoveredIndex !== null && !isHovered;

                            return (
                                <g
                                    key={i}
                                    className={styles.ringGroup}
                                    onMouseEnter={() => setHoveredIndex(i)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                    style={{ cursor: 'pointer' }}
                                >
                                    <circle
                                        cx={CX}
                                        cy={CY}
                                        r={r}
                                        fill="none"
                                        className={styles.ringTrack}
                                        strokeWidth={isHovered ? SW + 3 : SW}
                                        opacity={isDimmed ? 0.3 : 1}
                                    />
                                    <circle
                                        cx={CX}
                                        cy={CY}
                                        r={r}
                                        fill="none"
                                        stroke={item.color}
                                        strokeWidth={isHovered ? SW + 3.5 : SW}
                                        strokeLinecap="round"
                                        strokeDasharray={circ}
                                        strokeDashoffset={offset}
                                        opacity={isDimmed ? 0.35 : 1}
                                        style={{
                                            filter: isHovered ? `drop-shadow(0 0 7px ${item.color})` : 'none',
                                            transition: 'stroke-width 0.25s ease, opacity 0.25s ease, stroke-dashoffset 0.8s cubic-bezier(0.4, 0, 0.2, 1)',
                                        }}
                                    />
                                </g>
                            );
                        })}
                    </svg>

                    {/* Clean Large Main Value Display on Hover */}
                    {hoveredIndex !== null && (
                        <div className={styles.centerHoverDisplay}>
                            <span className={styles.hoverMainVal} style={{ color: factors[hoveredIndex].color }}>
                                {factors[hoveredIndex].value}
                            </span>
                            <span className={styles.hoverSubLabel}>
                                {t('riskManagement.scoreFactorCard.pts', 'PTS')}
                            </span>
                        </div>
                    )}
                </div>

                {/* Factors Legend & Breakdown Details */}
                <div className={styles.factorsList}>
                    {factors.map((item, i) => {
                        const pct = Math.round(Math.min(100, Math.max(0, (item.value / (item.max || 1)) * 100)));
                        const isHovered = hoveredIndex === i;

                        return (
                            <div
                                key={i}
                                className={`${styles.factorItem} ${isHovered ? styles.factorItemActive : ''}`}
                                onMouseEnter={() => setHoveredIndex(i)}
                                onMouseLeave={() => setHoveredIndex(null)}
                            >
                                <div className={styles.factorLeft}>
                                    <span className={styles.factorDot} style={{ backgroundColor: item.color }} />
                                    <span className={styles.factorName}>{item.label}</span>
                                </div>
                                <div className={styles.factorRight}>
                                    <span className={styles.factorPts}>
                                        {t('riskManagement.scoreFactorCard.factorPts', '{{value}} / {{max}} pts', { value: item.value, max: item.max })}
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
