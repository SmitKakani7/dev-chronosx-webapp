'use client';

import React, { useState, useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiStrategy.module.scss';
import { getMarketStatusBadgeStyle, getMarketStatusColor, MARKET_STATUS_COLORS } from '@/lib/marketStatusColors';
import SpeedometerGauge from './SpeedometerGauge';
import { IndicatorIcon, getScoreColor } from '@/icons/analysisIcons';

export default function TechnicalScoreSection({
    technicalScore = {},
}) {
    const { t } = useLanguage();
    const scoreColor = getScoreColor(technicalScore.label);
    const breakdown = technicalScore.breakdown || {};
    const [translation, setTranslation] = useState({ text: '', lang: null, isTranslated: false });

    const trendBreakdown = breakdown.trend || { score: 25, max: 25, label: 'Bullish' };
    const momentumBreakdown = breakdown.momentum || { score: 21, max: 25, label: 'Bullish' };
    const structureBreakdown = breakdown.structure || { score: 12, max: 25, label: 'Neutral' };

    const summaryText = useMemo(() => {
        return [
            `${technicalScore.label || 'Technical Market Score'}: ${technicalScore.total || 68}/100 with ${technicalScore.confidence || '56%'} confidence.`,
            `Trend: ${trendBreakdown.label || 'Bullish'} (${trendBreakdown.score || 25}/25)`,
            `Momentum: ${momentumBreakdown.label || 'Bullish'} (${momentumBreakdown.score || 21}/25)`,
            `Structure: ${structureBreakdown.label || 'Neutral'} (${structureBreakdown.score || 12}/25)`
        ].join('\n');
    }, [technicalScore, trendBreakdown, momentumBreakdown, structureBreakdown]);

    const trendPct = Math.round(((trendBreakdown.score || 25) / (trendBreakdown.max || 25)) * 100);
    const momentumPct = Math.round(((momentumBreakdown.score || 21) / (momentumBreakdown.max || 25)) * 100);
    const structurePct = Math.round(((structureBreakdown.score || 12) / (structureBreakdown.max || 25)) * 100);

    return (
        <div className={styles.technicalScoreShowcaseCard}>
            {/* Header */}
            <div className={styles.sectionHeaderRow}>
                <div className={styles.headerTitleGroup}>
                    <div className={styles.titleIconPulse} style={{ backgroundColor: scoreColor }} />
                    <span className={styles.headerMainTitle} style={{ color: 'var(--text-primary)' }}>{t('aiStrategy.technicalScore', 'TECHNICAL SCORE')}</span>
                </div>
                <div className={styles.headerConfidencePill}>
                    <span className={styles.confLabel} style={{ color: 'var(--text-muted)' }}>{t('aiStrategy.confidence', 'CONFIDENCE')}</span>
                    <span className={styles.confValText} style={{ color: MARKET_STATUS_COLORS.bullish }}>{technicalScore.confidence || '56%'}</span>
                </div>
            </div>

            {/* Main Content: Speedometer (Left) + High Level Pillars (Right) */}
            <div className={styles.scoreShowcaseContentGrid}>
                {/* Left: Master Speedometer Gauge (0 to 100 Numeric Scale) */}
                <div className={styles.speedometerColumn}>
                    <SpeedometerGauge
                        score={technicalScore.total || 68}
                        label={technicalScore.label || 'BULLISH'}
                        confidence={technicalScore.confidence || '56%'}
                        mode="numeric"
                    />
                </div>

                {/* Right: Pillars Confluence Overview */}
                <div className={styles.pillarsOverviewCol}>
                    {/* 1. Trend Pillar */}
                    <div className={styles.pillarSummaryRow}>
                        <div className={styles.pillarMeta}>
                            <div className={styles.pillarIconWrap} style={{ color: MARKET_STATUS_COLORS.bullish }}>
                                <IndicatorIcon type="trend" />
                            </div>
                            <span className={styles.pillarName} style={{ color: 'var(--text-primary)' }}>{t('aiStrategy.trendAnalysis', 'Trend Analysis')}</span>
                        </div>
                        <div className={styles.pillarTrackWrap}>
                            <div className={styles.pillarTrack}>
                                <div className={styles.pillarFill} style={{ width: `${trendPct}%`, background: MARKET_STATUS_COLORS.bullish }} />
                            </div>
                        </div>
                        <div className={styles.pillarScoreWrap}>
                            <span className={styles.pillarScoreText} style={{ color: 'var(--text-primary)' }}>
                                {trendBreakdown.score || 25}{' '}
                                <span className={styles.pillarMaxScore} style={{ color: 'var(--text-muted)' }}>/ 25</span>
                            </span>
                            <span
                                className={`${styles.pillarSentimentBadge} ${styles.trendBadge}`}
                                style={getMarketStatusBadgeStyle(getMarketStatusColor(trendBreakdown.label || 'Bullish', MARKET_STATUS_COLORS.bullish))}
                            >
                                {trendBreakdown.label || 'Bullish'}
                            </span>
                        </div>
                    </div>

                    {/* 2. Momentum Pillar */}
                    <div className={styles.pillarSummaryRow}>
                        <div className={styles.pillarMeta}>
                            <div className={styles.pillarIconWrap} style={{ color: 'var(--color-accent)' }}>
                                <IndicatorIcon type="momentum" />
                            </div>
                            <span className={styles.pillarName} style={{ color: 'var(--text-primary)' }}>{t('aiStrategy.momentumDynamics', 'Momentum Dynamics')}</span>
                        </div>
                        <div className={styles.pillarTrackWrap}>
                            <div className={styles.pillarTrack}>
                                <div className={styles.pillarFill} style={{ width: `${momentumPct}%`, background: 'var(--color-accent)' }} />
                            </div>
                        </div>
                        <div className={styles.pillarScoreWrap}>
                            <span className={styles.pillarScoreText} style={{ color: 'var(--text-primary)' }}>
                                {momentumBreakdown.score || 21}{' '}
                                <span className={styles.pillarMaxScore} style={{ color: 'var(--text-muted)' }}>/ 25</span>
                            </span>
                            <span
                                className={`${styles.pillarSentimentBadge} ${styles.momentumBadge}`}
                                style={getMarketStatusBadgeStyle(getMarketStatusColor(momentumBreakdown.label || 'Bullish', 'var(--color-accent)'))}
                            >
                                {momentumBreakdown.label || 'Bullish'}
                            </span>
                        </div>
                    </div>

                    {/* 3. Structure Pillar */}
                    <div className={styles.pillarSummaryRow}>
                        <div className={styles.pillarMeta}>
                            <div className={styles.pillarIconWrap} style={{ color: 'var(--color-info)' }}>
                                <IndicatorIcon type="structure" />
                            </div>
                            <span className={styles.pillarName} style={{ color: 'var(--text-primary)' }}>{t('aiStrategy.marketStructure', 'Market Structure')}</span>
                        </div>
                        <div className={styles.pillarTrackWrap}>
                            <div className={styles.pillarTrack}>
                                <div className={styles.pillarFill} style={{ width: `${structurePct}%`, background: 'var(--color-info)' }} />
                            </div>
                        </div>
                        <div className={styles.pillarScoreWrap}>
                            <span className={styles.pillarScoreText} style={{ color: 'var(--text-primary)' }}>
                                {structureBreakdown.score || 12}{' '}
                                <span className={styles.pillarMaxScore} style={{ color: 'var(--text-muted)' }}>/ 25</span>
                            </span>
                            <span
                                className={`${styles.pillarSentimentBadge} ${styles.structureBadge}`}
                                style={getMarketStatusBadgeStyle(getMarketStatusColor(structureBreakdown.label || 'Neutral', MARKET_STATUS_COLORS.neutral))}
                            >
                                {structureBreakdown.label || 'Neutral'}
                            </span>
                        </div>
                    </div>

                    {/* Confluence Formula Line */}
                    <div className={styles.confluenceFormulaLine}>
                        <span className={styles.formulaTitle} style={{ color: 'var(--text-muted)' }}>{t('aiStrategy.scoringEquation', 'SCORING EQUATION:')}</span>
                        <span className={styles.formulaEquation} style={{ color: 'var(--text-primary)' }}>
                            {t('aiStrategy.trend', 'Trend')} ({trendBreakdown.score || 25}) + {t('aiStrategy.momentum', 'Momentum')} ({momentumBreakdown.score || 21}) + {t('aiStrategy.structure', 'Structure')} ({structureBreakdown.score || 12}) = <strong style={{ color: MARKET_STATUS_COLORS.bullish }}>{technicalScore.total || 68} / 100</strong>
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
