'use client';

import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StudioComposerCard from './StudioComposerCard';
import InteractiveQuestionWizard from './InteractiveQuestionWizard';
import { EditPencilIcon, PlusIcon, SparklesMiniIcon } from './StudioIcons';

/**
 * Bottom docked composer bar with post-backtest actions and interactive question wizard.
 */
export default function StrategyChatComposerBar({
    t,
    isCompletedOrPostBacktest,
    onOpenModifyForm,
    latestStrategySnapshot,
    respStrategy,
    onNewChat,
    isOptionBoxDismissed,
    setIsOptionBoxDismissed,
    busy,
    isStrategyComplete,
    latestAiMessage,
    isLatestAiStreamCompleted,
    messages,
    handleSend,
    inputValue,
    setInputValue,
    placeholderText,
    typedSuggestions,
    showTypedSuggestions,
    activeSuggestionIndex,
    setActiveSuggestionIndex,
    handleKeyDown,
}) {
    return (
        <div className={styles.bottomChatInputBar}>
            {isCompletedOrPostBacktest ? (
                <div className={styles.postBacktestActionsBar}>
                    <button
                        type="button"
                        className={styles.postBacktestModifyBtn}
                        onClick={() => onOpenModifyForm?.(latestStrategySnapshot || respStrategy)}
                        title={t('strategyStudio.modifyStrategyTitle', 'Modify Strategy Parameters')}
                    >
                        <EditPencilIcon size={14} color="currentColor" />
                        <span>{t('strategyStudio.modifyStrategy', 'Modify Strategy')}</span>
                    </button>
                    <button
                        type="button"
                        className={styles.postBacktestNewChatBtn}
                        onClick={onNewChat}
                        title={t('strategyStudio.startNewChatTitle', 'Start a New Chat')}
                    >
                        <PlusIcon size={14} color="currentColor" />
                        <span>{t('strategyStudio.newChat', 'New Chat')}</span>
                    </button>
                </div>
            ) : (
                <>
                    {isOptionBoxDismissed && !busy && !isStrategyComplete && Array.isArray(latestAiMessage?.options) && latestAiMessage.options.length > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 16px', marginBottom: '6px' }}>
                            <button
                                type="button"
                                onClick={() => setIsOptionBoxDismissed(false)}
                                style={{
                                    background: 'rgba(24, 201, 139, 0.12)',
                                    border: '1px solid rgba(24, 201, 139, 0.35)',
                                    color: '#18C98B',
                                    borderRadius: '16px',
                                    padding: '4px 14px',
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                }}
                            >
                                <SparklesMiniIcon size={12} color="#18C98B" />
                                <span>{t('strategyStudio.showOptions', 'Show Options')} ({latestAiMessage.options.length})</span>
                            </button>
                        </div>
                    )}
                    {!isOptionBoxDismissed && !busy && isLatestAiStreamCompleted && !isStrategyComplete && (
                        <InteractiveQuestionWizard
                            latestAiMessage={latestAiMessage}
                            messages={messages}
                            onComplete={(summaryText, qaList) => {
                                handleSend(summaryText, { qaList });
                            }}
                            onDismiss={() => setIsOptionBoxDismissed(true)}
                            loading={busy}
                        />
                    )}
                </>
            )}
            <StudioComposerCard
                isExploreMode={false}
                input={inputValue}
                setInput={setInputValue}
                placeholder={placeholderText}
                onSend={handleSend}
                loading={busy}
                onNewChat={onNewChat}
                typedSuggestions={typedSuggestions}
                showTypedSuggestions={showTypedSuggestions}
                activeSuggestionIndex={activeSuggestionIndex}
                setActiveSuggestionIndex={setActiveSuggestionIndex}
                onKeyDown={handleKeyDown}
                t={t}
                chatLanguageCode={latestAiMessage?.language_code}
            />
        </div>
    );
}
