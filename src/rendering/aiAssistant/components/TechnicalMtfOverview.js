'use client';

import React from 'react';
import { getMarketSignalColor, getMarketStatusColor } from '@/lib/marketStatusColors';
import styles from '../aiAssistant.module.scss';

/**
 * Renders Multi-Timeframe Overview (per_timeframe_values, roles, conflicts, disclosures)
 * and Conditional Execution Scenarios (buy/sell) inside TechnicalAnalysisPanel.
 */
export default function TechnicalMtfOverview({
    technicalUi,
    palette,
    dict,
}) {
    if (!technicalUi) return null;

    const {
        mtf_enabled,
        mtf_overview,
        user_role_labels: topRoleLabels,
        timeframe_roles: topTfRoles,
        unsupported_requested_timeframes = [],
        omitted_requested_timeframes = [],
        unanalyzed_requested_timeframes = [],
        role_order_notes = [],
        scenarios,
    } = technicalUi;

    const perTfValues = mtf_overview?.per_timeframe_values || {};
    const tfKeys = Object.keys(perTfValues);
    const roleLabels = mtf_overview?.user_role_labels || topRoleLabels || {};
    const tfRoles = mtf_overview?.timeframe_roles || topTfRoles || {};
    const isComparison = (mtf_overview?.role_assignment_mode || technicalUi.role_assignment_mode) === 'comparison' || Object.keys(tfRoles).length === 0;

    const omittedAll = [
        ...(Array.isArray(omitted_requested_timeframes) ? omitted_requested_timeframes : []),
        ...(Array.isArray(mtf_overview?.omitted_requested_timeframes) ? mtf_overview.omitted_requested_timeframes : []),
    ];
    const unsupportedAll = Array.isArray(unsupported_requested_timeframes) ? unsupported_requested_timeframes : [];
    const unanalyzedAll = Array.isArray(unanalyzed_requested_timeframes) ? unanalyzed_requested_timeframes : [];
    const orderNotes = [
        ...(Array.isArray(role_order_notes) ? role_order_notes : []),
        ...(Array.isArray(mtf_overview?.role_order_notes) ? mtf_overview.role_order_notes : []),
    ];

    const hasConfluenceScore = typeof mtf_overview?.confluence_score === 'number' && !isNaN(mtf_overview.confluence_score);

    const formatRole = (tf) => {
        if (roleLabels[tf]) return roleLabels[tf];
        if (tfRoles[tf]) return String(tfRoles[tf]).replace(/_/g, ' ');
        return isComparison ? 'Comparison' : '';
    };

    const renderScenarioCard = (side, scenario) => {
        if (!scenario || scenario.status === 'not_requested') return null;
        const isActionable = scenario.status === 'confirmed' || scenario.status === 'conditional';
        const sideLabel = side === 'buy' ? 'BUY' : 'SELL';
        const sideColor = side === 'buy' ? palette.BUY : palette.SELL;

        return (
            <div key={side} className={styles.tradePlanCard} style={{ marginTop: 10 }}>
                <div className={styles.tradePlanHeader}>
                    <span className={styles.tradePlanTitle}>{sideLabel} Scenario</span>
                    <span
                        className={styles.tradeActionBadge}
                        style={{
                            color: isActionable ? sideColor : palette.UNAVAILABLE,
                            backgroundColor: isActionable ? `${sideColor}20` : 'rgba(148,163,184,0.12)',
                            borderColor: isActionable ? `${sideColor}50` : 'rgba(148,163,184,0.28)',
                        }}
                    >
                        {String(scenario.status || 'unavailable').replace(/_/g, ' ').toUpperCase()}
                    </span>
                </div>

                {isActionable ? (
                    <div className={styles.tradeMetricsGrid}>
                        {scenario.entry !== null && scenario.entry !== undefined && (
                            <div className={styles.tradeMetricItem}>
                                <span className={styles.metricLabel}>{dict.entry}</span>
                                <span className={styles.metricValue}>{scenario.entry}</span>
                            </div>
                        )}
                        {scenario.stop_loss !== null && scenario.stop_loss !== undefined && (
                            <div className={styles.tradeMetricItem}>
                                <span className={styles.metricLabel}>{dict.stopLoss}</span>
                                <span className={styles.metricValue} style={{ color: palette.SELL }}>{scenario.stop_loss}</span>
                            </div>
                        )}
                        {scenario.take_profit !== null && scenario.take_profit !== undefined && (
                            <div className={styles.tradeMetricItem}>
                                <span className={styles.metricLabel}>{dict.takeProfit}</span>
                                <span className={styles.metricValue} style={{ color: palette.BUY }}>{scenario.take_profit}</span>
                            </div>
                        )}
                        {scenario.rr !== null && scenario.rr !== undefined && (
                            <div className={styles.tradeMetricItem}>
                                <span className={styles.metricLabel}>{dict.riskReward}</span>
                                <span className={styles.metricValue}>{scenario.rr}R</span>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className={styles.rationaleRow}>
                        {scenario.reason && <div className={styles.rationaleVal}>{scenario.reason}</div>}
                        {scenario.watch_level !== null && scenario.watch_level !== undefined && (
                            <div className={styles.invalidationRow}>
                                <span className={styles.invalidationLabel}>Watch Level:</span>
                                <span className={styles.invalidationVal}>{scenario.watch_level}</span>
                            </div>
                        )}
                    </div>
                )}

                {scenario.invalidation && (
                    <div className={styles.invalidationRow}>
                        <span className={styles.invalidationLabel}>{dict.invalidation}:</span>
                        <span className={styles.invalidationVal}>{scenario.invalidation}</span>
                    </div>
                )}
            </div>
        );
    };

    return (
        <>
            {/* Multi-Timeframe Overview Matrix */}
            {mtf_enabled && mtf_overview && tfKeys.length > 0 && (
                <div className={styles.keyLevelsCard} style={{ marginTop: 12 }}>
                    <div className={styles.sectionHeading} style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                        <span>Multi-Timeframe Overview</span>
                        <span className={styles.headingNote}>
                            {hasConfluenceScore
                                ? `Agreement Index: ${mtf_overview.confluence_score.toFixed(2)}${mtf_overview.confluence_label ? ` (${mtf_overview.confluence_label})` : ''}`
                                : (mtf_overview.alignment_state ? `Alignment: ${String(mtf_overview.alignment_state).replace(/_/g, ' ')}` : '')}
                        </span>
                    </div>
                    <div className={styles.pivotsTableResponsive}>
                        <table className={styles.pivotsTable}>
                            <thead>
                                <tr>
                                    <th>TF</th>
                                    <th>Role</th>
                                    <th>Signal</th>
                                    <th>RSI (14)</th>
                                    <th>Trend</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tfKeys.map((tf) => {
                                    const row = perTfValues[tf] || {};
                                    const sig = String(row.overall_signal || row.status || '—').toUpperCase();
                                    return (
                                        <tr key={tf}>
                                            <td className={styles.pivotKeyCell}>{tf}</td>
                                            <td className={styles.pivotSigCell}>{formatRole(tf) || '—'}</td>
                                            <td className={styles.pivotRoleCell} style={{ color: getMarketSignalColor(sig) }}>{sig}</td>
                                            <td className={styles.pivotPriceCell}>{row.rsi_14 ?? '—'}</td>
                                            <td className={styles.pivotSigCell} style={{ color: getMarketStatusColor(row.trend_state) }}>{row.trend_state || '—'}</td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MTF Disclosures */}
            {(omittedAll.length > 0 || unsupportedAll.length > 0 || unanalyzedAll.length > 0 || mtf_overview?.mtf_partial || orderNotes.length > 0) && (
                <div className={styles.headingNote} style={{ marginTop: 8, fontSize: 12, opacity: 0.85 }}>
                    {omittedAll.length > 0 && <div>Omitted timeframes (max 3): {Array.from(new Set(omittedAll)).join(', ')}</div>}
                    {unsupportedAll.length > 0 && <div>Unsupported timeframes skipped: {Array.from(new Set(unsupportedAll)).join(', ')}</div>}
                    {unanalyzedAll.length > 0 && <div>Unanalyzed timeframes: {Array.from(new Set(unanalyzedAll)).join(', ')}</div>}
                    {mtf_overview?.mtf_partial && <div>Partial MTF: one secondary timeframe was unavailable; remaining weights were renormalized.</div>}
                    {orderNotes.map((n, i) => <div key={i}>{n}</div>)}
                </div>
            )}

            {/* Conditional Scenarios (buy / sell) */}
            {scenarios && (
                <>
                    {renderScenarioCard('buy', scenarios.buy)}
                    {renderScenarioCard('sell', scenarios.sell)}
                </>
            )}
        </>
    );
}
