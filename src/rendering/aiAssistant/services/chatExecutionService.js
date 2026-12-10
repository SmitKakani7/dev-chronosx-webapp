import { toast } from '@/components/toast';
import { syncCreditsAfterAction, refreshCreditsFromServer as fetchCreditsFromServer } from '@/lib/credits';
import { extractChatId } from '@/context/toolState/aiAssistantStoreHelpers';
import { categorizeChatError } from '@/components/interactiveError';
import { appendSingleErrorMessage } from '../utils/chatErrorMessages';
import { buildChatRequestPayload } from './chatPayloadBuilder';
import { streamChatRequest } from './chatStreamClient';
import { submitDeepResearchJob } from './deepResearchJobService';
import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '../types/chatContracts';
import { resolveAttachmentTransportFields } from '../utils/chartAttachmentHelpers';

const CLARIFICATION_QUERY_TYPES = new Set([
    'pair_mismatch_clarification',
    'slot_clarification',
    'slot_clarification_followup',
]);

/**
 * Build the assistant message patch from a completed /api/v1/chat response payload.
 * Used by both SSE onDone, 200 OK sync fallback, and background job completion.
 */
export function buildCompletedAssistantMessagePatch(doneData, existingMsg = {}, context = {}) {
    const legacyChats = doneData?.data?.chats || doneData?.chats;
    const legacyResp = !doneData?.response && Array.isArray(legacyChats) && legacyChats.length > 0
        ? (legacyChats[legacyChats.length - 1]?.response || legacyChats[legacyChats.length - 1])
        : null;
    const respObj = doneData?.response || legacyResp || {};
    const {
        activeMode = existingMsg?.chat_mode || CHAT_MODES.NORMAL,
        activeDrType = existingMsg?.deep_research_type || DEEP_RESEARCH_ENGINES.TECHNICAL,
        activeThinkMode = existingMsg?.think_mode ?? false,
        thinkingStartedAt = null,
        hasAttachment = existingMsg?.hasAttachment ?? false,
    } = context;

    const resolvedQueryType = respObj?.query_type || doneData?.query_type || null;
    const resolvedResponseFormat = respObj?.response_format || doneData?.response_format || null;
    const resolvedPendingClarification = respObj?.pending_clarification || doneData?.pending_clarification || null;
    const resolvedClarification = respObj?.clarification || doneData?.clarification || null;
    const finalContent = respObj?.text || doneData?.message || '';
    const respTime = doneData?.time || doneData?.created_at || respObj?.time || respObj?.created_at || existingMsg?.time || new Date().toISOString();

    return {
        resolvedQueryType,
        patch: {
            ...existingMsg,
            content: finalContent,
            partial_text: null,
            isStreaming: false,
            isThinking: false,
            streamingStage: null,
            time: respTime,
            created_at: respTime,
            model_id: respObj.model_id || existingMsg.model_id || null,
            think_mode: respObj.think_mode !== undefined ? Boolean(respObj.think_mode) : (existingMsg.think_mode ?? activeThinkMode),
            thinking_level: respObj.thinking_level || existingMsg.thinking_level || null,
            thinking_summary: respObj.thinking_summary || existingMsg.thinking_summary || null,
            thinking_duration_s: respObj.thinking_duration_s ?? (thinkingStartedAt ? (Date.now() - thinkingStartedAt) / 1000 : existingMsg.thinking_duration_s ?? null),
            query_type: resolvedQueryType,
            response_format: resolvedResponseFormat,
            pending_clarification: resolvedPendingClarification,
            clarification: resolvedClarification,
            chat_mode: activeMode === CHAT_MODES.NORMAL ? CHAT_MODES.NORMAL : (respObj.chat_mode || activeMode),
            deep_research_type: activeMode === CHAT_MODES.NORMAL ? null : (respObj.deep_research_type || activeDrType),
            hasAttachment: Boolean(hasAttachment),
            analysis_domain: respObj.analysis_domain || doneData?.analysis_domain || null,
            analysis_period: respObj.analysis_period || null,
            analysis_periods: respObj.analysis_periods || null,
            timeframe: hasAttachment
                ? (respObj.timeframe ?? respObj.anchor_timeframe ?? null)
                : (respObj.timeframe ?? respObj.anchor_timeframe ?? existingMsg.timeframe ?? null),
            anchor_timeframe: respObj.anchor_timeframe || null,
            analyzed_timeframes: respObj.analyzed_timeframes || null,
            user_role_labels: respObj.user_role_labels || null,
            timeframe_source: respObj.timeframe_source || null,
            requested_domains: respObj.requested_domains || null,
            instrument: respObj.instrument || existingMsg.instrument,
            intent_category: respObj.intent_category,
            follow_up_questions: Array.isArray(respObj.follow_up_questions) ? respObj.follow_up_questions : [],
            cta_buttons: Array.isArray(respObj.cta_buttons) ? respObj.cta_buttons : [],
            dynamic_options: Array.isArray(respObj.dynamic_options) ? respObj.dynamic_options : [],
            data_freshness: respObj.data_freshness,
            data_conflicts: respObj.data_conflicts,
            missing_fields: respObj.missing_fields,
            technical_ui: respObj.technical_ui || doneData.technical_ui || null,
            analysis_sections: respObj.analysis_sections || doneData.analysis_sections || null,
            raw_text: typeof respObj.text === 'string' ? respObj.text : null,
            live_indicators: respObj.live_indicators || doneData.live_indicators || existingMsg.live_indicators || null,
            patterns_detected: respObj.patterns_detected || doneData.patterns_detected || existingMsg.patterns_detected || null,
            analysis_results: respObj.analysis_results || doneData.analysis_results || existingMsg.analysis_results || null,
            market_assessment: respObj.market_assessment || doneData.market_assessment || existingMsg.market_assessment || null,
            widgets: respObj.widgets || doneData.widgets || existingMsg.widgets || null,
            news: respObj.news || doneData.news || existingMsg.news || null,
            economic_calendar: respObj.economic_calendar || doneData.economic_calendar || existingMsg.economic_calendar || null,
            trade_decision: respObj.trade_decision || doneData.trade_decision || existingMsg.trade_decision || null,
            risk_flags: respObj.risk_flags || doneData.risk_flags || existingMsg.risk_flags || [],
            credits_used: doneData?.credits_used ?? respObj?.credits_used ?? null,
        },
    };
}

