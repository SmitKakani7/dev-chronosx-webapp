'use client';

import React from 'react';
import styles from '../aiAssistant.module.scss';

const PERIOD_LABELS = {
    short_term: 'Short-term',
    mid_term: 'Medium-term',
    long_term: 'Long-term',
};

const SOURCE_TOOLTIPS = {
    ui_selector: 'from your chart bar',
    user_text: 'you asked for it',
    history: 'same as before',
    inferred_from_wording: 'matched to your wording',
};

const DOMAIN_LABELS = {
    technical: 'Chart',
    news: 'News',
    fundamental: 'Fundamental',
    macro: 'Macro',
};

export default function ResponseMetadataBadges({
    chatMode,
    deepResearchType,
    queryType,
    timeframe,
    anchorTimeframe,
    analyzedTimeframes,
    userRoleLabels,
    analysisPeriod,
    analysisPeriods,
    timeframeSource,
    requestedDomains,
    instrument,
    intentCategory,
    dataFreshness,
    dataConflicts,
    streamingStage,
    isStreaming,
    t
}) {
    const isDr = chatMode === 'deep_research';
    const isClarification = [
        'pair_mismatch_clarification',
        'slot_clarification',
        'slot_clarification_followup',
    ].includes(queryType);

    const formatStageLabel = (stage) => {
        if (!stage) return 'Thinking...';
        if (typeof stage === 'string') return stage;
        return stage.detail || stage.stage || 'Thinking...';
    };

    // Build settings line parts (Section 5)
    const settingsParts = [];
    if (!isStreaming && !isClarification) {
        if (userRoleLabels && typeof userRoleLabels === 'object' && Object.keys(userRoleLabels).length > 0) {
            settingsParts.push(
                Object.entries(userRoleLabels)
                    .map(([tf, role]) => `${tf} ${role}`)
                    .join(' · ')
            );
        } else if (Array.isArray(analyzedTimeframes) && analyzedTimeframes.length > 0) {
            settingsParts.push(analyzedTimeframes.join(' · '));
        } else if (anchorTimeframe || timeframe) {
            settingsParts.push(`Chart: ${anchorTimeframe || timeframe}`);
        }

        if (Array.isArray(analysisPeriods) && analysisPeriods.length > 0) {
            settingsParts.push(
                analysisPeriods.map((p) => PERIOD_LABELS[p] || p.replace(/_/g, ' ')).join(' · ')
            );
        } else if (analysisPeriod) {
            settingsParts.push(PERIOD_LABELS[analysisPeriod] || analysisPeriod.replace(/_/g, ' '));
        }

        if (Array.isArray(requestedDomains) && requestedDomains.length > 0) {
            settingsParts.push(
                requestedDomains.map((d) => DOMAIN_LABELS[d] || d).join(' + ')
            );
        }
    }

    const tfTooltip = timeframeSource ? (SOURCE_TOOLTIPS[timeframeSource] || timeframeSource) : undefined;

    return (
        <div className={styles.responseBadgesRow}>
            {/* Live Streaming Stage Pill */}
            {isStreaming && (
                <div className={styles.streamingStatusPill}>
                    <div className={styles.stageLoadingDots}>
                        <span />
                        <span />
                        <span />
                    </div>
                    <span>{formatStageLabel(streamingStage)}</span>
                </div>
            )}

            {/* Mode & Engine Pill */}
            {!isStreaming && isDr && (
                <div className={styles.drBadgePill}>
                    <span className={styles.drBadgeIcon}>🔬</span>
                    <span className={styles.drBadgeText}>
                        Deep Research • {deepResearchType ? deepResearchType.toUpperCase() : 'TECHNICAL'}
                        {instrument ? ` • ${instrument}` : ''}
                        {Array.isArray(analyzedTimeframes) && analyzedTimeframes.length > 0
                            ? ` • ${analyzedTimeframes.join(', ')}`
                            : (timeframe ? ` • ${timeframe}` : (analysisPeriod ? ` • ${analysisPeriod.replace('_', ' ').toUpperCase()}` : ''))}
                    </span>
                </div>
            )}

            {/* Settings Used Line */}
            {!isStreaming && !isClarification && settingsParts.length > 0 && (
                <div className={styles.settingsSummaryPill} title={tfTooltip}>
                    <span>{settingsParts.join(' · ')}</span>
                </div>
            )}

            {/* Intent Category Badge */}
            {!isStreaming && intentCategory && !['greeting', 'conversational', 'clarification'].includes(intentCategory) && (
                <div className={styles.intentBadgePill}>
                    <span>{intentCategory.replace(/_/g, ' ')}</span>
                </div>
            )}

            {/* Data Freshness Indicator */}
            {!isStreaming && dataFreshness && (
                <div className={styles.freshnessBadgePill} title={`Data verified at ${dataFreshness}`}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                    </svg>
                    <span>Live data</span>
                </div>
            )}

            {/* Data Conflict Warning Pill */}
            {!isStreaming && Array.isArray(dataConflicts) && dataConflicts.length > 0 && (
                <div className={styles.conflictBadgePill} title="Data sources showed minor divergence">
                    <span>⚠️ Sources divergent</span>
                </div>
            )}
        </div>
    );
}
