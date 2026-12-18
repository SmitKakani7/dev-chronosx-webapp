'use client';
import React from 'react';
import { motion } from 'framer-motion';
import { getMarketStatusColor, MARKET_STATUS_COLORS } from '@/lib/marketStatusColors';
import styles from '../aiSnapDashboard.module.scss';
import { GaugeIcon } from '@/icons/aiSnapIcons';
import { useTheme } from '@/context/ThemeContext';
import { getTradeSnapText } from '../utils/tradeSnapTranslations';

export default function TechnicalScoreGauge({ technicalScore, marketAssessment, activeLang = 'en' }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';

    const score = parseInt(technicalScore?.total ?? 50, 10);
    const max = parseInt(technicalScore?.max ?? 100, 10);
    const confidence = technicalScore?.confidence || marketAssessment?.confidence || '0%';

    // Normalized score: 0 to 100
    const normalizedScore = Math.min(Math.max(score, 0), 100);

    // Angle calculation: -90deg (Strong sell) to +90deg (Strong buy)
    const angle = (normalizedScore / 100) * 180 - 90;

    // Arc length for R=78 semi-circle is Math.PI * 78 ≈ 245.04
    const arcLength = 245.04;
    const strokeDashoffset = arcLength * (1 - normalizedScore / 100);

    // Active state detection
    const isStrongSell = normalizedScore <= 20;
    const isSell = normalizedScore > 20 && normalizedScore <= 40;
    const isNeutral = normalizedScore > 40 && normalizedScore < 60;
    const isBuy = normalizedScore >= 60 && normalizedScore < 80;
    const isStrongBuy = normalizedScore >= 80;

    const getVerdictText = () => {
        if (technicalScore?.label && technicalScore.label !== 'NEUTRAL') {
            return technicalScore.label;
        }
        if (isStrongBuy) return 'Strong buy';
        if (isBuy) return 'Buy';
        if (isStrongSell) return 'Strong sell';
        if (isSell) return 'Sell';
        return 'Neutral';
    };

    const verdictText = getVerdictText();

    const scoreColor = isStrongBuy || isBuy ? MARKET_STATUS_COLORS.bullish : isStrongSell || isSell ? MARKET_STATUS_COLORS.bearish : MARKET_STATUS_COLORS.neutral;
    const verdictColor = getMarketStatusColor(verdictText, scoreColor);

    const trackColor = 'var(--color-border-medium)';
    const needleColor = 'var(--text-primary)';
    const defaultTextColor = 'var(--text-muted)';

    return (
        <div className={styles.scoreGaugeCard}>
            <div className={styles.cardHeaderSmall}>
                <GaugeIcon size={16} className={styles.headerIcon} />
                <span>{getTradeSnapText('Technical Score Speedometer', activeLang)}</span>
            </div>

            <div className={styles.gaugeContainer}>
                {/* SVG Gauge Matching Platform Theme */}
                <svg viewBox="0 0 280 148" className={styles.gaugeSvg}>
                    <defs>
                        {/* Platform Gradient */}
                        <linearGradient id="refGaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="var(--color-status-bearish)" />
                            <stop offset="35%" stopColor="var(--palette-red-400)" />
                            <stop offset="50%" stopColor="var(--color-status-neutral)" />
                            <stop offset="75%" stopColor="var(--palette-semantic-green-bright)" />
                            <stop offset="100%" stopColor="var(--color-bullish)" />
                        </linearGradient>

                        <filter id="needleGlow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                    </defs>

                    {/* Background Track Arc */}
                    <path
                        d="M 62 118 A 78 78 0 0 1 218 118"
                        fill="none"
                        stroke={trackColor}
                        strokeWidth="8"
                        strokeLinecap="round"
                    />

                    {/* Active Filled Gradient Arc with smooth animation */}
                    <motion.path
                        d="M 62 118 A 78 78 0 0 1 218 118"
                        fill="none"
                        stroke="url(#refGaugeGradient)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={arcLength}
                        initial={{ strokeDashoffset: arcLength }}
                        animate={{ strokeDashoffset }}
                        transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1] }}
                    />

                    {/* Reference Labels Around The Arc */}
                    {/* 1. Strong sell (0% / Left - anchored to the left of the arc) */}
                    <text
                        x="50"
                        y="122"
                        fill={isStrongSell ? MARKET_STATUS_COLORS.bearish : defaultTextColor}
                        fontSize="11"
                        fontWeight={isStrongSell ? '700' : '500'}
                        textAnchor="end"
                    >
                        {getTradeSnapText('Strong sell', activeLang)}
                    </text>

                    {/* 2. Sell (25% / Top-Left) */}
                    <text
                        x="68"
                        y="52"
                        fill={isSell ? MARKET_STATUS_COLORS.bearish : defaultTextColor}
                        fontSize="11"
                        fontWeight={isSell ? '700' : '500'}
                        textAnchor="middle"
                    >
                        {getTradeSnapText('Sell', activeLang)}
                    </text>

                    {/* 3. Neutral (50% / Top-Center) */}
                    <text
                        x="140"
                        y="22"
                        fill={isNeutral ? MARKET_STATUS_COLORS.neutral : defaultTextColor}
                        fontSize="11"
                        fontWeight={isNeutral ? '700' : '500'}
                        textAnchor="middle"
                    >
                        {getTradeSnapText('Neutral', activeLang)}
                    </text>

                    {/* 4. Buy (75% / Top-Right) */}
                    <text
                        x="212"
                        y="52"
                        fill={isBuy ? MARKET_STATUS_COLORS.bullish : defaultTextColor}
                        fontSize="11"
                        fontWeight={isBuy ? '700' : '500'}
                        textAnchor="middle"
                    >
                        {getTradeSnapText('Buy', activeLang)}
                    </text>

                    {/* 5. Strong buy (100% / Right - anchored to the right of the arc) */}
                    <text
                        x="230"
                        y="122"
                        fill={isStrongBuy ? MARKET_STATUS_COLORS.bullish : defaultTextColor}
                        fontSize="11"
                        fontWeight={isStrongBuy ? '700' : '500'}
                        textAnchor="start"
                    >
                        {getTradeSnapText('Strong buy', activeLang)}
                    </text>

                    {/* Animated Needle with attached pivot pin - perfectly centered at (140, 118) */}
                    <g
                        className={styles.gaugeNeedleGroup}
                        transform={`translate(140, 118) rotate(${angle})`}
                        style={{
                            transition: 'transform 1.2s cubic-bezier(0.25, 1, 0.5, 1)',
                            transformOrigin: '0px 0px'
                        }}
                    >
                        {/* Invisible symmetrical boundary to lock bounding box center to (0, 0) */}
                        <circle cx="0" cy="0" r="70" fill="none" opacity="0" pointerEvents="none" />

                        {/* Needle stem pointer */}
                        <line
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="-64"
                            className={styles.gaugeNeedleLine}
                            stroke={needleColor}
                            strokeWidth="2.8"
                            strokeLinecap="round"
                            style={{ filter: isDark ? 'drop-shadow(0 0 5px rgba(var(--palette-white-rgb), 0.8))' : 'drop-shadow(0 0 3px rgba(var(--palette-black-rgb), 0.3))' }}
                        />
                        {/* Sleek needle tip pointer */}
                        <polygon
                            points="-3,-10 3,-10 0,-65"
                            className={styles.gaugeNeedleTip}
                            fill={needleColor}
                        />
                        {/* Attached Center Pivot Dot */}
                        <circle
                            cx="0"
                            cy="0"
                            r="6"
                            fill={verdictColor}
                            style={{ filter: isDark ? `drop-shadow(0 0 6px color-mix(in srgb, ${verdictColor} 60%, transparent))` : 'none' }}
                        />
                        <circle
                            cx="0"
                            cy="0"
                            r="2.5"
                            className={styles.gaugePivotDot}
                            fill={needleColor}
                        />
                    </g>
                </svg>

                {/* Prominent Verdict & Score Display */}
                <div className={styles.gaugeCenterText}>
                    <h3 className={styles.verdictBigTitle} style={{ color: verdictColor }}>
                        {getTradeSnapText(verdictText, activeLang)}
                    </h3>
                    <div className={styles.scoreDetailRow}>
                        <span className={styles.bigScoreVal}>{score}</span>
                        <span className={styles.scoreDenom}>/ {max}</span>
                        {confidence && (
                            <span className={styles.confidenceMiniTag}>
                                • {getTradeSnapText('Conf:', activeLang)} <strong>{confidence}</strong>
                            </span>
                        )}
                    </div>
                </div>
            </div>


        </div>
    );
}
