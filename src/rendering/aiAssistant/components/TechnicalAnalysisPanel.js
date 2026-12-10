'use client';

import React, { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import TechnicalGaugeMeter from './TechnicalGaugeMeter';
import CategoryIndicatorsExplorer from './CategoryIndicatorsExplorer';
import TechnicalMtfOverview from './TechnicalMtfOverview';
import { TECHNICAL_I18N, GAUGE_COLORS } from '../utils/technicalGauge';
import styles from '../aiAssistant.module.scss';

export default function TechnicalAnalysisPanel({
    technicalUi = null,
    isStreaming = false,
    instrument: fallbackInstrument = '',
    timeframe: fallbackTimeframe = '',
}) {
    const { language = 'en' } = useLanguage();
    const { theme } = useTheme();
    const isDark = theme !== 'light';
    const palette = isDark ? GAUGE_COLORS.dark : GAUGE_COLORS.light;

    const [expandedCategoryKey, setExpandedCategoryKey] = useState(null);
    const [selectedIndicatorIdx, setSelectedIndicatorIdx] = useState(0);

    const langKey = TECHNICAL_I18N[language] ? language : 'en';
    const dict = TECHNICAL_I18N[langKey] || TECHNICAL_I18N.en;

    const activeInstrument = technicalUi?.instrument || fallbackInstrument;
    const activeTimeframe = technicalUi?.timeframe || fallbackTimeframe;

    // 1. Streaming Skeleton Placeholder (when stream is active but technical_ui hasn't arrived)
    if (isStreaming && !technicalUi) {
        return (
            <div className={styles.technicalPanelContainer}>
                <div className={styles.technicalHeaderBar}>
                    <div className={styles.headerLeftMeta}>
                        {activeInstrument && (
                            <span className={styles.headerInstrument}>{activeInstrument}</span>
                        )}
                        {activeTimeframe && (
                            <span className={styles.headerTimeframe}>{activeTimeframe}</span>
                        )}
                    </div>
                    <div className={styles.headerRightStatus}>
                        <span className={styles.formingPill}>
                            <span className={styles.statusDot} style={{ backgroundColor: palette.BUY }} />
                            Calculating Signals & Gauges...
                        </span>
                    </div>
                </div>
                <div className={styles.technicalSkeletonSummary}>
                    <div className={styles.skeletonGaugeLarge} />
                </div>
                <div className={styles.technicalSkeletonGrid}>
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className={styles.skeletonGaugeSmall} />
                    ))}
                </div>
            </div>
        );
    }

    if (!technicalUi) return null;

    const {
        instrument,
        timeframe,
        current_price,
        market_session = {},
        summary_meter,
        category_meters = [],
        market_conditions,
        key_levels,
        trade_plan,
        daily_pivots_available,
        daily_pivots_unavailable_reason,
    } = technicalUi;

    const isOpen = Boolean(market_session.is_open || market_session.status === 'open');
    const isForming = Boolean(market_session.is_forming_candle);

    // Color helper for market condition states
    const getConditionTagStyle = (state = '') => {
        const s = String(state).toLowerCase();
        if (s.includes('squeeze') || s.includes('low')) {
            return { color: palette.NEUTRAL, bg: `${palette.NEUTRAL}22`, border: `${palette.NEUTRAL}44` };
        }
        if (s.includes('expansion') || s.includes('choppy') || s.includes('high')) {
            return { color: '#FB923C', bg: 'rgba(251, 146, 60, 0.15)', border: 'rgba(251, 146, 60, 0.35)' };
        }
        if (s.includes('trending')) {
            return { color: palette.BUY, bg: `${palette.BUY}22`, border: `${palette.BUY}44` };
        }
        return { color: palette.UNAVAILABLE, bg: 'rgba(148, 163, 184, 0.12)', border: 'rgba(148, 163, 184, 0.25)' };
    };

    // Color helper for pivot levels
    const getPivotColor = (role = '', key = '') => {
        const r = String(role).toLowerCase();
        const k = String(key).toUpperCase();
        if (r === 'resistance' || k.startsWith('R')) return palette.SELL;
        if (r === 'support' || k.startsWith('S')) return palette.BUY;
        return palette.NEUTRAL;
    };

    // Risk-to-reward ratio color helper (>= 1.5 Green, 1.2 - 1.49 Yellow, < 1.2 Red)
    const getRrColor = (rr) => {
        const val = Number(rr);
        if (isNaN(val)) return palette.NEUTRAL;
        if (val >= 1.5) return palette.BUY;
        if (val >= 1.2) return palette.NEUTRAL;
        return palette.SELL;
    };

    return (
        <div
            className={styles.technicalPanelContainer}
            style={{
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
            }}
        >
            {/* Top Status Header Bar */}
            <div className={styles.technicalHeaderBar}>
                <div className={styles.headerLeftMeta}>
                    {instrument && (
                        <span className={styles.headerInstrument}>{instrument}</span>
                    )}
                    {timeframe && (
                        <span className={styles.headerTimeframe}>{timeframe}</span>
                    )}
                    {current_price !== null && current_price !== undefined && (
                        <span className={styles.headerPrice}>
                            {typeof current_price === 'number' ? current_price.toFixed(current_price < 10 ? 4 : 2) : current_price}
                        </span>
                    )}
                </div>

                <div className={styles.headerRightStatus}>
                    {/* Session Pill */}
                    <span
                        className={styles.statusPill}
                        style={{
                            color: isOpen ? palette.BUY : palette.SELL,
                            backgroundColor: isOpen ? `${palette.BUY}18` : `${palette.SELL}18`,
                            borderColor: isOpen ? `${palette.BUY}40` : `${palette.SELL}40`,
                        }}
                    >
                        <span
                            className={styles.statusDot}
                            style={{ backgroundColor: isOpen ? palette.BUY : palette.SELL }}
                        />
                        {isOpen ? dict.liveData : dict.marketClosed}
                        {!isOpen && market_session.quote_timestamp_utc && (
                            <span className={styles.statusTimestamp}>
                                ({market_session.quote_timestamp_utc})
                            </span>
                        )}
                    </span>

                    {/* Forming Candle Warning Pill */}
                    {isForming && (
                        <span
                            className={styles.formingPill}
                            title={market_session.provisional_note || dict.provisionalCandle}
                        >
                            <span className={styles.statusDot} style={{ backgroundColor: palette.NEUTRAL }} />
                            {dict.provisionalCandle}
                        </span>
                    )}
                </div>
            </div>

            {/* Summary Speedometer (Centered Large Gauge) */}
            {summary_meter && (
                <div className={styles.summaryGaugeSection}>
                    <TechnicalGaugeMeter
                        meter={{ ...summary_meter, id: 'summary' }}
                        size="lg"
                        isDark={isDark}
                        lang={language}
                    />
                </div>
            )}

            {/* 5-Category Speedometer Grid (Trend, Momentum, Volume, Volatility, Price Action) */}
            {Array.isArray(category_meters) && category_meters.length > 0 && (() => {
                const activeCatMeter = category_meters.find(
                    (cm, idx) => (cm.id || cm.title || `cat_${idx}`) === expandedCategoryKey
                );
                const activeIndicators = Array.isArray(activeCatMeter?.indicators) ? activeCatMeter.indicators : [];

                return (
                    <>
                        <div className={styles.categoryGaugesGrid}>
                            {category_meters.map((catMeter, idx) => {
                                const catKey = catMeter.id || catMeter.title || `cat_${idx}`;
                                const isCatExpanded = expandedCategoryKey === catKey;
                                return (
                                    <TechnicalGaugeMeter
                                        key={catKey}
                                        meter={catMeter}
                                        size="sm"
                                        isDark={isDark}
                                        lang={language}
                                        isExpanded={isCatExpanded}
                                        onToggleExpand={() => {
                                            setExpandedCategoryKey((prev) => (prev === catKey ? null : catKey));
                                            setSelectedIndicatorIdx(0);
                                        }}
                                    />
                                );
                            })}
                        </div>

                        {activeIndicators.length > 0 && (
                            <CategoryIndicatorsExplorer
                                indicators={activeIndicators}
                                selectedIndex={selectedIndicatorIdx}
                                onSelectIndex={setSelectedIndicatorIdx}
                                isDark={isDark}
                            />
                        )}
                    </>
                );
            })()}

            {/* Market Conditions Strip (Non-directional volatility chips) */}
            {market_conditions && Array.isArray(market_conditions.metrics) && market_conditions.metrics.length > 0 && (
                <div className={styles.marketConditionsCard}>
                    <div className={styles.sectionHeading}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10" />
                            <line x1="12" y1="20" x2="12" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="14" />
                        </svg>
                        <span>{dict.marketConditions}</span>
                        {(market_conditions.non_voting_note || market_conditions.note) && (
                            <span className={styles.headingNote}>• {market_conditions.non_voting_note || market_conditions.note}</span>
                        )}
                    </div>
                    <div className={styles.conditionChipsWrap}>
                        {market_conditions.metrics.map((m, idx) => {
                            const tagStyle = getConditionTagStyle(m.state);
                            return (
                                <div key={idx} className={styles.conditionChip}>
                                    <span className={styles.conditionName}>{m.name}:</span>
                                    <span className={styles.conditionVal}>{m.value}</span>
                                    {m.state && (
                                        <span
                                            className={styles.conditionStateBadge}
                                            style={{
                                                color: tagStyle.color,
                                                backgroundColor: tagStyle.bg,
                                                borderColor: tagStyle.border,
                                            }}
                                        >
                                            {m.state}
                                        </span>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Key Levels & Pivots Table */}
            {daily_pivots_available === false ? (
                <div className={styles.keyLevelsCard}>
                    <div className={styles.sectionHeading}>
                        <span>{dict.keyLevels}</span>
                    </div>
                    <div className={styles.headingNote} style={{ fontSize: 12.5 }}>
                        {daily_pivots_unavailable_reason || 'Standard daily pivots are unavailable for this timeframe/session.'}
                    </div>
                </div>
            ) : (key_levels && Array.isArray(key_levels.pivots) && key_levels.pivots.length > 0 && (
                <div className={styles.keyLevelsCard}>
                    <div className={styles.sectionHeading}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="4" y1="12" x2="20" y2="12" />
                            <polyline points="14 6 20 12 14 18" />
                        </svg>
                        <span>{dict.keyLevels}</span>
                    </div>
                    <div className={styles.pivotsTableResponsive}>
                        <table className={styles.pivotsTable}>
                            <thead>
                                <tr>
                                    <th>Level</th>
                                    <th>Price</th>
                                    <th>Role</th>
                                    <th>Significance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {key_levels.pivots.map((p, idx) => {
                                    const pKey = p.level_key || p.key;
                                    const pRole = p.level_type || p.role || p.label || '';
                                    const levelColor = getPivotColor(pRole, pKey);
                                    return (
                                        <tr key={idx}>
                                            <td className={styles.pivotKeyCell} style={{ color: levelColor }}>
                                                {pKey}
                                            </td>
                                            <td className={styles.pivotPriceCell}>
                                                {typeof p.price === 'number' ? p.price.toFixed(p.price < 10 ? 4 : 2) : p.price}
                                            </td>
                                            <td className={styles.pivotRoleCell} style={{ color: levelColor }}>
                                                {pRole}
                                            </td>
                                            <td className={styles.pivotSigCell}>
                                                {p.significance || ''}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            ))}

            {/* MTF Overview, Disclosures & Conditional Scenarios */}
            <TechnicalMtfOverview
                technicalUi={technicalUi}
                palette={palette}
                dict={dict}
            />

            {/* Conditional Actionable Trade Plan Card (Rendered only if trade_plan is non-null) */}
            {trade_plan && (
                <div className={styles.tradePlanCard}>
                    <div className={styles.tradePlanHeader}>
                        <span className={styles.tradePlanTitle}>{dict.tradeSetup}</span>
                        <span
                            className={styles.tradeActionBadge}
                            style={{
                                color: trade_plan.action === 'BUY' ? palette.BUY : trade_plan.action === 'SELL' ? palette.SELL : palette.NEUTRAL,
                                backgroundColor: trade_plan.action === 'BUY' ? `${palette.BUY}20` : trade_plan.action === 'SELL' ? `${palette.SELL}20` : `${palette.NEUTRAL}20`,
                                borderColor: trade_plan.action === 'BUY' ? `${palette.BUY}50` : trade_plan.action === 'SELL' ? `${palette.SELL}50` : `${palette.NEUTRAL}50`,
                            }}
                        >
                            {trade_plan.action}
                        </span>
                    </div>

                    {/* Numeric details if available */}
                    {(trade_plan.entry !== null || trade_plan.stop_loss !== null || trade_plan.take_profit !== null) && (
                        <div className={styles.tradeMetricsGrid}>
                            {trade_plan.entry !== null && trade_plan.entry !== undefined && (
                                <div className={styles.tradeMetricItem}>
                                    <span className={styles.metricLabel}>{dict.entry}</span>
                                    <span className={styles.metricValue} style={{ color: palette.BUY }}>
                                        {trade_plan.entry}
                                    </span>
                                </div>
                            )}
                            {trade_plan.stop_loss !== null && trade_plan.stop_loss !== undefined && (
                                <div className={styles.tradeMetricItem}>
                                    <span className={styles.metricLabel}>{dict.stopLoss}</span>
                                    <span className={styles.metricValue} style={{ color: palette.SELL }}>
                                        {trade_plan.stop_loss}
                                    </span>
                                </div>
                            )}
                            {trade_plan.take_profit !== null && trade_plan.take_profit !== undefined && (
                                <div className={styles.tradeMetricItem}>
                                    <span className={styles.metricLabel}>{dict.takeProfit}</span>
                                    <span className={styles.metricValue} style={{ color: palette.BUY }}>
                                        {trade_plan.take_profit}
                                    </span>
                                </div>
                            )}
                            {trade_plan.rr !== null && trade_plan.rr !== undefined && (
                                <div className={styles.tradeMetricItem}>
                                    <span className={styles.metricLabel}>{dict.riskReward}</span>
                                    <span className={styles.metricValue} style={{ color: getRrColor(trade_plan.rr) }}>
                                        {trade_plan.rr}R
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    {trade_plan.invalidation && (
                        <div className={styles.invalidationRow}>
                            <span className={styles.invalidationLabel}>{dict.invalidation}:</span>
                            <span className={styles.invalidationVal}>{trade_plan.invalidation}</span>
                        </div>
                    )}

                    {trade_plan.rationale && (
                        <div className={styles.rationaleRow}>
                            <span className={styles.rationaleLabel}>{dict.rationale}:</span>
                            <span className={styles.rationaleVal}>{trade_plan.rationale}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
