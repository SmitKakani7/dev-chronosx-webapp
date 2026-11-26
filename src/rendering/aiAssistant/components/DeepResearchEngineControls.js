'use client';

import React from 'react';
import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '../types/chatContracts';
import styles from '../aiAssistant.module.scss';

export default function DeepResearchEngineControls({
    chatMode,
    setChatMode,
    deepResearchEngine,
    setDeepResearchEngine,
    selectedPair,
    setSelectedPair,
    selectedTerm,
    setSelectedTerm,
    selectedTimeframe,
    setSelectedTimeframe,
    analysisOptions,
    disabled = false,
    t,
}) {
    const isDeepResearch = chatMode === CHAT_MODES.DEEP_RESEARCH;

    const handleModeToggle = (mode) => {
        if (disabled) return;
        setChatMode(mode);
        if (mode === CHAT_MODES.NORMAL && selectedPair === 'ALL') {
            setSelectedPair('XAU/USD');
        }
    };

    const handleEngineChange = (engine) => {
        if (disabled) return;
        setDeepResearchEngine(engine);
        // Auto-switch guard: if leaving macro with 'ALL', reset pair to valid instrument
        if (engine !== DEEP_RESEARCH_ENGINES.MACRO && selectedPair === 'ALL') {
            setSelectedPair('XAU/USD');
        }
    };

    return (
        <div className={styles.drControlsRoot}>
            {/* Mode Switcher Pill */}
            <div className={styles.modeSwitcherWrap}>
                <button
                    type="button"
                    className={`${styles.modeSwitchBtn} ${!isDeepResearch ? styles.modeSwitchActive : ''}`}
                    onClick={() => handleModeToggle(CHAT_MODES.NORMAL)}
                    disabled={disabled}
                >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    </svg>
                    <span>{t('aiAssistant.normalChat', 'Normal Chat')}</span>
                </button>
                <button
                    type="button"
                    className={`${styles.modeSwitchBtn} ${isDeepResearch ? styles.modeSwitchActive : ''}`}
                    onClick={() => handleModeToggle(CHAT_MODES.DEEP_RESEARCH)}
                    disabled={disabled}
                >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        <path d="M11 8v6M8 11h6" />
                    </svg>
                    <span>{t('aiAssistant.deepResearch', 'Deep Research')}</span>
                    <span className={styles.proPillBadge}>PRO</span>
                </button>
            </div>

            {/* Deep Research Engine Bar (when deep_research is active) */}
            {isDeepResearch && (
                <div className={styles.engineBar}>
                    <div className={styles.enginePills}>
                        <button
                            type="button"
                            className={`${styles.enginePill} ${deepResearchEngine === DEEP_RESEARCH_ENGINES.TECHNICAL ? styles.enginePillActive : ''}`}
                            onClick={() => handleEngineChange(DEEP_RESEARCH_ENGINES.TECHNICAL)}
                            disabled={disabled}
                        >
                            <span>Technical</span>
                        </button>
                        <button
                            type="button"
                            className={`${styles.enginePill} ${deepResearchEngine === DEEP_RESEARCH_ENGINES.FUNDAMENTAL ? styles.enginePillActive : ''}`}
                            onClick={() => handleEngineChange(DEEP_RESEARCH_ENGINES.FUNDAMENTAL)}
                            disabled={disabled}
                        >
                            <span>Fundamental</span>
                        </button>
                        <button
                            type="button"
                            className={`${styles.enginePill} ${deepResearchEngine === DEEP_RESEARCH_ENGINES.MACRO ? styles.enginePillActive : ''}`}
                            onClick={() => handleEngineChange(DEEP_RESEARCH_ENGINES.MACRO)}
                            disabled={disabled}
                        >
                            <span>Macro</span>
                        </button>
                    </div>

                    {deepResearchEngine === DEEP_RESEARCH_ENGINES.TECHNICAL && (
                        <span className={styles.engineHintCaption}>
                            {t('aiAssistant.mt5CandlesHint', 'Uses live MT5 completed candles only')}
                        </span>
                    )}
                </div>
            )}
        </div>
    );
}
