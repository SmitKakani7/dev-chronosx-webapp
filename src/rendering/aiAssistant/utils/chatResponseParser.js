import { parseChatMessage, stripEmojis } from '@/utils/chatParser';
import { formatTechnicalProse, isTechnicalJsonPayload } from '@/utils/formatTechnicalProse';
import { normalizeMarkdownParagraphs } from '../components/MarkdownWidgetRenderer';

export const parseAssistantResponse = (raw) => {
    let envelope = raw?.data || raw;
    if (Array.isArray(envelope) && envelope.length > 0) {
        envelope = envelope[envelope.length - 1];
    }

    // Prefer standard response object first; use legacy data.chats[].response only as fallback
    const standardPayload = envelope?.response ?? envelope?.message ?? envelope?.answer ?? null;
    let chatItem = null;
    if (!standardPayload) {
        if (envelope && Array.isArray(envelope.chats) && envelope.chats.length > 0) {
            chatItem = envelope.chats[envelope.chats.length - 1];
        } else if (raw && Array.isArray(raw.chats) && raw.chats.length > 0) {
            chatItem = raw.chats[raw.chats.length - 1];
        }
    }

    let payload = standardPayload ?? (chatItem ? (chatItem.response || chatItem) : envelope);
    const imageUrl = chatItem?.image_url || envelope?.image_url || null;
    const chatType = chatItem?.chat_type || envelope?.chat_type || null;

    let rawText = '';
    let rawFullReport = chatItem?.full_report || chatItem?.response?.full_report || envelope?.full_report || null;

    if (typeof payload === 'string') {
        rawText = stripEmojis(payload);
    } else if (payload && typeof payload === 'object') {
        const shortResp = payload.short_response || payload.shortResponse || envelope?.short_response || envelope?.shortResponse || null;
        const fullRep = payload.full_report || payload.fullReport || envelope?.full_report || envelope?.fullReport || null;
        rawFullReport = fullRep ? stripEmojis(fullRep) : rawFullReport;
        rawText = payload.text || payload.response || payload.message || payload.answer || payload.output || shortResp || (!rawFullReport ? payload.full_report : '') || '';
        rawText = stripEmojis(rawText);
    }

    const parsed = parseChatMessage(rawText, rawFullReport);

    let short_response = payload?.short_response || payload?.shortResponse || envelope?.short_response || envelope?.shortResponse || null;
    if (short_response && typeof short_response === 'string') {
        short_response = stripEmojis(short_response);
    }
    let shortContent = parsed.fallbackText || rawText || short_response || (typeof payload === 'string' ? payload : (payload?.response || payload?.text || ''));
    shortContent = stripEmojis(shortContent);
    let fullReport = rawFullReport ? stripEmojis(rawFullReport) : null;

    let visualData = (payload && typeof payload === 'object') ? (payload.visual_data || payload.visualData || envelope?.visual_data || null) : null;
    let detected_pair = (payload && typeof payload === 'object') ? (payload.detected_pair || payload.detectedPair || envelope?.detected_pair || null) : null;
    let detected_timeframe = (payload && typeof payload === 'object') ? (payload.detected_timeframe || payload.detectedTimeframe || envelope?.detected_timeframe || null) : null;
    let is_valid_chart = (payload && typeof payload === 'object') ? (payload.is_valid_chart ?? payload.isValidChart ?? envelope?.is_valid_chart ?? true) : true;
    let image_warning = (payload && typeof payload === 'object') ? (payload.image_warning || envelope?.image_warning || null) : null;
    let chart_sections = (payload && typeof payload === 'object') ? (payload.chart_sections || payload.chartSections || envelope?.chart_sections || null) : null;
    let response_format = (payload && typeof payload === 'object') ? (payload.response_format || payload.responseFormat || envelope?.response_format || null) : null;
    let disclaimer_header = parsed.disclaimerHeader || null;
    let disclaimer_footer = parsed.disclaimerFooter || null;
    let tap_prompt = parsed.tapPrompt || payload?.tap_prompt || envelope?.tap_prompt || null;
    let cta_buttons = Array.isArray(payload?.cta_buttons) ? payload.cta_buttons : (Array.isArray(envelope?.cta_buttons) ? envelope.cta_buttons : []);
    let dynamic_options = Array.isArray(payload?.dynamic_options) ? payload.dynamic_options : (Array.isArray(envelope?.dynamic_options) ? envelope.dynamic_options : []);
    let follow_up_questions = Array.isArray(payload?.follow_up_questions) ? payload.follow_up_questions : (Array.isArray(envelope?.follow_up_questions) ? envelope.follow_up_questions : []);
    let trade_decision = payload?.trade_decision || payload?.tradeDecision || payload?.mt5_analysis?.trade_decision || envelope?.trade_decision || chatItem?.trade_decision || null;
    let technical_analysis = payload?.technical_analysis || payload?.technicalAnalysis || envelope?.technical_analysis || null;
    let query_type = payload?.query_type || payload?.queryType || envelope?.query_type || null;

    let analysis_results = payload?.analysis_results || payload?.analysisResults || payload?.mt5_analysis?.analysis_results || chatItem?.analysis_results || envelope?.analysis_results || null;
    let market_assessment = payload?.market_assessment || payload?.marketAssessment || payload?.mt5_analysis?.market_assessment || chatItem?.market_assessment || envelope?.market_assessment || null;
    let live_indicators = payload?.live_indicators || payload?.liveIndicators || payload?.mt5_analysis?.live_indicators || chatItem?.live_indicators || envelope?.live_indicators || null;
    let patterns_detected = payload?.patterns_detected || payload?.patternsDetected || payload?.mt5_analysis?.patterns_detected || chatItem?.patterns_detected || envelope?.patterns_detected || null;
    let risk_flags = payload?.risk_flags || payload?.riskFlags || payload?.mt5_analysis?.risk_flags || chatItem?.risk_flags || envelope?.risk_flags || [];
    let widgets = payload?.widgets || chatItem?.widgets || envelope?.widgets || null;
    let news = payload?.news || payload?.macro_news || chatItem?.news || envelope?.news || null;
    let economic_calendar = payload?.economic_calendar || payload?.economicCalendar || chatItem?.economic_calendar || envelope?.economic_calendar || null;
    let mt5_analysis = payload?.mt5_analysis || chatItem?.mt5_analysis || envelope?.mt5_analysis || null;
    let candles = payload?.candles || payload?.candle_data || envelope?.candles || envelope?.candle_data || null;
    let symbols = payload?.symbols || envelope?.symbols || [];
    let llm_usage = payload?.llm_usage || payload?.llmUsage || chatItem?.llm_usage || envelope?.llm_usage || null;
    let technical_ui = payload?.technical_ui || payload?.technicalUi || payload?.response?.technical_ui || chatItem?.technical_ui || chatItem?.metadata?.technical_ui || envelope?.technical_ui || envelope?.metadata?.technical_ui || null;
    let analysis_sections = payload?.analysis_sections || payload?.response?.analysis_sections || chatItem?.analysis_sections || chatItem?.metadata?.analysis_sections || envelope?.analysis_sections || envelope?.metadata?.analysis_sections || null;
    const exactRawText = (payload && typeof payload === 'object' && typeof payload.text === 'string') ? payload.text : null;

    if (parsed.jsonData && typeof parsed.jsonData === 'object') {
        const isVision = Boolean(
            parsed.jsonData.overall_trend ||
            parsed.jsonData.market_structure ||
            parsed.jsonData.chart_sections ||
            parsed.jsonData.is_valid_chart !== undefined
        );

        if (isVision) {
            chart_sections = parsed.jsonData.chart_sections || parsed.jsonData;
            response_format = 'vision_analysis';
            if (!detected_pair && parsed.jsonData.detected_pair) detected_pair = parsed.jsonData.detected_pair;
            if (!detected_timeframe && parsed.jsonData.detected_timeframe) detected_timeframe = parsed.jsonData.detected_timeframe;
            if (parsed.jsonData.is_valid_chart !== undefined) is_valid_chart = parsed.jsonData.is_valid_chart;
            if (!image_warning && parsed.jsonData.image_warning) image_warning = parsed.jsonData.image_warning;
            if (!shortContent && parsed.jsonData.overall_summary) {
                shortContent = parsed.jsonData.overall_summary;
            }
        } else if (isTechnicalJsonPayload(parsed.jsonData)) {
            if (!detected_pair && (parsed.jsonData.symbol || parsed.jsonData.analysis_results?.symbol)) {
                detected_pair = parsed.jsonData.symbol || parsed.jsonData.analysis_results?.symbol;
            }
            shortContent = formatTechnicalProse(parsed.jsonData, detected_pair);
            if (fullReport) {
                response_format = 'deep_analysis';
            }
        }

        // Recover all structured fields if stored in jsonData string
        if (!short_response) short_response = parsed.jsonData.short_response || parsed.jsonData.shortResponse;
        if (!trade_decision) trade_decision = parsed.jsonData.trade_decision || parsed.jsonData.tradeDecision || parsed.jsonData.mt5_analysis?.trade_decision;
        if (!technical_analysis) technical_analysis = parsed.jsonData.technical_analysis || parsed.jsonData.technicalAnalysis;
        if (!analysis_results) analysis_results = parsed.jsonData.analysis_results || parsed.jsonData.analysisResults || parsed.jsonData.mt5_analysis?.analysis_results;
        if (!market_assessment) market_assessment = parsed.jsonData.market_assessment || parsed.jsonData.marketAssessment || parsed.jsonData.mt5_analysis?.market_assessment;
        if (!live_indicators) live_indicators = parsed.jsonData.live_indicators || parsed.jsonData.liveIndicators || parsed.jsonData.mt5_analysis?.live_indicators;
        if (!patterns_detected) patterns_detected = parsed.jsonData.patterns_detected || parsed.jsonData.patternsDetected || parsed.jsonData.mt5_analysis?.patterns_detected;
        if (!risk_flags || (Array.isArray(risk_flags) && risk_flags.length === 0)) risk_flags = parsed.jsonData.risk_flags || parsed.jsonData.riskFlags || parsed.jsonData.mt5_analysis?.risk_flags || [];
        if (!widgets) widgets = parsed.jsonData.widgets;
        if (!news) news = parsed.jsonData.news || parsed.jsonData.macro_news;
        if (!economic_calendar) economic_calendar = parsed.jsonData.economic_calendar || parsed.jsonData.economicCalendar;
        if (!mt5_analysis) mt5_analysis = parsed.jsonData.mt5_analysis;
        if (!candles) candles = parsed.jsonData.candles || parsed.jsonData.candle_data;
        if (!llm_usage) llm_usage = parsed.jsonData.llm_usage || parsed.jsonData.llmUsage;
        if (!query_type) query_type = parsed.jsonData.query_type || parsed.jsonData.queryType;
        if (!technical_ui) technical_ui = parsed.jsonData.technical_ui || parsed.jsonData.technicalUi;
        if (!analysis_sections) analysis_sections = parsed.jsonData.analysis_sections;
    }

    if (!detected_pair) {
        if (Array.isArray(symbols) && symbols.length > 0 && typeof symbols[0] === 'string') {
            detected_pair = symbols[0];
        } else if (widgets?.forex_pair_overview?.symbol) {
            detected_pair = widgets.forex_pair_overview.symbol;
        } else if (technical_analysis?.symbol) {
            detected_pair = technical_analysis.symbol;
        }
    }

    // Check if payload itself is the chart report object
    if (payload && typeof payload === 'object' && !chart_sections && (payload.overall_trend || payload.market_structure || payload.support_and_resistance || payload.supply_and_demand_zones || payload.trader_actionable_zones)) {
        chart_sections = payload;
        response_format = 'vision_analysis';
    }

    // Recover child fields from chart_sections if present
    if (chart_sections && typeof chart_sections === 'object') {
        if (!trade_decision && chart_sections.trade_decision) trade_decision = chart_sections.trade_decision;
        if (!analysis_results && chart_sections.analysis_results) analysis_results = chart_sections.analysis_results;
        if (!market_assessment && chart_sections.market_assessment) market_assessment = chart_sections.market_assessment;
        if (!live_indicators && chart_sections.live_indicators) live_indicators = chart_sections.live_indicators;
        if (!patterns_detected && chart_sections.patterns_detected) patterns_detected = chart_sections.patterns_detected;
        if (!risk_flags || (Array.isArray(risk_flags) && risk_flags.length === 0)) risk_flags = chart_sections.risk_flags || [];
        if (!short_response && chart_sections.short_response) short_response = chart_sections.short_response;
    }

    // Build synthetic trade decision from vision signals if not explicitly provided
    if (!trade_decision && chart_sections && typeof chart_sections === 'object' && (chart_sections.trade_call || chart_sections.entry || chart_sections.stop_loss)) {
        trade_decision = {
            action: chart_sections.trade_call || "BUY",
            signal_type: chart_sections.trade_call || "BUY",
            conviction: chart_sections.confidence || "85%",
            entry_zone: {
                entry_price: chart_sections.entry || "Market Price",
                execution_type: "Vision Confluence Analysis"
            },
            stop_loss: {
                price: chart_sections.stop_loss || "—",
                invalidation_reason: "Key pivot / invalidation structure"
            },
            take_profit_targets: chart_sections.targets || [],
            risk_reward_ratio: chart_sections.risk_reward || "1:2.0",
            rationale: chart_sections.rationale || chart_sections.overall_summary || ""
        };
    }

    if (fullReport && !response_format) {
        response_format = 'deep_analysis';
    }

    if (!image_warning && is_valid_chart === false) {
        image_warning = 'Image not clear or valid chart header missing. Please upload a clear chart screenshot.';
    }

    // Ensure shortContent is never a raw JSON dump
    if (!shortContent) {
        if (isTechnicalJsonPayload(payload)) {
            shortContent = formatTechnicalProse(payload, detected_pair);
        } else if (typeof payload === 'string' && payload.trim().startsWith('{')) {
            try {
                const parsedP = JSON.parse(payload);
                if (isTechnicalJsonPayload(parsedP)) {
                    shortContent = formatTechnicalProse(parsedP, detected_pair);
                }
            } catch (_) {}
        }
    } else if (typeof shortContent === 'string' && shortContent.trim().startsWith('{') && shortContent.trim().endsWith('}')) {
        try {
            const parsedS = JSON.parse(shortContent);
            if (isTechnicalJsonPayload(parsedS)) {
                shortContent = formatTechnicalProse(parsedS, detected_pair);
            }
        } catch (_) {}
    }

    const finalShortContent = shortContent || (typeof payload === 'string' && !payload.trim().startsWith('{') ? payload : '');
    let cleanShortContent = finalShortContent ? normalizeMarkdownParagraphs(finalShortContent) : '';
    const cleanFullReport = fullReport ? normalizeMarkdownParagraphs(fullReport) : null;
    const cleanShortResponse = short_response ? normalizeMarkdownParagraphs(short_response) : null;

    // Guarantee that detailed content does not duplicate short_response at the beginning
    if (cleanShortResponse && cleanShortContent) {
        const trimmedShort = cleanShortResponse.trim();
        if (cleanShortContent.trim() !== trimmedShort && cleanShortContent.trim().startsWith(trimmedShort)) {
            cleanShortContent = cleanShortContent.trim().slice(trimmedShort.length).trim();
        }
    }

    return {
        shortContent: cleanShortContent,
        short_response: cleanShortResponse,
        cta_buttons,
        dynamic_options,
        follow_up_questions,
        trade_decision,
        technical_analysis,
        analysis_results,
        market_assessment,
        live_indicators,
        patterns_detected,
        risk_flags: Array.isArray(risk_flags) ? risk_flags : [],
        widgets,
        news,
        economic_calendar,
        mt5_analysis,
        candles,
        symbols,
        llm_usage,
        query_type,
        fullReport: cleanFullReport,
        visualData,
        detected_pair,
        detected_timeframe,
        is_valid_chart,
        image_warning,
        chart_sections,
        response_format,
        image_url: imageUrl,
        chat_type: chatType,
        disclaimer_header,
        disclaimer_footer,
        tap_prompt,
        chat_mode: (payload && typeof payload === 'object' && payload.chat_mode) || envelope?.chat_mode || 'normal_chat',
        deep_research_type: (payload && typeof payload === 'object' && payload.deep_research_type) || envelope?.deep_research_type || null,
        technical_ui,
        analysis_sections,
        raw_text: exactRawText,
        analysis_period: (payload && typeof payload === 'object' && payload.analysis_period) || envelope?.analysis_period || null,
        timeframe: (payload && typeof payload === 'object' && payload.timeframe) || envelope?.timeframe || null,
        instrument: (payload && typeof payload === 'object' && payload.instrument) || envelope?.instrument || null,
        intent_category: (payload && typeof payload === 'object' && payload.intent_category) || envelope?.intent_category || null,
        data_freshness: (payload && typeof payload === 'object' && payload.data_freshness) || envelope?.data_freshness || null,
        data_conflicts: (payload && typeof payload === 'object' && payload.data_conflicts) || envelope?.data_conflicts || [],
        missing_fields: (payload && typeof payload === 'object' && payload.missing_fields) || envelope?.missing_fields || [],
        pending_clarification: (payload && typeof payload === 'object' && payload.pending_clarification) || envelope?.pending_clarification || null,
        clarification: (payload && typeof payload === 'object' && payload.clarification) || envelope?.clarification || null,
        anchor_timeframe: (payload && typeof payload === 'object' && payload.anchor_timeframe) || envelope?.anchor_timeframe || null,
        analyzed_timeframes: (payload && typeof payload === 'object' && payload.analyzed_timeframes) || envelope?.analyzed_timeframes || null,
        user_role_labels: (payload && typeof payload === 'object' && payload.user_role_labels) || envelope?.user_role_labels || null,
        analysis_periods: (payload && typeof payload === 'object' && payload.analysis_periods) || envelope?.analysis_periods || null,
        timeframe_source: (payload && typeof payload === 'object' && payload.timeframe_source) || envelope?.timeframe_source || null,
        requested_domains: (payload && typeof payload === 'object' && payload.requested_domains) || envelope?.requested_domains || null,
        credits_used: (payload && typeof payload === 'object' && payload.credits_used !== undefined) ? payload.credits_used : (envelope?.credits_used ?? null),
        model_id: (payload && typeof payload === 'object' && payload.model_id) || envelope?.model_id || null,
        think_mode: (payload && typeof payload === 'object' && payload.think_mode !== undefined) ? Boolean(payload.think_mode) : (envelope?.think_mode !== undefined ? Boolean(envelope.think_mode) : false),
        thinking_level: (payload && typeof payload === 'object' && payload.thinking_level) || envelope?.thinking_level || null,
        thinking_summary: (payload && typeof payload === 'object' && payload.thinking_summary) || envelope?.thinking_summary || null,
        thinking_duration_s: (payload && typeof payload === 'object' && payload.thinking_duration_s !== undefined) ? payload.thinking_duration_s : (envelope?.thinking_duration_s ?? null)
    };
};

