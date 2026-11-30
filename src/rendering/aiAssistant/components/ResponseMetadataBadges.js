'use client';

import React from 'react';
import styles from '../aiAssistant.module.scss';

export default function ResponseMetadataBadges({
    chatMode,
    deepResearchType,
    timeframe,
    analysisPeriod,
    instrument,
    intentCategory,
    dataFreshness,
    dataConflicts,
    streamingStage,
    isStreaming,
    t
}) {
    const isDr = chatMode === 'deep_research';

    const formatStageLabel = (stage) => {
        if (!stage) return 'Thinking...';
        if (typeof stage === 'string') return stage;
        return stage.detail || stage.stage || 'Thinking...';
    };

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
                        {timeframe ? ` • ${timeframe}` : (analysisPeriod ? ` • ${analysisPeriod.replace('_', ' ').toUpperCase()}` : '')}
                    </span>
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
