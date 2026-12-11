'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { getBidiProps, bidiMarkdownComponents } from '@/lib/bidi';
import { parseChatMessage, stripEmojis, formatHistoryTimestamp } from '@/utils/chatParser';
import WelcomeActionView from './WelcomeActionView';
import ClarificationOptionButtons from './ClarificationOptionButtons';
import ClarificationChipsView, { resolveCtaButtons } from './ClarificationChipsView';
import DynamicActionsView from './DynamicActionsView';
import ThinkingDrawer from './ThinkingDrawer';
import TradeSignalSetupCard from '@/rendering/tradeSnap/components/TradeSignalSetupCard';
import RenderMarkdownWithWidgets from './MarkdownWidgetRenderer';
import VisionAnalysisAccordions from './VisionAnalysisAccordions';
import {
    ExecutiveSummaryCard,
    InstrumentOverviewStrip,
    LiveIndicatorsConfluenceCard,
    PatternsAndLevelsStrip,
    RiskFlagsAlertCard,
    ForexWidgetsDisplay,
    MacroNewsFeedCard,
    EconomicCalendarCard,
    LlmUsageBadge
} from './BackendResponseWidgets';
import { WarningIcon, ChatIcon, AnalyticsIcon, DownloadIcon } from '@/icons/visionIcons';
import { formatTechnicalProse, isTechnicalJsonPayload } from '@/utils/formatTechnicalProse';
import { exportAssistantMessageToPdf } from '../utils/exportAssistantPdf';
import { InteractiveErrorBubble, InteractiveErrorModal, categorizeChatError } from '@/components/interactiveError';
import { getLastErrorIndex, isChatErrorMessage } from '../utils/chatErrorMessages';
import { useLanguage } from '@/context/LanguageContext';
import { translateResponseText } from '@/lib/translateService';
import { ensureWidgetsRetained } from '@/utils/translateHelpers';
import Loader from '@/components/loader';
import { isMarketOverviewOrNoPair } from '@/context/toolState/aiAssistantStoreHelpers';
import ResponseMetadataBadges from './ResponseMetadataBadges';
import TechnicalAnalysisPanel from './TechnicalAnalysisPanel';
import ResearchActivityPanel from './ResearchActivityPanel';
import { AssistantAnswerMarkdown } from './CollapsibleAnalysisSection';
import { normalizeResearchProgress } from '../utils/researchActivityHelpers';
import styles from '../aiAssistant.module.scss';