/**
 * Sync conversation ID, credits, and chat history after a completed assistant response.
 */
export function finalizeCompletedTurnSideEffects(doneData, resolvedQueryType, {
    activeUid,
    currentConversationIdRef,
    setCurrentConversationId,
    fetchChatHistory,
    refreshCreditsFromServer,
    setHighlightPairSelector,
}) {
    const respObj = doneData?.response || {};
    const newId = doneData?.id || respObj?.id || extractChatId(doneData);
    if (newId && (!currentConversationIdRef?.current || currentConversationIdRef.current !== newId)) {
        if (currentConversationIdRef) currentConversationIdRef.current = newId;
        if (setCurrentConversationId) setCurrentConversationId(newId);
    }

    if (setHighlightPairSelector) {
        setHighlightPairSelector(resolvedQueryType === 'pair_mismatch_clarification');
    }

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
        if (fetchChatHistory) {
            fetchChatHistory(activeUid).catch(() => {});
        }
    }
}

/**
 * Execute chat turn via background job polling (for deep_research) or SSE stream (for normal_chat).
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
    startDeepResearchJob,
}) {
    const activeMode = item.chatMode || chatMode || CHAT_MODES.NORMAL;
    const activeDrType = item.deepResearchEngine || deepResearchEngine || DEEP_RESEARCH_ENGINES.TECHNICAL;
    const activeTerm = item.selectedTerm || selectedTerm || null;
    const activePair = item.selectedPair || item.cleanPair || selectedPair || 'ALL';
    const timeframeTouched = Boolean(item.timeframe || hasUserPickedTimeframe);
    const activeTf = item.timeframe || (hasUserPickedTimeframe ? selectedTimeframe : null);
    const activeThinkMode = activeMode === CHAT_MODES.DEEP_RESEARCH ? true : Boolean(item.thinkMode ?? thinkMode);
    // Background Deep Research runs as a job (POST 202 -> job stream). Normal Chat / Think Mode keep direct SSE.
    const isDeepResearchBackground = activeMode === CHAT_MODES.DEEP_RESEARCH && typeof startDeepResearchJob === 'function';

    const attachmentTransport = resolveAttachmentTransportFields(item.activeAttachment);
    if (attachmentTransport.hasAttachment && !attachmentTransport.ready) {
        const err = new Error(attachmentTransport.error || 'Chart image is not ready to send.');
        const errorDetail = categorizeChatError(err, 422);
        setChatMessages((prev) => [
            ...prev,
            {
                id: `err_${Date.now()}`,
                role: 'error',
                isError: true,
                ...errorDetail,
                rawError: err.message,
                user_prompt: item.userMsgText,
                retryPayload: item,
            },
        ]);
        return;
    }

    const { imageBase64, imageUrl, hasAttachment } = attachmentTransport;

    let payloadMessage = (item.userMsgText || '').trim();
    payloadMessage = payloadMessage
        .replace(/^\[Deep Market Analysis[^\]]*\]\s*/i, '')
        .replace(/\[(Macro News & Events)\s+for\s+[^\]]+\]/gi, '[$1]');

    const payload = buildChatRequestPayload({
        message: payloadMessage,
        id: activeConvId,
        chatMode: activeMode,
        stream: !isDeepResearchBackground,
        background: isDeepResearchBackground,
        pair: activePair,
        timeframe: hasAttachment ? null : activeTf,
        timeframeTouched: hasAttachment ? false : timeframeTouched,
        deepResearchType: activeDrType,
        deepResearchTypeOverride: item.deepResearchTypeOverride || null,
        analysisPeriod: hasAttachment ? null : activeTerm,
        analysisPeriods: hasAttachment ? null : (item.analysisPeriods || null),
        imageBase64,
        imageUrl,
        hasImageAttachment: hasAttachment,
        responseFormat: hasAttachment ? null : (item.responseFormat || null),
        isDeepAnalysis: hasAttachment ? false : (item.isDeepAnalysis || false),
        thinkMode: activeThinkMode,
        userId: activeUid,
    });

    const isStale = () => !activeRequestIdRef.current || activeRequestIdRef.current !== requestId;

    const isTechnicalQuery = activeMode === CHAT_MODES.DEEP_RESEARCH ||
        Boolean(item.isDeepAnalysis || item.currentMode === 'deep' || (item.userMsgText && /technical|gauge|indicator|speedometer|signal|buy.*sell|sell.*buy/i.test(item.userMsgText)));

    const assistantPlaceholderId = `asst_${Date.now()}`;
    setChatMessages((prev) => [
        ...prev.map((msg) => (msg.id === item.msgId ? { ...msg, status: 'delivered' } : msg)),
        {
            id: assistantPlaceholderId,
            role: 'assistant',
            content: '',
            isStreaming: true,
            hasAttachment,
            chat_mode: activeMode,
            pair: activePair,
            timeframe: hasAttachment ? null : (item.timeframe || null),
            deep_research_type: isTechnicalQuery ? 'technical' : undefined,
            user_prompt: item.userMsgText,
            time: new Date().toISOString(),
            ...(isDeepResearchBackground
                ? { researchActivity: { jobId: null, status: 'submitting', progress: null, hidden: false, userExpandedChoice: null, error: null } }
                : {}),
        },
    ]);

    const applyDoneData = (doneData, thinkingStartedAt = null) => {
        const respObj = doneData?.response || {};
        if (doneData?.status === 'error') {
            const errText = respObj?.text || doneData?.text || doneData?.message || 'Temporary upstream error. Please try again.';
            if (setHighlightPairSelector) setHighlightPairSelector(false);
            setChatMessages((prev) => appendSingleErrorMessage(prev,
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
                assistantPlaceholderId
            ));
            return;
        }

        const { resolvedQueryType, patch } = buildCompletedAssistantMessagePatch(
            doneData,
            {},
            { activeMode, activeDrType, activeThinkMode, thinkingStartedAt, hasAttachment }
        );

        setChatMessages((prev) =>
            prev.map((m) => (m.id === assistantPlaceholderId ? { ...m, ...patch, researchActivity: undefined } : m))
        );

        finalizeCompletedTurnSideEffects(doneData, resolvedQueryType, {
            activeUid,
            currentConversationIdRef,
            setCurrentConversationId,
            fetchChatHistory,
            refreshCreditsFromServer,
            setHighlightPairSelector,
        });
    };

    const pushErrorBubble = (err) => {
        const errorDetail = categorizeChatError(err, err?.status || 0);
        if (err?.isSubmissionTimeout) {
            errorDetail.title = 'Submission Could Not Be Confirmed';
            errorDetail.message = err.message;
        } else if (err?.status === 503) {
            errorDetail.title = 'Background Research Unavailable';
            errorDetail.message = err.message || 'Background research is temporarily unavailable. Please try again.';
        }
        setChatMessages((prev) => appendSingleErrorMessage(prev,
            {
                id: `err_${Date.now()}`,
                role: 'error',
                isError: true,
                ...errorDetail,
                rawError: err?.message || 'Failed to generate response',
                user_prompt: item.userMsgText,
                retryPayload: item,
            },
            assistantPlaceholderId
        ));
    };

    try {
        if (isDeepResearchBackground) {
            return await submitBackgroundDeepResearch({
                payload, item, isStale, assistantPlaceholderId, setChatMessages, applyDoneData, startDeepResearchJob,
                jobContext: {
                    conversationId: activeConvId || null,
                    userId: activeUid || null,
                    pair: activePair,
                    timeframe: activeTf,
                    chatMode: activeMode,
                    deepResearchEngine: activeDrType,
                    activeThinkMode,
                    hasAttachment,
                },
            });
        }

        // Direct SSE streaming / JSON path (Normal Chat, Think Mode)
        let thinkingStartedAt = null;
        const result = await streamChatRequest(payload, {
            onTechnicalUi: (techUi) => {
                if (isStale()) return;
                setChatMessages((prev) =>
                    prev.map((m) => (m.id === assistantPlaceholderId ? { ...m, technical_ui: techUi } : m))
                );
            },
            onStatus: (status) => {
                if (isStale()) return;
                setLiveStreamingStatus(status);
                setChatMessages((prev) =>
                    prev.map((m) => (m.id === assistantPlaceholderId ? { ...m, streamingStage: status } : m))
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
                applyDoneData(doneData, thinkingStartedAt);
            },
            onError: (err) => {
                if (isStale()) return;
                console.error('[executeChatTurn] Stream error:', err);
                pushErrorBubble(err);
            },
        });

        return result;
    } catch (err) {
        if (isStale()) return;
        pushErrorBubble(err);
    } finally {
        setLiveStreamingStatus(null);
    }
}

