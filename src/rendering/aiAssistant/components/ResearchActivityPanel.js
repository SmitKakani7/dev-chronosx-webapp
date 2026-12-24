'use client';

import React, { useMemo } from 'react';
import { normalizeResearchProgress } from '../utils/researchActivityHelpers';
import styles from '../aiAssistant.module.scss';

const STATUS_BADGE_MAP = {
    submitting: 'In progress',
    running: 'In progress',
    reconnecting: 'Reconnecting…',
    completed: 'Completed',
    failed: 'Failed',
};

function SourceLinksList({ groups }) {
    return (
        <div className={styles.researchSourceChips}>
            {groups.map((group) => (
                <span key={group.domain} className={styles.researchDomainGroup}>
                    <a
                        href={group.primaryUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.researchSourceLink}
                        title={group.urls[0]?.title || group.primaryUrl}
                    >
                        <span>{group.domain}</span>
                        {group.urls.length > 1 && (
                            <span className={styles.researchDomainCount}>({group.urls.length})</span>
                        )}
                        <span aria-hidden="true" className={styles.researchExternalArrow}>↗</span>
                    </a>
                </span>
            ))}
        </div>
    );
}

/**
 * In-place Research Activity Panel rendered inside Deep Research assistant messages.
 * Expanded while running; collapses on completion unless user chose to keep it open.
 */
