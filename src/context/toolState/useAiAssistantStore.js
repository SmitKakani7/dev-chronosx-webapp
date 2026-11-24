'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toast } from '@/components/toast';
import { fxApi } from '@/lib/api';
import { getStoredUserId } from '@/lib/authSession';
import { syncCreditsAfterAction, notifyCreditsUpdated } from '@/lib/credits';
import { historyDeletes } from '@/lib/historyDeletes';
import { ALL_PAIRS, normalizeSymbol } from '@/rendering/aiAssistant/TradingViewChartPane';
import { parseAssistantResponse, buildAssistantMessage } from '@/rendering/aiAssistant/utils/chatResponseParser';
import { categorizeChatError } from '@/components/interactiveError';

export function extractChatId(raw) {
    if (!raw) return null;
    let envelope = raw?.data || raw;
    if (Array.isArray(envelope) && envelope.length > 0) {
        envelope = envelope[envelope.length - 1];
    }

    const findId = (obj) => {
        if (!obj || typeof obj !== 'object') return null;
        return (
            obj.session_id ||
            obj.sessionId ||
            obj.conversation_id ||
            obj.chat_id ||
            obj.chatId ||
            obj.id ||
            obj._id ||
            obj.question_id ||
            obj.history_id ||
            obj.uuid ||
            null
        );
    };

    let id = findId(raw) || findId(envelope);
    if (id) return id;

    const chats = (Array.isArray(envelope?.chats) && envelope.chats) || (Array.isArray(raw?.chats) && raw.chats) || null;
    if (chats && chats.length > 0) {
        id = findId(chats[chats.length - 1]) || findId(chats[0]);
        if (id) return id;
    }

    return null;
}

export const isLastMessageClarification = (messages) => {
    if (!Array.isArray(messages) || messages.length === 0) return false;
    for (let i = messages.length - 1; i >= 0; i--) {
        const m = messages[i];
        if (m.role === 'assistant') {
            const qType = m.query_type || '';
            if (['pair_mismatch_clarification', 'pair_clarification'].includes(qType)) {
                return true;
            }
            const content = (m.content || '').toLowerCase();
            if (
                content.includes('which pair') ||
                content.includes('kaunsa pair') ||
                content.includes('kayo pair') ||
                content.includes('kis pair') ||
                content.includes('would you like to analyze')
            ) {
                return true;
            }
            return false;
        }
    }
    return false;
};

export const detectExplicitTargetPair = (text, allPairs = ALL_PAIRS, isReplyingToClarification = false) => {
    if (!text || typeof text !== 'string') return null;
    const cleanText = text.trim();
    if (!cleanText) return null;

    // 1. Explicit CTA clarification buttons: e.g. "Analyze GBPUSD (Requested)", "Analyze XAUUSD (Active)"
    const ctaMatch = cleanText.match(/([A-Za-z0-9/]+)\s*\((?:Requested|Active|Selected)\)/i);
    if (ctaMatch) {
        const candidate = ctaMatch[1].replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === candidate);
        if (matched && matched !== 'No Pair') return matched;
    }

    // 2. Only if the user is replying to a previous clarification question or starts with No Pair:
    if (isReplyingToClarification) {
        const analyzeMatch = cleanText.match(/^Analyze\s+(?:[A-Za-z]+\s+)?\(?([A-Za-z0-9/]+)\)?/i);
        if (analyzeMatch) {
            const candidate = analyzeMatch[1].replace(/[^A-Za-z0-9]/g, '').toUpperCase();
            const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === candidate);
            if (matched && matched !== 'No Pair') return matched;
        }

        const standaloneCandidate = cleanText.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
        if (['XAUUSD', 'EURUSD', 'GBPUSD', 'GBPJPY', 'EURJPY', 'USDCAD'].includes(standaloneCandidate)) {
            const matched = allPairs.find(p => p.replace(/[^A-Za-z0-9]/g, '').toUpperCase() === standaloneCandidate);
            if (matched && matched !== 'No Pair') return matched;
        }
    }

    return null;
};

