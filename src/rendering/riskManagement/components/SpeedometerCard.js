'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';
import { useLanguage } from '@/context/LanguageContext';

/* ─────────────────────────────────────────────────────────────────────
   Big Semicircle Speedometer  — green→sky gradient, flat bottom
   Matches "Customers Volume" reference image orientation
   ────────────────────────────────────────────────────────────────── */
function BigSpeedometer({ score, maxScore = 100 }) {
    const { t } = useLanguage();
    const TOTAL  = 32;    // spoke count — matches reference segment count
    const ARC    = 180;   // 180° = perfect semicircle, flat at bottom
    const START  = 270;   // my coord system: 270° = LEFT side
    const CX     = 110;
    const CY     = 100;   // baseline of semicircle
    const IR     = 68;    // inner spoke radius
    const OR     = 100;   // outer spoke radius
    const SW     = 4.2;   // stroke width — leaves clear ~4px gaps

    const validMax = maxScore > 0 ? maxScore : 100;
    const litCount = Math.round((Math.min(validMax, Math.max(0, score)) / validMax) * TOTAL);

    // Green → Sky blue → Teal gradient (symmetric, matches reference)
    const getColor = (i) => {
        const pct = i / (TOTAL - 1); // 0 = left, 1 = right
        // Mirror: 0→0.5 goes green→sky, 0.5→1 goes sky→teal
        const t = pct <= 0.5 ? pct * 2 : (1 - pct) * 2;
        // Interpolate: emerald #18C98B → sky #38bdf8
        const r = Math.round(0x18 + (0x38 - 0x18) * t);
        const g = Math.round(0xC9 + (0xbd - 0xC9) * t);
        const b = Math.round(0x8B + (0xf8 - 0x8B) * t);
        return `rgb(${r},${g},${b})`;
    };

    // polar → cartesian  (270°=left, 0°=top, 90°=right)
    const pt = (angle, r) => {
        const rad = ((angle - 90) * Math.PI) / 180;
        return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
    };

    const STEP = ARC / (TOTAL - 1);
    const spokes = [];
    for (let i = 0; i < TOTAL; i++) {
        const angle = START + i * STEP;   // 270° → 450°(=90°)
        const [x1, y1] = pt(angle, IR);
        const [x2, y2] = pt(angle, OR);
        const lit = i < litCount;
        const baseColor = getColor(i);
        spokes.push(
            <line
                key={i}
                x1={x1} y1={y1}
                x2={x2} y2={y2}
                stroke={lit ? baseColor : 'rgba(255,255,255,0.07)'}
                strokeWidth={SW}
                strokeLinecap="round"
            />
        );
    }

    const scoreRatio = score / validMax;
    const scoreColor = scoreRatio >= 0.75 ? '#18C98B' : scoreRatio >= 0.5 ? '#38bdf8' : '#f59e0b';

    return (
        <svg viewBox="0 0 220 116" className={styles.bigSpeedometerSvg}>
            {spokes}

            {/* Dynamic Score + /maxScore centered inside dome above baseline */}
            <text
                x={CX} y={60}
                textAnchor="middle" dominantBaseline="central"
                fontFamily="inherit"
            >
                <tspan
                    fontSize="33" fontWeight="900"
                    fill={scoreColor}
                    style={{ letterSpacing: '-0.03em' }}
                >{score}</tspan>
                <tspan
                    fontSize="13" fontWeight="700"
                    fill="#64748b"
                    dy="-6"
                > /{validMax}</tspan>
            </text>

            {/* Sub-label inside dome, balanced margin above baseline */}
            <text
                x={CX} y={82}
                textAnchor="middle" dominantBaseline="central"
                fontSize="9" fontWeight="700"
                fill="#94a3b8"
                fontFamily="inherit"
                style={{ textTransform: 'uppercase', letterSpacing: '0.12em' }}
            >
                {t('riskManagement.speedometerCard.portfolioHealth', 'PORTFOLIO HEALTH')}
            </text>
        </svg>
    );
}

