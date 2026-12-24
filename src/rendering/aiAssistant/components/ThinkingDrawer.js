'use client';

import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from '../aiAssistant.module.scss';

/**
 * Collapsible "Thinking..." / "Thought for N seconds" drawer.
 * Streams live reasoning during event: thinking and collapses once answer deltas/done arrive.
 */
export default function ThinkingDrawer({ msg }) {
    const isLiveThinking = Boolean(msg?.isThinking);
    const hasSummary = Boolean(msg?.thinking_summary && String(msg.thinking_summary).trim().length > 0);
    const hasThinkingFlag = Boolean(msg?.think_mode === true && (hasSummary || msg?.thinking_duration_s != null || isLiveThinking));

    const [expanded, setExpanded] = useState(isLiveThinking);

    useEffect(() => {
        if (isLiveThinking) {
            setExpanded(true);
        } else if (msg?.content || !msg?.isStreaming) {
            setExpanded(false);
        }
    }, [isLiveThinking, Boolean(msg?.content), Boolean(msg?.isStreaming)]);

    if (!isLiveThinking && !hasSummary && !hasThinkingFlag) {
        return null;
    }

    const durationSec = typeof msg?.thinking_duration_s === 'number' && !isNaN(msg.thinking_duration_s)
        ? Math.max(1, Math.round(msg.thinking_duration_s))
        : null;

    const headerLabel = isLiveThinking
        ? 'Thinking...'
        : durationSec !== null
            ? `Thought for ${durationSec} ${durationSec === 1 ? 'second' : 'seconds'}`
            : 'Thought process';

    return (
        <div className={styles.thinkingDrawerContainer}>
            <button
                type="button"
                className={`${styles.thinkingDrawerHeader} ${isLiveThinking ? styles.thinkingDrawerLive : ''}`}
                onClick={() => hasSummary && setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                disabled={!hasSummary && !isLiveThinking}
            >
                <span className={styles.thinkingDrawerTitleRow}>
                    <span className={`${styles.thinkingIconDot} ${isLiveThinking ? styles.thinkingIconPulse : ''}`} />
                    <span>{headerLabel}</span>
                </span>
                {hasSummary && (
                    <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                            transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.18s ease',
                        }}
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                )}
            </button>

            {expanded && hasSummary && (
                <div className={styles.thinkingDrawerBody}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {String(msg.thinking_summary)}
                    </ReactMarkdown>
                </div>
            )}
        </div>
    );
}