/**
 * Submit one background Deep Research job (never retried automatically) and hand it to the job tracker.
 * HTTP 202 -> attach job_id + URLs to the pending assistant row and open the job stream.
 * HTTP 200 -> regular final reply (e.g. clarification): use the normal completion handler.
 * Non-2xx throws and is shown by the caller's error handler.
 */
async function submitBackgroundDeepResearch({
    payload, item, isStale, assistantPlaceholderId, setChatMessages, applyDoneData, startDeepResearchJob, jobContext,
}) {
    const submission = await submitDeepResearchJob(payload);
    if (isStale()) return submission;

    if (submission.statusCode !== 202) {
        applyDoneData(submission.data);
        return submission.data;
    }

    const { jobId, statusUrl, streamUrl, data, retryAfterMs } = submission;
    setChatMessages((prev) => prev.map((m) => (
        m.id === assistantPlaceholderId
            ? {
                ...m,
                job_id: jobId,
                status_url: statusUrl,
                stream_url: streamUrl || null,
                researchActivity: {
                    ...(m.researchActivity || {}),
                    jobId,
                    status: 'running',
                    progress: data?.progress ?? null,
                    error: null,
                },
            }
            : m
    )));

    startDeepResearchJob({
        ...jobContext,
        jobId,
        statusUrl,
        streamUrl: streamUrl || null,
        retryAfterMs: retryAfterMs || null,
        userMsgId: item.msgId,
        assistantMsgId: assistantPlaceholderId,
        userMsgText: item.userMsgText,
        retryPayload: item,
        createdAt: new Date().toISOString(),
    });
    return submission;
}
