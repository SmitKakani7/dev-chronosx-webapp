import { toast } from '@/components/toast';
import { syncCreditsAfterAction, refreshCreditsFromServer as fetchCreditsFromServer } from '@/lib/credits';
import { extractChatId } from '@/context/toolState/aiAssistantStoreHelpers';
import { categorizeChatError } from '@/components/interactiveError';
import { buildChatRequestPayload } from './chatPayloadBuilder';
import { streamChatRequest } from './chatStreamClient';
import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '../types/chatContracts';

const CLARIFICATION_QUERY_TYPES = new Set([
    'pair_mismatch_clarification',
    'slot_clarification',
    'slot_clarification_followup',
]);

/**
 * Execute chat turn via SSE stream or standard fallback.
 */
export async function executeChatTurn({
    item,
    chatMode,
    deepResearchEngine,
    selectedTerm,
    selectedPair,
    selectedTimeframe,
    hasUserPickedTimeframe = false,
    thinkMode = false,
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
}) {
    const activeMode = item.chatMode || chatMode || CHAT_MODES.NORMAL;
    const activeDrType = item.deepResearchEngine || deepResearchEngine || DEEP_RESEARCH_ENGINES.TECHNICAL;
    const activeTerm = item.selectedTerm || selectedTerm || null;
    const activePair = item.selectedPair || item.cleanPair || selectedPair || 'ALL';
    const timeframeTouched = Boolean(item.timeframe || hasUserPickedTimeframe);
    const activeTf = item.timeframe || (hasUserPickedTimeframe ? selectedTimeframe : null);
    const activeThinkMode = activeMode === CHAT_MODES.DEEP_RESEARCH ? true : Boolean(item.thinkMode ?? thinkMode);

    let imageBase64 = null;
    if (activeMode === CHAT_MODES.NORMAL && item.activeAttachment?.url && item.activeAttachment.url.startsWith('data:image/')) {
        imageBase64 = item.activeAttachment.url;
    }

    let payloadMessage = (item.userMsgText || '').trim();
    payloadMessage = payloadMessage
        .replace(/^\[Deep Market Analysis[^\]]*\]\s*/i, '')
        .replace(/\[(Macro News & Events)\s+for\s+[^\]]+\]/gi, '[$1]');

    const payload = buildChatRequestPayload({
        message: payloadMessage,
        id: activeConvId,
        chatMode: activeMode,
        stream: true,
        pair: activePair,
        timeframe: activeTf,
        timeframeTouched,
        deepResearchType: activeDrType,
        analysisPeriod: activeTerm,
        analysisPeriods: item.analysisPeriods || null,
        imageBase64,
        responseFormat: item.responseFormat || null,
        isDeepAnalysis: item.isDeepAnalysis || false,
        thinkMode: activeThinkMode,
        userId: activeUid,
    });

    const isStale = () => !activeRequestIdRef.current || activeRequestIdRef.current !== requestId;

    const isTechnicalQuery = activeMode === CHAT_MODES.DEEP_RESEARCH ||
        Boolean(item.isDeepAnalysis || item.currentMode === 'deep' || (item.userMsgText && /technical|gauge|indicator|speedometer|signal|buy.*sell|sell.*buy/i.test(item.userMsgText)));

    // Place assistant message placeholder for streaming
    const assistantPlaceholderId = `asst_${Date.now()}`;
    setChatMessages((prev) => [
        ...prev.map((msg) => (msg.id === item.msgId ? { ...msg, status: 'delivered' } : msg)),
        {
            id: assistantPlaceholderId,
            role: 'assistant',
            content: '',
            isStreaming: true,
            chat_mode: activeMode,
            pair: activePair,
            timeframe: item.timeframe || '15m',
            deep_research_type: isTechnicalQuery ? 'technical' : undefined,
            user_prompt: item.userMsgText,
            time: new Date().toISOString(),
        },
    ]);

    try {
        let thinkingStartedAt = null;
    const result = await streamChatRequest(payload, {
            onTechnicalUi: (techUi) => {
                if (isStale()) return;
                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? { ...m, technical_ui: techUi }
                            : m
                    )
                );
            },
            onStatus: (status) => {
                if (isStale()) return;
                setLiveStreamingStatus(status);
                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? { ...m, streamingStage: status }
                            : m
                    )
                );
            },
            onThinking: (chunk, fullThinkingBuffer, meta) => {
                if (isStale()) return;
                if (!thinkingStartedAt) thinkingStartedAt = Date.now();
                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? {
                                ...m,
                                isThinking: true,
                                think_mode: true,
                                thinking_summary: fullThinkingBuffer,
                                thinking_level: meta?.thinking_level || m.thinking_level || 'HIGH',
                            }
                            : m
                    )
                );
            },
            onDelta: (deltaText, fullBuffer) => {
                if (isStale()) return;
                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? { ...m, content: fullBuffer, isStreaming: true, isThinking: false }
                            : m
                    )
                );
            },
            onDone: (doneData) => {
                if (isStale()) return;
                const respObj = doneData?.response || {};

                const newId = doneData?.id || respObj?.id || extractChatId(doneData);
                if (newId && (!currentConversationIdRef.current || currentConversationIdRef.current !== newId)) {
                    currentConversationIdRef.current = newId;
                    setCurrentConversationId(newId);
                }

                // HTTP 200 with status = "error": show friendly message + Retry, never deduct credits
                if (doneData?.status === 'error') {
                    const errText = respObj?.text || doneData?.text || doneData?.message || 'Temporary upstream error. Please try again.';
                    if (setHighlightPairSelector) setHighlightPairSelector(false);
                    setChatMessages((prev) => [
                        ...prev.filter((m) => m.id !== assistantPlaceholderId),
                        {
                            id: `err_${Date.now()}`,
                            role: 'error',
                            isError: true,
                            errorType: doneData?.error_code || 'UPSTREAM_TEMPORARY_ERROR',
                            error_code: doneData?.error_code || 'UPSTREAM_TEMPORARY_ERROR',
                            retryable: doneData?.retryable ?? true,
                            title: 'Temporary Service Error',
                            message: errText,
                            rawError: errText,
                            user_prompt: item.userMsgText,
                            retryPayload: item,
                        },
                    ]);
                    return;
                }

                const resolvedQueryType = respObj?.query_type || doneData?.query_type || null;
                const resolvedResponseFormat = respObj?.response_format || doneData?.response_format || null;
                const resolvedPendingClarification = respObj?.pending_clarification || doneData?.pending_clarification || null;
                const resolvedClarification = respObj?.clarification || doneData?.clarification || null;
                const finalContent = respObj.text || doneData.message || '';
                const respTime = doneData?.time || doneData?.created_at || respObj?.time || respObj?.created_at || new Date().toISOString();

                if (setHighlightPairSelector) {
                    setHighlightPairSelector(resolvedQueryType === 'pair_mismatch_clarification');
                }

                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? {
                                ...m,
                                content: finalContent,
                                isStreaming: false,
                                isThinking: false,
                                streamingStage: null,
                                time: respTime,
                                created_at: respTime,
                                model_id: respObj.model_id || m.model_id || null,
                                think_mode: respObj.think_mode !== undefined ? Boolean(respObj.think_mode) : (m.think_mode ?? activeThinkMode),
                                thinking_level: respObj.thinking_level || m.thinking_level || null,
                                thinking_summary: respObj.thinking_summary || m.thinking_summary || null,
                                thinking_duration_s: respObj.thinking_duration_s ?? (thinkingStartedAt ? (Date.now() - thinkingStartedAt) / 1000 : null),
                                query_type: resolvedQueryType,
                                response_format: resolvedResponseFormat,
                                pending_clarification: resolvedPendingClarification,
                                clarification: resolvedClarification,
                                chat_mode: activeMode === CHAT_MODES.NORMAL ? CHAT_MODES.NORMAL : (respObj.chat_mode || activeMode),
                                deep_research_type: activeMode === CHAT_MODES.NORMAL ? null : (respObj.deep_research_type || activeDrType),
                                analysis_period: respObj.analysis_period || null,
                                analysis_periods: respObj.analysis_periods || null,
                                timeframe: respObj.timeframe ?? respObj.anchor_timeframe ?? null,
                                anchor_timeframe: respObj.anchor_timeframe || null,
                                analyzed_timeframes: respObj.analyzed_timeframes || null,
                                user_role_labels: respObj.user_role_labels || null,
                                timeframe_source: respObj.timeframe_source || null,
                                requested_domains: respObj.requested_domains || null,
                                instrument: respObj.instrument,
                                intent_category: respObj.intent_category,
                                follow_up_questions: respObj.follow_up_questions || [],
                                cta_buttons: respObj.cta_buttons || [],
                                dynamic_options: respObj.dynamic_options || [],
                                data_freshness: respObj.data_freshness,
                                data_conflicts: respObj.data_conflicts,
                                missing_fields: respObj.missing_fields,
                                technical_ui: respObj.technical_ui || doneData.technical_ui || null,
                                credits_used: doneData?.credits_used ?? respObj?.credits_used ?? null,
                            }
                            : m
                    )
                );

                if (activeUid) {
                    const isClarificationTurn = CLARIFICATION_QUERY_TYPES.has(resolvedQueryType);
                    const used = doneData?.credits_used ?? respObj?.credits_used;
                    if (!isClarificationTurn && typeof used === 'number' && used > 0) {
                        toast.success(`${used} credits have been deducted from your account.`);
                    }
                    if (!isClarificationTurn) {
                        syncCreditsAfterAction(doneData);
                        const hasInlineCredits = doneData?.available_credits !== undefined && doneData?.available_credits !== null;
                        if (!hasInlineCredits) {
                            if (typeof refreshCreditsFromServer === 'function') {
                                refreshCreditsFromServer(true);
                            } else {
                                fetchCreditsFromServer(true);
                            }
                        }
                    }
                    fetchChatHistory(activeUid).catch(() => {});
                }
            },
            onError: (err) => {
                if (isStale()) return;
                console.error('[executeChatTurn] Stream error:', err);
                const errorDetail = categorizeChatError(err, err?.status || 0);
                setChatMessages((prev) => [
                    ...prev.filter((m) => m.id !== assistantPlaceholderId),
                    {
                        id: `err_${Date.now()}`,
                        role: 'error',
                        isError: true,
                        ...errorDetail,
                        rawError: err?.message || 'Failed to generate response',
                        user_prompt: item.userMsgText,
                        retryPayload: item,
                    },
                ]);
            },
        });

        return result;
    } catch (err) {
        if (isStale()) return;
        const errorDetail = categorizeChatError(err, err?.status || 0);
        setChatMessages((prev) => [
            ...prev.filter((m) => m.id !== assistantPlaceholderId),
            {
                id: `err_${Date.now()}`,
                role: 'error',
                isError: true,
                ...errorDetail,
                rawError: err?.message || 'Failed to generate response',
                user_prompt: item.userMsgText,
                retryPayload: item,
            },
        ]);
    } finally {
        setLiveStreamingStatus(null);
    }
}
