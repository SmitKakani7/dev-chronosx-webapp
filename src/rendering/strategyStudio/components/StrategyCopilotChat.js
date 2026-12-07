'use client';

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StudioComposerCard from './StudioComposerCard';
import {
    ClockIntervalIcon,
    CpuChipIcon,
    SparklesMiniIcon,
    CloseXIcon,
    EditPencilIcon,
    RocketRunIcon,
    InfoCircleIcon,
    PlusIcon,
} from './StudioIcons';
import InteractiveQuestionWizard from './InteractiveQuestionWizard';
import { getDynamicStepInfo, EXPLORE_TAGLINES } from '../utils/chatUiHelpers';
import { getStoredUser, getStoredUserId, hydrateUserFromProfile } from '@/lib/authSession';
import { useLanguage } from '@/context/LanguageContext';
import { fetchIndicatorsFromSupabase, getStrategyExploreSuggestions } from '@/lib/indicatorsData';
import { renderFormattedMarkdown } from '../utils/markdownRenderer';
import { useStreamingText } from '../utils/streamingRenderer';
import StrategyBacktestCard from './StrategyBacktestCard';
import StrategySpecCard from './StrategySpecCard';
import WhatToIncludePopup from './WhatToIncludePopup';
import { useReducedMotion } from '@/hooks/useReducedMotion';

import { StreamingAiBubble, CircuitStrategyDivider, DynamicThinkingLoader, InteractiveErrorBubble } from './StudioChatBubbles';
import { categorizeChatError } from '../utils/strategyApi';
import { tryParseBacktestStats, formatBacktestStatsToReadable, normalizeBacktestResult } from '../utils/chatTextFormatter';
import { translateResponseText } from '@/lib/translateService';
import Loader from '@/components/loader';

