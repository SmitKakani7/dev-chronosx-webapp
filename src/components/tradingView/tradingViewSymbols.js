// TradingView Standard Symbols mapping for existing TraderMaster currency pairs and commodities

export const TRADINGVIEW_PAIR_MAP = {
    // Commodities
    'XAUUSD': 'OANDA:XAUUSD',
    'XAU/USD': 'OANDA:XAUUSD',
    'GOLD': 'OANDA:XAUUSD',

    // Major Forex Pairs
    'EURUSD': 'FX:EURUSD',
    'EUR/USD': 'FX:EURUSD',
    'GBPUSD': 'FX:GBPUSD',
    'GBP/USD': 'FX:GBPUSD',
    'GBPJPY': 'FX:GBPJPY',
    'GBP/JPY': 'FX:GBPJPY',
    'EURJPY': 'FX:EURJPY',
    'EUR/JPY': 'FX:EURJPY',
    'USDCAD': 'FX:USDCAD',
    'USD/CAD': 'FX:USDCAD',

    // Additional Pairs
    'USDJPY': 'FX:USDJPY',
    'USD/JPY': 'FX:USDJPY',
    'AUDUSD': 'FX:AUDUSD',
    'AUD/USD': 'FX:AUDUSD',
    'USDCHF': 'FX:USDCHF',
    'USD/CHF': 'FX:USDCHF',
    'NZDUSD': 'FX:NZDUSD',
    'NZD/USD': 'FX:NZDUSD',

    // Crypto Pairs
    'BTCUSD': 'BINANCE:BTCUSDT',
    'BTC/USD': 'BINANCE:BTCUSDT',
    'BTCUSDT': 'BINANCE:BTCUSDT',
    'ETHUSD': 'BINANCE:ETHUSDT',
    'ETH/USD': 'BINANCE:ETHUSDT',
    'ETHUSDT': 'BINANCE:ETHUSDT',
};

/**
 * Standard 6 major pairs actively used across TraderMaster
 */
export const EXISTING_TRADERMASTER_PAIRS = [
    { symbol: 'XAUUSD', pair_name: 'XAU/USD', display_name: 'Gold / U.S. Dollar', tvSymbol: 'OANDA:XAUUSD', category: 'Commodities' },
    { symbol: 'EURUSD', pair_name: 'EUR/USD', display_name: 'Euro / U.S. Dollar', tvSymbol: 'FX:EURUSD', category: 'Forex' },
    { symbol: 'GBPUSD', pair_name: 'GBP/USD', display_name: 'British Pound / U.S. Dollar', tvSymbol: 'FX:GBPUSD', category: 'Forex' },
    { symbol: 'GBPJPY', pair_name: 'GBP/JPY', display_name: 'British Pound / Japanese Yen', tvSymbol: 'FX:GBPJPY', category: 'Forex' },
    { symbol: 'EURJPY', pair_name: 'EUR/JPY', display_name: 'Euro / Japanese Yen', tvSymbol: 'FX:EURJPY', category: 'Forex' },
    { symbol: 'USDCAD', pair_name: 'USD/CAD', display_name: 'U.S. Dollar / Canadian Dollar', tvSymbol: 'FX:USDCAD', category: 'Forex' },
];

/**
 * Convert any symbol representation into a valid TradingView ticker
 */
export function toTradingViewSymbol(symbol) {
    if (!symbol) return 'OANDA:XAUUSD';
    const clean = String(symbol).trim().toUpperCase();
    const withoutSlash = clean.replace('/', '');

    if (TRADINGVIEW_PAIR_MAP[clean]) return TRADINGVIEW_PAIR_MAP[clean];
    if (TRADINGVIEW_PAIR_MAP[withoutSlash]) return TRADINGVIEW_PAIR_MAP[withoutSlash];

    if (clean.includes('XAU') || clean.includes('GOLD')) return 'OANDA:XAUUSD';
    if (clean.includes('BTC')) return 'BINANCE:BTCUSDT';
    if (clean.includes('ETH')) return 'BINANCE:ETHUSDT';

    return `FX:${withoutSlash}`;
}

/**
 * Convert timeframe string to TradingView interval
 */
export function toTradingViewInterval(tf) {
    if (!tf) return '15';
    const clean = String(tf).trim().toLowerCase();
    switch (clean) {
        case '1m':
        case '1':
            return '1';
        case '5m':
        case '5':
            return '5';
        case '15m':
        case '15':
            return '15';
        case '30m':
        case '30':
            return '30';
        case '1h':
        case 'h1':
        case '60':
            return '60';
        case '4h':
        case 'h4':
        case '240':
            return '240';
        case '1d':
        case 'd':
        case 'd1':
            return 'D';
        case '1w':
        case 'w':
        case 'w1':
            return 'W';
        default:
            return '15';
    }
}


export const EXISTING_CHRONOSX_PAIRS = EXISTING_TRADERMASTER_PAIRS;
