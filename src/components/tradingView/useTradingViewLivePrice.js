'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toTradingViewSymbol } from './tradingViewSymbols';

/**
 * Normalizes symbols for quote lookup.
 */
function cleanSymbolKey(sym) {
    if (!sym) return 'XAUUSD';
    return String(sym).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Resolves a quote object from the quotes dictionary matching multiple symbol aliases.
 */
function resolveQuote(quotes, symbol) {
    if (!quotes || typeof quotes !== 'object') return null;
    const clean = cleanSymbolKey(symbol);
    if (quotes[symbol]) return quotes[symbol];
    if (quotes[clean]) return quotes[clean];

    const tvSym = toTradingViewSymbol(symbol);
    if (quotes[tvSym]) return quotes[tvSym];

    if (clean.includes('XAU') || clean.includes('GOLD')) return quotes['XAUUSD'] || quotes['XAU/USD'] || quotes['OANDA:XAUUSD'];
    if (clean.includes('EURUSD')) return quotes['EURUSD'] || quotes['EUR/USD'] || quotes['FX:EURUSD'];
    if (clean.includes('GBPUSD')) return quotes['GBPUSD'] || quotes['GBP/USD'] || quotes['FX:GBPUSD'];
    if (clean.includes('GBPJPY')) return quotes['GBPJPY'] || quotes['GBP/JPY'] || quotes['FX:GBPJPY'];
    if (clean.includes('EURJPY')) return quotes['EURJPY'] || quotes['EUR/JPY'] || quotes['FX:EURJPY'];
    if (clean.includes('USDCAD')) return quotes['USDCAD'] || quotes['USD/CAD'] || quotes['FX:USDCAD'];

    return null;
}

/**
 * Fetch all standard watchlist pair quotes directly from our internal proxy route
 * connected to TradingView institutional scanner with sub-second cache.
 */
export async function fetchTradingViewWatchlistQuotes() {
    try {
        const res = await fetch('/api/tradingview/price', { cache: 'no-store' });
        if (res.ok) {
            const json = await res.json();
            if (json?.success && json?.quotes) {
                return json.quotes;
            }
        }
    } catch (_) {}
    return null;
}

export async function fetchTradingViewQuote(symbol = 'OANDA:XAUUSD') {
    try {
        const quotes = await fetchTradingViewWatchlistQuotes();
        if (quotes) {
            return resolveQuote(quotes, symbol);
        }
    } catch (_) {}
    return null;
}

// ============================================================================
// SINGLETON REAL-TIME PRICE ENGINE (Unified across Landing, Dashboard, Assistant, Signals)
// ============================================================================

const listeners = new Set();
let sharedQuotes = {};
let isEngineRunning = false;
let pollingTimer = null;
let isFetching = false;

function notifyListeners() {
    const snapshot = { ...sharedQuotes };
    listeners.forEach((listener) => {
        try {
            listener(snapshot);
        } catch (_) {}
    });
}

async function doServerPoll() {
    if (isFetching) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    isFetching = true;
    try {
        const fresh = await fetchTradingViewWatchlistQuotes();
        if (fresh && Object.keys(fresh).length > 0) {
            let hasChanged = false;
            Object.keys(fresh).forEach((key) => {
                const q = fresh[key];
                if (q && q.price) {
                    const current = sharedQuotes[key];
                    if (!current || current.price !== q.price || current.changePercent !== q.changePercent) {
                        hasChanged = true;
                    }
                    sharedQuotes[key] = { ...q };
                }
            });
            if (hasChanged) {
                notifyListeners();
            }
        }
    } catch (_) {
    } finally {
        isFetching = false;
    }
}

function startEngine() {
    if (isEngineRunning || typeof window === 'undefined') return;
    isEngineRunning = true;

    // Initial immediate poll
    doServerPoll();

    // Authoritative TradingView high-frequency sync loop (400ms interval)
    pollingTimer = setInterval(doServerPoll, 400);
}

function stopEngine() {
    if (!isEngineRunning) return;
    isEngineRunning = false;

    if (pollingTimer) {
        clearInterval(pollingTimer);
        pollingTimer = null;
    }
}

function subscribeQuotes(callback) {
    if (typeof callback !== 'function') return () => {};
    listeners.add(callback);

    if (listeners.size === 1) {
        startEngine();
    }

    if (Object.keys(sharedQuotes).length > 0) {
        try {
            callback({ ...sharedQuotes });
        } catch (_) {}
    }

    return () => {
        listeners.delete(callback);
        if (listeners.size === 0) {
            stopEngine();
        }
    };
}

// ============================================================================
// PUBLIC HOOKS
// ============================================================================

/**
 * Real-Time TradingView Live Price Hook
 * Synchronizes external UI prices to the exact active quote on the TradingView chart.
 * Connected to the global singleton so ALL places show the exact same price at the exact same millisecond.
 */
export function useTradingViewLivePrice(symbol = 'OANDA:XAUUSD', { fallbackPrice = null } = {}) {
    const [quote, setQuote] = useState(() => resolveQuote(sharedQuotes, symbol) || null);
    const [tickDirection, setTickDirection] = useState(null);
    const prevPriceRef = useRef(quote?.price || fallbackPrice);
    const flashTimerRef = useRef(null);

    useEffect(() => {
        const handleQuotesUpdate = (allQuotes) => {
            const currentQuote = resolveQuote(allQuotes, symbol);
            if (!currentQuote || !currentQuote.price) return;

            const currentPrice = currentQuote.price;
            if (prevPriceRef.current !== null && prevPriceRef.current !== undefined && currentPrice !== prevPriceRef.current) {
                setTickDirection(currentPrice > prevPriceRef.current ? 'up' : 'down');
                if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
                flashTimerRef.current = setTimeout(() => {
                    setTickDirection(null);
                }, 400);
            }
            prevPriceRef.current = currentPrice;
            setQuote(currentQuote);
        };

        const unsubscribe = subscribeQuotes(handleQuotesUpdate);

        return () => {
            unsubscribe();
            if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
        };
    }, [symbol]);

    const activePrice = quote?.price ?? fallbackPrice;
    const changePercent = typeof quote?.changePercent === 'number' ? quote.changePercent : 0;
    const changeAbs = typeof quote?.changeAbs === 'number' ? quote.changeAbs : 0;
    const isPositiveChange = quote?.isUp ?? (changePercent >= 0);

    const sign = isPositiveChange ? '+' : '';
    const isGold = String(symbol || '').toUpperCase().includes('XAU') || String(symbol || '').toUpperCase().includes('GOLD');
    const isJpy = String(symbol || '').toUpperCase().includes('JPY');
    const decimals = isGold ? 3 : (isJpy ? 3 : 5);
    const changeAbsFormatted = Math.abs(changeAbs).toFixed(decimals);
    const changePctFormatted = Math.abs(changePercent).toFixed(2);
    const priceChangeText = quote
        ? `${sign}${changeAbsFormatted} (${sign}${changePctFormatted}%)`
        : '';

    return {
        price: activePrice,
        changePercent,
        changeAbs,
        isPositiveChange,
        tickDirection,
        priceChangeText,
        loading: !quote && !fallbackPrice
    };
}

/**
 * Watchlist live price hook directly connected to TradingView singleton engine.
 * Provides real-time synchronization across all pages with zero lag.
 */
export function useTradingViewWatchlistQuotes() {
    const [quotes, setQuotes] = useState(sharedQuotes);
    const [loading, setLoading] = useState(Object.keys(sharedQuotes).length === 0);

    useEffect(() => {
        const handleQuotesUpdate = (allQuotes) => {
            setQuotes(allQuotes);
            setLoading(false);
        };

        const unsubscribe = subscribeQuotes(handleQuotesUpdate);
        return () => unsubscribe();
    }, []);

    const refreshQuotes = useCallback(() => {
        doServerPoll();
    }, []);

    return { quotes, loading, refreshQuotes };
}
