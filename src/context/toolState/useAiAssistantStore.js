'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from '@/components/toast';
import { fxApi } from '@/lib/api';
import { getStoredUserId } from '@/lib/authSession';
import { syncCreditsAfterAction, notifyCreditsUpdated, refreshCreditsFromServer } from '@/lib/credits';
import { historyDeletes } from '@/lib/historyDeletes';
import { ALL_PAIRS, normalizeSymbol } from '@/rendering/aiAssistant/TradingViewChartPane';
import { parseAssistantResponse, buildAssistantMessage, parseHistoryAnswer } from '@/rendering/aiAssistant/utils/chatResponseParser';
import { categorizeChatError } from '@/components/interactiveError';
import { appendSingleErrorMessage, isChatErrorMessage } from '@/rendering/aiAssistant/utils/chatErrorMessages';
import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '@/rendering/aiAssistant/types/chatContracts';
import { getCachedAnalysisOptions } from '@/rendering/aiAssistant/services/analysisOptionsService';
import { executeChatTurn } from '@/rendering/aiAssistant/services/chatExecutionService';
import { useDeepResearchPolling } from '@/rendering/aiAssistant/hooks/useDeepResearchPolling';
import { resolveAttachmentTransportFields } from '@/rendering/aiAssistant/utils/chartAttachmentHelpers';
import {
    extractChatId,
    isLastMessageClarification,
    detectExplicitTargetPair,
    isMarketOverviewOrNoPair
} from './aiAssistantStoreHelpers';

export { extractChatId, isLastMessageClarification, detectExplicitTargetPair, isMarketOverviewOrNoPair };

