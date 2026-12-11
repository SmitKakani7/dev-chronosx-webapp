'use client';

import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StudioComposerCard from './StudioComposerCard';
import WhatToIncludePopup from './WhatToIncludePopup';
import { CpuChipIcon, SparklesMiniIcon, CloseXIcon } from './StudioIcons';
import { EXPLORE_TAGLINES } from '../utils/chatUiHelpers';

/**
 * Initial explore home screen for Strategy Copilot when no messages exist yet.
 */
export default function StrategyExploreHome({
    t,
    taglineIndex,
    taglineFading,
    dynamicGreeting,
    userName,
    inputValue,
    setInputValue,
    placeholderText,
    onSend,
    busy,
    typedSuggestions,
    showTypedSuggestions,
    activeSuggestionIndex,
    setActiveSuggestionIndex,
    onKeyDown,
    isWhatToIncludeOpen,
    setIsWhatToIncludeOpen,
    isStrategyMenuOpen,
    setIsStrategyMenuOpen,
    onAppendPromptText,
    strategyMenuRef,
    dynamicOptions,
}) {
    return (
        <div className={styles.studioHomeWrapper}>
            <div className={`${styles.exploreHeroArea} ${(isWhatToIncludeOpen || isStrategyMenuOpen) ? styles.exploreHeroAreaWithPopup : ''}`}>
                <div className={styles.rotatingTaglineWrap}>
                    <div className={`${styles.taglineText} ${taglineFading ? styles.taglineFadeOut : styles.taglineFadeIn}`}>
                        {t(`strategyStudio.tagline${taglineIndex}`, EXPLORE_TAGLINES[taglineIndex])}
                    </div>
                </div>

                <h1 className={styles.greetingTitleLarge}>{dynamicGreeting}</h1>
                <div className={styles.greetingSubName}>{userName}</div>

                <StudioComposerCard
                    isExploreMode={true}
                    input={inputValue}
                    setInput={setInputValue}
                    placeholder={placeholderText}
                    onSend={onSend}
                    loading={busy}
                    onNewChat={null}
                    typedSuggestions={typedSuggestions}
                    showTypedSuggestions={showTypedSuggestions}
                    activeSuggestionIndex={activeSuggestionIndex}
                    setActiveSuggestionIndex={setActiveSuggestionIndex}
                    onKeyDown={onKeyDown}
                    t={t}
                />

                <div className={styles.categoryChipsRow}>
                    <button
                        type="button"
                        className={`${styles.categoryChipBtn} ${isWhatToIncludeOpen ? styles.activeChip : ''}`}
                        onClick={() => {
                            setIsWhatToIncludeOpen((prev) => !prev);
                            setIsStrategyMenuOpen(false);
                        }}
                    >
                        <SparklesMiniIcon size={13} color="#00B7FF" />
                        <span>{t('strategyStudio.whatToInclude', 'What to include')}</span>
                    </button>
                    <button
                        type="button"
                        className={`${styles.categoryChipBtn} ${isStrategyMenuOpen ? styles.activeChip : ''}`}
                        onClick={() => {
                            setIsStrategyMenuOpen((prev) => !prev);
                            setIsWhatToIncludeOpen(false);
                        }}
                    >
                        <CpuChipIcon size={13} color="#00B7FF" />
                        <span>{t('strategyStudio.strategyBtn', 'Strategy')}</span>
                    </button>
                </div>

                <WhatToIncludePopup
                    isOpen={isWhatToIncludeOpen}
                    onClose={() => setIsWhatToIncludeOpen(false)}
                    onAppendText={onAppendPromptText}
                />

                {isStrategyMenuOpen && (
                    <div ref={strategyMenuRef} className={styles.strategyMenuPopup}>
                        <div className={styles.popupHeader}>
                            <div className={styles.popupHeaderTitle}>
                                <CpuChipIcon size={15} color="#00B7FF" />
                                <span>{t('strategyStudio.strategyBtn', 'Strategy')}</span>
                            </div>
                            <button
                                type="button"
                                className={styles.popupCloseBtn}
                                onClick={() => setIsStrategyMenuOpen(false)}
                                title={t('topbar.cancel', 'Close')}
                            >
                                <CloseXIcon size={14} />
                            </button>
                        </div>
                        <div className={styles.popupOptionsList}>
                            {dynamicOptions.map((opt, optIdx) => (
                                <button
                                    key={optIdx}
                                    type="button"
                                    className={styles.popupOptionItem}
                                    onClick={() => {
                                        setIsStrategyMenuOpen(false);
                                        setInputValue(opt);
                                    }}
                                >
                                    <SparklesMiniIcon size={14} color="#00B7FF" />
                                    <span>{opt}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
