import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '../types/chatContracts.js';

/**
 * Format pair selector value for backend: "XAUUSD", "EURUSD", ..., or "ALL".
 */
export function formatPairForBackend(pair) {
    if (!pair) return 'ALL';
    const raw = String(pair).trim();
    const lower = raw.toLowerCase();
    if (
        lower === 'all' ||
        lower === 'no pair' ||
        lower === 'no_pair' ||
        lower === 'none' ||
        lower.includes('market overview') ||
        lower.includes('general market')
    ) {
        return 'ALL';
    }
    const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    return clean || 'ALL';
}

/**
 * Normalize timeframe string into MT5 DR timeframe format (M1..D1)
 */
export function normalizeDrTimeframe(tf) {
    if (!tf) return 'H1';
    const clean = String(tf).trim().toUpperCase();
    if (['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'].includes(clean)) {
        return clean;
    }
    const map = {
        '1M': 'M1',
        '5M': 'M5',
        '15M': 'M15',
        '30M': 'M30',
        '1H': 'H1',
        '4H': 'H4',
        '1D': 'D1',
        'D': 'D1',
        '60': 'H1',
        '240': 'H4',
    };
    return map[clean] || 'H1';
}

/**
 * Normalize analysis period into backend snake_case format (short_term | mid_term | long_term)
 */
export function normalizeAnalysisPeriod(period) {
    if (!period) return 'short_term';
    const clean = String(period).trim().toLowerCase().replace(/[\s-]+/g, '_');
    if (['short_term', 'mid_term', 'long_term'].includes(clean)) {
        return clean;
    }
    if (clean.includes('short')) return 'short_term';
    if (clean.includes('mid') || clean.includes('medium')) return 'mid_term';
    if (clean.includes('long')) return 'long_term';
    return 'short_term';
}

/**
 * Build outgoing request payload strictly by mode and engine.
 * Never leaks stale controls between modes or sends forbidden fields.
 */
export function buildChatRequestPayload(params) {
    const {
        message = '',
        id = null,
        chatMode = CHAT_MODES.NORMAL,
        stream = true,
        pair = 'ALL',
        timeframe = null,
        timeframeTouched = false,
        deepResearchType = DEEP_RESEARCH_ENGINES.TECHNICAL,
        analysisPeriod = null,
        analysisPeriods = null,
        imageBase64 = null,
        imageUrl = null,
        hasImageAttachment = false,
        responseFormat = null,
        isDeepAnalysis = false,
        thinkMode = false,
        userId = null,
        background = false,
        deepResearchTypeOverride = null,
    } = params;

    const basePayload = {
        message: String(message || '').trim(),
        stream: Boolean(stream),
        pair: formatPairForBackend(pair),
    };

    if (id) {
        basePayload.id = id;
    }

    if (userId) {
        basePayload.user_id = userId;
    }

    const hasImage = Boolean(hasImageAttachment || imageBase64 || imageUrl);
    const imageField = {
        ...(hasImage ? { has_image_attachment: true } : {}),
        ...(imageBase64 ? { image_base64: imageBase64 } : (imageUrl ? { image_url: imageUrl } : {})),
    };

    const shouldSendTimeframe = !hasImage && Boolean(timeframeTouched && timeframe);

    // Optional horizon picked in UI — OMIT completely unless explicitly chosen in clarification (and never on chart turns)
    const horizonFields = {};
    if (!hasImage) {
        if (Array.isArray(analysisPeriods) && analysisPeriods.length > 0) {
            horizonFields.analysis_periods = analysisPeriods.slice(0, 3).map(normalizeAnalysisPeriod);
            horizonFields.ui_period_explicit = true;
        } else if (analysisPeriod) {
            horizonFields.analysis_period = normalizeAnalysisPeriod(analysisPeriod);
            horizonFields.ui_period_explicit = true;
        }
    }

    // Normal Chat Mode
    if (chatMode !== CHAT_MODES.DEEP_RESEARCH) {
        return {
            ...basePayload,
            chat_mode: CHAT_MODES.NORMAL,
            think_mode: Boolean(thinkMode),
            background: Boolean(background),
            ui_timeframe_explicit: shouldSendTimeframe,
            ui_period_explicit: Boolean(horizonFields.ui_period_explicit),
            ...(shouldSendTimeframe ? { timeframe } : {}),
            ...horizonFields,
            ...imageField,
            ...(!hasImage && responseFormat ? { response_format: responseFormat } : {}),
            ...(!hasImage && isDeepAnalysis ? { is_deep_analysis: true } : {}),
        };
    }

    // Single-domain override (e.g. a report CTA). "combined"/"auto" are never sent: the API rejects "combined".
    const drOverride = String(deepResearchTypeOverride || '').trim().toLowerCase();
    const drTypeField = drOverride && drOverride !== 'combined' && drOverride !== 'auto'
        ? { deep_research_type: drOverride }
        : {};

    // Deep Research Mode
    return {
        ...basePayload,
        ...drTypeField,
        chat_mode: CHAT_MODES.DEEP_RESEARCH,
        think_mode: true,
        background: Boolean(background),
        ui_timeframe_explicit: shouldSendTimeframe,
        ui_period_explicit: Boolean(horizonFields.ui_period_explicit),
        ...(background ? { stream: false } : {}),
        ...(shouldSendTimeframe ? { timeframe: normalizeDrTimeframe(timeframe) } : {}),
        ...horizonFields,
        ...imageField,
    };
}
