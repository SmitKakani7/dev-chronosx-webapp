import { toast } from '@/components/toast';
import { syncCreditsAfterAction, refreshCreditsFromServer as fetchCreditsFromServer } from '@/lib/credits';
import { extractChatId } from '@/context/toolState/aiAssistantStoreHelpers';
import { categorizeChatError } from '@/components/interactiveError';
import { buildChatRequestPayload } from './chatPayloadBuilder';
import { streamChatRequest } from './chatStreamClient';
import { CHAT_MODES } from '../types/chatContracts';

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
    setSelectedPair,
}) {
    const activeMode = item.chatMode || chatMode || CHAT_MODES.NORMAL;
    const activeDrType = item.deepResearchEngine || deepResearchEngine || DEEP_RESEARCH_ENGINES.TECHNICAL;
    const activeTerm = item.selectedTerm || selectedTerm;
    const activePair = item.selectedPair || item.cleanPair || selectedPair || 'XAU/USD';
    const activeTf = item.timeframe || selectedTimeframe || '15m';

    let imageBase64 = null;
    if (activeMode === CHAT_MODES.NORMAL && item.activeAttachment?.url && item.activeAttachment.url.startsWith('data:image/')) {
        imageBase64 = item.activeAttachment.url;
    }

    let payloadMessage = (item.userMsgText || '').trim();
    payloadMessage = payloadMessage.replace(/\[(Deep Market Analysis|Macro News & Events)\s+for\s+[^\]]+\]/gi, '[$1]');

    const payload = buildChatRequestPayload({
        message: payloadMessage,
        id: activeConvId,
        chatMode: activeMode,
        stream: true,
        pair: activePair,
        timeframe: activeTf,
        deepResearchType: activeDrType,
        analysisPeriod: activeTerm,
        imageBase64,
        responseFormat: item.responseFormat || null,
        isDeepAnalysis: item.isDeepAnalysis || false,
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
            onDelta: (deltaText, fullBuffer) => {
                if (isStale()) return;
                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? { ...m, content: fullBuffer, isStreaming: true }
                            : m
                    )
                );
            },
            onDone: (doneData) => {
                if (isStale()) return;
                const respObj = doneData?.response || {};
                const finalContent = respObj.text || doneData.message || '';
                const respTime = doneData?.time || doneData?.created_at || respObj?.time || respObj?.created_at || new Date().toISOString();

                setChatMessages((prev) =>
                    prev.map((m) =>
                        m.id === assistantPlaceholderId
                            ? {
                                ...m,
                                content: finalContent,
                                isStreaming: false,
                                streamingStage: null,
                                time: respTime,
                                created_at: respTime,
                                chat_mode: activeMode === CHAT_MODES.NORMAL ? CHAT_MODES.NORMAL : (respObj.chat_mode || activeMode),
                                deep_research_type: activeMode === CHAT_MODES.NORMAL ? null : (respObj.deep_research_type || activeDrType),
                                analysis_period: activeMode === CHAT_MODES.NORMAL ? null : (respObj.analysis_period || activeTerm),
                                timeframe: activeMode === CHAT_MODES.NORMAL ? activeTf : (respObj.timeframe || activeTf),
                                instrument: respObj.instrument,
                                intent_category: respObj.intent_category,
                                follow_up_questions: respObj.follow_up_questions || [],
                                cta_buttons: respObj.cta_buttons || [],
                                dynamic_options: respObj.dynamic_options || [],
                                data_freshness: respObj.data_freshness,
                                data_conflicts: respObj.data_conflicts,
                                missing_fields: respObj.missing_fields,
                                technical_ui: respObj.technical_ui || doneData.technical_ui || null,
                            }
                            : m
                    )
                );

                const newId = doneData?.id || respObj?.id || extractChatId(doneData);
                if (newId && (!currentConversationIdRef.current || currentConversationIdRef.current !== newId)) {
                    currentConversationIdRef.current = newId;
                    setCurrentConversationId(newId);
                }

                const detected = respObj?.instrument || respObj?.detected_pair || (Array.isArray(respObj?.symbols) && respObj.symbols[0]);
                if (detected && detected !== 'ALL' && detected !== selectedPair && setSelectedPair) {
                    setSelectedPair(detected);
                }

                if (activeUid) {
                    const used = doneData?.credits_used ?? respObj?.credits_used ?? 10;
                    if (used > 0) toast.success(`${used} credits have been deducted from your account.`);
                    syncCreditsAfterAction(doneData);
                    if (typeof refreshCreditsFromServer === 'function') {
                        refreshCreditsFromServer(true);
                    } else {
                        fetchCreditsFromServer(true);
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