export function useCreateAiAssistantStore() {
    const [userId, setUserId] = useState(null);
    const [chatHistory, setChatHistory] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [currentConversationId, setCurrentConversationId] = useState(null);
    const [chatMessages, setChatMessages] = useState([]);
    const [chatInput, setChatInput] = useState('');
    const [selectedPair, setSelectedPair] = useState('XAU/USD');
    const [selectedTimeframe, setSelectedTimeframe] = useState('15m');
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
    const [chatWidthPercent, setChatWidthPercent] = useState(46);
    const [exportData, setExportData] = useState(null);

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
        setChatMessages([]);
        setChatInput('');
        setSelectedTimeframe('15m');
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
        setSelectedTimeframe('15m');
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
                            let resolved = ans;
                            if (typeof resolved === 'string') { try { resolved = JSON.parse(resolved); } catch {} }
                            const msg = buildAssistantMessage(parseAssistantResponse(resolved));
                            msg.time = m.time || m.created_at || resolved?.time || resolved?.created_at || t;
                            msg.created_at = m.created_at || m.time || resolved?.created_at || resolved?.time || t;
                            loadedMessages.push(msg);
                        } else if (m.role === 'assistant' && (m.content || m.text)) {
                            loadedMessages.push({ role: 'assistant', content: m.content || m.text, time: t, created_at: t });
                        }
                    });
                }

                if (loadedMessages.length > 0) {
                    setChatMessages(loadedMessages);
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

            // Ensure image data is compressed (< 200KB) to prevent network and proxy gateway timeouts
            let imageBase64 = nextItem.activeAttachment?.url || null;
            if (imageBase64 && typeof window !== 'undefined' && imageBase64.startsWith('data:image/')) {
                try {
                    const img = new Image();
                    const compressed = await new Promise((resolve) => {
                        img.onload = () => {
                            let w = img.width;
                            let h = img.height;
                            if (w > 1280 || h > 1280) {
                                if (w / h > 1) {
                                    h = Math.round((h * 1280) / w);
                                    w = 1280;
                                } else {
                                    w = Math.round((w * 1280) / h);
                                    h = 1280;
                                }
                            }
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            ctx.drawImage(img, 0, 0, w, h);
                            resolve(canvas.toDataURL('image/jpeg', 0.85));
                        };
                        img.onerror = () => resolve(imageBase64);
                        img.src = imageBase64;
                    });
                    imageBase64 = compressed;
                } catch (_) {}
            }

            let payloadMessage = (nextItem.userMsgText || '').trim();
            payloadMessage = payloadMessage.replace(/\[(Deep Market Analysis|Macro News & Events)\s+for\s+[^\]]+\]/gi, '[$1]');

            const chatPayload = {
                message: payloadMessage,
                ...(nextItem.cleanPair ? { pair: nextItem.cleanPair } : {}),
                timeframe: nextItem.timeframe || selectedTimeframe || '15m',
                image_base64: imageBase64,
                stream: false,
                ...(nextItem.isDeepAnalysis ? { is_deep_analysis: true } : {}),
                ...(nextItem.analysisType ? { analysis_type: nextItem.analysisType } : {}),
                ...(nextItem.responseFormat ? { response_format: nextItem.responseFormat } : {}),
                ...(activeUid ? { user_id: activeUid } : {}),
                ...(activeConvId ? { id: activeConvId } : {})
            };

            const rawResp = await fxApi.chat(chatPayload);

            // Helper to sync credits and refresh history in background
            const syncPostChatState = (resp, uid, isStale = false) => {
                if (!uid) return;
                try {
                    const used = resp?.credits_used ?? resp?.response?.credits_used ?? 10;
                    if (used > 0) toast.success(`${used} credits have been deducted from your account.`);
                    syncCreditsAfterAction(resp);
                    refreshCreditsFromServer(true);
                    setTimeout(() => refreshCreditsFromServer(true), 800);
                    fetchChatHistory(uid).then((updatedList) => {
                        if (!isStale && !currentConversationIdRef.current && Array.isArray(updatedList) && updatedList.length > 0) {
                            const topId = extractChatId(updatedList[0]);
                            if (topId) {
                                currentConversationIdRef.current = topId;
                                setCurrentConversationId(topId);
                            }
                        }
                    }).catch(() => {});
                } catch (postSyncErr) {
                    console.warn('Non-fatal error in post-chat credit sync:', postSyncErr);
                }
            };

            // If user clicked "New Chat" or switched conversations while response was pending,
            // DO NOT display response in current view. Save to history only for manual review.
            const isRequestStale = !activeRequestIdRef.current || activeRequestIdRef.current !== requestId;
            if (isRequestStale) {
                syncPostChatState(rawResp, activeUid, true);
                return;
            }

            setChatMessages(prev =>
                prev.map(msg =>
                    msg.id === nextItem.msgId ? { ...msg, status: 'delivered' } : msg
                )
            );

            let assistantMsg;
            try {
                const parsed = parseAssistantResponse(rawResp);
                assistantMsg = buildAssistantMessage(parsed);
            } catch (parseErr) {
                console.warn('Error parsing assistant response, applying safe fallback:', parseErr);
                const chatsArr = rawResp?.data?.chats || rawResp?.chats;
                const lastChat = Array.isArray(chatsArr) && chatsArr.length > 0 ? chatsArr[chatsArr.length - 1] : null;
                const fallbackContent =
                    lastChat?.response?.text ||
                    lastChat?.response?.short_response ||
                    lastChat?.response?.full_report ||
                    rawResp?.response?.text ||
                    rawResp?.response ||
                    rawResp?.message ||
                    'Analysis completed.';
                assistantMsg = {
                    role: 'assistant',
                    content: typeof fallbackContent === 'string' ? fallbackContent : JSON.stringify(fallbackContent),
                    visualData: lastChat?.response?.visual_data || rawResp?.visual_data || null,
                    fullReport: lastChat?.response?.full_report || null,
                    detected_pair: nextItem.cleanPair || selectedPair
                };
            }

            setChatMessages(prev => {
                const lastMsg = prev[prev.length - 1];
                if (lastMsg && lastMsg.role === 'assistant' && lastMsg.content && assistantMsg.content && lastMsg.content.trim() === assistantMsg.content.trim()) {
                    return prev;
                }
                const isClarificationType = ['pair_mismatch_clarification', 'pair_clarification', 'unsupported_pair', 'trade_decision_clarification'].includes(assistantMsg.query_type);
                const msgPair = isClarificationType
                    ? (nextItem.cleanPair || selectedPair)
                    : (assistantMsg.detected_pair || nextItem.cleanPair || selectedPair);

                // If not clarification, sync previous user message badge to match analyzed pair
                const updatedPrev = prev.map(m => {
                    if (m.id === nextItem.msgId && !isClarificationType && (assistantMsg.detected_pair || msgPair)) {
                        return { ...m, pair: assistantMsg.detected_pair || msgPair };
                    }
                    return m;
                });

                const respTime = rawResp?.time || rawResp?.created_at || rawResp?.response?.time || rawResp?.response?.created_at || new Date().toISOString();
                return [...updatedPrev, {
                    ...assistantMsg,
                    pair: msgPair,
                    user_prompt: nextItem.userMsgText,
                    isNewlyGenerated: true,
                    time: respTime,
                    created_at: respTime
                }];
            });

            // If assistant analyzed a confirmed valid pair, update active selectedPair to keep UI & chart in sync
            const detectedP = assistantMsg?.detected_pair || (Array.isArray(assistantMsg?.symbols) && assistantMsg.symbols[0]) || assistantMsg?.widgets?.forex_pair_overview?.symbol;
            const isClarif = ['pair_mismatch_clarification', 'pair_clarification', 'unsupported_pair', 'trade_decision_clarification'].includes(assistantMsg?.query_type);
            if (
                detectedP &&
                !isClarif &&
                !['NONE', 'UNKNOWN', 'NO PAIR', 'THE MARKET'].includes(String(detectedP).toUpperCase())
            ) {
                const cleanDetected = String(detectedP).replace(/[^A-Z0-9]/g, '').toUpperCase();
                const matchedPair = ALL_PAIRS.find(p => p.replace(/[^A-Z0-9]/g, '').toUpperCase() === cleanDetected);
                if (matchedPair && matchedPair !== selectedPair) {
                    setSelectedPair(matchedPair);
                }
            }

            // Capture chat id from first message response to use for subsequent messages
            const newChatId = extractChatId(rawResp);
            if (newChatId) {
                currentConversationIdRef.current = newChatId;
                setCurrentConversationId(newChatId);
            }

            syncPostChatState(rawResp, activeUid, false);
        } catch (err) {
            const isRequestStale = !activeRequestIdRef.current || activeRequestIdRef.current !== requestId;
            if (isRequestStale) {
                console.warn('Background request error for inactive chat:', err);
                return;
            }
            console.error('AI Assistant request error:', err);
            const errorDetail = categorizeChatError(err, err?.status || 0);
            setChatMessages(prev => [
                ...prev,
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
            ]);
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
        const explicitTf = (isObjectCall ? customText.timeframe : extraOptions?.timeframe) || selectedTimeframe || '15m';
        const explicitDeep = isObjectCall ? Boolean(customText.isDeepAnalysis) : Boolean(extraOptions?.isDeepAnalysis || currentMode === 'deep');
        const explicitAnalysisType = isObjectCall ? customText.analysisType : (extraOptions?.analysisType || (explicitDeep ? 'deep' : undefined));

        if (!text && !activeAttachment && !currentMode) return;

        let activeSelectedPair = selectedPair;
        const isCurrentNoPair = !selectedPair || selectedPair === 'No Pair' || selectedPair === 'NO_PAIR' || String(selectedPair).toLowerCase().includes('no pair') || String(selectedPair).toLowerCase() === 'none';
        const replyingToClarification = isLastMessageClarification(chatMessages);
        const explicitTarget = detectExplicitTargetPair(text, ALL_PAIRS, replyingToClarification || isCurrentNoPair);
        if (explicitTarget && explicitTarget !== selectedPair) {
            activeSelectedPair = explicitTarget;
            setSelectedPair(explicitTarget);
        }

        const isNoPair = !activeSelectedPair || activeSelectedPair === 'No Pair' || activeSelectedPair === 'NO_PAIR' || String(activeSelectedPair).toLowerCase().includes('no pair') || String(activeSelectedPair).toLowerCase() === 'none';
        const cleanPair = isNoPair ? null : (normalizeSymbol(activeSelectedPair) || null);
        const sym = cleanPair || 'the market';

        let userMsgText = text;
        if (!userMsgText) {
            if (currentMode === 'deep') {
                userMsgText = `Perform a Deep Pro Analysis for ${sym} including multi-timeframe market structure, pivot points, key indicators, macro drivers, and complete risk-reward trade setup`;
            } else if (currentMode === 'news') {
                userMsgText = `Show latest financial news, market sentiment, and central bank stance for ${sym}`;
            } else if (currentMode === 'image') {
                userMsgText = `Analyze this chart screenshot and identify technical patterns, key levels & breakouts for ${sym}`;
            } else {
                userMsgText = `Analyze chart setup and market outlook for ${sym}`;
            }
        } else {
            if (currentMode === 'deep' && !userMsgText.toLowerCase().includes('deep')) {
                userMsgText = `[Deep Market Analysis] ${userMsgText}`;
            } else if (currentMode === 'news' && !userMsgText.toLowerCase().includes('news') && !userMsgText.toLowerCase().includes('macro')) {
                userMsgText = `[Macro News & Events] ${userMsgText}`;
            }
        }

        const msgId = 'msg_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);

        const currentIsoTime = new Date().toISOString();
        const newUserMsg = {
            id: msgId,
            role: 'user',
            content: text && text.trim() ? text.trim() : userMsgText,
            pair: cleanPair,
            timeframe: explicitTf,
            attachment: activeAttachment ? { ...activeAttachment } : null,
            status: 'active',
            time: currentIsoTime,
            created_at: currentIsoTime
        };

        setChatMessages(prev => [...prev, newUserMsg]);
        setChatInput('');
        setAttachmentDraft(null);
        setActiveAnalysisMode(null);

        let responseFormat = undefined;
        if (currentMode === 'deep') responseFormat = 'deep_analysis';
        else if (currentMode === 'short') responseFormat = 'short';
        else if (activeAttachment) responseFormat = 'deep_analysis';

        const queueItem = {
            msgId,
            userMsgText,
            cleanPair,
            timeframe: explicitTf,
            isDeepAnalysis: explicitDeep,
            analysisType: explicitAnalysisType,
            activeAttachment: activeAttachment ? { ...activeAttachment } : null,
            currentMode,
            responseFormat
        };

        messageQueueRef.current = [queueItem];
        setQueuedCount(0);
        processQueue();
    }, [chatInput, attachmentDraft, activeAnalysisMode, selectedPair, selectedTimeframe, pendingRequest, processQueue, chatMessages]);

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

    const handleRetryMessage = useCallback((retryPayload) => {
        if (!retryPayload) return;
        setChatMessages(prev => {
            const last = prev[prev.length - 1];
            if (last && (last.role === 'error' || last.isError)) {
                return prev.slice(0, -1);
            }
            return prev;
        });
        handleSendChatMessage(
            retryPayload.userMsgText,
            retryPayload.activeAttachment,
            retryPayload.customMode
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
        selectedPair,
        setSelectedPair,
        selectedTimeframe,
        setSelectedTimeframe,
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
        chatWidthPercent,
        setChatWidthPercent,
        exportData,
        setExportData,
        fetchChatHistory,
        handleCreateNew,
        handleSelectChat,
        handleSendChatMessage,
        handleRetryMessage,
        handleConfirmDelete
    };
}