/* ─────────────────────────────────────────────────────────────────────
   Score Factor Progress Bar
   ────────────────────────────────────────────────────────────────── */
function ScoreBar({ label, value, max }) {
    const { t } = useLanguage();
    const pct = Math.min(100, Math.round((value / max) * 100));
    return (
        <div className={styles.scoreBarItem}>
            <div className={styles.scoreBarHeader}>
                <span className={styles.scoreBarLabel}>{label}</span>
                <span className={styles.scoreBarValue}>{t('riskManagement.speedometerCard.pts', '{{value}} / {{max}} pts', { value, max })}</span>
            </div>
            <div className={styles.scoreBarTrack}>
                <div className={styles.scoreBarFill} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}

/* ─────────────────────────────────────────────────────────────────────
   Main Speedometer Card
   ────────────────────────────────────────────────────────────────── */
export default function SpeedometerCard({ data }) {
    const { t } = useLanguage();
    if (!data) return null;

    const score    = Number(data.health_score ?? data.safety_score ?? data.score ?? 80);
    const maxScore = Number(data.max_score ?? data.health_score_max ?? data.score_max ?? 100);
    const status   = data.health_status || 'HEALTHY';

    const getStatusBadge = () => {
        if (status === 'HEALTHY')  return commonStyles.badgeGood;
        if (status === 'MODERATE') return commonStyles.badgeWarning;
        return commonStyles.badgeDanger;
    };

    const breakdown = data.score_breakdown || {};
    const rrScore   = Number(breakdown.risk_to_reward     ?? data.risk_to_reward     ?? Math.round(score * 0.25));
    const newsScore = Number(breakdown.news_impact        ?? data.news_impact        ?? 25);
    const entryScore= Number(breakdown.entry_quality      ?? data.entry_quality      ?? Math.round(score * 0.10));
    const rrMax     = Number(breakdown.risk_to_reward_max ?? data.risk_to_reward_max ?? 25);
    const newsMax   = Number(breakdown.news_impact_max    ?? data.news_impact_max    ?? 25);
    const entryMax  = Number(breakdown.entry_quality_max  ?? data.entry_quality_max  ?? 10);

    return (
        <div className={`${commonStyles.card} ${styles.speedometerCard}`}>
            {/* Card Header */}
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                         stroke="currentColor" strokeWidth="2"
                         strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    {t('riskManagement.speedometerCard.portfolioScore', 'Portfolio Score')}
                </h3>
                <span className={`${commonStyles.headerBadge} ${getStatusBadge()}`}>
                    {status === 'HEALTHY' ? t('riskManagement.speedometerCard.healthy', 'HEALTHY') : status === 'MODERATE' ? t('riskManagement.speedometerCard.moderate', 'MODERATE') : status === 'CRITICAL' ? t('riskManagement.speedometerCard.critical', 'CRITICAL') : status}
                </span>
            </div>

            {/* Big Speedometer */}
            <div className={styles.bigSpeedometerWrap}>
                <BigSpeedometer score={score} maxScore={maxScore} />
            </div>

            {/* Score Factor Breakdown */}
            <div className={styles.scoreBreakdownBlock}>
                <div className={styles.scoreBreakdownTitle}>{t('riskManagement.speedometerCard.scoreFactorBreakdown', 'SCORE FACTOR BREAKDOWN')}</div>
                <ScoreBar label={t('riskManagement.speedometerCard.riskToReward', 'Risk to Reward')} value={rrScore}    max={rrMax}   />
                <ScoreBar label={t('riskManagement.speedometerCard.newsImpact', 'News Impact')}    value={newsScore}   max={newsMax}  />
                <ScoreBar label={t('riskManagement.speedometerCard.entryQuality', 'Entry Quality')}  value={entryScore}  max={entryMax} />
            </div>

            {data.last_updated && (
                <div className={styles.lastUpdated} style={{ marginTop: 4 }}>
                    {t('riskManagement.speedometerCard.updated', 'Updated: {{value}}', { value: data.last_updated })}
                </div>
            )}
        </div>
    );
}
