/**
 * TypeScript Data Contracts & Enums for Technical Analysis UI & Gauge Meters
 * Used across Normal Chat, Deep Research, and Chart Analysis.
 */

export const SIGNAL_VOTES = Object.freeze({
    BUY: 'BUY',
    SELL: 'SELL',
    NEUTRAL: 'NEUTRAL',
    NOT_EVALUATED: 'NOT_EVALUATED',
});

export const GAUGE_RATING_CODES = Object.freeze({
    STRONG_SELL: 'STRONG_SELL',
    SELL: 'SELL',
    NEUTRAL: 'NEUTRAL',
    BUY: 'BUY',
    STRONG_BUY: 'STRONG_BUY',
    UNAVAILABLE: 'UNAVAILABLE',
});

export const CATEGORY_IDS = Object.freeze([
    'trend',
    'momentum',
    'volume',
    'volatility',
    'price_action',
]);

export const DEFAULT_PIVOT_ORDER = Object.freeze(['R2', 'R1', 'PP', 'S1', 'S2']);
