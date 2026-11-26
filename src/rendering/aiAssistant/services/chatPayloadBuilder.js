import { CHAT_MODES, DEEP_RESEARCH_ENGINES } from '../types/chatContracts';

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
        pair = 'XAU/USD',
        timeframe = '15m',
        deepResearchType = DEEP_RESEARCH_ENGINES.TECHNICAL,
        analysisPeriod = 'short_term',
        imageBase64 = null,
        imageUrl = null,
        responseFormat = null,
        isDeepAnalysis = false,
        userId = null,
    } = params;

    const basePayload = {
        message: String(message || '').trim(),
        stream: Boolean(stream),
    };

    if (id) {
        basePayload.id = id;
    }

    if (userId) {
        basePayload.user_id = userId;
    }

    // Normal Chat Mode: strictly omit deep_research_type, analysis_period
    if (chatMode !== CHAT_MODES.DEEP_RESEARCH) {
        return {
            ...basePayload,
            chat_mode: CHAT_MODES.NORMAL,
            pair: pair === 'ALL' ? 'XAU/USD' : pair,
            timeframe: timeframe || '15m',
            ...(imageBase64 ? { image_base64: imageBase64 } : {}),
            ...(imageUrl ? { image_url: imageUrl } : {}),
            ...(responseFormat ? { response_format: responseFormat } : {}),
            ...(isDeepAnalysis ? { is_deep_analysis: true } : {}),
        };
    }

    // Deep Research Mode
    const drType = deepResearchType || DEEP_RESEARCH_ENGINES.TECHNICAL;

    // Macro Deep Research
    if (drType === DEEP_RESEARCH_ENGINES.MACRO) {
        return {
            ...basePayload,
            chat_mode: CHAT_MODES.DEEP_RESEARCH,
            deep_research_type: DEEP_RESEARCH_ENGINES.MACRO,
            pair: pair || 'ALL',
            analysis_period: normalizeAnalysisPeriod(analysisPeriod),
        };
    }

    // Fundamental Deep Research
    if (drType === DEEP_RESEARCH_ENGINES.FUNDAMENTAL) {
        return {
            ...basePayload,
            chat_mode: CHAT_MODES.DEEP_RESEARCH,
            deep_research_type: DEEP_RESEARCH_ENGINES.FUNDAMENTAL,
            pair: pair === 'ALL' ? 'XAU/USD' : (pair || 'XAU/USD'),
            analysis_period: normalizeAnalysisPeriod(analysisPeriod),
        };
    }

    // Technical Deep Research (M1..D1, analysis_period forbidden)
    return {
        ...basePayload,
        chat_mode: CHAT_MODES.DEEP_RESEARCH,
        deep_research_type: DEEP_RESEARCH_ENGINES.TECHNICAL,
        pair: pair === 'ALL' ? 'XAU/USD' : (pair || 'XAU/USD'),
        timeframe: normalizeDrTimeframe(timeframe),
    };
}