const ChatMessageList = React.memo(function ChatMessageList({
    chatMessages,
    chatInput = '',
    isLoadingChat,
    pendingRequest,
    queuedCount = 0,
    selectedPair,
    selectedTimeframe = '15m',
    chatEndRef,
    handleDeepAnalysisClick,
    handleGenerateFromImageClick,
    handleUploadDeviceClick,
    handleMacroNewsClick,
    handleSelectStarterQuestion,
    activeAnalysisModes = [],
    setPreviewAttachment,
    handleDownloadFullReport,
    handleOptionClick,
    handleFollowUpClick,
    handleSwitchPairAndResume,
    handleRetryMessage,
    onToggleResearchActivity,
    onHideResearchActivity,
    showChart = true,
    inputBar = null
}) {
    const [selectedModalError, setSelectedModalError] = React.useState(null);
    const [messageTranslations, setMessageTranslations] = React.useState({});
    const { language: appLanguage, t } = useLanguage();
    const pendingAutoTranslationsRef = React.useRef(new Set());

    const handleMessageTranslated = React.useCallback((key, text, lang, isTranslated, userReverted = false) => {
        setMessageTranslations((prev) => ({
            ...prev,
            [key]: { text, lang, isTranslated, userReverted, targetLang: lang, isTranslating: false }
        }));
    }, []);

    // Auto-translate assistant messages to active site language (e.g. Russian, Arabic, Spanish)
    React.useEffect(() => {
        if (!appLanguage || appLanguage === 'en') return;

        chatMessages.forEach((msg, idx) => {
            if (msg.role === 'user' || msg.role === 'error' || msg.isError) return;
            if (msg.isNewlyGenerated || msg.isStreaming) return;

            const key = msg.id || `msg_${idx}`;
            const existing = messageTranslations[key];

            // If user explicitly chose to revert/view English for this language, respect their choice
            if (existing?.userReverted && existing?.targetLang === appLanguage) {
                return;
            }

            // Already translated to this language
            if (existing?.isTranslated && existing?.lang === appLanguage) {
                return;
            }

            if (pendingAutoTranslationsRef.current.has(key)) {
                return;
            }

            const parsed = parseChatMessage(msg.content, msg.fullReport);
            const contentText = msg.display_text || msg.technical_prose || parsed.fallbackText || (typeof msg.content === 'string' ? msg.content : '');
            const textToTranslate = msg.fullReport || contentText;

            if (!textToTranslate || typeof textToTranslate !== 'string' || !textToTranslate.trim()) return;

            pendingAutoTranslationsRef.current.add(key);
            setMessageTranslations((prev) => ({
                ...prev,
                [key]: { ...(prev[key] || {}), isTranslating: true, targetLang: appLanguage }
            }));

            translateResponseText(textToTranslate, appLanguage)
                .then((translated) => {
                    handleMessageTranslated(key, translated, appLanguage, true, false);
                })
                .catch((err) => {
                    console.warn(`[AutoTranslate] Error for message ${key}:`, err);
                    setMessageTranslations((prev) => ({
                        ...prev,
                        [key]: { ...(prev[key] || {}), isTranslating: false }
                    }));
                })
                .finally(() => {
                    pendingAutoTranslationsRef.current.delete(key);
                });
        });
    }, [chatMessages, appLanguage, messageTranslations, handleMessageTranslated]);

    return (
        <div 
            className={`${styles.chatBody} ${chatMessages.length === 0 && !isLoadingChat ? styles.chatBodyWelcome : ''}`}
            data-lenis-prevent="true"
        >
            {chatMessages.length === 0 && !isLoadingChat ? (
                <WelcomeActionView
                    t={t}
                    handleDeepAnalysisClick={handleDeepAnalysisClick}
                    handleGenerateFromImageClick={handleGenerateFromImageClick}
                    handleUploadDeviceClick={handleUploadDeviceClick}
                    handleMacroNewsClick={handleMacroNewsClick}
                    showChart={showChart}
                    inputBar={inputBar}
                    selectedPair={selectedPair}
                    chatInput={chatInput}
                    onSelectStarterQuestion={handleSelectStarterQuestion}
                    activeAnalysisModes={activeAnalysisModes}
                />
            ) : (
                chatMessages.map((msg, index, all) => {
                    // Show only ONE error card: hide every error bubble except the latest one
                    if (isChatErrorMessage(msg) && index !== getLastErrorIndex(all)) return null;
                    const isLatestMessage = index === chatMessages.length - 1;
                    const isDeepAnalysis = msg.response_format === "deep_analysis" || msg.response_format === "deep_decision";
                    const isQueued = msg.role === 'user' && msg.status === 'queued';
                    const hasPair = msg.role === 'user' &&
                        msg.pair &&
                        typeof msg.pair === 'string' &&
                        msg.pair.trim() !== '' &&
                        !isMarketOverviewOrNoPair(msg.pair);
                    const hasTags = msg.role === 'user' && Array.isArray(msg.tags) && msg.tags.length > 0;

                    return (
                        <div
                            key={msg.id || index}
                            className={`${styles.messageRow} ${msg.role === 'user' ? styles.userRow : ''} ${msg.fullReport ? styles.reportRow : ''} ${isQueued ? styles.userRowQueued : ''}`}
                        >
                            {msg.role === 'user' && (hasPair || hasTags || isQueued || msg.time || msg.created_at) && (
                                <div className={styles.userHeaderBadges}>
                                    {hasPair && (
                                        <span className={styles.pairBadge}>
                                            <ChatIcon size={12} /> {msg.pair.toUpperCase()}
                                        </span>
                                    )}
                                    {hasTags && msg.tags.map((tag, tIdx) => (
                                        <span key={tIdx} className={styles.tagBadge}>
                                            {tag}
                                        </span>
                                    ))}
                                    {isQueued && (
                                        <span className={styles.queuedBadge}>
                                            <span className={styles.queuedPulseDot} />
                                            {t('aiAssistant.queued', 'Queued')}
                                        </span>
                                    )}
                                    {(msg.time || msg.created_at) && (
                                        <span style={{ fontSize: '11px', color: '#94a3b8', opacity: 0.85, padding: '0 4px' }}>
                                            {formatHistoryTimestamp(msg.time || msg.created_at, { timeOnly: true })}
                                        </span>
                                    )}
                                </div>
                            )}
                            <div {...getBidiProps(msg.content, `${msg.role === 'user' ? styles.userMessage : styles.assistantMessage} ${isQueued ? styles.userMessageQueued : ''}`)}>
                                {msg.role === 'user' ? (
                                    <>
                                        {(msg.attachment?.url || msg.image_url) && (
                                            <div
                                                className={styles.userMsgAttachment}
                                                onClick={() => setPreviewAttachment(msg.attachment || { url: msg.image_url, name: t('aiAssistant.chatMessageList.chartImage', 'Chart Image') })}
                                                title={t('aiAssistant.chatMessageList.clickToPreview', 'Click to preview image')}
                                            >
                                                <img src={msg.attachment?.url || msg.image_url} alt={t('aiAssistant.chatMessageList.attachedChart', 'Attached Chart')} />
                                            </div>
                                        )}
                                        {(() => {
                                            const raw = msg.content || '';
                                            if (typeof raw !== 'string') return raw;
                                            const tagMatch = raw.match(/^\[(?:Deep Market Analysis|Macro News & Events)[^\]]*\]\s*(.+)$/i);
                                            if (tagMatch) {
                                                return tagMatch[1].trim();
                                            }
                                            return raw.replace(/^\[((?:Deep Market Analysis|Macro News & Events)[^\]]*)\]$/i, '$1');
                                        })()}
                                    </>
                                ) : (() => {
                                    const userMsg = index > 0 ? chatMessages[index - 1] : null;
                                    const userPrompt = userMsg?.role === 'user' ? (userMsg.content || userMsg.text) : '';
                                    const enrichedMsg = { ...msg, user_prompt: msg.user_prompt || userPrompt };

                                    const isError =
                                        (msg.role === 'error' || msg.isError === true) ||
                                        (msg.role !== 'assistant' && (
                                            Boolean(msg.errorType) ||
                                            (typeof msg.content === 'string' && /^(failed to fetch|network error|load failed|error:)/i.test(msg.content.trim()))
                                        ));

                                    if (isError) {
                                        const errorData = msg.errorType ? msg : {
                                            ...msg,
                                            ...categorizeChatError(msg.content || msg.rawError || 'Failed to fetch', msg.status || 0),
                                            retryPayload: msg.retryPayload || {
                                                userMsgText: userPrompt || msg.user_prompt || ''
                                            }
                                        };

                                        return (
                                            <InteractiveErrorBubble
                                                error={errorData}
                                                onRetry={handleRetryMessage}
                                                isRetrying={pendingRequest}
                                                onOpenModal={(err) => setSelectedModalError(err)}
                                            />
                                        );
                                    }

                                    const parsed = parseChatMessage(msg.content, msg.fullReport);
                                    const sections = msg.chart_sections || (parsed.jsonData ? (parsed.jsonData.chart_sections || parsed.jsonData) : null);
                                    const disclaimerHeader = msg.disclaimer_header || parsed.disclaimerHeader;
                                    const disclaimerFooter = msg.disclaimer_footer || parsed.disclaimerFooter;
                                    const tapPrompt = msg.tap_prompt || parsed.tapPrompt;
                                    let contentText = parsed.fallbackText || (typeof msg.content === 'string' && !msg.content.trim().startsWith('{') ? msg.content : '');

                                    // If contentText is still raw JSON (e.g. from historical sessions in DB), format it cleanly
                                    if ((!contentText || contentText.trim().startsWith('{')) && (msg.content || parsed.jsonData)) {
                                        try {
                                            const rawObj = parsed.jsonData || (typeof msg.content === 'string' && msg.content.trim().startsWith('{') ? JSON.parse(msg.content) : msg.content);
                                            if (rawObj && typeof rawObj === 'object' && isTechnicalJsonPayload(rawObj)) {
                                                contentText = formatTechnicalProse(rawObj, msg.detected_pair || selectedPair);
                                            }
                                        } catch (_) {}
                                    }

                                    const isVisionAnalysis = Boolean(
                                        sections && typeof sections === 'object' && (
                                            sections.overall_trend ||
                                            sections.market_structure ||
                                            sections.support_and_resistance ||
                                            sections.supply_and_demand_zones ||
                                            sections.trader_actionable_zones ||
                                            sections.volatility_and_price_behavior ||
                                            sections.session_behavior ||
                                            sections.market_mood ||
                                            sections.candlestick_behavior ||
                                            sections.chart_patterns ||
                                            sections.chart_sections ||
                                            (sections.is_valid_chart !== undefined && sections.overall_summary)
                                        )
                                    );

                                    const baseDisplayContent = contentText || (typeof msg.content === 'string' && msg.content.trim().startsWith('{') ? formatTechnicalProse(msg.content, msg.detected_pair || selectedPair) : (msg.content || msg.fullReport || ''));
                                    const currentMsgKey = msg.id || `msg_${index}`;
                                    const currentTranslation = messageTranslations[currentMsgKey];
                                    const isTranslating = Boolean(
                                        currentTranslation?.isTranslating ||
                                        (appLanguage && appLanguage !== 'en' && !currentTranslation?.isTranslated && pendingAutoTranslationsRef.current.has(currentMsgKey))
                                    );

                                    const displayContent = currentTranslation?.isTranslated && currentTranslation.text
                                        ? ensureWidgetsRetained(baseDisplayContent, currentTranslation.text)
                                        : (baseDisplayContent || msg.fullReport || '');

                                    const deepAnalysisReport = currentTranslation?.isTranslated && currentTranslation.text
                                        ? ensureWidgetsRetained(msg.fullReport, currentTranslation.text)
                                        : msg.fullReport;

                                    const displayVisionText = currentTranslation?.isTranslated && currentTranslation.text
                                        ? currentTranslation.text
                                        : (contentText || sections?.overall_summary);

                                    const isCurrentRTL = currentTranslation?.isTranslated && (currentTranslation.lang === 'ar' || currentTranslation.lang === 'ary');

                                    // Determine if message is conversational / clarification / greeting
                                    const isConversational = Boolean(
                                        msg.response_format === 'interactive_clarification' ||
                                        msg.response_format === 'greeting' ||
                                        msg.response_format === 'conversational' ||
                                        msg.response_format === 'clarification' ||
                                        msg.query_type === 'greeting' ||
                                        msg.query_type === 'conversational' ||
                                        msg.query_type === 'clarification' ||
                                        msg.query_type === 'interactive_clarification' ||
                                        msg.query_type === 'trade_decision_clarification'
                                    );

                                    // Deep Analysis is the ONLY mode that features the Executive Summary Card and PDF Report download
                                    const isDeepAnalysisMode = Boolean(
                                        msg.response_format === 'deep_analysis' ||
                                        msg.response_format === 'deep_decision' ||
                                        msg.query_type === 'deep_analysis' ||
                                        msg.query_type === 'deep_decision'
                                    );

                                    // Executive Summary card is STRICTLY for deep analysis reports only (never for news, technical, calendar, greetings)
                                    const hasShortResponse = Boolean(
                                        isDeepAnalysisMode &&
                                        msg.short_response &&
                                        typeof msg.short_response === 'string' &&
                                        msg.short_response.trim()
                                    );

                                    // Clean duplicate short_response prefix from displayContent if present
                                    let cleanedDisplayContent = displayContent || '';
                                    if (hasShortResponse && cleanedDisplayContent) {
                                        const trimmedShort = msg.short_response.trim();
                                        if (cleanedDisplayContent.trim().startsWith(trimmedShort)) {
                                            cleanedDisplayContent = cleanedDisplayContent.trim().slice(trimmedShort.length).trim();
                                        }
                                    }

                                    // Avoid duplicate display if content is identical or empty after cleaning
                                    const isContentDuplicateOfShort = Boolean(
                                        hasShortResponse &&
                                        (!cleanedDisplayContent || cleanedDisplayContent.trim() === msg.short_response.trim())
                                    );

                                    const rawCandidateContent = (cleanedDisplayContent && cleanedDisplayContent.trim().length > 0)
                                        ? cleanedDisplayContent
                                        : (displayContent && displayContent.trim() !== (msg.short_response || '').trim() ? displayContent : (msg.fullReport || displayContent || ''));

                                    const rawRenderable = (msg.query_type === 'trade_decision_clarification' || msg.response_format === 'interactive_clarification')
                                        ? rawCandidateContent.replace(/^(Welcome[!,\.]?\s*(?:to\s+(?:Chronos[xX]|Lunar\s*Wolf)[!,\.]?\s*)?(?:I\s+am\s+here\s+to\s+help\s+you\s+navigate\s+your\s+[A-Za-z0-9\/]+\s+trade\s+today[!\.]?\s*)?)/i, '').trim()
                                        : rawCandidateContent;

                                    const finalRenderableContent = (tapPrompt && rawRenderable)
                                        ? rawRenderable.replace(tapPrompt, '').trim()
                                        : rawRenderable;

                                    // Content should ALWAYS render when text is available
                                    const shouldRenderContent = Boolean(
                                        finalRenderableContent && finalRenderableContent.trim().length > 0
                                    );

                                    // PDF Report download is removed from chat as requested
                                    const hasPdfReport = false;
                                    const hasMarkdownPlatformNotice = Boolean(
                                        finalRenderableContent &&
                                        /^>\s*\*{0,2}(?:Risk Notice|Disclaimer|Platform Notice)/im.test(finalRenderableContent)
                                    );
                                    const showDisclaimerHeader = Boolean(disclaimerHeader && !hasMarkdownPlatformNotice);
                                    const showDisclaimerFooter = Boolean(disclaimerFooter && !hasMarkdownPlatformNotice);

                                    return (
                                        <div dir={isCurrentRTL ? 'rtl' : undefined} style={isCurrentRTL ? { textAlign: 'right' } : undefined}>
                                            {/* Metadata & Thinking Progress Badges */}
                                            <ResponseMetadataBadges
                                                chatMode={msg.chat_mode}
                                                deepResearchType={msg.deep_research_type}
                                                queryType={msg.query_type}
                                                timeframe={msg.timeframe}
                                                anchorTimeframe={msg.anchor_timeframe}
                                                analyzedTimeframes={msg.analyzed_timeframes}
                                                userRoleLabels={msg.user_role_labels}
                                                analysisPeriod={msg.analysis_period}
                                                analysisPeriods={msg.analysis_periods}
                                                timeframeSource={msg.timeframe_source}
                                                requestedDomains={msg.requested_domains}
                                                instrument={msg.instrument || msg.detected_pair || msg.pair}
                                                intentCategory={msg.intent_category}
                                                dataFreshness={msg.data_freshness}
                                                dataConflicts={msg.data_conflicts}
                                                streamingStage={
                                                    msg.researchActivity
                                                        ? (msg.researchActivity.hidden && msg.isStreaming
                                                            ? { detail: normalizeResearchProgress(msg.researchActivity.progress).activityLabel }
                                                            : null)
                                                        : msg.streamingStage
                                                }
                                                isStreaming={
                                                    msg.researchActivity
                                                        ? Boolean(msg.researchActivity.hidden && msg.isStreaming)
                                                        : Boolean(msg.isStreaming)
                                                }
                                                t={t}
                                            />

                                            {/* Deep Research Activity Panel (in-place updates while running, collapsible above final report) */}
                                            {msg.researchActivity && !msg.researchActivity.hidden && (
                                                <ResearchActivityPanel
                                                    researchActivity={msg.researchActivity}
                                                    onToggleExpand={(nextExpanded) =>
                                                        onToggleResearchActivity && onToggleResearchActivity(msg.job_id || msg.researchActivity?.jobId, msg.id, nextExpanded)
                                                    }
                                                    onHideActivity={() =>
                                                        onHideResearchActivity && onHideResearchActivity(msg.job_id || msg.researchActivity?.jobId, msg.id)
                                                    }
                                                    onRetry={handleRetryMessage}
                                                    isRetrying={pendingRequest}
                                                />
                                            )}

                                            {/* Live cumulative partial_text preview while background job is running */}
                                            {msg.researchActivity && msg.isStreaming && typeof msg.partial_text === 'string' && msg.partial_text.trim().length > 0 && (
                                                <div className={styles.chatMarkdown}>
                                                    <RenderMarkdownWithWidgets
                                                        content={msg.partial_text}
                                                        visualData={msg.visualData}
                                                        defaultSymbol={msg.detected_pair || selectedPair}
                                                        isStreaming={true}
                                                    />
                                                </div>
                                            )}

                                            {/* Collapsible Thinking / Thought Duration Drawer (omitted for background research turns) */}
                                            {!msg.researchActivity && <ThinkingDrawer msg={msg} />}

                                            {/* 1. Disclaimer Banner & Tap Prompt Box if present on message (skip duplicate if Markdown already has notice) */}
                                            {(showDisclaimerHeader || tapPrompt) && (
                                                <div className={styles.visionWarningCard} style={{ marginBottom: 12 }}>
                                                    <span className={styles.visionWarningIcon}>
                                                        <WarningIcon size={16} />
                                                    </span>
                                                    <div className={styles.chatMarkdown} style={{ width: '100%' }}>
                                                        {showDisclaimerHeader && (
                                                            <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                                                                {(() => {
                                                                    let cleanH = stripEmojis(disclaimerHeader || '').replace(/^[>\s]+/, '').trim();
                                                                    cleanH = cleanH.replace(/^[^a-zA-Z0-9*#>]+\s*/, '');
                                                                    cleanH = cleanH.replace(/^\*(?!\*)/, '').replace(/(?<!\*)\*$/, '').trim();
                                                                    cleanH = cleanH.replace(/^(Risk Notice|Disclaimer):?\s*/i, '**$1:** ');
                                                                    return cleanH;
                                                                })()}
                                                            </ReactMarkdown>
                                                        )}
                                                        {tapPrompt && (
                                                            <div
                                                                className={styles.tapPromptCallout}
                                                                style={showDisclaimerHeader ? { marginTop: 8, paddingTop: 8 } : undefined}
                                                            >
                                                                <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                                                                    {tapPrompt}
                                                                </ReactMarkdown>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                            {/* 2. Analysis Quick Stats Header Strip (from analysis_results & market_assessment) */}
                                            <InstrumentOverviewStrip
                                                analysisResults={msg.analysis_results}
                                                marketAssessment={msg.market_assessment}
                                                detectedPair={msg.detected_pair || selectedPair}
                                                detectedTimeframe={msg.detected_timeframe}
                                                t={t}
                                            />

                                            {/* 3. Executive Summary / Short Response Card (renders msg.short_response) */}
                                            {hasShortResponse && (
                                                <ExecutiveSummaryCard
                                                    shortResponse={msg.short_response}
                                                    t={t}
                                                />
                                            )}

                                            {/* 4. Main Body: Vision Accordions, Deep Analysis Center, or Standard Markdown */}
                                            {sections && isVisionAnalysis ? (
                                                <>
                                                    {isTranslating ? (
                                                        <div className={styles.responseTranslationLoading}>
                                                            <div className={styles.translatingRow}>
                                                                <Loader size="sm" />
                                                                <span>{t('aiAssistant.translatingResponse', 'Translating response...')}</span>
                                                            </div>
                                                            <div className={styles.messageSkeleton}>
                                                                <div className={styles.skeletonLine} style={{ width: '85%' }} />
                                                                <div className={styles.skeletonLine} style={{ width: '95%' }} />
                                                                <div className={styles.skeletonLine} style={{ width: '60%' }} />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <VisionAnalysisAccordions
                                                            data={sections}
                                                            chartSections={sections}
                                                            textSummary={displayVisionText}
                                                            imageWarning={msg.image_warning}
                                                            disclaimerHeader={null}
                                                            disclaimerFooter={null}
                                                        />
                                                    )}
                                                </>
                                            ) : (msg.response_format === "deep_analysis" || isDeepAnalysis) && msg.fullReport ? (
                                                <div className={styles.deepAnalysisCardWrapper}>
                                                    {/* Optional text only if ExecutiveSummaryCard is not active and content is distinct */}
                                                    {(!hasShortResponse && (displayContent && displayContent.trim() !== (msg.fullReport || '').trim())) && (
                                                        <div className={styles.chatMarkdown} style={{ marginBottom: 4 }}>
                                                            <RenderMarkdownWithWidgets
                                                                content={displayContent}
                                                                visualData={msg.visualData}
                                                                defaultSymbol={msg.detected_pair || selectedPair}
                                                                isStreaming={false}
                                                            />
                                                        </div>
                                                    )}

                                                    {/* ANALYSIS CENTER */}
                                                    <div className={styles.analysisCenterCard}>
                                                        <div className={styles.analysisCenterHeader}>
                                                            <span className={styles.analysisCenterIcon}>
                                                                <AnalyticsIcon size={18} />
                                                            </span>
                                                            <span className={styles.analysisCenterTitle}>{t('aiAssistant.chatMessageList.analysisCenter', 'Analysis Center')}</span>
                                                        </div>

                                                        {isTranslating ? (
                                                            <div className={styles.responseTranslationLoading}>
                                                                <div className={styles.translatingRow}>
                                                                    <Loader size="sm" />
                                                                    <span>{t('aiAssistant.translatingResponse', 'Translating response...')}</span>
                                                                </div>
                                                                <div className={styles.messageSkeleton}>
                                                                    <div className={styles.skeletonLine} style={{ width: '85%' }} />
                                                                    <div className={styles.skeletonLine} style={{ width: '95%' }} />
                                                                    <div className={styles.skeletonLine} style={{ width: '60%' }} />
                                                                </div>
                                                            </div>
                                                        ) : (
                                                            <RenderMarkdownWithWidgets
                                                                content={deepAnalysisReport}
                                                                visualData={msg.visualData}
                                                                defaultSymbol={msg.detected_pair || selectedPair}
                                                                isStreaming={Boolean(msg.isNewlyGenerated)}
                                                                onComplete={() => { msg.isNewlyGenerated = false; }}
                                                            />
                                                        )}
                                                    </div>
                                                </div>
                                            ) : shouldRenderContent ? (
                                                <>
                                                    {isTranslating ? (
                                                        <div className={styles.responseTranslationLoading}>
                                                            <div className={styles.translatingRow}>
                                                                <Loader size="sm" />
                                                                <span>{t('aiAssistant.translatingResponse', 'Translating response...')}</span>
                                                            </div>
                                                            <div className={styles.messageSkeleton}>
                                                                <div className={styles.skeletonLine} style={{ width: '85%' }} />
                                                                <div className={styles.skeletonLine} style={{ width: '95%' }} />
                                                                <div className={styles.skeletonLine} style={{ width: '60%' }} />
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {hasShortResponse && (
                                                                <div className={styles.detailedAnalysisSectionHeader}>
                                                                    <div className={styles.detailedSectionPill}>
                                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                                                            <polyline points="14 2 14 8 20 8"></polyline>
                                                                            <line x1="16" y1="13" x2="8" y2="13"></line>
                                                                            <line x1="16" y1="17" x2="8" y2="17"></line>
                                                                            <polyline points="10 9 9 9 8 9"></polyline>
                                                                        </svg>
                                                                        <span>{t('aiAssistant.detailedAnalysis', 'Detailed In-Depth Analysis')}</span>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <AssistantAnswerMarkdown
                                                                content={finalRenderableContent || cleanedDisplayContent || displayContent}
                                                                rawText={msg.raw_text}
                                                                analysisSections={msg.analysis_sections}
                                                                isStreaming={Boolean(msg.isStreaming)}
                                                                isNewlyGenerated={Boolean(msg.isNewlyGenerated)}
                                                                isTranslated={Boolean(currentTranslation?.isTranslated)}
                                                                visualData={msg.visualData}
                                                                defaultSymbol={msg.detected_pair || selectedPair}
                                                                msgKey={currentMsgKey}
                                                                onComplete={() => { msg.isNewlyGenerated = false; }}
                                                                t={t}
                                                            />
                                                        </>
                                                    )}
                                                </>
                                            ) : null}

                                            {/* 5. Live Indicators Confluence (RSI, MACD, ATR, EMA) */}
                                            <LiveIndicatorsConfluenceCard
                                                liveIndicators={msg.live_indicators}
                                                t={t}
                                            />

                                            {/* 6. Key Support/Resistance Levels & Chart Patterns */}
                                            <PatternsAndLevelsStrip
                                                patternsDetected={msg.patterns_detected}
                                                t={t}
                                            />

                                            {/* 7. Forex Backend Widgets (Pair Overview, Key Levels, Technical Signals) */}
                                            <ForexWidgetsDisplay
                                                widgets={msg.widgets}
                                                t={t}
                                            />

                                            {/* 8. Macro News Feed (when news/macro format requested) */}
                                            <MacroNewsFeedCard
                                                news={msg.news}
                                                t={t}
                                            />

                                            {/* 9. Economic Calendar Events (when calendar format requested) */}
                                            <EconomicCalendarCard
                                                economicCalendar={msg.economic_calendar}
                                                t={t}
                                            />

                                            {/* 10. Trade Signal Setup Card (Action, Entry, SL, TP1/2/3, RRR, Rationale) */}
                                            {msg.trade_decision && (
                                                <div style={{ marginTop: 14 }}>
                                                    <TradeSignalSetupCard tradeDecision={msg.trade_decision} />
                                                </div>
                                            )}

                                            {/* 11. Risk & Volatility Flags Alert */}
                                            <RiskFlagsAlertCard
                                                riskFlags={msg.risk_flags}
                                                t={t}
                                            />



                                            {/* 13. Disclaimer Footer (skip duplicate if Markdown already has platform notice) */}
                                            {showDisclaimerFooter && (
                                                <div className={styles.visionOverviewCard} style={{ marginTop: 12, fontSize: '11.5px', fontStyle: 'italic' }}>
                                                    <div className={styles.chatMarkdown}>
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeRaw]} components={bidiMarkdownComponents}>
                                                            {disclaimerFooter}
                                                        </ReactMarkdown>
                                                    </div>
                                                </div>
                                            )}

                                            {/* 14. LLM Token Usage Metadata & Timestamp */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                                <LlmUsageBadge llmUsage={msg.llm_usage} />
                                                {(msg.time || msg.created_at) && (
                                                    <span style={{ fontSize: '11px', color: '#94a3b8', opacity: 0.85 }}>
                                                        {formatHistoryTimestamp(msg.time || msg.created_at, { timeOnly: true })}
                                                    </span>
                                                )}
                                            </div>

                                            {/* 15. Download Report Button for Assistant Response */}
                                            {!['pair_mismatch_clarification', 'slot_clarification', 'slot_clarification_followup', 'cross_turn_recall'].includes(msg.query_type) &&
                                             msg.response_format !== 'price_quote' &&
                                             (displayContent || msg.chart_sections || msg.news || msg.economic_calendar || msg.trade_decision || msg.live_indicators || msg.analysis_results) && (
                                                <div className={styles.downloadReportRow} style={{ marginTop: 12 }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => exportAssistantMessageToPdf(msg, selectedPair)}
                                                        className={styles.downloadFullReportBtn}
                                                    >
                                                        <DownloadIcon size={14} />
                                                        <span>{t('aiAssistant.downloadFullReport', 'Download Full Report (PDF)')}</span>
                                                    </button>
                                                </div>
                                            )}

                                            {/* 16. Technical Analysis Speedometer Gauges & Market Panel (below report & controls, above follow-ups) */}
                                            {!msg.isStreaming && msg.technical_ui && (
                                                <TechnicalAnalysisPanel
                                                    technicalUi={msg.technical_ui}
                                                    isStreaming={false}
                                                    instrument={msg.detected_pair || msg.pair || selectedPair || ''}
                                                    timeframe={msg.hasAttachment ? (msg.timeframe || '') : (msg.timeframe || selectedTimeframe || '15m')}
                                                />
                                            )}

                                            {/* 17. Universal CTA Panel / Follow-Up Questions (sibling action row after meters) */}
                                            {(() => {
                                                const ctaButtons = resolveCtaButtons(msg);
                                                const isClarificationTurn = Boolean(
                                                    msg.clarification?.is_clarification ||
                                                    msg.pending_clarification ||
                                                    ctaButtons.length > 0 ||
                                                    [
                                                        'slot_clarification',
                                                        'slot_clarification_followup',
                                                        'clarification_needed',
                                                        'pair_mismatch_clarification',
                                                        'trade_decision_clarification',
                                                    ].includes(msg.query_type)
                                                );

                                                if (isClarificationTurn) {
                                                    if (!isLatestMessage || msg.isStreaming) return null;
                                                    return (
                                                        <ClarificationChipsView
                                                            msg={msg}
                                                            onSwitchPair={handleSwitchPairAndResume}
                                                            onSendChipText={(val, extra) => handleOptionClick(val, false, undefined, extra)}
                                                            disabled={pendingRequest}
                                                        />
                                                    );
                                                }

                                                if (Array.isArray(msg.follow_up_questions) && msg.follow_up_questions.length > 0) {
                                                    return (
                                                        <DynamicActionsView
                                                            dynamicOptions={[]}
                                                            ctaButtons={[]}
                                                            followUpQuestions={msg.follow_up_questions}
                                                            onOptionClick={(val, isDeep, analysisType) => handleOptionClick(val, isDeep, analysisType)}
                                                            onFollowUpClick={(q) => (handleFollowUpClick ? handleFollowUpClick(q) : handleOptionClick(q))}
                                                            disabled={pendingRequest}
                                                        />
                                                    );
                                                }

                                                return null;
                                            })()}
                                        </div>
                                    );
                                })()}

                            </div>
                        </div>
                    );
                })
            )}
            {/* When loading historical chat session: ONLY show clean loader dots */}
            {isLoadingChat && (
                <div className={styles.messageRow}>
                    <div className={styles.assistantMessage}>
                        <div className={styles.loadingDots}>
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                    </div>
                </div>
            )}
            {/* When live generating new analysis: show bottom loader only if no streaming assistant bubble exists */}
            {pendingRequest && !chatMessages?.some((m) => m.role === 'assistant' && m.isStreaming) && (
                <div className={styles.messageRow}>
                    <div className={styles.assistantMessage}>
                        <div className={styles.analyzingStateWrapper}>
                            <div className={styles.loadingDots}>
                                <span></span>
                                <span></span>
                                <span></span>
                            </div>
                            {queuedCount > 0 && (
                                <span className={styles.queueCountIndicator}>
                                    • {queuedCount} {t('aiAssistant.inQueue', 'in queue')}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            )}
            <InteractiveErrorModal
                isOpen={Boolean(selectedModalError)}
                onClose={() => setSelectedModalError(null)}
                error={selectedModalError}
                onRetry={handleRetryMessage}
                isRetrying={pendingRequest}
            />
            <div ref={chatEndRef} />
        </div>
    );
});

export default ChatMessageList;