export function useCreateAiAssistantStore() {
    const [userId, setUserId] = useState(null);
    const [chatHistory, setChatHistory] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [currentConversationId, setCurrentConversationId] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [selectedPair, setSelectedPair] = useState('XAU/USD');
    const [selectedTimeframe, setSelectedTimeframe] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [attachDropdownOpen, setAttachDropdownOpen] = useState(false);
    const [attachmentDraft, setAttachmentDraft] = useState(null);
    const [previewAttachment, setPreviewAttachment] = useState(null);

    const [loadingHistory, setLoadingHistory] = useState(false);
    const [isLoadingChat, setIsLoadingChat] = useState(false);
    const [pendingRequest, setPendingRequest] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [pendingDeleteItem, setPendingDeleteItem] = useState(null);
    const [historyModalOpen, setHistoryModalOpen] = useState(false);

    const [activeAnalysisMode, setActiveAnalysisMode] = useState(null);
    const [activeAnalysisModes, setActiveAnalysisModes] = useState([]);
    const [selectedTerm, setSelectedTerm] = useState(null);
    const [chatWidthPercent, setChatWidthPercent] = useState(46);
    const [exportData, setExportData] = useState(null);

    const [chatMode, setChatMode] = useState(CHAT_MODES.NORMAL);
    const [deepResearchEngine, setDeepResearchEngine] = useState(DEEP_RESEARCH_ENGINES.TECHNICAL);
    const [analysisOptions, setAnalysisOptions] = useState(getCachedAnalysisOptions());
    const [liveStreamingStatus, setLiveStreamingStatus] = useState(null);
    const [hasUserPickedTimeframe, setHasUserPickedTimeframe] = useState(false);
    const [highlightPairSelector, setHighlightPairSelector] = useState(false);
    const [thinkMode, setThinkMode] = useState(false);

    const chatModeRef = useRef(CHAT_MODES.NORMAL);
    const deepResearchEngineRef = useRef(DEEP_RESEARCH_ENGINES.TECHNICAL);
    const selectedTermRef = useRef(null);
    const selectedPairRef = useRef(selectedPair);
    const selectedTimeframeRef = useRef(selectedTimeframe);
    const hasUserPickedTimeframeRef = useRef(false);
    const thinkModeRef = useRef(false);

    useEffect(() => {
        chatModeRef.current = chatMode;
    }, [chatMode]);

    useEffect(() => {
        deepResearchEngineRef.current = deepResearchEngine;
    }, [deepResearchEngine]);

    useEffect(() => {
        selectedTermRef.current = selectedTerm;
    }, [selectedTerm]);

    useEffect(() => {
        selectedPairRef.current = selectedPair;
    }, [selectedPair]);

    useEffect(() => {
        selectedTimeframeRef.current = selectedTimeframe;
    }, [selectedTimeframe]);

    const setChatModeWithRef = useCallback((mode) => {
        chatModeRef.current = mode;
        setChatMode(mode);
    }, []);

    const setDeepResearchEngineWithRef = useCallback((engine) => {
        deepResearchEngineRef.current = engine;
        setDeepResearchEngine(engine);
    }, []);

    const setSelectedTermWithRef = useCallback((term) => {
        selectedTermRef.current = term;
        setSelectedTerm(term);
    }, []);

    const setSelectedPairWithRef = useCallback((pair) => {
        selectedPairRef.current = pair;
        setSelectedPair(pair);
        setHighlightPairSelector(false);
    }, []);

    const setSelectedTimeframeWithRef = useCallback((tf, isUserAction = false) => {
        const isExplicit = Boolean(tf && isUserAction);
        const nextTf = isExplicit ? tf : null;
        selectedTimeframeRef.current = nextTf;
        setSelectedTimeframe(nextTf);
        hasUserPickedTimeframeRef.current = isExplicit;
        setHasUserPickedTimeframe(isExplicit);
    }, []);

    const setThinkModeWithRef = useCallback((val) => {
        const next = typeof val === 'function' ? val(thinkModeRef.current) : Boolean(val);
        thinkModeRef.current = next;
        setThinkMode(next);
    }, []);

    const toggleAnalysisMode = useCallback((mode) => {
        setActiveAnalysisModes((prev) => {
            const arr = Array.isArray(prev) ? prev : (prev ? [prev] : []);
            let next;
            if (arr.includes(mode)) {
                next = arr.filter((m) => m !== mode);
            } else {
                next = [...arr, mode];
            }
            const hasDeep = next.includes('deep');
            setActiveAnalysisMode(hasDeep ? 'deep' : (next[0] || null));
            setChatMode(hasDeep ? CHAT_MODES.DEEP_RESEARCH : CHAT_MODES.NORMAL);
            return next;
        });
    }, []);

    const removeAnalysisMode = useCallback((mode) => {
        setActiveAnalysisModes((prev) => {
            const arr = Array.isArray(prev) ? prev : [];
            const next = arr.filter((m) => m !== mode);
            const hasDeep = next.includes('deep');
            setActiveAnalysisMode(hasDeep ? 'deep' : (next[0] || null));
            setChatMode(hasDeep ? CHAT_MODES.DEEP_RESEARCH : CHAT_MODES.NORMAL);
            return next;
        });
    }, []);

    const clearAnalysisModes = useCallback(() => {
        setActiveAnalysisModes([]);
        setActiveAnalysisMode(null);
        setChatMode(CHAT_MODES.NORMAL);
    }, []);

    // Queue state and references for sequential message handling
    const [queuedCount, setQueuedCount] = useState(0);
    const messageQueueRef = useRef([]);
    const isProcessingQueueRef = useRef(false);

    const activeRequestIdRef = useRef(null);
    const currentConversationIdRef = useRef(null);

    useEffect(() => {
        currentConversationIdRef.current = currentConversationId;
    }, [currentConversationId]);

    // Sync User ID
    useEffect(() => {
        const syncUserId = () => {
            const id = getStoredUserId();
            if (id) setUserId(id);
        };
        syncUserId();
        window.addEventListener('user:updated', syncUserId);
        return () => window.removeEventListener('user:updated', syncUserId);
    }, []);

    const fetchChatHistory = useCallback(async (uid) => {
        const activeUid = uid || userId || getStoredUserId();
        if (!activeUid) return [];
        setLoadingHistory(true);
        try {
            const data = await fxApi.getQuestionHistory(activeUid);
            let historyList = Array.isArray(data) ? data : (data?.data || data?.questions || []);
            historyList = historyList.filter(item => item?.is_delete !== true);
            setChatHistory(historyList);
            return historyList;
        } catch (err) {
            console.warn('Could not fetch chat history:', err.message);
            setChatHistory([]);
            return [];
        } finally {
            setLoadingHistory(false);
        }
    }, [userId]);

    useEffect(() => {
        if (userId) {
            fetchChatHistory(userId);
        }
    }, [userId, fetchChatHistory]);

    const { startDeepResearchJob, toggleResearchActivityExpanded, hideResearchActivity } = useDeepResearchPolling({
        userId, currentConversationIdRef, setCurrentConversationId, setChatMessages, fetchChatHistory, refreshCreditsFromServer, setHighlightPairSelector,
    });

    const handleCreateNew = useCallback(() => {
        activeRequestIdRef.current = null;
        messageQueueRef.current = [];
        isProcessingQueueRef.current = false;
        setQueuedCount(0);
        setIsLoadingChat(false);
        setPendingRequest(false);
        setHistoryModalOpen(false);
        setSelectedChat(null);
        setCurrentConversationId(null);
        currentConversationIdRef.current = null;
        setSelectedTimeframe(null);
        hasUserPickedTimeframeRef.current = false;
        setHasUserPickedTimeframe(false);
        setSelectedTerm(null);
        selectedTermRef.current = null;
        setHighlightPairSelector(false);
        setChatMessages([]);
        setChatInput('');
        setSelectedTimeframeWithRef(null, false);
        setSelectedTermWithRef('Short Term');
        setChatModeWithRef(CHAT_MODES.NORMAL);
        setDeepResearchEngineWithRef(DEEP_RESEARCH_ENGINES.TECHNICAL);
        setActiveAnalysisModes([]);
        setActiveAnalysisMode(null);
        setAttachmentDraft(null);
        setPreviewAttachment(null);
        setChatWidthPercent(35);
        if (typeof window !== 'undefined' && window.history?.replaceState) {
            const url = new URL(window.location.href);
            url.searchParams.delete('open');
            window.history.replaceState({}, '', url.toString());
        }
        [100, 200, 300, 400].forEach((ms) => {
            setTimeout(() => window.dispatchEvent(new Event('resize')), ms);
        });
    }, []);

    const handleSelectChat = useCallback(async (item) => {
        activeRequestIdRef.current = null;
        messageQueueRef.current = [];
        isProcessingQueueRef.current = false;
        setQueuedCount(0);
        setPendingRequest(false);
        setSelectedTimeframe(null);
        hasUserPickedTimeframeRef.current = false;
        setHasUserPickedTimeframe(false);
        setSelectedTerm(null);
        selectedTermRef.current = null;
        setHighlightPairSelector(false);
        const convId = extractChatId(item);
        setHistoryModalOpen(false);
        setSelectedChat(item);
        setCurrentConversationId(convId || null);
        currentConversationIdRef.current = convId || null;
        setChatWidthPercent(60);
        [100, 200, 300, 400].forEach((ms) => {
            setTimeout(() => window.dispatchEvent(new Event('resize')), ms);
        });

        const fallbackFromItem = () => {
            const loaded = [];
            let latestPair = item?.pair || item?.detected_pair || null;

            if (Array.isArray(item?.chats) && item.chats.length > 0) {
                item.chats.forEach((c) => {
                    const q = c.question || c.message || c.input_data || c.prompt;
                    const a = c.response || c.answer || c.output_data || c.output || c.result;
                    const p = c.pair || c.detected_pair || latestPair;
                    const t = c.time || c.created_at || item?.time || item?.created_at || null;
                    if (p) latestPair = p;
                    if (q) loaded.push({ role: 'user', content: q, pair: p || null, time: t, created_at: t });
                    if (a) {
                        let res = a;
                        if (typeof res === 'string') { try { res = JSON.parse(res); } catch {} }
                        const msg = buildAssistantMessage(parseAssistantResponse(res));
                        msg.technical_ui = msg.technical_ui || res?.technical_ui || res?.response?.technical_ui || c?.technical_ui || c?.metadata?.technical_ui || null;
                        msg.live_indicators = msg.live_indicators || res?.live_indicators || res?.response?.live_indicators || c?.live_indicators || c?.metadata?.live_indicators || null;
                        msg.time = c.time || c.created_at || res?.time || res?.created_at || t;
                        msg.created_at = c.created_at || c.time || res?.created_at || res?.time || t;
                        loaded.push(msg);
                    }
                });
            } else if (Array.isArray(item?.messages) && item.messages.length > 0) {
                item.messages.forEach((m) => {
                    const q = m.question || m.message || (m.role === 'user' ? (m.content || m.text) : null);
                    const a = m.answer || m.response || (m.role === 'assistant' ? (m.answer || m.content || m.text) : null);
                    const p = m.pair || m.detected_pair || latestPair;
                    const t = m.time || m.created_at || item?.time || item?.created_at || null;
                    if (p) latestPair = p;
                    if (q) loaded.push({ role: 'user', content: q, pair: p || null, time: t, created_at: t });
                    if (a) {
                        let res = a;
                        if (typeof res === 'string') { try { res = JSON.parse(res); } catch {} }
                        const msg = buildAssistantMessage(parseAssistantResponse(res));
                        msg.technical_ui = msg.technical_ui || res?.technical_ui || res?.response?.technical_ui || m?.technical_ui || m?.metadata?.technical_ui || null;
                        msg.live_indicators = msg.live_indicators || res?.live_indicators || res?.response?.live_indicators || m?.live_indicators || m?.metadata?.live_indicators || null;
                        msg.time = m.time || m.created_at || res?.time || res?.created_at || t;
                        msg.created_at = m.created_at || m.time || res?.created_at || res?.time || t;
                        loaded.push(msg);
                    }
                });
            }

            if (loaded.length === 0) {
                const question = item.question || item.message || item.first_question || item.input_data || item.input || item.prompt || item.title || item.name || '';
                const rawResponse = item.response || item.answer || item.output_data || item.output || item.result || item.full_report || item.ai_response || item.data || item.text || item.description || null;
                const t = item.time || item.created_at || item.response?.time || item.response?.created_at || null;

                if (question) loaded.push({ role: 'user', content: question, pair: latestPair || null, time: t, created_at: t });
                if (rawResponse) {
                    let resolved = rawResponse;
                    if (typeof resolved === 'string') { try { resolved = JSON.parse(resolved); } catch {} }
                    const msg = buildAssistantMessage(parseAssistantResponse(resolved));
                    msg.technical_ui = msg.technical_ui || resolved?.technical_ui || resolved?.response?.technical_ui || item?.technical_ui || item?.metadata?.technical_ui || null;
                    msg.live_indicators = msg.live_indicators || resolved?.live_indicators || resolved?.response?.live_indicators || item?.live_indicators || item?.metadata?.live_indicators || null;
                    msg.time = rawResponse?.time || rawResponse?.created_at || t;
                    msg.created_at = rawResponse?.created_at || rawResponse?.time || t;
                    loaded.push(msg);
                } else if (question) {
                    loaded.push({ role: 'assistant', content: 'Historical analysis data loaded.', time: t, created_at: t });
                }
            }

            if (loaded.length > 0) {
                setChatMessages(loaded);
            }
            if (latestPair && ALL_PAIRS.includes(latestPair)) {
                setSelectedPair(latestPair);
            }
        };

        if (convId) {
            fallbackFromItem();
            setIsLoadingChat(true);
            try {
                const res = await fxApi.getConversationHistory(convId);
                const fullData = res?.data || res;
                const rawMessages = fullData?.messages || fullData?.chats || fullData?.history || fullData?.conversation || fullData?.items || (Array.isArray(fullData?.data) ? fullData.data : (Array.isArray(fullData) ? fullData : []));

                const loadedMessages = [];
                let latestPair = item?.pair || item?.detected_pair || null;

                if (Array.isArray(rawMessages) && rawMessages.length > 0) {
                    rawMessages.forEach((m) => {
                        const userText = m.question || m.message || m.input_data || m.input || m.prompt || m.first_question || m.user_query || (m.role === 'user' ? (m.content || m.text) : null);
                        const ans = m.answer || m.response || m.output_data || m.output || m.result || m.full_report || m.ai_response || (m.role === 'assistant' ? (m.answer || m.content || m.text || m.response) : null);
                        const p = m.pair || m.detected_pair || latestPair;
                        const t = m.time || m.created_at || item?.time || item?.created_at || null;
                        if (p) latestPair = p;

                        if (userText) {
                            loadedMessages.push({ role: 'user', content: userText, pair: p || null, timeframe: m.timeframe || null, time: t, created_at: t });
                        }

                        if (ans) {
                            const parsedObj = parseHistoryAnswer(ans, m.metadata || {});
                            const respObj = parsedObj?.response || parsedObj;
                            const textContent = respObj?.text || parsedObj?.text || (typeof parsedObj === 'string' ? parsedObj : '');

                            let msg;
                            try {
                                msg = buildAssistantMessage(parseAssistantResponse(parsedObj));
                            } catch {
                                msg = {
                                    role: 'assistant',
                                    content: textContent,
                                };
                            }
                            if (!msg.content && textContent) {
                                msg.content = textContent;
                            }
                            msg.chat_mode = parsedObj.chat_mode || m.chat_mode || msg.chat_mode || 'normal_chat';
                            msg.deep_research_type = parsedObj.deep_research_type || m.deep_research_type || msg.deep_research_type || null;
                            msg.technical_ui = msg.technical_ui || parsedObj.technical_ui || respObj?.technical_ui || m.technical_ui || m.metadata?.technical_ui || null;
                            msg.analysis_sections = msg.analysis_sections || parsedObj.analysis_sections || respObj?.analysis_sections || m.analysis_sections || m.metadata?.analysis_sections || null;
                            msg.raw_text = msg.raw_text || respObj?.text || parsedObj?.text || null;
                            msg.live_indicators = msg.live_indicators || parsedObj.live_indicators || respObj?.live_indicators || m.live_indicators || m.metadata?.live_indicators || null;
                            msg.patterns_detected = msg.patterns_detected || parsedObj.patterns_detected || respObj?.patterns_detected || m.patterns_detected || m.metadata?.patterns_detected || null;
                            msg.widgets = msg.widgets || parsedObj.widgets || respObj?.widgets || m.widgets || m.metadata?.widgets || null;
                            msg.analysis_period = parsedObj.analysis_period || m.analysis_period || msg.analysis_period || null;
                            msg.timeframe = parsedObj.timeframe || m.timeframe || msg.timeframe || null;
                            msg.instrument = parsedObj.instrument || m.instrument || p || msg.instrument;
                            msg.intent_category = parsedObj.intent_category || msg.intent_category || null;
                            msg.data_freshness = parsedObj.data_freshness || msg.data_freshness || null;
                            msg.data_conflicts = parsedObj.data_conflicts || msg.data_conflicts || [];
                            msg.cta_buttons = parsedObj.cta_buttons || respObj.cta_buttons || msg.cta_buttons || [];
                            msg.follow_up_questions = parsedObj.follow_up_questions || respObj.follow_up_questions || msg.follow_up_questions || [];
                            msg.think_mode = parsedObj.think_mode ?? respObj?.think_mode ?? m.think_mode ?? msg.think_mode ?? false;
                            msg.thinking_summary = parsedObj.thinking_summary || respObj?.thinking_summary || m.thinking_summary || m.metadata?.thinking_summary || msg.thinking_summary || null;
                            msg.thinking_duration_s = parsedObj.thinking_duration_s ?? respObj?.thinking_duration_s ?? m.thinking_duration_s ?? m.metadata?.thinking_duration_s ?? msg.thinking_duration_s ?? null;
                            msg.thinking_level = parsedObj.thinking_level || respObj?.thinking_level || m.thinking_level || msg.thinking_level || null;
                            msg.model_id = parsedObj.model_id || respObj?.model_id || m.model_id || msg.model_id || null;
                            msg.hasAttachment = Boolean(m.image_url || parsedObj.image_url || m.has_image_attachment);
                            msg.time = m.time || m.created_at || parsedObj?.time || parsedObj?.created_at || t;
                            msg.created_at = m.created_at || m.time || parsedObj?.created_at || parsedObj?.time || t;
                            loadedMessages.push(msg);
                        } else if (m.role === 'assistant' && (m.content || m.text)) {
                            loadedMessages.push({ role: 'assistant', content: m.content || m.text, time: t, created_at: t });
                        }
                    });
                }

                if (loadedMessages.length > 0) {
                    setChatMessages(loadedMessages);
                    const lastMsg = loadedMessages[loadedMessages.length - 1];
                    if (lastMsg?.role === 'assistant' && lastMsg?.query_type === 'pair_mismatch_clarification') {
                        setHighlightPairSelector(true);
                    }
                    if (latestPair && ALL_PAIRS.includes(latestPair)) {
                        setSelectedPair(latestPair);
                    }
                } else {
                    fallbackFromItem();
                }
            } catch (err) {
                console.error('Failed to load conversation history:', err);
                fallbackFromItem();
            } finally {
                setIsLoadingChat(false);
            }
        } else {
            fallbackFromItem();
        }
    }, []);

    const processQueue = useCallback(async () => {
        if (isProcessingQueueRef.current) return;
        if (!messageQueueRef.current || messageQueueRef.current.length === 0) {
            setPendingRequest(false);
            setQueuedCount(0);
            return;
        }

        isProcessingQueueRef.current = true;
        setPendingRequest(true);

        const nextItem = messageQueueRef.current.shift();
        setQueuedCount(messageQueueRef.current.length);

        // Update message status in chatMessages from 'queued' to 'active'
        setChatMessages(prev =>
            prev.map(msg =>
                msg.id === nextItem.msgId ? { ...msg, status: 'active' } : msg
            )
        );

        const requestId = Date.now();
        activeRequestIdRef.current = requestId;

        try {
            const activeUid = userId || getStoredUserId();
            const activeConvId = currentConversationIdRef.current || currentConversationId;

            const targetChatMode = nextItem.chatMode || chatModeRef.current || chatMode || CHAT_MODES.NORMAL;
            const targetEngine = nextItem.deepResearchEngine || deepResearchEngineRef.current || deepResearchEngine;
            const targetTerm = nextItem.selectedTerm || null;
            const targetPair = nextItem.selectedPair || nextItem.cleanPair || selectedPairRef.current || selectedPair;
            const targetTf = nextItem.omitTimeframe ? null : (nextItem.timeframe || (hasUserPickedTimeframeRef.current ? (selectedTimeframeRef.current || selectedTimeframe) : null));

            await executeChatTurn({
                item: nextItem,
                chatMode: targetChatMode,
                deepResearchEngine: targetEngine,
                selectedTerm: targetTerm,
                selectedPair: targetPair,
                selectedTimeframe: targetTf,
                hasUserPickedTimeframe: nextItem.omitTimeframe ? false : Boolean(nextItem.timeframe || hasUserPickedTimeframeRef.current),
                thinkMode: nextItem.thinkMode ?? thinkModeRef.current,
                activeUid,
                activeConvId,
                requestId,
                activeRequestIdRef,
                currentConversationIdRef,
                setCurrentConversationId,
                setChatMessages,
                setLiveStreamingStatus,
                fetchChatHistory,
                refreshCreditsFromServer,
                setHighlightPairSelector,
                startDeepResearchJob,
            });
        } catch (err) {
            const isRequestStale = !activeRequestIdRef.current || activeRequestIdRef.current !== requestId;
            if (isRequestStale) {
                console.warn('Background request error for inactive chat:', err);
                return;
            }
            console.error('AI Assistant request error:', err);
            const errorDetail = categorizeChatError(err, err?.status || 0);
            setChatMessages(prev => appendSingleErrorMessage(prev,
                {
                    id: 'err_' + Date.now(),
                    role: 'error',
                    isError: true,
                    ...errorDetail,
                    rawError: err?.message || 'Failed to fetch',
                    user_prompt: nextItem.userMsgText,
                    retryPayload: {
                        userMsgText: nextItem.userMsgText,
                        cleanPair: nextItem.cleanPair,
                        activeAttachment: nextItem.activeAttachment,
                        customMode: nextItem.customMode
                    }
                }
            ));
            toast.error(errorDetail?.message || 'AI request failed');
        } finally {
            if (activeRequestIdRef.current === requestId) {
                activeRequestIdRef.current = null;
                isProcessingQueueRef.current = false;
                messageQueueRef.current = [];
                setQueuedCount(0);
                setPendingRequest(false);
            } else if (!activeRequestIdRef.current) {
                isProcessingQueueRef.current = false;
            }
        }
    }, [userId, currentConversationId, fetchChatHistory]);

    const handleSendChatMessage = useCallback(async (customText, customAttachment, customMode, extraOptions = {}) => {
        // Prevent asking another chat while a response is ongoing
        if (pendingRequest || isProcessingQueueRef.current) return;

        const isObjectCall = customText && typeof customText === 'object' && customText.message !== undefined;
        const text = (isObjectCall ? customText.message : (customText !== undefined ? customText : chatInput) || '').trim();
        const activeAttachment = isObjectCall ? (customText.attachment || null) : (customAttachment !== undefined ? customAttachment : attachmentDraft);
        const currentMode = isObjectCall ? (customText.mode || (customText.isDeepAnalysis ? 'deep' : null)) : (customMode !== undefined ? customMode : activeAnalysisMode);
        const omitTimeframe = Boolean(extraOptions?.omitTimeframe); // CTA turns: send a timeframe only if explicitly picked for that turn
        const explicitTf = (isObjectCall ? customText.timeframe : extraOptions?.timeframe) || (!omitTimeframe && hasUserPickedTimeframeRef.current ? (selectedTimeframeRef.current || selectedTimeframe) : null);
        const explicitDeep = isObjectCall ? Boolean(customText.isDeepAnalysis) : Boolean(extraOptions?.isDeepAnalysis || currentMode === 'deep');
        const explicitAnalysisType = isObjectCall ? customText.analysisType : (extraOptions?.analysisType || (explicitDeep ? 'deep' : undefined));

        // Active Chat Mode: deep mode ONLY if 'deep' analysis is selected; otherwise always normal chat
        const isDeepSelected = Boolean(
            explicitDeep ||
            currentMode === 'deep' ||
            (Array.isArray(activeAnalysisModes) && activeAnalysisModes.includes('deep')) ||
            extraOptions?.isDeepAnalysis === true
        );
        const activeChatMode = isDeepSelected ? CHAT_MODES.DEEP_RESEARCH : CHAT_MODES.NORMAL;
        const activeDrEngine = extraOptions?.deepResearchEngine || (isObjectCall && customText.deepResearchEngine) || deepResearchEngineRef.current || deepResearchEngine || DEEP_RESEARCH_ENGINES.TECHNICAL;
        const activeTerm = extraOptions?.selectedTerm || (isObjectCall && customText.selectedTerm) || selectedTermRef.current || null;

        if (!text && !activeAttachment && !currentMode) return;
        const transport = resolveAttachmentTransportFields(activeAttachment);
        if (transport.hasAttachment && !transport.ready) {
            toast.error(transport.error || 'Chart image is not ready to send.');
            return;
        }
        const hasReadyAttachment = transport.hasAttachment;
        const effectiveTf = hasReadyAttachment ? null : explicitTf;
        const effectiveTerm = hasReadyAttachment ? null : activeTerm;

        setHighlightPairSelector(false);
        const overridePair = (isObjectCall ? customText.pair : extraOptions?.pair) || null;
        const activeSelectedPair = overridePair || selectedPairRef.current || selectedPair;
        const isNoPair = isMarketOverviewOrNoPair(activeSelectedPair) || String(activeSelectedPair).toUpperCase() === 'ALL';
        const cleanPair = isNoPair ? 'ALL' : (normalizeSymbol(activeSelectedPair) || 'ALL');
        const sym = cleanPair === 'ALL' ? 'the market' : cleanPair;

        let userMsgText = text;
        if (!userMsgText && !hasReadyAttachment) {
            if (currentMode === 'deep') {
                userMsgText = `Perform a Deep Pro Analysis for ${sym} including multi-timeframe market structure, pivot points, key indicators, macro drivers, and complete risk-reward trade setup`;
            } else if (currentMode === 'news') {
                userMsgText = `Show latest financial news, market sentiment, and central bank stance for ${sym}`;
            } else {
                userMsgText = `Analyze chart setup and market outlook for ${sym}`;
            }
        } else if (userMsgText && currentMode === 'news' && !userMsgText.toLowerCase().includes('news') && !userMsgText.toLowerCase().includes('macro')) {
            userMsgText = `[Macro News & Events] ${userMsgText}`;
        }

        const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

        const activeModes = Array.isArray(activeAnalysisModes) && activeAnalysisModes.length > 0
            ? activeAnalysisModes
            : (currentMode ? [currentMode] : []);

        const userTags = [];
        if (activeModes.includes('deep')) userTags.push('Deep Analysis');
        if (activeModes.includes('news') || activeModes.includes('fundamental')) userTags.push('Fundamental & Macro');
        if ((activeModes.includes('news') || activeModes.includes('fundamental')) && selectedTerm) {
            userTags.push(selectedTerm);
        }

        const currentIsoTime = new Date().toISOString();
        const newUserMsg = {
            id: msgId,
            role: 'user',
            content: text ? text : (hasReadyAttachment ? '' : userMsgText),
            pair: cleanPair,
            timeframe: effectiveTf,
            tags: userTags,
            attachment: activeAttachment ? { ...activeAttachment } : null,
            status: 'active',
            time: currentIsoTime,
            created_at: currentIsoTime
        };

        setChatMessages(prev => [...prev, newUserMsg]);
        setChatInput('');
        setAttachmentDraft(null);

        // Keep deep analysis active across turns unless user removes it via the cross button
        if (isDeepSelected) {
            setActiveAnalysisModes(['deep']);
            setActiveAnalysisMode('deep');
            setChatMode(CHAT_MODES.DEEP_RESEARCH);
        } else {
            clearAnalysisModes();
        }

        let responseFormat = undefined;
        if (!hasReadyAttachment) {
            if (currentMode === 'deep') responseFormat = 'deep_analysis';
            else if (currentMode === 'short') responseFormat = 'short';
        }

        const queueItem = {
            msgId,
            userMsgText: hasReadyAttachment ? text : userMsgText,
            cleanPair,
            timeframe: effectiveTf,
            chatMode: activeChatMode,
            deepResearchEngine: activeDrEngine,
            selectedTerm: effectiveTerm,
            selectedPair: activeSelectedPair,
            isDeepAnalysis: hasReadyAttachment ? false : explicitDeep,
            analysisType: hasReadyAttachment ? undefined : explicitAnalysisType,
            activeAttachment: activeAttachment ? { ...activeAttachment } : null,
            currentMode,
            responseFormat,
            thinkMode: thinkModeRef.current,
            deepResearchTypeOverride: extraOptions?.deepResearchType || null, omitTimeframe: omitTimeframe && !effectiveTf,
        };

        messageQueueRef.current = [queueItem];
        setQueuedCount(0);
        processQueue();
    }, [chatInput, attachmentDraft, activeAnalysisMode, activeAnalysisModes, selectedPair, selectedTimeframe, pendingRequest, processQueue, chatMessages]);

    const handleConfirmDelete = useCallback(async () => {
        if (!pendingDeleteItem) return;

        const rawItem = pendingDeleteItem.item || pendingDeleteItem;
        const convId =
            extractChatId(rawItem) ||
            rawItem.id ||
            rawItem._id ||
            rawItem.conversation_id ||
            rawItem.history_id ||
            rawItem.question_id ||
            rawItem.session_id ||
            rawItem.sessionId ||
            rawItem.uuid ||
            null;

        const targetIndex = pendingDeleteItem.index;
        const activeUid = userId || getStoredUserId() || (typeof window !== 'undefined' ? (localStorage.getItem('user_id') || localStorage.getItem('userId')) : null);

        // Optimistically remove from state immediately so UI updates instantly
        setChatHistory(prev => prev.filter((c, idx) => {
            if (targetIndex !== undefined && idx === targetIndex) return false;
            if (convId) {
                const cId = extractChatId(c) || c.id || c._id || c.conversation_id || c.history_id || c.question_id || c.session_id || c.sessionId || c.uuid;
                if (cId && String(cId) === String(convId)) return false;
            }
            return true;
        }));

        if (currentConversationId && convId && String(currentConversationId) === String(convId)) {
            handleCreateNew();
        }

        setConfirmDeleteOpen(false);
        setPendingDeleteItem(null);

        if (convId && activeUid) {
            try {
                await Promise.allSettled([
                    historyDeletes.deleteAiAssistantItem({ userId: activeUid, conversationId: convId }),
                    fxApi.deleteQuestionHistoryItem(activeUid, convId)
                ]);
                toast.success('History item deleted');
            } catch (err) {
                console.warn('Backend delete history warning:', err);
                toast.success('History item deleted');
            }
        } else {
            toast.success('History item deleted');
        }
    }, [pendingDeleteItem, userId, currentConversationId, handleCreateNew]);

    const handleSwitchPairAndResume = useCallback((targetPair, customMessage = 'done') => {
        if (!targetPair || pendingRequest || isProcessingQueueRef.current) return;
        const cleanTarget = String(targetPair).trim().toUpperCase();
        if (cleanTarget === 'ALL') {
            setSelectedPairWithRef('Market Overview');
        } else {
            const match = ALL_PAIRS.find((p) => p.replace(/[^A-Z0-9]/g, '').toUpperCase() === cleanTarget.replace(/[^A-Z0-9]/g, ''));
            setSelectedPairWithRef(match || targetPair);
        }
        handleSendChatMessage({ message: customMessage || 'done', pair: cleanTarget === 'ALL' ? 'ALL' : cleanTarget });
    }, [pendingRequest, setSelectedPairWithRef, handleSendChatMessage]);

    const handleRetryMessage = useCallback((retryPayload) => {
        if (!retryPayload) return;
        setChatMessages(prev => (prev.some(isChatErrorMessage) ? prev.filter(m => !isChatErrorMessage(m)) : prev));
        handleSendChatMessage(
            retryPayload.userMsgText,
            retryPayload.activeAttachment,
            retryPayload.customMode,
            {
                chatMode: retryPayload.chatMode,
                deepResearchEngine: retryPayload.deepResearchEngine,
                selectedTerm: retryPayload.selectedTerm,
                timeframe: retryPayload.timeframe,
                pair: retryPayload.selectedPair || retryPayload.cleanPair,
            }
        );
    }, [handleSendChatMessage]);

    return {
        userId,
        setUserId,
        chatHistory,
        setChatHistory,
        selectedChat,
        setSelectedChat,
        currentConversationId,
        setCurrentConversationId,
        chatMessages,
        setChatMessages,
        chatInput,
        setChatInput,
        dropdownOpen,
        setDropdownOpen,
        attachDropdownOpen,
        setAttachDropdownOpen,
        attachmentDraft,
        setAttachmentDraft,
        previewAttachment,
        setPreviewAttachment,
        loadingHistory,
        setLoadingHistory,
        isLoadingChat,
        setIsLoadingChat,
        pendingRequest,
        setPendingRequest,
        queuedCount,
        confirmDeleteOpen,
        setConfirmDeleteOpen,
        pendingDeleteItem,
        setPendingDeleteItem,
        historyModalOpen,
        setHistoryModalOpen,
        activeAnalysisMode,
        setActiveAnalysisMode,
        activeAnalysisModes,
        setActiveAnalysisModes,
        toggleAnalysisMode,
        removeAnalysisMode,
        clearAnalysisModes,
        selectedPair,
        setSelectedPair: setSelectedPairWithRef,
        selectedTimeframe,
        setSelectedTimeframe: setSelectedTimeframeWithRef,
        selectedTerm,
        setSelectedTerm: setSelectedTermWithRef,
        chatMode,
        setChatMode: setChatModeWithRef,
        deepResearchEngine,
        setDeepResearchEngine: setDeepResearchEngineWithRef,
        analysisOptions,
        liveStreamingStatus,
        chatWidthPercent,
        setChatWidthPercent,
        exportData,
        setExportData,
        fetchChatHistory,
        handleCreateNew,
        handleSelectChat,
        handleSendChatMessage,
        handleSwitchPairAndResume,
        handleRetryMessage,
        handleConfirmDelete,
        highlightPairSelector,
        setHighlightPairSelector,
        hasUserPickedTimeframe,
        thinkMode,
        setThinkMode: setThinkModeWithRef,
        toggleResearchActivityExpanded, hideResearchActivity,
    };
}
