/**
 * ChronosX AI — Frontend Semantic Color Rendering Engine
 * Implements the complete ChronosX AI Frontend Color Rendering Specification.
 * Supports: Normal Chat, Deep Research, Chart Analysis, Trade Review, UI Widgets,
 * and all 5 supported languages: English, Hindi, Gujarati, Hinglish, Gujlish.
 */

import React from 'react';

// ─── 1. Semantic Color Palette ────────────────────────────────────────────────
export const SEMANTIC_COLORS = {
    light: {
        green: '#16A34A',
        red: '#DC2626',
        yellow: '#B45309', // Amber-Yellow for high contrast on light mode
        blue: '#059669', // Emerald brand tone (no blue)
        orange: '#EA580C',
        gray: '#64748B',
        textDefault: '#0F172A',
        link: '#059669',
        bgGreen: 'rgba(22, 163, 74, 0.12)',
        bgRed: 'rgba(220, 38, 38, 0.12)',
        bgYellow: 'rgba(180, 83, 9, 0.12)',
        bgBlue: 'rgba(5, 150, 105, 0.12)',
        bgOrange: 'rgba(234, 88, 12, 0.12)',
        bgGray: 'rgba(100, 116, 139, 0.12)',
    },
    dark: {
        green: '#4ADE80',
        red: '#F87171',
        yellow: '#FACC15',
        blue: '#18C98B', // ChronosX emerald accent (no blue)
        orange: '#FB923C',
        gray: '#94A3B8',
        textDefault: '#E2E8F0',
        link: '#18C98B',
        bgGreen: 'rgba(74, 222, 128, 0.16)',
        bgRed: 'rgba(248, 113, 113, 0.16)',
        bgYellow: 'rgba(250, 204, 21, 0.16)',
        bgBlue: 'rgba(24, 201, 139, 0.16)',
        bgOrange: 'rgba(251, 146, 60, 0.16)',
        bgGray: 'rgba(148, 163, 184, 0.16)',
    }
};

export function getPalette(isDark = true) {
    return isDark ? SEMANTIC_COLORS.dark : SEMANTIC_COLORS.light;
}

// ─── 2. Multilingual & Keyword Semantic Maps ───────────────────────────────────

// Exact / compound terms mapped by semantic tone
const GREEN_TERMS = new Set([
    // English Directional & Signal
    'buy', 'buy on dips', 'future buy', 'long', 'bullish', 'uptrend', 'upward',
    'rising', 'upside', 'accumulation', 'bullish aligned', 'partial bullish aligned',
    'hh_hl', 'bullish breakout', 'bullish divergence', 'confirmed', 'above',
    // English Levels & Structure
    'support', 'immediate support', 'major support', 'support zone', 'demand zone',
    'floor', 'below spot support', 'pullback support', 's1', 's2', 's3',
    'take profit', 'tp', 'tp1', 'tp2', 'tp3', 'target',
    // English Candle & Price
    'open', 'opening', 'market open', 'open position',
    'high', 'swing high', '24h high', 'session high', 'recent swing high', 'higher high', 'hh',
    'green candle', 'bullish candle', 'bullish engulfing', 'bullish pin bar', 'morning star',
    'sell-side liquidity sweep', 'bullish reclaim',
    // English Trade & Macro
    'profit', 'win', 'target hit', 'good points', 'risk-on', 'low risk', 'normal_risk', 'released',
    // Hindi (Devanagari)
    'तेजी', 'बुलिश', 'खरीदें', 'खरीदारी', 'ऊपर', 'मजबूत', 'सपोर्ट', 'लाभ', 'मुनाफा',
    // Gujarati
    'તેજી', 'બુલિશ', 'ખરીદો', 'ખરીદી', 'ઉપર', 'મજબૂત', 'સપોર્ટ', 'નફો',
    // Hinglish & Gujlish
    'tezi', 'teji', 'kharidari', 'kharidi', 'upar', 'mazboot', 'majboot', 'nafo', 'munafa'
]);

