'use client';

import React, { useState, useId } from 'react';
import RenderMarkdownWithWidgets from './MarkdownWidgetRenderer';
import { buildAnalysisSegments } from '../utils/analysisSectionsHelpers';
import styles from '../aiAssistant.module.scss';

/**
 * Accessible per-section disclosure inside a completed assistant message.
 * Renders title + summary preview when collapsed and the exact ranged Markdown when expanded.
 */
export default function CollapsibleAnalysisSection({
    title,
    summary,
    summaryMarkdown,
    markdown,
    visualData,
    defaultSymbol,
    t,
}) {
    const [isOpen, setIsOpen] = useState(false);
    const panelId = useId();

    const viewLabel = t ? t('aiAssistant.viewDetails', 'View details') : 'View details';
    const hideLabel = t ? t('aiAssistant.hideDetails', 'Hide details') : 'Hide details';
    const previewMarkdown = summaryMarkdown || summary || '';

    return (
        <div className={styles.analysisSectionDisclosure}>
            {!isOpen ? (
                <div className={styles.analysisSectionPreviewCard}>
                    <div className={styles.analysisSectionPreviewHeader}>
                        <span className={styles.analysisSectionTitle}>{title}</span>
                    </div>
                    <div className={`${styles.analysisSectionSummary} ${styles.chatMarkdown}`}>
                        <RenderMarkdownWithWidgets
                            content={previewMarkdown}
                            visualData={visualData}
                            defaultSymbol={defaultSymbol}
                            isStreaming={false}
                        />
                    </div>
                    <button
                        type="button"
                        className={styles.analysisSectionToggleBtn}
                        onClick={() => setIsOpen(true)}
                        aria-expanded={false}
                        aria-controls={panelId}
                        aria-label={`${title}: ${viewLabel}`}
                    >
                        <span>{viewLabel}</span>
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                </div>
            ) : (
                <div id={panelId} className={styles.analysisSectionExpandedBody}>
                    <div className={styles.chatMarkdown}>
                        <RenderMarkdownWithWidgets
                            content={markdown}
                            visualData={visualData}
                            defaultSymbol={defaultSymbol}
                            isStreaming={false}
                        />
                    </div>
                    <button
                        type="button"
                        className={styles.analysisSectionToggleBtn}
                        onClick={() => setIsOpen(false)}
                        aria-expanded={true}
                        aria-controls={panelId}
                        aria-label={`${title}: ${hideLabel}`}
                    >
                        <span>{hideLabel}</span>
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                            style={{ transform: 'rotate(180deg)' }}
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                </div>
            )}
        </div>
    );
}

/**
 * Render finalized assistant Markdown with optional collapsible `analysis_sections`,
 * falling back to full Markdown rendering if the index is absent or invalid.
 */
export function AssistantAnswerMarkdown({
    content,
    rawText,
    analysisSections,
    isStreaming = false,
    isNewlyGenerated = false,
    isTranslated = false,
    visualData,
    defaultSymbol,
    msgKey,
    onComplete,
    t,
}) {
    const canUseSections = !isStreaming && !isTranslated && Array.isArray(analysisSections) && analysisSections.length > 0;
    const segments = canUseSections
        ? (buildAnalysisSegments(rawText, analysisSections) || buildAnalysisSegments(content, analysisSections))
        : null;

    if (segments) {
        return segments.map((seg) =>
            seg.type === 'section' ? (
                <CollapsibleAnalysisSection
                    key={`${msgKey}_${seg.key}`}
                    title={seg.title}
                    summary={seg.summary}
                    summaryMarkdown={seg.summaryMarkdown}
                    markdown={seg.markdown}
                    visualData={visualData}
                    defaultSymbol={defaultSymbol}
                    t={t}
                />
            ) : (
                <RenderMarkdownWithWidgets
                    key={`${msgKey}_${seg.key}`}
                    content={seg.content}
                    visualData={visualData}
                    defaultSymbol={defaultSymbol}
                    isStreaming={false}
                />
            )
        );
    }

    return (
        <RenderMarkdownWithWidgets
            content={content}
            visualData={visualData}
            defaultSymbol={defaultSymbol}
            isStreaming={Boolean(isNewlyGenerated)}
            onComplete={onComplete}
        />
    );
}
