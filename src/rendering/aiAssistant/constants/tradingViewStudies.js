'use client';

/**
 * Comprehensive TradingView Built-In Studies and Technical Indicators
 * Compatible with TradingView embed-widget-advanced-chart
 */

export const STUDY_CATEGORIES = [
    { id: 'all', label: 'All' },
    { id: 'trend', label: 'Trend' },
    { id: 'momentum', label: 'Momentum' },
    { id: 'volatility', label: 'Volatility' },
    { id: 'volume', label: 'Volume' }
];

export const TRADINGVIEW_STUDIES = [
    // --- Trend & Moving Averages ---
    {
        id: 'STD;EMA',
        name: 'EMA',
        fullName: 'Exponential Moving Average',
        category: 'trend',
        keywords: ['ema', 'exponential', 'moving average', 'trend']
    },
    {
        id: 'STD;SMA',
        name: 'SMA',
        fullName: 'Simple Moving Average',
        category: 'trend',
        keywords: ['sma', 'simple', 'moving average', 'ma']
    },
    {
        id: 'STD;WMA',
        name: 'WMA',
        fullName: 'Weighted Moving Average',
        category: 'trend',
        keywords: ['wma', 'weighted', 'moving average']
    },
    {
        id: 'STD;VWMA',
        name: 'VWMA',
        fullName: 'Volume Weighted Moving Average',
        category: 'trend',
        keywords: ['vwma', 'volume weighted', 'moving average']
    },
    {
        id: 'STD;HMA',
        name: 'HMA',
        fullName: 'Hull Moving Average',
        category: 'trend',
        keywords: ['hma', 'hull', 'moving average']
    },
    {
        id: 'STD;Supertrend',
        name: 'Supertrend',
        fullName: 'Supertrend ATR Trailing Stop',
        category: 'trend',
        keywords: ['supertrend', 'atr trailing stop', 'trend']
    },
    {
        id: 'STD;Ichimoku_Cloud',
        name: 'Ichimoku Cloud',
        fullName: 'Ichimoku Kinko Hyo',
        category: 'trend',
        keywords: ['ichimoku', 'cloud', 'tenkan', 'kijun', 'span']
    },
    {
        id: 'STD;Parabolic_SAR',
        name: 'Parabolic SAR',
        fullName: 'Parabolic Stop and Reverse',
        category: 'trend',
        keywords: ['psar', 'parabolic', 'sar', 'stop and reverse']
    },
    {
        id: 'STD;Zig_Zag',
        name: 'Zig Zag',
        fullName: 'Zig Zag Swing High/Low',
        category: 'trend',
        keywords: ['zigzag', 'zig zag', 'swing', 'high low']
    },
    {
        id: 'STD;Pivot_Points_Standard',
        name: 'Pivot Points',
        fullName: 'Pivot Points Standard',
        category: 'trend',
        keywords: ['pivot', 'points', 'support', 'resistance', 'floor']
    },

    // --- Oscillators & Momentum ---
    {
        id: 'STD;RSI',
        name: 'RSI',
        fullName: 'Relative Strength Index',
        category: 'momentum',
        keywords: ['rsi', 'relative strength index', 'oscillator', 'overbought', 'oversold']
    },
    {
        id: 'STD;MACD',
        name: 'MACD',
        fullName: 'Moving Average Con/Div',
        category: 'momentum',
        keywords: ['macd', 'moving average convergence divergence', 'signal', 'histogram']
    },
    {
        id: 'STD;Stochastic',
        name: 'Stochastic',
        fullName: 'Stochastic Oscillator (%K, %D)',
        category: 'momentum',
        keywords: ['stoch', 'stochastic', 'k', 'd', 'momentum']
    },
    {
        id: 'STD;Stochastic_RSI',
        name: 'Stoch RSI',
        fullName: 'Stochastic RSI',
        category: 'momentum',
        keywords: ['stoch rsi', 'stochastic rsi', 'momentum']
    },
    {
        id: 'STD;Commodity_Channel_Index',
        name: 'CCI',
        fullName: 'Commodity Channel Index',
        category: 'momentum',
        keywords: ['cci', 'commodity channel index', 'cyclical']
    },
    {
        id: 'STD;Williams_%R',
        name: 'Williams %R',
        fullName: 'Williams Percent Range',
        category: 'momentum',
        keywords: ['williams', '%r', 'percent range', 'overbought']
    },
    {
        id: 'STD;Awesome_Oscillator',
        name: 'Awesome Osc',
        fullName: 'Awesome Oscillator (AO)',
        category: 'momentum',
        keywords: ['ao', 'awesome', 'oscillator', 'bill williams']
    },
    {
        id: 'STD;Momentum',
        name: 'Momentum',
        fullName: 'Price Momentum Oscillator',
        category: 'momentum',
        keywords: ['mom', 'momentum', 'velocity']
    },
    {
        id: 'STD;Rate_of_Change',
        name: 'ROC',
        fullName: 'Rate of Change',
        category: 'momentum',
        keywords: ['roc', 'rate of change', 'speed']
    },
    {
        id: 'STD;Directional_Movement',
        name: 'DMI / ADX',
        fullName: 'Directional Movement Index',
        category: 'momentum',
        keywords: ['dmi', 'adx', 'directional movement', 'trend strength']
    },
    {
        id: 'STD;Aroon',
        name: 'Aroon',
        fullName: 'Aroon Trend Strength',
        category: 'momentum',
        keywords: ['aroon', 'aroon up', 'aroon down']
    },
    {
        id: 'STD;TRIX',
        name: 'TRIX',
        fullName: 'Triple Exponential Smoothed',
        category: 'momentum',
        keywords: ['trix', 'triple exponential']
    },
    {
        id: 'STD;Ultimate_Oscillator',
        name: 'Ultimate Osc',
        fullName: 'Ultimate Oscillator',
        category: 'momentum',
        keywords: ['ultimate', 'oscillator', 'williams']
    },

    // --- Volatility & Channels ---
    {
        id: 'STD;Bollinger_Bands',
        name: 'Bollinger Bands',
        fullName: 'Bollinger Bands (20, 2)',
        category: 'volatility',
        keywords: ['bb', 'bollinger', 'bands', 'squeeze', 'volatility']
    },
    {
        id: 'STD;Bollinger_Bands_%B',
        name: 'Bollinger %B',
        fullName: 'Bollinger Bands %B',
        category: 'volatility',
        keywords: ['%b', 'bollinger', 'bandwidth']
    },
    {
        id: 'STD;Bollinger_Bands_Width',
        name: 'BB Width',
        fullName: 'Bollinger Bands Bandwidth',
        category: 'volatility',
        keywords: ['bandwidth', 'bb width', 'volatility']
    },
    {
        id: 'STD;Average_True_Range',
        name: 'ATR',
        fullName: 'Average True Range',
        category: 'volatility',
        keywords: ['atr', 'average true range', 'volatility', 'stop loss']
    },
    {
        id: 'STD;Keltner_Channels',
        name: 'Keltner Channels',
        fullName: 'Keltner Channels Envelope',
        category: 'volatility',
        keywords: ['keltner', 'channels', 'envelope', 'ema atr']
    },
    {
        id: 'STD;Donchian_Channels',
        name: 'Donchian Channels',
        fullName: 'Donchian High/Low Channels',
        category: 'volatility',
        keywords: ['donchian', 'channels', 'turtle', 'breakout']
    },
    {
        id: 'STD;Historical_Volatility',
        name: 'Historical Vol',
        fullName: 'Historical Volatility',
        category: 'volatility',
        keywords: ['hv', 'historical volatility', 'annualized']
    },
    {
        id: 'STD;Standard_Deviation',
        name: 'Std Dev',
        fullName: 'Standard Deviation Volatility',
        category: 'volatility',
        keywords: ['std dev', 'standard deviation', 'dispersion']
    },

    // --- Volume & Flow ---
    {
        id: 'STD;Volume',
        name: 'Volume',
        fullName: 'Volume with 20-MA',
        category: 'volume',
        keywords: ['volume', 'vol', 'turnover']
    },
    {
        id: 'STD;VWAP',
        name: 'VWAP',
        fullName: 'Volume Weighted Average Price',
        category: 'volume',
        keywords: ['vwap', 'volume weighted', 'benchmark', 'intraday']
    },
    {
        id: 'STD;On_Balance_Volume',
        name: 'OBV',
        fullName: 'On-Balance Volume',
        category: 'volume',
        keywords: ['obv', 'on balance volume', 'flow', 'granville']
    },
    {
        id: 'STD;Chaikin_Money_Flow',
        name: 'CMF',
        fullName: 'Chaikin Money Flow',
        category: 'volume',
        keywords: ['cmf', 'chaikin', 'money flow', 'accumulation']
    },
    {
        id: 'STD;Money_Flow_Index',
        name: 'MFI',
        fullName: 'Money Flow Index (Volume RSI)',
        category: 'volume',
        keywords: ['mfi', 'money flow index', 'volume rsi']
    },
    {
        id: 'STD;Accumulation/Distribution',
        name: 'A/D Line',
        fullName: 'Accumulation / Distribution Line',
        category: 'volume',
        keywords: ['ad', 'accumulation', 'distribution', 'williams']
    },
    {
        id: 'STD;Chaikin_Oscillator',
        name: 'Chaikin Osc',
        fullName: 'Chaikin Volume Oscillator',
        category: 'volume',
        keywords: ['chaikin', 'oscillator', 'volume']
    },
    {
        id: 'STD;Price_Volume_Trend',
        name: 'PVT',
        fullName: 'Price Volume Trend',
        category: 'volume',
        keywords: ['pvt', 'price volume trend']
    }
];

export const AVAILABLE_STUDIES = TRADINGVIEW_STUDIES;
