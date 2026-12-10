'use client';

import React, { useRef, useEffect, useState, useMemo } from 'react';

import SymbolIcon from '@/icons/symbolIcon';
import TickerSearchDropdown from '@/components/TickerSearchDropdown';
import DownIcon from '@/icons/downIcon';
import AttachmentDraft from '../AttachmentDraft';
import { BrainIcon } from '@/icons/visionIcons';
import { SparklesMiniIcon } from '@/rendering/strategyStudio/components/StudioIcons';
import TimeframeSelector from './TimeframeSelector';
import TermSelector from './TermSelector';
import { CHAT_MODES, DEEP_RESEARCH_ENGINES, DR_TIMEFRAMES, DR_DEFAULT_INSTRUMENTS, ANALYSIS_PERIODS } from '../types/chatContracts';
import { isAttachmentBlockingSend } from '../utils/chartAttachmentHelpers';
import { toast } from '@/components/toast';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { getToolCreditCost } from '@/lib/toolCredits';
import styles from '../aiAssistant.module.scss';

export default function ChatInputBar({
    textareaRef,
    chatInput,
    setChatInput,
    handleSendChatMessage,
    handlePaste,
    handleDrop,
    pendingRequest,
    queuedCount = 0,
    activeAnalysisMode,
    setActiveAnalysisMode,
    activeAnalysisModes = [],
    toggleAnalysisMode,
    removeAnalysisMode,
    selectedTerm = null,
    setSelectedTerm,
    selectedPair,
    setSelectedPair,
    selectedTimeframe = '15m',
    setSelectedTimeframe,
    attachmentDraft,
    setAttachmentDraft,
    setPreviewAttachment,
    fileInputRef,
    handleFileSelect,
    attachDropdownRef,
    attachDropdownOpen,
    setAttachDropdownOpen,
    dropdownRef,
    dropdownOpen,
    setDropdownOpen,
    handleGenerateFromImageClick,
    handleDeepAnalysisClick,
    handleMacroNewsClick,
    chatMode = CHAT_MODES.NORMAL,
    setChatMode,
    deepResearchEngine = DEEP_RESEARCH_ENGINES.TECHNICAL,
    setDeepResearchEngine,
    analysisOptions,
    hasUserPickedTimeframe = false,
    highlightPairSelector = false,
    setHighlightPairSelector,
    thinkMode = false,
    setThinkMode,
    isDark,
    t
}) {
    const baseInputRef = useRef('');
    const [isInputFocused, setIsInputFocused] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
    const [creditCost, setCreditCost] = useState(null);

    useEffect(() => {
        let active = true;
        getToolCreditCost('/market-assistant').then((cost) => {
            if (active) setCreditCost(cost);
        });
        return () => { active = false; };
    }, []);

    const modes = useMemo(() => {
        if (Array.isArray(activeAnalysisModes) && activeAnalysisModes.length > 0) {
            return activeAnalysisModes;
        }
        return activeAnalysisMode ? [activeAnalysisMode] : [];
    }, [activeAnalysisModes, activeAnalysisMode]);

    const isDeep = modes.includes('deep');
    const isDr = isDeep;
    const isFundamental = modes.includes('news') || modes.includes('fundamental');

    const showPairDropdown = true;
    const showTimeframeDropdown = false;
    const showTermSelector = false;

    const pairLabel = selectedPair || 'Gold';

    const promptPool = useMemo(() => {
        return [
            `Should I buy or sell ${pairLabel} right now?`,
            `Give me ${pairLabel} buy or sell signal with entry, SL, and TP`,
            `Give me ${pairLabel} 15m technical analysis`,
            `What is the EMA trend and buy/sell bias for ${pairLabel}?`,
            `Is 20/50 EMA showing a bullish or bearish crossover on ${pairLabel}?`,
            `What is the 9/21 EMA trend-following momentum for ${pairLabel}?`,
            `What is the 200 EMA long-term trend direction for ${pairLabel}?`,
            `What are the key support and resistance levels for ${pairLabel}?`,
            `What is the current RSI and MACD buy/sell bias for ${pairLabel}?`,
            `Is ${pairLabel} overbought or oversold on RSI(14)?`,
            `Analyze Bollinger Bands volatility and squeeze for ${pairLabel}`,
            `Show latest financial news, macro drivers and catalysts for ${pairLabel}`,
            `Calculate pivot points and key trade levels for ${pairLabel}`,
            `Deep Market Analysis & risk-to-reward trade setup for ${pairLabel}`,
            `Give me ${pairLabel} 1m scalping technical analysis`,
            `Give me ${pairLabel} 5m intraday buy or sell outlook`,
            `Give me ${pairLabel} 1h swing trade setup with key levels`,
            `Give me ${pairLabel} 4h high-conviction trade setup`,
            `Check volume confirmation and order flow for ${pairLabel}`,
            `Analyze candlestick price action and momentum for ${pairLabel}`,
            `What is the ATR volatility and stop loss distance for ${pairLabel}?`
        ];
    }, [pairLabel]);

    const typedSuggestions = useMemo(() => {
        const trimmed = (chatInput || '').trim().toLowerCase();
        if (!trimmed) return [];
        return promptPool.filter((opt) => {
            const optLower = opt.toLowerCase();
            return optLower.includes(trimmed) && optLower !== trimmed;
        }).slice(0, 5);
    }, [chatInput, promptPool]);

    const showTypedSuggestions = !isDismissed && isInputFocused && typedSuggestions.length > 0;

    const { isListening, toggleListening, stopListening } = useSpeechToText({
        onStart: () => {
            baseInputRef.current = chatInput ? `${chatInput.trim()} ` : '';
            if (textareaRef?.current) {
                textareaRef.current.focus();
            }
        },
        onResult: (spokenText) => {
            if (typeof spokenText !== 'string') return;
            const combined = `${baseInputRef.current}${spokenText}`.slice(0, 500);
            setChatInput(combined);
            if (textareaRef?.current) {
                textareaRef.current.value = combined;
                textareaRef.current.style.height = 'auto';
                const scrollH = textareaRef.current.scrollHeight;
                const newHeight = Math.min(Math.max(scrollH, 44), 115);
                textareaRef.current.style.height = `${newHeight}px`;
            }
        }
    });

    const handleVoiceClick = () => {
        baseInputRef.current = chatInput ? `${chatInput.trim()} ` : '';
        toggleListening();
    };

    // Auto-grow input up to 4-5 lines (~115px), then scroll
    useEffect(() => {
        if (textareaRef?.current) {
            textareaRef.current.style.height = 'auto';
            const scrollH = textareaRef.current.scrollHeight;
            const newHeight = Math.min(Math.max(scrollH, 44), 115);
            textareaRef.current.style.height = `${newHeight}px`;
        }
    }, [chatInput, textareaRef]);
    const getPlaceholderText = () => {
        if (pendingRequest) {
            const rawWait = t('aiAssistant.waitingResponse', 'Please wait for response to complete...');
            return (!rawWait || rawWait === 'aiAssistant.waitingResponse') ? 'Please wait for response to complete...' : rawWait;
        }
        if (activeAnalysisMode === 'deep') {
            const raw = t('aiAssistant.deepPlaceholder', 'Ask for deep technical structure, key levels, trade setup for {{pair}}...', { pair: selectedPair || t('aiAssistant.chatInputBar.market', 'market') });
            if (!raw || raw === 'aiAssistant.deepPlaceholder') {
                return t('aiAssistant.deepPlaceholder', 'Ask for deep technical structure, key levels, trade setup for {{pair}}...', { pair: selectedPair || t('aiAssistant.chatInputBar.market', 'market') });
            }
            return raw.replace('{pair}', selectedPair || t('aiAssistant.chatInputBar.market', 'market'));
        }
        if (activeAnalysisMode === 'news') {
            const raw = t('aiAssistant.newsPlaceholder', 'Ask about economic events, catalysts, news sentiment...');
            return (!raw || raw === 'aiAssistant.newsPlaceholder') ? 'Ask about economic events, catalysts, news sentiment...' : raw;
        }
        if (activeAnalysisMode === 'image') {
            const raw = t('aiAssistant.imagePlaceholder', 'Ask about technical patterns and diagnosis on this chart...');
            return (!raw || raw === 'aiAssistant.imagePlaceholder') ? 'Ask about technical patterns and diagnosis on this chart...' : raw;
        }
        const raw = t('aiAssistant.askAnythingPlaceholder', 'Ask anything about forex trading, chart and strategies...');
        return (!raw || raw === 'aiAssistant.askAnythingPlaceholder') ? 'Ask anything about forex trading, chart and strategies...' : raw;
    };

    return (
        <div className={styles.chatInputBarWrapper}>
            <div
                className={styles.inputArea}
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
            >
                {/* As-you-type Suggestions Dropdown */}
            {showTypedSuggestions && (
                <div className={`${styles.typedSuggestionDropdown} ${styles.typedSuggestionDropdownAbove}`}>
                    {typedSuggestions.map((sug, i) => (
                        <button
                            key={i}
                            type="button"
                            className={`${styles.typedSuggestionItem} ${i === activeSuggestionIndex ? styles.typedSuggestionActive : ''}`}
                            onMouseEnter={() => setActiveSuggestionIndex(i)}
                            onMouseDown={(e) => {
                                e.preventDefault();
                                setChatInput(sug);
                                setActiveSuggestionIndex(0);
                                setIsDismissed(true);
                                if (textareaRef?.current) textareaRef.current.focus();
                            }}
                        >
                            <div className={styles.suggestionIconWrap}>
                                <SparklesMiniIcon size={14} color="#18C98B" />
                            </div>
                            <span className={styles.suggestionText}>{sug}</span>
                            <span className={styles.suggestionHintBadge}>Tab</span>
                        </button>
                    ))}
                </div>
            )}

            {attachmentDraft && (
                <AttachmentDraft
                    attachment={attachmentDraft}
                    onRemove={() => setAttachmentDraft(null)}
                    onPreview={(att) => setPreviewAttachment(att)}
                />
            )}
            <textarea
                ref={textareaRef}
                placeholder={getPlaceholderText()}
                className={`${styles.textarea} ${pendingRequest ? styles.textareaDisabled : ''}`}
                value={chatInput}
                maxLength={500}
                disabled={pendingRequest}
                onFocus={() => {
                    setIsInputFocused(true);
                    setIsDismissed(false);
                }}
                onBlur={() => {
                    setTimeout(() => setIsInputFocused(false), 200);
                }}
                onChange={(e) => {
                    setIsDismissed(false);
                    setActiveSuggestionIndex(0);
                    setChatInput(e.target.value.trimStart().slice(0, 500));
                }}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                    if (showTypedSuggestions && typedSuggestions.length > 0) {
                        if (e.key === 'ArrowDown') {
                            e.preventDefault();
                            setActiveSuggestionIndex((prev) => (prev + 1) % typedSuggestions.length);
                            return;
                        }
                        if (e.key === 'ArrowUp') {
                            e.preventDefault();
                            setActiveSuggestionIndex((prev) => (prev - 1 + typedSuggestions.length) % typedSuggestions.length);
                            return;
                        }
                        if (e.key === 'Tab') {
                            e.preventDefault();
                            const chosen = typedSuggestions[activeSuggestionIndex] || typedSuggestions[0];
                            if (chosen) {
                                setChatInput(chosen);
                                setActiveSuggestionIndex(0);
                                setIsDismissed(true);
                            }
                            return;
                        }
                        if (e.key === 'Escape') {
                            e.preventDefault();
                            setIsDismissed(true);
                            return;
                        }
                    }
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        if (pendingRequest || isAttachmentBlockingSend(attachmentDraft)) return;
                        if (isListening) stopListening();
                        setIsDismissed(true);
                        handleSendChatMessage();
                    }
                }}
            />
            <div className={styles.inputFooter}>
                <div className={styles.leftInputControls}>
                    {/* Floating Attachment Dropdown Menu */}
                    <div className={styles.attachDropdownContainer} ref={attachDropdownRef}>
                        <button
                            type="button"
                            className={`${styles.attachPlusBtn} ${attachDropdownOpen ? styles.attachPlusActive : ''}`}
                            onClick={() => {
                                if (pendingRequest) return;
                                setAttachDropdownOpen(!attachDropdownOpen);
                            }}
                            disabled={pendingRequest}
                            title={pendingRequest ? t('aiAssistant.waitingResponse', 'Please wait for response to complete...') : (attachDropdownOpen ? t('aiAssistant.closeAttachmentMenu', 'Close attachment menu') : t('aiAssistant.addAttachment', 'Add attachment'))}
                        >
                            <div className={styles.plusIconWrapper}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="12" y1="5" x2="12" y2="19" />
                                    <line x1="5" y1="12" x2="19" y2="12" />
                                </svg>
                            </div>
                        </button>

                        {attachDropdownOpen && (
                            <div className={styles.attachFloatingMenu}>
                                <button
                                    type="button"
                                    className={styles.attachMenuItem}
                                    onClick={() => {
                                        setAttachDropdownOpen(false);
                                        fileInputRef.current?.click();
                                    }}
                                    title={t('aiAssistant.uploadFiles', 'Upload files')}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                                    </svg>
                                    <span>{t('aiAssistant.uploadFiles', 'Upload files')}</span>
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.attachMenuItem} ${modes.includes('image') ? styles.attachMenuItemActive : ''}`}
                                    onClick={() => {
                                        setAttachDropdownOpen(false);
                                        handleGenerateFromImageClick();
                                    }}
                                    title={t('aiAssistant.chartSnapshot', 'Chart Snapshot')}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                    <span>{t('aiAssistant.chartSnapshot', 'Chart Snapshot')}</span>
                                    {modes.includes('image') && <span className={styles.activeModeDot} />}
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.attachMenuItem} ${modes.includes('deep') ? styles.attachMenuItemActive : ''}`}
                                    onClick={() => {
                                        setAttachDropdownOpen(false);
                                        handleDeepAnalysisClick();
                                    }}
                                >
                                    <BrainIcon size={16} />
                                    <span>{t('aiAssistant.deepMarketAnalysis', 'Deep Analysis')}</span>
                                    {modes.includes('deep') && <span className={styles.activeModeDot} />}
                                </button>
                                <button
                                    type="button"
                                    className={`${styles.attachMenuItem} ${(modes.includes('news') || modes.includes('fundamental')) ? styles.attachMenuItemActive : ''}`}
                                    onClick={() => {
                                        setAttachDropdownOpen(false);
                                        handleMacroNewsClick();
                                    }}
                                >
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                                        <path d="M18 14h-8" />
                                        <path d="M15 18h-5" />
                                        <path d="M10 6h8v4h-8z" />
                                    </svg>
                                    <span>{t('aiAssistant.macroNews', 'Fundamental & Macro Analysis')}</span>
                                    {(modes.includes('news') || modes.includes('fundamental')) && <span className={styles.activeModeDot} />}
                                </button>
                            </div>
                        )}
                    </div>

                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        style={{ display: 'none' }}
                        onChange={handleFileSelect}
                    />

                    {/* Custom Pair Dropdown Trigger */}
                    {showPairDropdown && (
                        <div className={styles.dropdownContainer} ref={dropdownRef}>
                            <button
                                className={`${styles.dropdownTrigger} ${highlightPairSelector ? styles.pairSelectorHighlighted : ''}`}
                                onClick={() => {
                                    setDropdownOpen(!dropdownOpen);
                                    if (setHighlightPairSelector) setHighlightPairSelector(false);
                                }}
                                type="button"
                            >
                                <SymbolIcon symbol={selectedPair} size={18} />
                                <span>{selectedPair}</span>
                                <span className={`${styles.chevron} ${dropdownOpen ? styles.rotated : ''}`}>
                                    <DownIcon />
                                </span>
                            </button>
                            {dropdownOpen && (
                                <TickerSearchDropdown
                                    selectedSymbol={selectedPair}
                                    onSelectSymbol={(newSym) => {
                                        if (isDr && deepResearchEngine !== DEEP_RESEARCH_ENGINES.MACRO && newSym === 'ALL') {
                                            setSelectedPair('XAU/USD');
                                            return;
                                        }
                                        setSelectedPair(newSym);
                                    }}
                                    onClose={() => setDropdownOpen(false)}
                                    position="top"
                                    isDark={isDark}
                                    allowNoPair={!isDr}
                                    allowAllPairs={isDr && deepResearchEngine === DEEP_RESEARCH_ENGINES.MACRO}
                                    allowedInstruments={isDr ? (analysisOptions?.instruments || DR_DEFAULT_INSTRUMENTS) : null}
                                />
                            )}
                        </div>
                    )}

                    {/* Timeframe Selector */}
                    {showTimeframeDropdown && (
                        <TimeframeSelector
                            selected={selectedTimeframe}
                            hasUserPicked={hasUserPickedTimeframe}
                            onSelect={(tf) => setSelectedTimeframe && setSelectedTimeframe(tf, true)}
                            onResetAuto={() => setSelectedTimeframe && setSelectedTimeframe(null, false)}
                            disabled={pendingRequest}
                            options={analysisOptions?.timeframes || DR_TIMEFRAMES}
                        />
                    )}

                    {/* Horizon Term Selector */}
                    {showTermSelector && (
                        <TermSelector
                            selected={selectedTerm}
                            onSelect={setSelectedTerm}
                            disabled={pendingRequest}
                            options={isDr ? (analysisOptions?.analysis_periods || ANALYSIS_PERIODS) : undefined}
                        />
                    )}

                    {/* Think Mode Pill (Normal Chat toggle / Deep Research mandatory) */}
                    {setThinkMode && (
                        <button
                            type="button"
                            onClick={() => {
                                if (pendingRequest || isDr) return;
                                setThinkMode(!thinkMode);
                            }}
                            disabled={pendingRequest || isDr}
                            aria-pressed={isDr ? true : Boolean(thinkMode)}
                            title={isDr ? 'Thinking is always enabled in Deep Research' : 'Toggle Think mode for deeper reasoning'}
                            className={`${styles.thinkToggleBtn} ${isDr ? styles.thinkToggleLocked : (thinkMode ? styles.thinkToggleActive : '')}`}
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 18h6" />
                                <path d="M10 22h4" />
                                <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z" />
                            </svg>
                            <span className={styles.thinkToggleLabel}>{isDr ? 'Think (Auto)' : 'Think'}</span>
                        </button>
                    )}

                    {/* Active Analysis Mode Badges (Multi-tag support) */}
                    {modes.map((mode) => (
                        <div
                            key={mode}
                            className={`${styles.activeModeTab} ${styles[`mode_${mode}`]}`}
                            title={mode === 'deep' ? t('aiAssistant.deepAnalysis', 'Deep Analysis') : (mode === 'news' || mode === 'fundamental') ? t('aiAssistant.macroNewsTab', 'Fundamental & Macro') : t('aiAssistant.chartVision', 'Chart Vision')}
                        >
                            <span className={styles.activeModeIcon}>
                                {mode === 'deep' && <BrainIcon size={14} />}
                                {(mode === 'news' || mode === 'fundamental') && (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                                        <path d="M18 14h-8" />
                                        <path d="M15 18h-5" />
                                        <path d="M10 6h8v4h-8z" />
                                    </svg>
                                )}
                                {mode === 'image' && (
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                )}
                            </span>
                            <span className={styles.activeModeLabel}>
                                {mode === 'deep'
                                    ? t('aiAssistant.deepAnalysis', 'Deep Analysis')
                                    : (mode === 'news' || mode === 'fundamental')
                                        ? t('aiAssistant.macroNewsTab', 'Fundamental & Macro')
                                        : t('aiAssistant.chartVision', 'Chart Vision')}
                            </span>
                            <button
                                type="button"
                                className={styles.activeModeCloseBtn}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    if (pendingRequest) return;
                                    if (removeAnalysisMode) {
                                        removeAnalysisMode(mode);
                                    } else {
                                        setActiveAnalysisMode(null);
                                    }
                                }}
                                disabled={pendingRequest}
                                title={t('aiAssistant.clearMode', 'Clear mode')}
                            >
                                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </button>
                        </div>
                    ))}
                </div>

                {/* Right Input Controls: Credit cost + Voice button + Send button */}
                <div className={styles.rightInputControls}>
                    {creditCost > 0 && (
                        <span className={styles.creditCostBadge} style={{ fontSize: '11.5px', fontWeight: 600, color: '#18C98B', background: 'rgba(24, 201, 139, 0.1)', padding: '3px 9px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                            {creditCost} Credits<span className={styles.creditCostSuffix}> / Usage</span>
                        </span>
                    )}
                    {chatInput && chatInput.length > 0 && (
                        <span className={`${styles.charCounter} ${chatInput.length >= 500 ? styles.atLimit : chatInput.length >= 450 ? styles.nearLimit : ''}`}>
                            {chatInput.length}/500
                        </span>
                    )}
                    <button
                        type="button"
                        className={`${styles.voiceBtn} ${isListening ? styles.voiceBtnActive : ''}`}
                        onClick={() => {
                            if (pendingRequest) return;
                            handleVoiceClick();
                        }}
                        disabled={pendingRequest}
                        title={
                            pendingRequest
                                ? t('aiAssistant.waitingResponse', 'Please wait for response to complete...')
                                : (isListening
                                    ? t('aiAssistant.stopListening', 'Listening... Click to stop')
                                    : t('aiAssistant.voiceInput', 'Voice Input (Click to speak)'))
                        }
                        aria-label={isListening ? 'Stop Voice Input' : 'Start Voice Input'}
                    >
                        {isListening ? (
                            <div className={styles.voiceListeningWaves}>
                                <span className={styles.waveBar} />
                                <span className={styles.waveBar} />
                                <span className={styles.waveBar} />
                                <span className={styles.waveBar} />
                            </div>
                        ) : (
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                <line x1="12" y1="19" x2="12" y2="23" />
                                <line x1="8" y1="23" x2="16" y2="23" />
                            </svg>
                        )}
                        {isListening && <span className={styles.voicePulseRing} />}
                    </button>

                    {/* Send trigger */}
                    <button
                        className={styles.sendBtn}
                        onClick={() => {
                            if (pendingRequest || isAttachmentBlockingSend(attachmentDraft)) return;
                            if (isListening) stopListening();
                            handleSendChatMessage();
                        }}
                        disabled={pendingRequest || isAttachmentBlockingSend(attachmentDraft) || (!chatInput.trim() && !attachmentDraft && modes.length === 0)}
                        title={
                            pendingRequest
                                ? t('aiAssistant.waitingResponse', 'Please wait for response to complete...')
                                : (attachmentDraft?.status === 'preparing'
                                    ? 'Preparing chart image...'
                                    : (attachmentDraft?.status === 'failed'
                                        ? (attachmentDraft.error || 'Fix or remove failed attachment before sending')
                                        : t('aiAssistant.send', 'Send message')))
                        }
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="12" y1="19" x2="12" y2="5"></line>
                            <polyline points="5 12 12 5 19 12"></polyline>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </div>
    );
}