export const buildAssistantMessage = (parsed) => {
    let rawContent = (parsed.shortContent && parsed.shortContent.trim().length > 0)
        ? parsed.shortContent
        : (parsed.fullReport || parsed.short_response || '');

    // Strip unwanted leading "Welcome!" greetings for buy/sell or clarification queries
    if (parsed.query_type === 'trade_decision_clarification' || parsed.response_format === 'interactive_clarification') {
        rawContent = rawContent.replace(/^(Welcome[!,\.]?\s*(?:to\s+(?:Chronos[xX]|Lunar\s*Wolf)[!,\.]?\s*)?(?:I\s+am\s+here\s+to\s+help\s+you\s+navigate\s+your\s+[A-Za-z0-9\/]+\s+trade\s+today[!\.]?\s*)?)/i, '').trim();
        if (rawContent) {
            rawContent = rawContent.charAt(0).toUpperCase() + rawContent.slice(1);
        }
    }

    return {
        role: 'assistant',
        content: rawContent,
        short_response: parsed.short_response || null,
        fullReport: parsed.fullReport,
        visualData: parsed.visualData,
        response_format: parsed.response_format,
        query_type: parsed.query_type || null,
        detected_pair: parsed.detected_pair,
        detected_timeframe: parsed.detected_timeframe,
        chart_sections: parsed.chart_sections,
        image_warning: parsed.image_warning,
        image_url: parsed.image_url,
        chat_type: parsed.chat_type,
        cta_buttons: parsed.cta_buttons || [],
        dynamic_options: parsed.dynamic_options || [],
        follow_up_questions: parsed.follow_up_questions || [],
        trade_decision: parsed.trade_decision || null,
        technical_analysis: parsed.technical_analysis || null,
        analysis_results: parsed.analysis_results || null,
        market_assessment: parsed.market_assessment || null,
        live_indicators: parsed.live_indicators || null,
        patterns_detected: parsed.patterns_detected || null,
        risk_flags: parsed.risk_flags || [],
        widgets: parsed.widgets || null,
        news: parsed.news || null,
        economic_calendar: parsed.economic_calendar || null,
        mt5_analysis: parsed.mt5_analysis || null,
        candles: parsed.candles || null,
        symbols: parsed.symbols || [],
        llm_usage: parsed.llm_usage || null,
        disclaimer_header: parsed.disclaimer_header || null,
        disclaimer_footer: parsed.disclaimer_footer || null,
        tap_prompt: parsed.tap_prompt || null,
        chat_mode: parsed.chat_mode || 'normal_chat',
        deep_research_type: parsed.deep_research_type || null,
        technical_ui: parsed.technical_ui || null,
        analysis_sections: parsed.analysis_sections || null,
        raw_text: parsed.raw_text || null,
        analysis_period: parsed.analysis_period || null,
        timeframe: parsed.timeframe || null,
        instrument: parsed.instrument || null,
        intent_category: parsed.intent_category || null,
        data_freshness: parsed.data_freshness || null,
        data_conflicts: parsed.data_conflicts || [],
        missing_fields: parsed.missing_fields || [],
        pending_clarification: parsed.pending_clarification || null,
        clarification: parsed.clarification || null,
        anchor_timeframe: parsed.anchor_timeframe || null,
        analyzed_timeframes: parsed.analyzed_timeframes || null,
        user_role_labels: parsed.user_role_labels || null,
        analysis_periods: parsed.analysis_periods || null,
        timeframe_source: parsed.timeframe_source || null,
        requested_domains: parsed.requested_domains || null,
        credits_used: parsed.credits_used ?? null,
        model_id: parsed.model_id || null,
        think_mode: Boolean(parsed.think_mode),
        thinking_level: parsed.thinking_level || null,
        thinking_summary: parsed.thinking_summary || null,
        thinking_duration_s: parsed.thinking_duration_s ?? null
    };
};

/**
 * Safely parse JSON-encoded answer strings from conversation history
 */
export function parseHistoryAnswer(rawAnswer, fallbackMeta = {}) {
    if (typeof rawAnswer === 'object' && rawAnswer !== null) {
        return { ...fallbackMeta, ...rawAnswer };
    }
    if (typeof rawAnswer === 'string') {
        const trimmed = rawAnswer.trim();
        if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
            try {
                const parsed = JSON.parse(trimmed);
                return { ...fallbackMeta, ...parsed };
            } catch (_) {}
        }
        const jsonMatch = trimmed.match(/```(?:json)?\s*(\{[\s\S]*?"technical_ui"[\s\S]*?\})\s*```/);
        if (jsonMatch) {
            try {
                const parsed = JSON.parse(jsonMatch[1]);
                return { ...fallbackMeta, ...parsed, text: trimmed };
            } catch (_) {}
        }
    }
    return { text: String(rawAnswer ?? ''), ...fallbackMeta };
}
