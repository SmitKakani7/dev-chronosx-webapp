'use client';

import React from 'react';
import styles from '../aiAssistant.module.scss';

export default function DynamicActionsView({
    dynamicOptions = [],
    ctaButtons = [],
    followUpQuestions = [],
    onOptionClick,
    onFollowUpClick,
    disabled = false
}) {
    const optionsToRender = (Array.isArray(dynamicOptions) && dynamicOptions.length > 0)
        ? dynamicOptions
        : (Array.isArray(ctaButtons) ? ctaButtons : []);

    const hasOptions = optionsToRender.length > 0;
    const hasFollowUps = Array.isArray(followUpQuestions) && followUpQuestions.length > 0;

    if (!hasOptions && !hasFollowUps) return null;

    return (
        <div className={styles.dynamicActionsContainer}>
            {/* Dynamic Decision Options */}
            {hasOptions && (
                <div className={styles.decisionOptionsSection}>
                    <div className={styles.dynamicSectionHeader}>
                        <span>Choose Decision Basis:</span>
                    </div>
                    <div className={styles.dynamicOptionsGrid}>
                        {optionsToRender.map((opt, idx) => {
                            const label = opt.label || opt.value || `Option ${idx + 1}`;
                            const value = opt.value || opt.label;
                            const isDeep = Boolean(
                                opt.analysis_type === 'deep' ||
                                (typeof label === 'string' && label.toLowerCase().includes('deep')) ||
                                (typeof value === 'string' && value.toLowerCase().includes('deep'))
                            );
                            const analysisType = opt.analysis_type || (isDeep ? 'deep' : undefined);

                            return (
                                <button
                                    key={`dyn-opt-${idx}`}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onOptionClick && onOptionClick(value, isDeep, analysisType)}
                                    className={styles.dynamicOptionCard}
                                >
                                    <span className={styles.dynamicOptionLabel}>{label}</span>
                                    <span className={styles.dynamicOptionArrow}>&rarr;</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Dynamic Follow-Up Questions */}
            {hasFollowUps && (
                <div className={`${styles.followUpsSection} ${styles.followUpsSectionHighlighted}`}>
                    <div className={`${styles.dynamicSectionHeader} ${styles.followUpHeaderHighlighted}`}>
                        <span className={styles.followUpHeaderGlow}>
                            <span className={styles.followUpSparkleDot}>✦</span>
                            <span>SUGGESTED NEXT QUESTIONS:</span>
                        </span>
                    </div>
                    <div className={styles.followUpChipsRow}>
                        {followUpQuestions.map((question, qIdx) => {
                            if (!question || typeof question !== 'string') return null;
                            return (
                                <button
                                    key={`followup-${qIdx}`}
                                    type="button"
                                    disabled={disabled}
                                    onClick={() => onFollowUpClick && onFollowUpClick(question)}
                                    className={`${styles.followUpChip} ${styles.followUpChipHighlighted}`}
                                >
                                    <span className={styles.followUpBulbIcon}>💡</span>
                                    <span className={styles.followUpText}>{question}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
