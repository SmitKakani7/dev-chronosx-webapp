export const VALID_ENGINE_PAIRS = new Set(['EURUSD', 'GBPUSD', 'EURJPY', 'GBPJPY', 'USDCAD', 'XAUUSD']);

export const VALID_ENGINE_INDICATORS = new Set([
    'ema', 'sma', 'close', 'open', 'high', 'low', 'volume', 'rsi',
    'macd', 'macd_signal', 'macd_hist', 'bbands_lower', 'bbands_upper',
    'bbands_middle', 'supertrend', 'stoch', 'stoch_d', 'atr', 'constant',
    'hl2', 'hlc3', 'ohlc4', 'swma', 'vwap', 'adx', 'cci', 'mfi', 'williams_r'
]);

export const OSCILLATORS = new Set(['rsi', 'stoch', 'stoch_d', 'atr', 'cci', 'mfi', 'williams_r', 'willr']);
export const PRICE_INDICATORS = new Set(['close', 'open', 'high', 'low', 'ema', 'sma', 'bbands_lower', 'bbands_upper', 'bbands_middle', 'supertrend', 'swma', 'vwap', 'hl2', 'hlc3', 'ohlc4']);

/**
 * Canonical timeframe normalizer (aligns frontend inputs to backend VALID_TIMEFRAMES)
 */
export function normalizeTimeframe(tf) {
    if (!tf) return '15min';
    const raw = String(tf).trim().toLowerCase();
    if (['1m', '1min', 'm1'].includes(raw)) return '5min';
    if (['5m', '5min', 'm5'].includes(raw)) return '5min';
    if (['15m', '15min', 'm15'].includes(raw)) return '15min';
    if (['30m', '30min', 'm30'].includes(raw)) return '30min';
    if (['1h', '60m', '60min', '1hour', 'h1'].includes(raw)) return '60min';
    if (['2h', '2hour', '2hours'].includes(raw)) return '2hours';
    if (['4h', '4hour', '4hours'].includes(raw)) return '4hours';
    if (['1d', '1day', 'daily', 'd1'].includes(raw)) return '1day';
    return raw;
}

/**
 * Normalizes trading asset symbol to supported engine pair
 */
export function normalizeSymbol(sym) {
    if (!sym) return 'EURUSD';
    const raw = Array.isArray(sym) ? sym[0] : sym;
    const clean = String(raw || '').toUpperCase().replace(/[\/\-_\s]/g, '').trim();
    if (VALID_ENGINE_PAIRS.has(clean)) return clean;
    if (clean.includes('XAU') || clean.includes('GOLD')) return 'XAUUSD';
    if (clean.includes('JPY')) return clean.includes('GBP') ? 'GBPJPY' : 'EURJPY';
    if (clean.includes('GBP')) return 'GBPUSD';
    if (clean.includes('CAD')) return 'USDCAD';
    return 'EURUSD';
}

