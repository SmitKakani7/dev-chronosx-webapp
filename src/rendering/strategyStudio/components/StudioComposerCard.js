'use client';

import React, { useRef, useState, useEffect } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import {
    SparklesMiniIcon,
    PlusIcon,
    ArrowUpIcon
} from './StudioIcons';
import { useSpeechToText } from '@/hooks/useSpeechToText';
import { getToolCreditCost } from '@/lib/toolCredits';
import { useLanguage } from '@/context/LanguageContext';

const SPEECH_LANG_MAP = {
    en: 'en-US',
    ar: 'ar-SA',
    ary: 'ar-MA',
    es: 'es-ES',
    ru: 'ru-RU',
    zh: 'zh-CN',
    vi: 'vi-VN',
    id: 'id-ID',
    fil: 'fil-PH',
    hi: 'hi-IN',
    gu: 'gu-IN',
    hinglish: 'en-IN',
    gujlish: 'en-IN',
};

export default function StudioComposerCard({
    isExploreMode = false,
    input,
    setInput,
    placeholder = 'What would you like to explore?',
    onSend,
    loading = false,
    onNewChat,
    typedSuggestions = [],
    showTypedSuggestions = false,
    activeSuggestionIndex = 0,
    setActiveSuggestionIndex,
    onKeyDown,
    t,
    chatLanguageCode,
}) {
    const { language = 'en' } = useLanguage();
    const speechLang = SPEECH_LANG_MAP[chatLanguageCode] || SPEECH_LANG_MAP[language] || 'en-US';
    const containerRef = useRef(null);
    const textareaRef = useRef(null);
    const baseInputRef = useRef('');
    const [isExpanded, setIsExpanded] = useState(() => Boolean(input && input.trim()));
    const [creditCost, setCreditCost] = useState(null);

    useEffect(() => {
        let active = true;
        getToolCreditCost('/ai-bot-builder').then((cost) => {
            if (active) setCreditCost(cost);
        });
        return () => { active = false; };
    }, []);

    const hasText = Boolean(input && input.trim());
    const inputValueRef = useRef(input);
    inputValueRef.current = input;
    const isListeningRef = useRef(false);

    const { isListening, toggleListening, stopListening } = useSpeechToText({
        lang: speechLang,
        onStart: () => {
            setIsExpanded(true);
            baseInputRef.current = input ? `${input.trim()} ` : '';
            if (textareaRef?.current) {
                textareaRef.current.focus();
            }
        },
        onResult: (spokenText) => {
            if (typeof spokenText !== 'string') return;
            const nextText = `${baseInputRef.current}${spokenText}`.slice(0, 500);
            setInput(nextText);
            if (textareaRef?.current) {
                textareaRef.current.value = nextText;
            }
        }
    });
    isListeningRef.current = isListening;

    const handleExpand = () => {
        setIsExpanded(true);
        setTimeout(() => {
            if (textareaRef.current) {
                textareaRef.current.focus({ preventScroll: true });
            }
        }, 70);
    };

    const handleVoiceClick = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        baseInputRef.current = input ? `${input.trim()} ` : '';
        if (!isExpanded) {
            handleExpand();
        }
        toggleListening();
    };

    const handleSendAction = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        if (loading || !hasText) return;
        if (isListening) stopListening();
        onSend(input);
        setIsExpanded(false);
    };

    const handleMainActionClick = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        if (isListening) {
            stopListening();
        } else if (hasText) {
            handleSendAction(e);
        } else {
            handleVoiceClick(e);
        }
    };

    // Auto-expand if user types or sets text externally
    useEffect(() => {
        if (input && input.trim()) {
            if (!isExpanded) setIsExpanded(true);
        }
    }, [input, isExpanded]);

    // Outside click & escape handling (mounted once using refs to avoid per-keystroke listener churn)
    useEffect(() => {
        const handlePointerDownOutside = (e) => {
            if (!containerRef.current) return;
            if (containerRef.current.contains(e.target)) return;

            // Ignore category chips or popups
            if (e.target.closest && (e.target.closest('[data-composer-ignore="true"]') || e.target.closest('.categoryChipsRow'))) {
                return;
            }

            if ((!inputValueRef.current || !inputValueRef.current.trim()) && !isListeningRef.current) {
                setIsExpanded(false);
                if (textareaRef.current) {
                    textareaRef.current.blur();
                }
            }
        };

        const handleGlobalKeyDown = (e) => {
            if (e.key === 'Escape') {
                if ((!inputValueRef.current || !inputValueRef.current.trim()) && !isListeningRef.current) {
                    setIsExpanded(false);
                    if (textareaRef.current) textareaRef.current.blur();
                }
            }
        };

        document.addEventListener('mousedown', handlePointerDownOutside);
        document.addEventListener('touchstart', handlePointerDownOutside);
        window.addEventListener('keydown', handleGlobalKeyDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDownOutside);
            document.removeEventListener('touchstart', handlePointerDownOutside);
            window.removeEventListener('keydown', handleGlobalKeyDown);
        };
    }, []);

    const handleInternalKeyDown = (e) => {
        if (onKeyDown) {
            onKeyDown(e);
            if (e.defaultPrevented) return;
        }
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            e.stopPropagation();
            handleSendAction(e);
        }
    };

    // Height calculation: Collapsed is 58px, Expanded is fixed 142px (one-time increase, stable while typing)
    const cardHeight = isExpanded ? 142 : 58;

    const composerClass = [
        styles.composerCard,
        isExploreMode ? styles.exploreComposer : styles.chatComposer,
        isExpanded ? styles.composerExpanded : styles.composerCollapsed
    ].join(' ');

    const dropdownClass = isExploreMode
        ? styles.typedSuggestionDropdown
        : `${styles.typedSuggestionDropdown} ${styles.typedSuggestionDropdownAbove}`;

    return (
        <>
        <div className={styles.tzHeroComposerWrap}>
            <div
                ref={containerRef}
                className={composerClass}
                style={{ height: `${cardHeight}px` }}
                onClick={() => {
                    if (!isExpanded) handleExpand();
                }}
            >
                {/* ── Top & Bottom Scroll Fade Gradients ── */}
                <div
                    className={styles.scrollFadeTop}
                    style={{ opacity: isExpanded ? 1 : 0 }}
                    aria-hidden="true"
                />
                <div
                    className={styles.scrollFadeBottom}
                    style={{ opacity: isExpanded ? 1 : 0 }}
                    aria-hidden="true"
                />

                {/* ── 1. COLLAPSED TRIGGER BUTTON (Tradezee spring morph) ── */}
                <button
                    type="button"
                    className={`${styles.collapsedTriggerBtn} ${isExpanded ? styles.triggerHidden : styles.triggerVisible}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleExpand();
                    }}
                    aria-label={t ? t('strategyStudio.openPromptInput', 'Open prompt input') : 'Open prompt input'}
                    tabIndex={isExpanded ? -1 : 0}
                >
                    <div className={styles.collapsedContent}>
                        <SparklesMiniIcon size={15} color="#18C98B" />
                        <span className={styles.collapsedText}>{placeholder}</span>
                    </div>
                </button>

                {/* ── 2. PROMPT TEXTAREA (Tradezee spring entrance) ── */}
                <textarea
                    ref={textareaRef}
                    className={`${styles.promptTextarea} ${isExpanded ? styles.textareaVisible : styles.textareaHidden}`}
                    placeholder={placeholder}
                    value={input}
                    maxLength={500}
                    tabIndex={isExpanded ? 0 : -1}
                    aria-label="Prompt"
                    rows={1}
                    onChange={(e) => {
                        const val = e.target.value.slice(0, 500);
                        setInput(val);
                        if (setActiveSuggestionIndex) setActiveSuggestionIndex(0);
                    }}
                    onKeyDown={handleInternalKeyDown}
                />

                {/* ── 3. BOTTOM CONTROLS ROW (Tradezee blur-sm translate-y-2 entrance) ── */}
                <div
                    className={`${styles.bottomControlsRow} ${isExpanded ? styles.controlsVisible : styles.controlsHidden}`}
                    aria-hidden={!isExpanded}
                >
                    <div className={styles.controlsLeft}>
                        {/* Tradezee Model Pill Badge */}
                        <div className={styles.tzModelBadge}>
                            <SparklesMiniIcon size={12} color="currentColor" />
                            <span>ChronosX AI</span>
                            {creditCost > 0 && (
                                <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#18C98B', background: 'rgba(24, 201, 139, 0.1)', padding: '3px 9px', borderRadius: '999px', whiteSpace: 'nowrap', marginLeft: '8px' }}>
                                    {creditCost} Credits
                                </span>
                            )}
                        </div>

                        {onNewChat && (
                            <button
                                type="button"
                                className={styles.btnNewChatMini}
                                onClick={(e) => {
                                    if (e && e.stopPropagation) e.stopPropagation();
                                    setIsExpanded(false);
                                    onNewChat();
                                }}
                                title={t ? t('strategyStudio.newChat', 'New Chat') : 'New Chat'}
                                tabIndex={isExpanded ? 0 : -1}
                            >
                                <PlusIcon size={12} />
                                <span>{t ? t('strategyStudio.newChat', 'New Chat') : 'New Chat'}</span>
                            </button>
                        )}
                    </div>

                    <div className={styles.controlsRight}>
                        {input && input.length > 0 && (
                            <span className={`${styles.tzCharCounter} ${input.length >= 500 ? styles.atLimit : input.length >= 450 ? styles.nearLimit : ''}`}>
                                {input.length}/500
                            </span>
                        )}
                    </div>
                </div>

                {/* ── 4. VOICE LISTENING WAVEFORM VISUALIZER ── */}
                <div
                    className={`${styles.waveformContainer} ${isListening ? styles.waveformActive : styles.waveformInactive}`}
                    aria-hidden={!isListening}
                >
                    <div className={styles.waveBar} />
                    <div className={styles.waveBar} />
                    <div className={styles.waveBar} />
                    <div className={styles.waveBar} />
                    <div className={styles.waveBar} />
                </div>

                {/* ── 5. MORPHING CIRCULAR ACTION BUTTON (Tradezee 3-icon stack) ── */}
                <button
                    type="button"
                    className={`
                        ${styles.tzActionButton}
                        ${hasText ? styles.btnActiveSend : ''}
                        ${isListening ? styles.btnListening : ''}
                    `}
                    style={{
                        bottom: isExpanded ? '10px' : '12px'
                    }}
                    onClick={handleMainActionClick}
                    disabled={loading}
                    tabIndex={0}
                    aria-label={
                        isListening
                            ? (t ? t('aiAssistant.stopListening', 'Stop Voice Input') : 'Stop Voice Input')
                            : hasText
                                ? (t ? t('strategyStudio.sendPrompt', 'Send prompt') : 'Send prompt')
                                : (t ? t('aiAssistant.voiceInput', 'Voice Input') : 'Voice Input')
                    }
                    title={
                        isListening
                            ? (t ? t('strategyStudio.listeningClickToStop', 'Listening... Click to stop') : 'Listening... Click to stop')
                            : hasText
                                ? (t ? t('strategyStudio.sendMessage', 'Send Message') : 'Send Message')
                                : (t ? t('strategyStudio.clickToSpeak', 'Click to speak') : 'Click to speak')
                    }
                >
                    <span className={styles.iconStack}>
                        {/* Send Up Arrow Icon */}
                        <span
                            className={`${styles.iconLayer} ${hasText ? styles.layerVisible : styles.layerHiddenSend}`}
                            aria-hidden={!hasText}
                        >
                            <ArrowUpIcon size={18} color="currentColor" />
                        </span>

                        {/* Microphone Icon */}
                        <span
                            className={`${styles.iconLayer} ${(!hasText && !isListening) ? styles.layerVisible : styles.layerHiddenMic}`}
                            aria-hidden={hasText || isListening}
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                                <line x1="12" y1="19" x2="12" y2="23" />
                                <line x1="8" y1="23" x2="16" y2="23" />
                            </svg>
                        </span>

                    {/* Stop Listening Square Icon */}
                        <span
                            className={`${styles.iconLayer} ${isListening ? styles.layerVisible : styles.layerHiddenStop}`}
                            aria-hidden={!isListening}
                        >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                                <rect x="4" y="4" width="16" height="16" rx="2.5" />
                            </svg>
                        </span>
                    </span>
                </button>
            </div>

            {/* ── As-you-type Suggestions Dropdown (placed outside composerCard so overflow: hidden doesn't clip it) ── */}
            {showTypedSuggestions && isExpanded && (
                <div className={dropdownClass}>
                    {typedSuggestions.map((sug, i) => (
                        <button
                            key={i}
                            type="button"
                            className={`${styles.typedSuggestionItem} ${i === activeSuggestionIndex ? styles.typedSuggestionActive : ''}`}
                            onMouseEnter={() => setActiveSuggestionIndex && setActiveSuggestionIndex(i)}
                            onClick={() => {
                                setInput(sug.slice(0, 500));
                                if (setActiveSuggestionIndex) setActiveSuggestionIndex(0);
                                if (textareaRef.current) textareaRef.current.focus();
                            }}
                        >
                            <div className={styles.suggestionIconWrap}>
                                <SparklesMiniIcon size={14} color="currentColor" />
                            </div>
                            <span className={styles.suggestionText}>{sug}</span>
                            <span className={styles.suggestionHintBadge}>Tab</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
        {creditCost > 0 && (
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '12px', color: 'rgba(255, 255, 255, 0.55)' }}>
                Note: Creating a strategy and running a backtest simulation deducts {creditCost} credits from your balance.
            </p>
        )}
        </>
    );
}
