'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toTradingViewSymbol } from './tradingViewSymbols';

const DEFAULT_TV_WS_PATH = '/api/tradingview/ws';
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 15000;
const FALLBACK_POLL_MS = 1500;
const MAX_WS_HANDSHAKE_FAILURES = 2;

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
 * Resolves the TradingView WebSocket URL from environment configuration (no host hardcoding):
 * 1. If NEXT_PUBLIC_TRADINGVIEW_WS_ENABLED === 'false', disables WS and uses HTTP fallback immediately.
 * 2. If NEXT_PUBLIC_TRADINGVIEW_WS_URL is set, connects directly to that endpoint (auto-upgrades ws:// to wss:// on HTTPS).
 * 3. Otherwise connects to same-origin `${ws|wss}://${window.location.host}${NEXT_PUBLIC_TRADINGVIEW_WS_PATH || '/api/tradingview/ws'}`.
 */
function getTradingViewWsUrl() {
    if (process.env.NEXT_PUBLIC_TRADINGVIEW_WS_ENABLED === 'false') {
        return '';
    }

    const customUrl = (process.env.NEXT_PUBLIC_TRADINGVIEW_WS_URL || '').trim();
    if (customUrl) {
        if (typeof window !== 'undefined' && window.location.protocol === 'https:' && customUrl.startsWith('ws://')) {
            return customUrl.replace(/^ws:\/\//, 'wss://');
        }
        return customUrl;
    }

    if (typeof window === 'undefined') return '';
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsPath = (process.env.NEXT_PUBLIC_TRADINGVIEW_WS_PATH || DEFAULT_TV_WS_PATH).trim();
    const normalizedPath = wsPath.startsWith('/') ? wsPath : `/${wsPath}`;
    return `${protocol}//${window.location.host}${normalizedPath}`;
}

/**
 * Fetch all standard watchlist pair quotes directly from our internal HTTP fallback route.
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
// SINGLETON REAL-TIME WEBSOCKET PRICE ENGINE
// (Unified across Landing, Dashboard, Assistant, Signals)
// ============================================================================

const listeners = new Set();
let sharedQuotes = {};
let isEngineRunning = false;
let wsInstance = null;
let reconnectTimer = null;
let reconnectAttempt = 0;
let handshakeFailures = 0;
let fallbackInFlight = false;
let fallbackPollTimer = null;
let usingHttpFallback = false;

function notifyListeners() {
    const snapshot = { ...sharedQuotes };
    listeners.forEach((listener) => {
        try {
            listener(snapshot);
        } catch (_) {}
    });
}

function mergeQuotesMap(fresh) {
    if (!fresh || typeof fresh !== 'object') return false;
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
    return hasChanged;
}

function applySingleQuote(quote) {
    if (!quote || !quote.price) return false;
    const plain = cleanSymbolKey(quote.symbol);
    const std = quote.symbol;
    const tvSym = quote.tvSymbol;

    const current = sharedQuotes[plain] || sharedQuotes[std];
    const hasChanged = !current || current.price !== quote.price || current.changePercent !== quote.changePercent;

    if (std) sharedQuotes[std] = { ...quote };
    if (plain) sharedQuotes[plain] = { ...quote };
    if (tvSym) sharedQuotes[tvSym] = { ...quote };

    return hasChanged;
}

async function fetchHttpFallback() {
    if (fallbackInFlight) return;
    fallbackInFlight = true;
    try {
        const fresh = await fetchTradingViewWatchlistQuotes();
        if (fresh && mergeQuotesMap(fresh)) {
            notifyListeners();
        }
    } catch (_) {
    } finally {
        fallbackInFlight = false;
    }
}

function startHttpFallbackPolling() {
    if (fallbackPollTimer || typeof window === 'undefined' || !isEngineRunning) return;
    usingHttpFallback = true;
    fetchHttpFallback();
    fallbackPollTimer = setInterval(() => {
        if (!document.hidden && isEngineRunning) {
            fetchHttpFallback();
        }
    }, FALLBACK_POLL_MS);
}

function stopHttpFallbackPolling() {
    if (fallbackPollTimer) {
        clearInterval(fallbackPollTimer);
        fallbackPollTimer = null;
    }
    usingHttpFallback = false;
}

function clearReconnectTimer() {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

function scheduleReconnect() {
    if (!isEngineRunning || reconnectTimer || usingHttpFallback || typeof window === 'undefined') return;
    const delay = Math.min(RECONNECT_BASE_MS * Math.pow(2, reconnectAttempt), RECONNECT_MAX_MS);
    reconnectAttempt += 1;
    reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        if (isEngineRunning) {
            connectWebSocket();
        }
    }, delay);
}

function connectWebSocket() {
    if (!isEngineRunning || typeof window === 'undefined') return;
    if (wsInstance && (wsInstance.readyState === WebSocket.CONNECTING || wsInstance.readyState === WebSocket.OPEN)) {
        return;
    }

    const wsUrl = getTradingViewWsUrl();
    if (!wsUrl) {
        startHttpFallbackPolling();
        return;
    }

    let didOpen = false;

    try {
        const ws = new WebSocket(wsUrl);
        wsInstance = ws;

        ws.onopen = () => {
            if (wsInstance !== ws) return;
            didOpen = true;
            handshakeFailures = 0;
            reconnectAttempt = 0;
            clearReconnectTimer();
            stopHttpFallbackPolling();
        };

        ws.onmessage = (event) => {
            if (wsInstance !== ws) return;
            try {
                const payload = JSON.parse(event.data);
                if (!payload) return;

                if (payload.type === 'snapshot' && payload.quotes) {
                    const hasQuotes = Object.keys(payload.quotes).length > 0;
                    if (hasQuotes) {
                        if (mergeQuotesMap(payload.quotes)) {
                            notifyListeners();
                        }
                    } else if (Object.keys(sharedQuotes).length === 0) {
                        fetchHttpFallback();
                    }
                    return;
                }

                if (payload.type === 'tick' && payload.quote) {
                    if (applySingleQuote(payload.quote)) {
                        notifyListeners();
                    }
                }
            } catch (_) {}
        };

        ws.onerror = () => {
            if (wsInstance !== ws) return;
            if (Object.keys(sharedQuotes).length === 0) {
                fetchHttpFallback();
            }
        };

        ws.onclose = () => {
            if (wsInstance !== ws) return;
            wsInstance = null;
            if (!isEngineRunning) return;

            if (!didOpen) {
                handshakeFailures += 1;
                if (handshakeFailures >= MAX_WS_HANDSHAKE_FAILURES) {
                    // Server does not support WS upgrade (e.g. serverless/proxy 404) — switch cleanly to HTTP fallback
                    startHttpFallbackPolling();
                    return;
                }
            }
            scheduleReconnect();
        };
    } catch (_) {
        wsInstance = null;
        startHttpFallbackPolling();
    }
}

function handleVisibilityChange() {
    if (typeof document === 'undefined' || !isEngineRunning) return;
    if (!document.hidden) {
        if (usingHttpFallback) {
            fetchHttpFallback();
            return;
        }
        if (!wsInstance || wsInstance.readyState !== WebSocket.OPEN) {
            clearReconnectTimer();
            reconnectAttempt = 0;
            connectWebSocket();
        } else {
            try {
                wsInstance.send(JSON.stringify({ action: 'snapshot' }));
            } catch (_) {}
        }
    }
}

function startEngine() {
    if (isEngineRunning || typeof window === 'undefined') return;
    isEngineRunning = true;

    document.addEventListener('visibilitychange', handleVisibilityChange);
    connectWebSocket();
}

function stopEngine() {
    if (!isEngineRunning) return;
    isEngineRunning = false;
    clearReconnectTimer();
    stopHttpFallbackPolling();
    reconnectAttempt = 0;
    handshakeFailures = 0;

    if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    if (wsInstance) {
        const ws = wsInstance;
        wsInstance = null;
        try {
            ws.close();
        } catch (_) {}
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
 * Synchronizes external UI prices to the exact active quote on the TradingView chart
 * via the singleton WebSocket connection (/api/tradingview/ws).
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
 * Watchlist live price hook directly connected to TradingView WebSocket singleton engine.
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
        if (wsInstance && wsInstance.readyState === WebSocket.OPEN) {
            try {
                wsInstance.send(JSON.stringify({ action: 'snapshot' }));
                return;
            } catch (_) {}
        }
        fetchHttpFallback();
    }, []);

    return { quotes, loading, refreshQuotes };
}