export default function StrategyCopilotChat({
    messages = [],
    inputState,
    ctaButtons = [],
    busy = false,
    resp = null,
    metadata = null,
    indIndex = {},
    formErrors = [],
    result = null,
    hasBacktestRun = false,
    isBacktestOpen = false,
    activeBacktestMsgId = null,
    onSaveDraft,
    onSendMessage,
    onRetryMessage,
    onRunBacktest,
    onOpenHistory,
    onNewChat,
    onOpenModifyForm,
    onOpenBacktest,
    onCloseBacktest,
    onSelectBacktestResult,
    isEditingForm = false,
}) {
    const { t, language = 'en' } = useLanguage();
    const prefersReducedMotion = useReducedMotion();

    const [inputValue, setInputValue] = useState('');
    const [isStrategyMenuOpen, setIsStrategyMenuOpen] = useState(false);
    const [isWhatToIncludeOpen, setIsWhatToIncludeOpen] = useState(true);
    const [isOptionBoxDismissed, setIsOptionBoxDismissed] = useState(false);
    const [user, setUser] = useState(null);
    const [messageTranslations, setMessageTranslations] = useState({});
    const messageTranslationsRef = useRef(messageTranslations);
    messageTranslationsRef.current = messageTranslations;
    const [dynamicOptions, setDynamicOptions] = useState(() => getStrategyExploreSuggestions());
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);
    const pendingCopilotTranslationsRef = useRef(new Set());

    const handleMessageTranslated = useCallback((key, text, lang, isTranslated, userReverted = false) => {
        setMessageTranslations((prev) => ({
            ...prev,
            [key]: { text, lang, isTranslated, userReverted, targetLang: lang, isTranslating: false, failed: false }
        }));
    }, []);

    // Auto-translate AI copilot messages to active site language when backend returned English or restored history
    useEffect(() => {
        if (!language || language === 'en') return;

        messages.forEach((msg, idx) => {
            if (msg.role !== 'ai' || msg.isThinking) return;

            // Skip auto-translation if backend already replied in this exact site language (and not from old history)
            if (!msg.fromHistory && msg.language_code && msg.language_code === language) {
                return;
            }
            // Respect explicit user-chosen chat language (e.g. Hindi/Gujarati/Hinglish/Gujlish) when not English
            if (!msg.fromHistory && msg.language_code && msg.language_code !== 'en') {
                return;
            }

            const key = msg.id || idx;
            const existing = messageTranslationsRef.current[key];

            if (existing?.userReverted && existing?.targetLang === language) {
                return;
            }

            if (existing?.isTranslated && existing?.lang === language) {
                return;
            }

            if (existing?.failed && existing?.targetLang === language) {
                return;
            }

            if (pendingCopilotTranslationsRef.current.has(key)) {
                return;
            }

            if (!msg.text || typeof msg.text !== 'string' || !msg.text.trim()) return;

            pendingCopilotTranslationsRef.current.add(key);
            setMessageTranslations((prev) => ({
                ...prev,
                [key]: { ...(prev[key] || {}), isTranslating: true, targetLang: language, failed: false }
            }));

            translateResponseText(msg.text, language)
                .then((translated) => {
                    handleMessageTranslated(key, translated, language, true, false);
                })
                .catch((err) => {
                    console.warn(`[AutoTranslate] Copilot translation error for ${key}:`, err);
                    setMessageTranslations((prev) => ({
                        ...prev,
                        [key]: { ...(prev[key] || {}), isTranslating: false, targetLang: language, failed: true }
                    }));
                })
                .finally(() => {
                    pendingCopilotTranslationsRef.current.delete(key);
                });
        });
    }, [messages, language, handleMessageTranslated]);

    const strategyMenuRef = useRef(null);

    // Reset wizard dismissal when a new AI message arrives
    useEffect(() => {
        if (messages.length === 0) {
            completedStreamsRef.current.clear();
            setIsOptionBoxDismissed(false);
        } else {
            const lastMsg = messages[messages.length - 1];
            if (lastMsg?.role === 'ai') {
                setIsOptionBoxDismissed(false);
            }
        }
    }, [messages]);

    // Close Strategy dropdown when clicking outside
    useEffect(() => {
        if (!isStrategyMenuOpen) return;

        const handleClickOutside = (e) => {
            if (strategyMenuRef.current && !strategyMenuRef.current.contains(e.target)) {
                if (e.target.closest && e.target.closest(`.${styles.categoryChipsRow}`)) {
                    return;
                }
                setIsStrategyMenuOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isStrategyMenuOpen]);

    const handleAppendPromptText = useCallback((sentence) => {
        setInputValue((prev) => {
            const trimmed = (prev || '').trim();
            if (!trimmed) return sentence;
            const endsWithPunct = /[.!?]$/.test(trimmed);
            return `${trimmed}${endsWithPunct ? '' : '.'} ${sentence}`;
        });
    }, []);

    const chatScrollContainerRef = useRef(null);
    const completedStreamsRef = useRef(new Set());
    const [, forceUpdate] = useState(0);

    // Load indicators for explore recommendations
    useEffect(() => {
        let isMounted = true;
        fetchIndicatorsFromSupabase()
            .then((indicators) => {
                if (isMounted && indicators) {
                    setDynamicOptions(getStrategyExploreSuggestions(indicators));
                }
            })
            .catch(() => {});
        return () => {
            isMounted = false;
        };
    }, []);

    // Load user auth session
    useEffect(() => {
        async function loadUser() {
            const stored = getStoredUser();
            if (stored) setUser(stored);

            const uid = getStoredUserId();
            if (uid && (!stored?.first_name && !stored?.last_name && !stored?.name)) {
                const hydrated = await hydrateUserFromProfile(uid, stored);
                if (hydrated) setUser(hydrated);
            }
        }
        loadUser();

        window.addEventListener('user:updated', loadUser);
        return () => window.removeEventListener('user:updated', loadUser);
    }, []);

    // User's display name
    const userName = useMemo(() => {
        const firstName = user?.first_name || '';
        const lastName = user?.last_name || '';
        const fullName = [firstName, lastName].filter(Boolean).join(' ');
        return fullName || user?.name || user?.full_name || user?.email?.split('@')[0] || 'Trader';
    }, [user]);

    // Dynamic greeting based on time of day
    const dynamicGreeting = useMemo(() => {
        const hour = new Date().getHours();
        if (hour >= 5 && hour < 12) {
            return t('strategyStudio.greetingMorning', 'Good Morning, Trader');
        }
        if (hour >= 12 && hour < 17) {
            return t('strategyStudio.greetingAfternoon', 'Good Afternoon, Trader');
        }
        return t('strategyStudio.greetingEvening', 'Good Evening, Trader');
    }, [t]);

    // Rotating Taglines at top of explore screen - Disabled for reduced motion
    const [taglineIndex, setTaglineIndex] = useState(0);
    const [taglineFading, setTaglineFading] = useState(false);

    useEffect(() => {
        // Skip rotation entirely if user prefers reduced motion
        if (prefersReducedMotion) return;

        const interval = setInterval(() => {
            setTaglineFading(true);
            setTimeout(() => {
                setTaglineIndex((prev) => (prev + 1) % EXPLORE_TAGLINES.length);
                setTaglineFading(false);
            }, 300);
        }, 5000);
        return () => clearInterval(interval);
    }, [prefersReducedMotion]);

    // Suggestions as user types
    const typedSuggestions = useMemo(() => {
        const trimmed = (inputValue || '').trim().toLowerCase();
        if (!trimmed) return [];
        return dynamicOptions
            .filter((opt) => {
                const optLower = opt.toLowerCase();
                return optLower.includes(trimmed) && optLower !== trimmed;
            })
            .slice(0, 5);
    }, [inputValue, dynamicOptions]);

    const showTypedSuggestions = typedSuggestions.length > 0;

    // Auto-scroll chat to bottom
    const scrollToBottom = useCallback((smooth = true) => {
        if (chatScrollContainerRef.current) {
            if (smooth) {
                chatScrollContainerRef.current.scrollTo({
                    top: chatScrollContainerRef.current.scrollHeight,
                    behavior: 'smooth',
                });
            } else {
                chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
            }
        }
    }, []);

    const handleStreamProgress = useCallback(() => {
        if (chatScrollContainerRef.current) {
            chatScrollContainerRef.current.scrollTop = chatScrollContainerRef.current.scrollHeight;
        }
    }, []);

    useEffect(() => {
        scrollToBottom(true);
    }, [messages, busy, scrollToBottom]);

    const isLatestAiMessage = messages.length > 0 && messages[messages.length - 1]?.role === 'ai';
    const latestAiMsgIndex = isLatestAiMessage ? messages.length - 1 : -1;
    const rawLatestAiMsg = isLatestAiMessage ? messages[latestAiMsgIndex] : null;

    const latestAiMessage = useMemo(() => {
        if (!rawLatestAiMsg) return null;
        return {
            ...resp,
            ...rawLatestAiMsg,
            json_fulfilled: rawLatestAiMsg.json_fulfilled ?? resp?.json_fulfilled,
            complete: rawLatestAiMsg.complete ?? resp?.complete,
            ready_for_backtest: rawLatestAiMsg.ready_for_backtest ?? resp?.ready_for_backtest,
            asking_for: rawLatestAiMsg.asking_for ?? resp?.asking_for,
            questions: rawLatestAiMsg.questions || resp?.questions,
            options: rawLatestAiMsg.options || rawLatestAiMsg.cta_buttons || resp?.options || resp?.cta_buttons,
            cta_buttons: rawLatestAiMsg.cta_buttons || rawLatestAiMsg.options || resp?.cta_buttons || ctaButtons,
            ctaButtons: rawLatestAiMsg.ctaButtons || rawLatestAiMsg.cta_buttons || rawLatestAiMsg.options || resp?.cta_buttons || ctaButtons,
            current_question: rawLatestAiMsg.current_question || resp?.current_question,
            step: rawLatestAiMsg.step || resp?.step,
            step_title: rawLatestAiMsg.step_title || resp?.step_title,
            step_badge: rawLatestAiMsg.step_badge || resp?.step_badge,
            total_steps: rawLatestAiMsg.total_steps || resp?.total_steps,
        };
    }, [rawLatestAiMsg, resp, ctaButtons]);

    const activeAskingFor = String(resp?.asking_for ?? latestAiMessage?.asking_for ?? '').toLowerCase();
    const isActivelyCollectingOrConfirming = Boolean(
        activeAskingFor &&
        activeAskingFor !== 'none' &&
        resp?.json_fulfilled !== true &&
        String(resp?.json_fulfilled) !== 'true' &&
        resp?.complete !== true &&
        String(resp?.complete) !== 'true' &&
        latestAiMessage?.json_fulfilled !== true &&
        String(latestAiMessage?.json_fulfilled) !== 'true' &&
        latestAiMessage?.complete !== true &&
        String(latestAiMessage?.complete) !== 'true'
    );

    const isStrategyComplete = isActivelyCollectingOrConfirming
        ? false
        : Boolean(
            resp?.json_fulfilled === true ||
            String(resp?.json_fulfilled) === 'true' ||
            resp?.complete === true ||
            String(resp?.complete) === 'true' ||
            resp?.ready_for_backtest === true ||
            resp?.asking_for === 'none' ||
            latestAiMessage?.json_fulfilled === true ||
            String(latestAiMessage?.json_fulfilled) === 'true' ||
            latestAiMessage?.complete === true ||
            String(latestAiMessage?.complete) === 'true' ||
            latestAiMessage?.ready_for_backtest === true ||
            latestAiMessage?.asking_for === 'none' ||
            Boolean(result) ||
            (
                (resp?.strategy || latestAiMessage?.strategy) &&
                Boolean((resp?.strategy?.stock_name || latestAiMessage?.strategy?.stock_name)?.[0]) &&
                Boolean(resp?.strategy?.interval || latestAiMessage?.strategy?.interval) &&
                Boolean(resp?.strategy?.from_date || latestAiMessage?.strategy?.from_date) &&
                Boolean(resp?.strategy?.to_date || latestAiMessage?.strategy?.to_date) &&
                ((resp?.strategy?.entry_conditions?.rules?.length || 0) > 0 || (latestAiMessage?.strategy?.entry_conditions?.rules?.length || 0) > 0) &&
                (
                    (resp?.strategy?.exit_conditions?.target != null) ||
                    (resp?.strategy?.exit_conditions?.stoploss != null) ||
                    ((resp?.strategy?.exit_conditions?.rules?.length || 0) > 0) ||
                    (latestAiMessage?.strategy?.exit_conditions?.target != null) ||
                    (latestAiMessage?.strategy?.exit_conditions?.stoploss != null) ||
                    ((latestAiMessage?.strategy?.exit_conditions?.rules?.length || 0) > 0)
                )
            )
        );

    const latestAiMsgKey = latestAiMsgIndex >= 0
        ? `msg_${latestAiMsgIndex}_${(messages[latestAiMsgIndex].text || '').slice(0, 15)}`
        : null;

    const isLatestAiStreamCompleted = Boolean(
        !latestAiMsgKey ||
        !String(rawLatestAiMsg?.text || '').trim() ||
        completedStreamsRef.current.has(latestAiMsgKey) ||
        rawLatestAiMsg?.fromHistory
    );

    const handleSend = (textToSend, extra = {}) => {
        const trimmed = (typeof textToSend === 'string' ? textToSend : inputValue || '').trim();
        if (!trimmed || busy) return;
        if (isBacktestOpen) {
            onCloseBacktest?.();
        }
        onSendMessage(trimmed, extra);
        setInputValue('');
    };

    const handleKeyDown = (e) => {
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
                    setInputValue(chosen);
                    setActiveSuggestionIndex(0);
                }
                return;
            }
            if (e.key === 'Escape') {
                e.preventDefault();
                setActiveSuggestionIndex(0);
                return;
            }
        }
    };

    const isInitialStartingView = messages.length === 0;
    const lastSpecMsgIndex = useMemo(() => {
        let idx = -1;
        for (let i = 0; i < messages.length; i++) {
            if (messages[i]?.strategySnapshot) idx = i;
        }
        return idx;
    }, [messages]);
    const latestStrategySnapshot = lastSpecMsgIndex >= 0 ? messages[lastSpecMsgIndex]?.strategySnapshot : null;
    const hasAnyInlineSpec = lastSpecMsgIndex >= 0;
    const hasAnyInlineBacktest = useMemo(
        () => messages.some((m) => m?.role === 'backtest'),
        [messages]
    );
    const isCompletedOrPostBacktest = isActivelyCollectingOrConfirming
        ? false
        : Boolean(
            isStrategyComplete ||
            Boolean(resp?.json_fulfilled) ||
            Boolean(latestAiMessage?.json_fulfilled) ||
            Boolean(latestAiMessage?.ready_for_backtest) ||
            Boolean(result) ||
            Boolean(hasBacktestRun)
        );
    const backendPlaceholder = String(inputState?.placeholder || '').trim();
    const isRunBacktestPlaceholder = /^run\s*backtest$/i.test(backendPlaceholder);
    const canUseBackendPlaceholder = Boolean(
        backendPlaceholder &&
        !isRunBacktestPlaceholder &&
        !isCompletedOrPostBacktest &&
        (language === 'en' || latestAiMessage?.language_code === language || (latestAiMessage?.language_code && latestAiMessage.language_code !== 'en'))
    );
    const placeholderText = canUseBackendPlaceholder
        ? backendPlaceholder
        : isCompletedOrPostBacktest
            ? t('strategyStudio.postCompletePlaceholder', 'Modify strategy or ask anything...')
            : t('strategyStudio.inputPlaceholder', 'What would you like to explore?');
    const summary = resp?.strategy_summary;
    const isReady = resp?.stage === 'review';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' }}>
            {/* ── TOP RIGHT HEADER ACTIONS (History button matching original ChronosX UI) ── */}
            <div className={styles.advisorChatTopHeader}>
                <div className={styles.advisorChatTopRight}>
                    {/* New Chat Button in header when active in chat */}
                    {!isInitialStartingView && onNewChat && (
                        <button
                            type="button"
                            className={styles.btnHistory}
                            onClick={onNewChat}
                            title={t('strategyStudio.startNewChatTitle', 'Start new conversation')}
                            style={{ marginRight: '6px' }}
                        >
                            <span>{t('strategyStudio.newChat', 'New Chat')}</span>
                        </button>
                    )}

                    {onOpenHistory && (
                        <button
                            type="button"
                            className={styles.btnHistory}
                            onClick={onOpenHistory}
                            title={t('strategyStudio.viewChatHistoryTitle', 'View chat history')}
                        >
                            <ClockIntervalIcon size={15} color="#18C98B" />
                            <span>{t('strategyStudio.history', 'History')}</span>
                        </button>
                    )}
                </div>
            </div>

            {isInitialStartingView ? (
                /* ── INITIAL EXPLORE HOME SCREEN (EXACT PREVIOUS LOOK) ── */
                <div className={styles.studioHomeWrapper}>
                    <div className={`${styles.exploreHeroArea} ${(isWhatToIncludeOpen || isStrategyMenuOpen) ? styles.exploreHeroAreaWithPopup : ''}`}>
                        {/* Rotating Tagline Header */}
                        <div className={styles.rotatingTaglineWrap}>
                            <div className={`${styles.taglineText} ${taglineFading ? styles.taglineFadeOut : styles.taglineFadeIn}`}>
                                {t(`strategyStudio.tagline${taglineIndex}`, EXPLORE_TAGLINES[taglineIndex])}
                            </div>
                        </div>

                        {/* Greeting Hero */}
                        <h1 className={styles.greetingTitleLarge}>
                            {dynamicGreeting}
                        </h1>
                        <div className={styles.greetingSubName}>
                            {userName}
                        </div>

                        {/* Centered Explore Input Card */}
                        <StudioComposerCard
                            isExploreMode={true}
                            input={inputValue}
                            setInput={setInputValue}
                            placeholder={placeholderText}
                            onSend={handleSend}
                            loading={busy}
                            onNewChat={null}
                            typedSuggestions={typedSuggestions}
                            showTypedSuggestions={showTypedSuggestions}
                            activeSuggestionIndex={activeSuggestionIndex}
                            setActiveSuggestionIndex={setActiveSuggestionIndex}
                            onKeyDown={handleKeyDown}
                            t={t}
                        />

                        {/* Category Chips Underneath Input Card */}
                        <div className={styles.categoryChipsRow}>
                            <button
                                type="button"
                                className={`${styles.categoryChipBtn} ${isWhatToIncludeOpen ? styles.activeChip : ''}`}
                                onClick={() => {
                                    setIsWhatToIncludeOpen((prev) => !prev);
                                    setIsStrategyMenuOpen(false);
                                }}
                            >
                                <SparklesMiniIcon size={13} color="#18C98B" />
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
                                <CpuChipIcon size={13} color="#18C98B" />
                                <span>{t('strategyStudio.strategyBtn', 'Strategy')}</span>
                            </button>
                        </div>

                        {/* What to Include Question & Suggestion Popup */}
                        <WhatToIncludePopup
                            isOpen={isWhatToIncludeOpen}
                            onClose={() => setIsWhatToIncludeOpen(false)}
                            onAppendText={handleAppendPromptText}
                        />

                        {/* Strategy Options Popup */}
                        {isStrategyMenuOpen && (
                            <div ref={strategyMenuRef} className={styles.strategyMenuPopup}>
                                <div className={styles.popupHeader}>
                                    <div className={styles.popupHeaderTitle}>
                                        <CpuChipIcon size={15} color="#18C98B" />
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
                                            <SparklesMiniIcon size={14} color="#18C98B" />
                                            <span>{opt}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                /* ── ACTIVE CONVERSATION CHAT VIEW ── */
                <div className={styles.activeChatInnerContainer}>
                    <div className={styles.chatMessagesArea} ref={chatScrollContainerRef}>
                        {messages.map((msg, index) => {
                            const isUser = msg.role === 'user';
                            const isLatestAi = !isUser && index === messages.length - 1;
                            const isFirstAiResponse = !isUser && messages.findIndex((m) => m.role === 'ai') === index;
                            const msgKey = `msg_${index}_${(msg.text || '').slice(0, 15)}`;
                            const hasCompleted = completedStreamsRef.current.has(msgKey);
                            const shouldStream = isLatestAi && !hasCompleted && !msg.fromHistory;

                            if (msg.role === 'error' || msg.errorType || (msg.role === 'sys' && /error|failed to fetch|credit|unreachable|unavailable/i.test(msg.text))) {
                                const errorData = msg.errorType ? msg : {
                                    ...msg,
                                    ...categorizeChatError(msg.text, 0),
                                    retryPayload: msg.retryPayload || { userText: messages[index - 1]?.text, payload: { message: messages[index - 1]?.text } },
                                };
                                return (
                                    <div key={msg.id || index} className={styles.messageRow}>
                                        <InteractiveErrorBubble
                                            error={errorData}
                                            onRetry={onRetryMessage}
                                            isRetrying={busy}
                                        />
                                    </div>
                                );
                            }

                            if (msg.role === 'backtest') {
                                const btRes = msg.backtestResult || normalizeBacktestResult(tryParseBacktestStats(msg.text));
                                if (!btRes) return null;
                                const isCardOpen = Boolean(isBacktestOpen && (!activeBacktestMsgId || activeBacktestMsgId === msg.id));
                                return (
                                    <div key={msg.id || index} className={styles.messageRow} style={{ marginTop: '8px' }}>
                                        <div style={{ width: '100%' }}>
                                            <StrategyBacktestCard
                                                result={btRes}
                                                isBacktestOpen={isCardOpen}
                                                onViewDetails={() => (onSelectBacktestResult ? onSelectBacktestResult(btRes, msg.id) : onOpenBacktest?.())}
                                                onCloseDetails={onCloseBacktest}
                                                onToggleDetails={() => {
                                                    if (onSelectBacktestResult) {
                                                        onSelectBacktestResult(btRes, msg.id);
                                                    } else if (isCardOpen) {
                                                        onCloseBacktest?.();
                                                    } else {
                                                        onOpenBacktest?.();
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            }

                            const backtestStats = tryParseBacktestStats(msg.text);
                            if (backtestStats) {
                                const btRes = normalizeBacktestResult(backtestStats);
                                const isCardOpen = Boolean(isBacktestOpen && (!activeBacktestMsgId || activeBacktestMsgId === msg.id));
                                return (
                                    <div key={msg.id || index} className={styles.messageRow} style={{ marginTop: '8px' }}>
                                        <div style={{ width: '100%' }}>
                                            <StrategyBacktestCard
                                                result={btRes}
                                                isBacktestOpen={isCardOpen}
                                                onViewDetails={() => (onSelectBacktestResult ? onSelectBacktestResult(btRes, msg.id) : onOpenBacktest?.())}
                                                onCloseDetails={onCloseBacktest}
                                                onToggleDetails={() => {
                                                    if (onSelectBacktestResult) {
                                                        onSelectBacktestResult(btRes, msg.id);
                                                    } else if (isCardOpen) {
                                                        onCloseBacktest?.();
                                                    } else {
                                                        onOpenBacktest?.();
                                                    }
                                                }}
                                            />
                                        </div>
                                    </div>
                                );
                            }

                            if (msg.role === 'sys') {
                                const sysText = msg.text;
                                const isLatestSpec = index === lastSpecMsgIndex;
                                return (
                                    <React.Fragment key={msg.id || index}>
                                        <div className={styles.messageRow} style={{ justifyContent: 'center' }}>
                                            <div className={styles.msgSys}>{sysText}</div>
                                        </div>
                                        {msg.strategySnapshot && (
                                            <div className={styles.messageRow} style={{ marginTop: '8px' }}>
                                                <StrategySpecCard
                                                    strategy={msg.strategySnapshot}
                                                    summary={msg.strategySummarySnapshot || msg.summarySnapshot}
                                                    onOpenModifyForm={() => onOpenModifyForm?.(msg.strategySnapshot)}
                                                    onRunBacktest={() => onRunBacktest?.({
                                                        strategy: msg.strategySnapshot,
                                                        strategy_json: msg.strategySnapshot,
                                                        ...(isLatestSpec ? {} : { is_historical_run: true }),
                                                    })}
                                                    busy={busy}
                                                    isFormOpen={isEditingForm}
                                                    isLatest={isLatestSpec}
                                                />
                                            </div>
                                        )}
                                    </React.Fragment>
                                );
                            }

                            if (msg.isThinking || (typeof msg.text === 'string' && msg.text.trim().toLowerCase().startsWith('thinking'))) {
                                return null;
                            }

                            return (
                                <React.Fragment key={msg.id || index}>
                                    {/* Circuit Strategy Divider on First AI Response */}
                                    {isFirstAiResponse && <CircuitStrategyDivider />}

                                    <div className={`${styles.messageRow} ${isUser ? styles.userRow : ''}`}>
                                        {isUser ? (
                                            <div className={`${styles.bubble} ${styles.userBubble}`}>
                                                {msg.qaList && Array.isArray(msg.qaList) && msg.qaList.length > 0 ? (
                                                    <div className={styles.qaListBlock}>
                                                        {msg.qaList.map((item, qIdx) => (
                                                            <div key={qIdx} className={styles.qaPairItem}>
                                                                <div className={styles.qaAnswerValue}>{item.displayLabel || item.answer || item.label}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    renderFormattedMarkdown(
                                                        typeof msg.text === 'string' && msg.text.includes('?') && msg.text.includes('\n')
                                                            ? msg.text.split('\n').filter((l) => !l.includes('?')).join('\n').trim() || msg.text
                                                            : msg.text
                                                    )
                                                )}
                                            </div>
                                        ) : (() => {
                                            const translation = messageTranslations[msg.id || index];
                                            const isTranslating = Boolean(
                                                translation?.isTranslating ||
                                                (language && language !== 'en' && (msg.fromHistory || !msg.language_code || msg.language_code === 'en') && !translation?.isTranslated && pendingCopilotTranslationsRef.current.has(msgKey))
                                            );
                                            const displayText = translation?.isTranslated && translation.text ? translation.text : msg.text;
                                            const resolvedLangCode = translation?.isTranslated ? translation.lang : (msg.language_code || language);
                                            const isRTL = resolvedLangCode === 'ar' || resolvedLangCode === 'ary';

                                            if (isTranslating) {
                                                return (
                                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '86%', padding: '8px 4px' }}>
                                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#18C98B', fontSize: '13px', fontWeight: 600 }}>
                                                            <Loader size="sm" />
                                                            <span>{t('strategyStudio.translatingResponse', 'Translating response...')}</span>
                                                        </div>
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                                            <div style={{ width: '85%', height: '11px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)' }} />
                                                            <div style={{ width: '92%', height: '11px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)' }} />
                                                            <div style={{ width: '65%', height: '11px', borderRadius: '4px', background: 'rgba(255,255,255,0.08)' }} />
                                                        </div>
                                                    </div>
                                                );
                                            }

                                            if (!displayText || !String(displayText).trim()) {
                                                return null;
                                            }

                                            return (
                                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '86%' }} dir={isRTL ? 'rtl' : undefined}>
                                                    <StreamingAiBubble
                                                        text={displayText}
                                                        shouldStream={shouldStream}
                                                        onStreamProgress={handleStreamProgress}
                                                        onStreamComplete={() => {
                                                            completedStreamsRef.current.add(msgKey);
                                                            forceUpdate((n) => n + 1);
                                                            setTimeout(() => scrollToBottom(true), 60);
                                                        }}
                                                    />
                                                </div>
                                            );
                                        })()}
                                    </div>
                                    {!isUser && msg.strategySnapshot && (
                                        <div className={styles.messageRow} style={{ marginTop: '8px' }}>
                                            <StrategySpecCard
                                                strategy={msg.strategySnapshot}
                                                summary={msg.strategySummarySnapshot || msg.summarySnapshot}
                                                onOpenModifyForm={() => onOpenModifyForm?.(msg.strategySnapshot)}
                                                onRunBacktest={() => onRunBacktest?.({
                                                    strategy: msg.strategySnapshot,
                                                    strategy_json: msg.strategySnapshot,
                                                    ...(index === lastSpecMsgIndex ? {} : { is_historical_run: true }),
                                                })}
                                                busy={busy}
                                                isFormOpen={isEditingForm}
                                                isLatest={index === lastSpecMsgIndex}
                                            />
                                        </div>
                                    )}
                                </React.Fragment>
                            );
                        })}

                        {/* Transient Dynamic Thinking Loader (Transparent background & rotating quantitative stages) */}
                        {busy && (
                            <div className={styles.messageRow}>
                                <DynamicThinkingLoader />
                            </div>
                        )}

                        {/* Fallback ONLY if no chronological card exists in messages yet */}
                        {(() => {
                            const hasRunBacktestOption = Boolean(
                                isStrategyComplete ||
                                Boolean(resp?.json_fulfilled) ||
                                Boolean(latestAiMessage?.json_fulfilled) ||
                                Boolean(latestAiMessage?.ready_for_backtest) ||
                                Boolean(result) ||
                                Boolean(hasBacktestRun)
                            );
                            const fallbackStrat = latestAiMessage?.strategy || resp?.strategy || inputState?.strategy;

                            return (
                                <>
                                    {!hasAnyInlineSpec && hasRunBacktestOption && fallbackStrat && (
                                        <div className={styles.messageRow} style={{ marginTop: '8px' }}>
                                            <StrategySpecCard
                                                strategy={fallbackStrat}
                                                summary={summary || latestAiMessage?.strategy_summary || resp?.strategy_summary}
                                                onOpenModifyForm={() => onOpenModifyForm?.(fallbackStrat)}
                                                onRunBacktest={() => onRunBacktest?.({
                                                    strategy: fallbackStrat,
                                                    strategy_json: fallbackStrat,
                                                })}
                                                busy={busy}
                                                isFormOpen={isEditingForm}
                                            />
                                        </div>
                                    )}

                                    {!hasAnyInlineBacktest && result && (
                                        <div className={styles.messageRow} style={{ marginTop: '10px' }}>
                                            <div style={{ width: '100%' }}>
                                                <StrategyBacktestCard
                                                    result={result}
                                                    isBacktestOpen={isBacktestOpen}
                                                    onViewDetails={() => (onSelectBacktestResult ? onSelectBacktestResult(result, 'fallback_bt') : onOpenBacktest?.())}
                                                    onCloseDetails={onCloseBacktest}
                                                    onToggleDetails={() => {
                                                        if (onSelectBacktestResult) {
                                                            onSelectBacktestResult(result, 'fallback_bt');
                                                        } else if (isBacktestOpen) {
                                                            onCloseBacktest?.();
                                                        } else {
                                                            onOpenBacktest?.();
                                                        }
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    )}
                                </>
                            );
                        })()}

                    </div>

                    {/* ── BOTTOM DOCKED COMPOSER BAR WITH INTERACTIVE QUESTION WIZARD & CONTINUOUS EDIT CHAT ── */}
                    <div className={styles.bottomChatInputBar}>
                        {isCompletedOrPostBacktest ? (
                            <div className={styles.postBacktestActionsBar}>
                                <button
                                    type="button"
                                    className={styles.postBacktestModifyBtn}
                                    onClick={() => onOpenModifyForm?.(latestStrategySnapshot || resp?.strategy)}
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
                                {/* Re-open Options Pill if user dismissed it but options are available */}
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
                </div>
            )}
        </div>
    );
}