const RED_TERMS = new Set([
    // English Directional & Signal
    'sell', 'sell on rallies', 'future sell', 'short', 'bearish', 'downtrend',
    'downward', 'falling', 'downside', 'distribution', 'bearish aligned', 'partial bearish aligned',
    'lh_ll', 'bearish breakdown', 'bearish rejection', 'bearish divergence', 'below',
    // English Levels & Risk
    'resistance', 'immediate resistance', 'major resistance', 'resistance zone',
    'supply zone', 'ceiling', 'above spot resistance', 'overhead resistance', 'r1', 'r2', 'r3',
    'stop loss', 'sl', 'invalidation', 'high risk', 'substantial risk',
    'extreme_news_risk', 'high_volatility', 'high volatility', 'high impact',
    // English Candle & Price
    'close', 'closed', 'market closed', 'closed position',
    'low', 'swing low', '24h low', 'session low', 'recent swing low', 'lower low', 'll',
    'red candle', 'bearish candle', 'bearish engulfing', 'bearish pin bar', 'evening star',
    'buy-side liquidity sweep', 'overbought',
    // English Trade & Macro
    'loss', 'drawdown', 'mae', 'fees', 'bad points',
    // Hindi (Devanagari)
    'मंदी', 'बेयरिश', 'बेचें', 'बिकवाली', 'नीचे', 'कमजोर', 'रेजिस्टेंस', 'नुकसान', 'गिरावट',
    // Gujarati
    'મંદી', 'બેરિશ', 'વેચો', 'વેચાણ', 'નીચે', 'નબળું', 'રેઝિસ્ટન્સ', 'નુકસાન', 'ઘટાડો',
    // Hinglish & Gujlish
    'mandi', 'bikwali', 'vechan', 'niche', 'kamzor', 'kamjor', 'nuksan', 'girawat', 'ghataado'
]);

const YELLOW_TERMS = new Set([
    // English Neutral & Wait
    'neutral', 'sideways', 'range-bound', 'range bound', 'mixed', 'mixed range',
    'mixed consolidation', 'consolidation', 'flat', 'hold', 'no trade', 'no-trade',
    'wait', 'wait for confirmation', 'wait for breakout', 'conditional',
    'pending confirmation', 'two-way', 'tie',
    // English Session / Candle
    'forming', 'forming candle', 'provisional', 'doji', 'inside bar',
    // English Pivots
    'central pivot', 'pp', 'daily pivot point', 'pivot equilibrium',
    'active support test zone', 'active resistance test zone', 'at spot',
    // English Macro & Events
    'medium impact', 'medium', 'due today', 'low liquidity', 'low_liquidity',
    'break-even', 'risk notice', 'caution', 'notice',
    // Hindi (Devanagari)
    'तटस्थ', 'न्यूट्रल', 'रेंज में', 'साइडवेज', 'प्रतीक्षा', 'मिला-जुला', 'जोखिम सूचना',
    // Gujarati
    'તટસ્થ', 'ન્યુટ્રલ', 'રેન્જમાં', 'સાઇડવેઝ', 'રાહ જુઓ', 'મિશ્ર', 'જોખમ સૂચના',
    // Hinglish & Gujlish
    'range me', 'range ma', 'mila-jula', 'raah'
]);

const BLUE_TERMS = new Set([
    'entry', 'entry price', 'trigger level', 'current price', 'spot price', 'cmp',
    'last available close', 'upcoming', 'hawkish', 'tightening', 'rate hike',
    'strong trend'
]);

const ORANGE_TERMS = new Set([
    'expansion', 'volatility expansion', 'stagflation', 'risk-off', 'safe-haven demand',
    'dovish', 'easing', 'rate cut', 'pre release stale', 'stale data', 'squeeze'
]);

const GRAY_TERMS = new Set([
    'unavailable', 'not_evaluated', 'not evaluated', 'not requested', 'no valid setup',
    'no_valid_setup', 'insufficient history', 'unknown', 'n/a', 'na',
    'forecast', 'previous', 'prior', 'estimate', 'consensus',
    'upper wick', 'lower wick', 'candle body', 'midpoint', 'low impact', 'low'
]);

// ─── 3. Context-Aware Keyword Classifier ───────────────────────────────────────

/**
 * Resolves semantic role ('green' | 'red' | 'yellow' | 'blue' | 'orange' | 'gray' | null)
 * using compound matching & context rules (Section 2, 4, 6, 7).
 */