export default function ResearchActivityPanel({
    researchActivity,
    onToggleExpand,
    onHideActivity,
    onRetry,
    isRetrying = false,
}) {
    const status = researchActivity?.status || 'running';
    const isRunning = status === 'submitting' || status === 'running' || status === 'reconnecting';
    const isCompleted = status === 'completed';
    const isFailed = status === 'failed';

    const isExpanded = useMemo(() => {
        if (typeof researchActivity?.userExpandedChoice === 'boolean') {
            return researchActivity.userExpandedChoice;
        }
        return !isCompleted;
    }, [researchActivity?.userExpandedChoice, isCompleted]);

    const normalized = useMemo(
        () => normalizeResearchProgress(researchActivity?.progress),
        [researchActivity?.progress]
    );

    if (!researchActivity || researchActivity.hidden) {
        return null;
    }

    const statusBadgeText = STATUS_BADGE_MAP[status] || 'In progress';
    const hasCounts = normalized.sourcesConsidered !== null || normalized.sourcesRead !== null;
    const showSubsetCaption =
        normalized.sourcesRead !== null &&
        normalized.sourcesReadDisplayedCount > 0 &&
        normalized.sourcesRead > normalized.sourcesReadDisplayedCount;

    const liveAnnouncement = isFailed
        ? `Research activity failed: ${researchActivity.error || 'Unable to complete research.'}`
        : isCompleted
            ? 'Research activity completed.'
            : `${statusBadgeText}: ${normalized.activityLabel}`;

    const ctx = normalized.researchContext;

    return (
        <section
            className={`${styles.researchActivityCard} ${isRunning ? styles.researchActivityRunning : ''} ${isFailed ? styles.researchActivityFailed : ''}`}
            aria-label="Research activity"
        >
            {/* Polite live region for stage & status transitions without stealing focus */}
            <div className={styles.srOnlyLiveRegion} aria-live="polite" aria-atomic="true">
                {liveAnnouncement}
            </div>

            <div className={styles.researchActivityHeaderRow}>
                <button
                    type="button"
                    className={styles.researchActivityToggleBtn}
                    onClick={() => onToggleExpand && onToggleExpand(!isExpanded)}
                    aria-expanded={isExpanded}
                >
                    <span className={styles.researchActivityTitleGroup}>
                        <span
                            className={`${styles.researchStatusDot} ${isRunning ? styles.researchStatusDotPulse : ''} ${isFailed ? styles.researchStatusDotError : ''}`}
                            aria-hidden="true"
                        />
                        <span className={styles.researchActivityTitle}>Research activity</span>
                        <span
                            className={`${styles.researchStatusBadge} ${isFailed ? styles.researchStatusBadgeError : isCompleted ? styles.researchStatusBadgeDone : styles.researchStatusBadgeLive}`}
                        >
                            {statusBadgeText}
                        </span>
                    </span>
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={styles.researchChevron}
                        style={{
                            transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                        }}
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </button>

                {onHideActivity && (
                    <button
                        type="button"
                        className={styles.researchHideBtn}
                        onClick={onHideActivity}
                        title="Hide activity panel locally"
                    >
                        Hide activity
                    </button>
                )}
            </div>

            {isRunning && (
                <div
                    className={styles.researchProgressTrack}
                    role="progressbar"
                    aria-label={
                        normalized.progressPct !== null
                            ? `${normalized.progressPct}% estimated progress`
                            : 'Research in progress'
                    }
                    aria-valuenow={normalized.progressPct ?? undefined}
                    aria-valuemin={normalized.progressPct !== null ? 0 : undefined}
                    aria-valuemax={normalized.progressPct !== null ? 100 : undefined}
                >
                    {normalized.progressPct !== null ? (
                        <div
                            className={styles.researchProgressFill}
                            style={{ width: `${normalized.progressPct}%` }}
                        />
                    ) : (
                        <div className={styles.researchProgressIndeterminate} />
                    )}
                </div>
            )}

            {isExpanded && (
                <div className={styles.researchActivityBody}>
                    <div className={styles.researchStageRow}>
                        <span className={styles.researchStageText}>
                            {normalized.activityLabel}
                        </span>
                        {normalized.progressPct !== null && (
                            <span className={styles.researchEstimatedPct}>
                                {normalized.progressPct}% estimated progress
                            </span>
                        )}
                    </div>

                    {/* Cumulative activity summary (thinking_text), kept separate from the answer Markdown */}
                    {typeof researchActivity.thinkingText === 'string' && researchActivity.thinkingText.trim() && (
                        <p className={styles.researchThinkingSummary}>{researchActivity.thinkingText.trim()}</p>
                    )}

                    {ctx && (
                        <div className={styles.researchContextStrip}>
                            {ctx.instruments.length > 0 && (
                                <span className={styles.researchContextPill}>
                                    {ctx.instruments.join(', ')}
                                </span>
                            )}
                            {ctx.domains.length > 0 && (
                                <span className={styles.researchContextPill}>
                                    {ctx.domains.join(', ')}
                                </span>
                            )}
                            {(ctx.timeframes.length > 0 || ctx.timeframe) && (
                                <span className={styles.researchContextPill}>
                                    {ctx.timeframes.length > 0 ? ctx.timeframes.join(', ') : ctx.timeframe}
                                </span>
                            )}
                            {ctx.analysisPeriod && (
                                <span className={styles.researchContextPill}>
                                    {ctx.analysisPeriod}
                                </span>
                            )}
                        </div>
                    )}

                    {hasCounts && (
                        <div className={styles.researchStatsRow}>
                            {normalized.sourcesConsidered !== null && (
                                <span>{normalized.sourcesConsidered} sources considered</span>
                            )}
                            {normalized.sourcesConsidered !== null && normalized.sourcesRead !== null && (
                                <span aria-hidden="true" className={styles.researchStatsSep}>·</span>
                            )}
                            {normalized.sourcesRead !== null && (
                                <span>{normalized.sourcesRead} sources read</span>
                            )}
                        </div>
                    )}

                    {normalized.activeSourceGroups.length > 0 && (
                        <div className={styles.researchSourcesSection}>
                            <div className={styles.researchSectionLabel}>Active sources</div>
                            <SourceLinksList groups={normalized.activeSourceGroups} />
                        </div>
                    )}

                    {normalized.sourcesReadGroups.length > 0 && (
                        <div className={styles.researchSourcesSection}>
                            <div className={styles.researchSectionLabel}>Pages read</div>
                            <SourceLinksList groups={normalized.sourcesReadGroups} />
                            {showSubsetCaption && (
                                <div className={styles.researchSubsetCaption}>
                                    Showing {normalized.sourcesReadDisplayedCount} of {normalized.sourcesRead} reported sources
                                </div>
                            )}
                        </div>
                    )}

                    {normalized.sourcesFoundGroups.length > 0 && (
                        <div className={styles.researchSourcesSection}>
                            <div className={styles.researchSectionLabel}>Sources found</div>
                            <SourceLinksList groups={normalized.sourcesFoundGroups} />
                        </div>
                    )}

                    {normalized.verifiedSourceGroups.length > 0 && (
                        <div className={styles.researchSourcesSection}>
                            <div className={styles.researchSectionLabel}>Verified sources</div>
                            <SourceLinksList groups={normalized.verifiedSourceGroups} />
                        </div>
                    )}

                    {normalized.recentActivity.length > 0 && (
                        <div className={styles.researchSourcesSection}>
                            <div className={styles.researchSectionLabel}>Recent updates</div>
                            <ul className={styles.researchRecentList}>
                                {normalized.recentActivity.map((item) => (
                                    <li key={item.id} className={styles.researchRecentItem}>
                                        <span>{item.label}</span>
                                        {item.sourceGroups?.length > 0 && (
                                            <SourceLinksList groups={item.sourceGroups} />
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {isFailed && (
                        <div className={styles.researchErrorBanner} role="alert">
                            <span className={styles.researchErrorText}>
                                {researchActivity.error || 'Research job failed.'}
                            </span>
                            {onRetry && researchActivity.retryPayload && (
                                <button
                                    type="button"
                                    className={styles.researchRetryBtn}
                                    onClick={() => onRetry(researchActivity.retryPayload)}
                                    disabled={isRetrying}
                                >
                                    Retry
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
