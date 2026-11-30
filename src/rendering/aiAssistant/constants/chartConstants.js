import React from 'react';

export const DEFAULT_INDICATOR_CONFIGS = {
    ema10: { length: 10, source: 'close', color: '#00E5FF', lineWidth: 1.5 },
    ema20: { length: 20, source: 'close', color: '#38BDF8', lineWidth: 1.5 },
    ema50: { length: 50, source: 'close', color: '#AA00FF', lineWidth: 1.5 },
    bollinger: { length: 20, stdDev: 2, source: 'close', color: 'rgba(24, 201, 139, 0.7)', lineWidth: 1 },
    pivot: { type: 'Standard', pColor: '#38BDF8', rColor: '#EF5350', sColor: '#26A69A', lineWidth: 1 },
    rsi: { length: 14, overbought: 70, oversold: 30, color: '#AA00FF', lineWidth: 1.8 },
    macd: { fast: 12, slow: 26, signal: 9, macdColor: '#00E5FF', signalColor: '#38BDF8', lineWidth: 1.8 },
    stochastic: { kPeriod: 14, dPeriod: 3, smooth: 3, kColor: '#00E5FF', dColor: '#38BDF8', lineWidth: 1.8 },
};

export const SYMBOL_DATABASE = [
    { symbol: 'Market Overview', name: 'General Market & Macro Insights', category: 'all' },
    { symbol: 'XAU/USD', name: 'Gold / US Dollar', category: 'commodities' },
    { symbol: 'EUR/USD', name: 'Euro / US Dollar', category: 'forex' },
    { symbol: 'GBP/USD', name: 'British Pound / US Dollar', category: 'forex' },
    { symbol: 'GBP/JPY', name: 'British Pound / Japanese Yen', category: 'forex' },
    { symbol: 'EUR/JPY', name: 'Euro / Japanese Yen', category: 'forex' },
    { symbol: 'USD/CAD', name: 'US Dollar / Canadian Dollar', category: 'forex' },
];

export const PAIR_GROUPS = [
    {
        label: 'COMMODITIES',
        pairs: ['XAU/USD'],
    },
    {
        label: 'FOREX MAJORS & CROSSES',
        pairs: ['EUR/USD', 'GBP/USD', 'GBP/JPY', 'EUR/JPY', 'USD/CAD'],
    },
];

export const ALL_PAIRS = ['Market Overview', 'XAU/USD', 'EUR/USD', 'GBP/USD', 'GBP/JPY', 'EUR/JPY', 'USD/CAD'];

export const TIMEFRAMES = [
    { label: '1m', value: '1m' },
    { label: '5m', value: '5m' },
    { label: '15m', value: '15m' },
    { label: '30m', value: '30m' },
    { label: '1h', value: '1h' },
    // { label: '4h', value: '4h' },
    { label: '1d', value: '1d' },
];

export const CHART_TYPES = [
    { label: 'Candlestick', value: 'candlestick' },
    { label: 'Line', value: 'line' },
    { label: 'Area', value: 'area' },
];

export const DEFAULT_MAIN_OVERLAYS = [
    // EMA Presets
    { id: 'ema_20',  name: 'EMA 20',  type: 'EMA', length: 20,  period: 20,  color: '#38BDF8', source: 'close', lineWidth: 1.5, visible: true },
    { id: 'ema_50',  name: 'EMA 50',  type: 'EMA', length: 50,  period: 50,  color: '#AA00FF', source: 'close', lineWidth: 1.5, visible: false },
    { id: 'ema_200', name: 'EMA 200', type: 'EMA', length: 200, period: 200, color: '#FF1744', source: 'close', lineWidth: 1.5, visible: true },
    // SMA Presets
    { id: 'sma_20',  name: 'SMA 20',  type: 'SMA', length: 20,  period: 20,  color: '#00E5FF', source: 'close', lineWidth: 1.5, visible: false },
    { id: 'sma_50',  name: 'SMA 50',  type: 'SMA', length: 50,  period: 50,  color: '#FF9100', source: 'close', lineWidth: 1.5, visible: false },
    { id: 'sma_200', name: 'SMA 200', type: 'SMA', length: 200, period: 200, color: '#00E676', source: 'close', lineWidth: 1.5, visible: false },
];

export const MA_COLOR_PALETTE = ['#38BDF8', '#00E5FF', '#AA00FF', '#0284C7', '#FF1744', '#00E676', '#26A69A', '#E91E63', '#18C98B'];

export const DEFAULT_ACTIVE_INDICATORS = {
    bollinger: false,
    pivot: false,
    rsi: false,
    macd: false,
    stochastic: false,
};