export function classifyKeyword(rawText, surroundingContext = '') {
    if (!rawText || typeof rawText !== 'string') return null;
    const clean = rawText.trim().replace(/^[*#_`~]+|[*#_`~:]+$/g, '').toLowerCase();
    const ctx = (surroundingContext || '').toLowerCase();

    // 1. Context Rule: High / Low on Risk vs Price (Section 2 vs Section 7)
    if (clean === 'high') {
        if (ctx.includes('risk') || ctx.includes('volatility') || ctx.includes('impact') || ctx.includes('danger')) {
            return 'red';
        }
        return 'green'; // Price peak, 24h High, Session High, Swing High
    }
    if (clean === 'low') {
        if (ctx.includes('risk') || ctx.includes('impact') || ctx.includes('volatility') || ctx.includes('danger')) {
            return 'green'; // Low Risk = safe
        }
        return 'red'; // Price trough, 24h Low, Session Low, Swing Low
    }

    // 2. Context Rule: Close as price vs verb/prose (Section 2)
    if (clean === 'close' || clean === 'closed') {
        if (ctx.includes('before') || ctx.includes('until') || ctx.includes('wait for') || ctx.includes('bar close')) {
            return null; // prose timing phrase, avoid coloring
        }
        return 'red';
    }

    // 3. Priority lookup in specific compound sets
    if (GREEN_TERMS.has(clean)) return 'green';
    if (RED_TERMS.has(clean)) return 'red';
    if (YELLOW_TERMS.has(clean)) return 'yellow';
    if (BLUE_TERMS.has(clean)) return 'blue';
    if (ORANGE_TERMS.has(clean)) return 'orange';
    if (GRAY_TERMS.has(clean)) return 'gray';

    // 4. Substring compound checks
    if (clean.startsWith('+')) return 'green';
    if (clean.startsWith('-') && !clean.includes('--')) return 'red';
    if (clean.includes('bull') || clean.includes('uptrend')) return 'green';
    if (clean.includes('bear') || clean.includes('downtrend')) return 'red';
    if (clean.includes('neutral') || clean.includes('sideway')) return 'yellow';
    if (clean.includes('support') && !clean.includes('broken support')) return 'green';
    if (clean.includes('resistance') && !clean.includes('broken resistance')) return 'red';

    return null;
}

// ─── 4. Safe Signed-Number Parsing (Section 3 & Section 9) ─────────────────────
// Regex strictly prevents false-matching date hyphens (2026-11-27), currency pairs (XAU-USD), or price ranges (3611.37-3619.77)
export const SAFE_SIGNED_NUMBER_REGEX = /(?:^|[\s:(|])([+-]\d+(?:\.\d+)?%?(?:\s*(?:pips|bps|x|R))?)(?=[\s.,;:)|]|$)/g;

export const ZERO_FLAT_NUMBER_REGEX = /(?:^|[\s:(|])(0(?:\.0+)?%?|±0(?:\.0+)?%?)(?=[\s.,;:)|]|$)/g;

/**
 * R:R (Risk-to-Reward) threshold validator (Section 3)
 * >= 1.5 -> Green
 * 1.2 - 1.49 -> Yellow
 * < 1.2 -> Red
 */
export function evaluateRiskRewardRatio(ratioStr) {
    const num = parseFloat(String(ratioStr).replace(/[^\d.]/g, ''));
    if (isNaN(num)) return null;
    if (num >= 1.5) return 'green';
    if (num >= 1.2) return 'yellow';
    return 'red';
}

// ─── 5. Structured Widget Data Color Mapping (Section 9) ───────────────────────

/**
 * Resolves color directly from structured JSON fields in API responses
 */
export function getWidgetFieldColor(fieldName, value, isDark = true) {
    const palette = getPalette(isDark);
    if (value === undefined || value === null) return palette.gray;

    const strVal = String(value).trim().toLowerCase();

    switch (fieldName) {
        case 'trend_bias':
        case 'signal':
        case 'verdict':
        case 'direction':
            if (strVal.includes('bull') || strVal.includes('buy') || strVal.includes('long') || strVal.includes('above')) return palette.green;
            if (strVal.includes('bear') || strVal.includes('sell') || strVal.includes('short') || strVal.includes('below')) return palette.red;
            return palette.yellow;

        case 'level_type':
            if (strVal.includes('support') || strVal === 's1' || strVal === 's2' || strVal === 's3') return palette.green;
            if (strVal.includes('resistance') || strVal === 'r1' || strVal === 'r2' || strVal === 'r3') return palette.red;
            if (strVal.includes('pivot') || strVal === 'pp') return palette.yellow;
            return palette.blue;

        case 'impact':
            if (strVal.includes('high')) return palette.red;
            if (strVal.includes('med')) return palette.yellow;
            return palette.gray;

        case 'event_state':
            if (strVal === 'released') return palette.green;
            if (strVal.includes('due') || strVal.includes('today')) return palette.orange;
            if (strVal.includes('upcom')) return palette.blue;
            return palette.gray;

        case 'risk_level':
        case 'risk_flags':
            if (strVal.includes('high') || strVal.includes('extreme') || strVal.includes('substantial')) return palette.red;
            if (strVal.includes('low_liquidity') || strVal.includes('caution')) return palette.yellow;
            return palette.green;

        case 'rsi': {
            const rsiNum = parseFloat(strVal);
            if (!isNaN(rsiNum)) {
                if (rsiNum >= 70) return palette.red;     // Overbought caution
                if (rsiNum > 55) return palette.green;   // Bullish momentum
                if (rsiNum >= 45) return palette.yellow;  // Neutral
                if (rsiNum > 30) return palette.red;     // Bearish momentum
                return palette.green;                    // Oversold bounce watch
            }
            return palette.textDefault;
        }

        case 'choppiness': {
            const chop = parseFloat(strVal);
            if (!isNaN(chop)) {
                if (chop <= 38.2) return palette.green;
                if (chop < 61.8) return palette.yellow;
                return palette.orange;
            }
            return palette.textDefault;
        }

        default: {
            const classified = classifyKeyword(strVal);
            if (classified && palette[classified]) return palette[classified];
            return palette.textDefault;
        }
    }
}

// ─── 6. Comprehensive Semantic Text Decorator (React Elements) ─────────────────

// Token splitter matching numbers (+ / - / 0%), R:R ratios, and prominent keywords
const TOKEN_SPLIT_REGEX = /(?:(\b[1-9]\d*(?:\.\d+)?\s*:\s*[1-9]\d*(?:\.\d+)?\s*(?:R|r)?\b)|(\b(?:BUY ON DIPS|SELL ON RALLIES|WAIT FOR CONFIRMATION|WAIT FOR BREAKOUT|HIGH RISK|LOW RISK|HIGH IMPACT|MEDIUM IMPACT|LOW IMPACT|MARKET OPEN|MARKET CLOSED|Bullish Breakout|Bearish Breakdown|Bullish Engulfing|Bearish Engulfing|Morning Star|Evening Star|Risk Notice|जोखिम सूचना|જોખમ સૂચના)\b)|(\b(?:BUY|SELL|HOLD|NEUTRAL|Bullish|Bearish|Uptrend|Downtrend|Support|Resistance|Stop Loss|Take Profit|Entry|Exit|Overbought|Oversold|तेजी|मंदी|तटस्थ|ખરીદો|વેચો|તેજી|મંદી|Tezi|Mandi|Kharidari|Bikwali|Mazboot|Kamzor)\b)|((?:^|[\s:(|])(?:[+-]\d+(?:\.\d+)?%?(?:\s*(?:pips|bps|x|R))?|0(?:\.0+)?%)(?=[\s.,;:)|]|$)))/gi;

/**
 * Decorates plain text inside Markdown nodes (p, li, td, strong) with semantic colors.
 */
export function decorateSemanticText(text, isDark = true) {
    if (typeof text !== 'string' || !text.trim()) return text;

    const palette = getPalette(isDark);
    const parts = [];
    let lastIndex = 0;

    for (const match of text.matchAll(TOKEN_SPLIT_REGEX)) {
        const fullToken = match[0];
        const matchIndex = match.index ?? 0;

        // Push text preceding the match
        if (matchIndex > lastIndex) {
            parts.push(text.slice(lastIndex, matchIndex));
        }

        const trimmed = fullToken.trim();

        // 1. Check for R:R pattern (e.g. 1:2.5, 1:1.2R)
        if (match[1]) {
            const rrRole = evaluateRiskRewardRatio(trimmed);
            parts.push(
                <span
                    key={`${matchIndex}-${trimmed}`}
                    style={{
                        color: rrRole ? palette[rrRole] : palette.textDefault,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums'
                    }}
                >
                    {fullToken}
                </span>
            );
        }
        // 2. Check for Signed Numbers (+1.5%, -2.25 pips) or Zero Flat (0.00%)
        else if (trimmed.startsWith('+')) {
            parts.push(
                <span
                    key={`${matchIndex}-${trimmed}`}
                    style={{
                        color: palette.green,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums'
                    }}
                >
                    {fullToken}
                </span>
            );
        } else if (trimmed.startsWith('-') && !trimmed.startsWith('--')) {
            parts.push(
                <span
                    key={`${matchIndex}-${trimmed}`}
                    style={{
                        color: palette.red,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums'
                    }}
                >
                    {fullToken}
                </span>
            );
        } else if (trimmed === '0%' || trimmed === '0.0%' || trimmed === '0.00%' || trimmed === '0') {
            parts.push(
                <span
                    key={`${matchIndex}-${trimmed}`}
                    style={{
                        color: palette.yellow,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums'
                    }}
                >
                    {fullToken}
                </span>
            );
        }
        // 3. Check for Semantic Keywords
        else {
            const surrounding = text.slice(Math.max(0, matchIndex - 20), Math.min(text.length, matchIndex + fullToken.length + 20));
            const tone = classifyKeyword(trimmed, surrounding);

            if (tone && palette[tone]) {
                parts.push(
                    <span
                        key={`${matchIndex}-${trimmed}`}
                        style={{
                            color: palette[tone],
                            fontWeight: 700
                        }}
                    >
                        {fullToken}
                    </span>
                );
            } else {
                parts.push(fullToken);
            }
        }

        lastIndex = matchIndex + fullToken.length;
    }

    if (lastIndex < text.length) {
        parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
}
