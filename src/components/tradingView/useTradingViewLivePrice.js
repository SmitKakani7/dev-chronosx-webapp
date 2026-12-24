'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { toTradingViewSymbol } from './tradingViewSymbols';

const PING_INTERVAL_MS = 25000;
const RECONNECT_BASE_MS = 1000;
const RECONNECT_MAX_MS = 10000;
const STOP_IDLE_DELAY_MS = 250;

/**
 * Normalizes symbols for quote lookup.
 */
function cleanSymbolKey(sym) {
    if (!sym) return 'XAUUSD';
    return String(sym).toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Builds the backend TradingView WebSocket URL from NEXT_PUBLIC_WS_URL.
 * Automatically upgrades ws:// / http:// to wss:// on HTTPS pages.
 */
export function getTradingViewWsUrl() {
    const rawBase = (process.env.NEXT_PUBLIC_WS_URL || '').replace(/\/+$/, '');
    if (!rawBase) {
        return '';
    }

    let base = rawBase.replace(/\/live$/i, '').replace(/\/strategy$/i, '').replace(/\/tradingview$/i, '');
    const isHttpsPage = typeof window !== 'undefined' && window.location.protocol === 'https:';
    const isTunnelHost = /ngrok(-free)?\.(dev|app|io)|devtunnels\.ms/i.test(base);

    if (isHttpsPage || isTunnelHost) {
        base = base.replace(/^ws:\/\//i, 'wss://').replace(/^http:\/\//i, 'wss://');
    } else {
        base = base.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
    }

    return `${base}/tradingview`;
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

// ============================================================================
// SINGLETON REAL-TIME BACKEND WEBSOCKET PRICE ENGINE
// (Shared across Landing, Dashboard, Assistant, Signals)
// ============================================================================

const listeners = new Set();
let sharedQuotes = {};
let isEngineRunning = false;
let wsInstance = null;
let pingTimer = null;
let reconnectTimer = null;
let stopIdleTimer = null;
let reconnectAttempt = 0;

function notifyListeners() {
    const snapshot = { ...sharedQuotes };
    listeners.forEach((listener) => {
        try {
            listener(snapshot);
        } catch (_) {}
    });
}

function storeQuoteUnderAllKeys(quote) {
    if (!quote || !quote.price) return false;
    const plain = quote.tvSymbol && quote.tvSymbol.includes(':')
        ? quote.tvSymbol.split(':')[1]
        : cleanSymbolKey(quote.symbol);

    const current = sharedQuotes[plain] || sharedQuotes[quote.symbol];
    const hasChanged = !current || current.price !== quote.price || current.changePercent !== quote.changePercent;

    if (quote.symbol) sharedQuotes[quote.symbol] = { ...quote };
    if (quote.tvSymbol) sharedQuotes[quote.tvSymbol] = { ...quote };
    if (plain) sharedQuotes[plain] = { ...quote };

    return hasChanged;
}

function replaceQuotesSnapshot(quotes) {
    if (!quotes || typeof quotes !== 'object') return false;
    sharedQuotes = { ...quotes };
    return Object.keys(sharedQuotes).length > 0;
}

function clearPingTimer() {
    if (pingTimer) {
        clearInterval(pingTimer);
        pingTimer = null;
    }
}

function clearReconnectTimer() {
    if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
    }
}

function clearStopIdleTimer() {
    if (stopIdleTimer) {
        clearTimeout(stopIdleTimer);
        stopIdleTimer = null;
    }
}

function safeCloseWs(ws) {
    if (!ws) return;
    try {
        if (ws.readyState === WebSocket.OPEN) {
            ws.close();
        } else if (ws.readyState === WebSocket.CONNECTING) {
            ws.onopen = () => {
                try { ws.close(); } catch (_) {}
            };
            ws.onmessage = null;
            ws.onerror = null;
            ws.onclose = null;
        }
    } catch (_) {}
}

function scheduleReconnect() {
    if (!isEngineRunning || reconnectTimer || typeof window === 'undefined') return;
    const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * Math.pow(2, reconnectAttempt));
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
        console.warn('[TradingViewWS] NEXT_PUBLIC_WS_URL is not configured.');
        return;
    }

    try {
        const ws = new WebSocket(wsUrl);
        wsInstance = ws;

        ws.onopen = () => {
            if (wsInstance !== ws) return;
            reconnectAttempt = 0;
            clearReconnectTimer();

            // Client heartbeat ping every 25s
            clearPingTimer();
            pingTimer = setInterval(() => {
                if (wsInstance === ws && ws.readyState === WebSocket.OPEN) {
                    try {
                        ws.send(JSON.stringify({ action: 'ping' }));
                    } catch (_) {}
                }
            }, PING_INTERVAL_MS);
        };

        ws.onmessage = (event) => {
            if (wsInstance !== ws) return;
            try {
                const msg = JSON.parse(event.data);
                if (!msg) return;

                if (msg.type === 'snapshot' && msg.quotes) {
                    if (replaceQuotesSnapshot(msg.quotes)) {
                        notifyListeners();
                    }
                    return;
                }

                if (msg.type === 'tick' && msg.quote) {
                    if (storeQuoteUnderAllKeys(msg.quote)) {
                        notifyListeners();
                    }
                    return;
                }

                if (msg.type === 'pong') {
                    return;
                }

                if (msg.type === 'error') {
                    console.warn('[TradingViewWS]', msg.message || 'Upstream TradingView feed temporarily unavailable');
                }
            } catch (_) {
                // Ignore malformed frames
            }
        };

        ws.onerror = () => {
            if (wsInstance !== ws) return;
            try { ws.close(); } catch (_) {}
        };

        ws.onclose = () => {
            if (wsInstance !== ws) return;
            clearPingTimer();
            wsInstance = null;
            if (isEngineRunning) {
                scheduleReconnect();
            }
        };
    } catch (_) {
        clearPingTimer();
        wsInstance = null;
        scheduleReconnect();
    }
}

function handleVisibilityChange() {
    if (typeof document === 'undefined' || !isEngineRunning) return;
    if (!document.hidden) {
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
    clearStopIdleTimer();
    if (isEngineRunning || typeof window === 'undefined') return;
    isEngineRunning = true;

    document.addEventListener('visibilitychange', handleVisibilityChange);
    connectWebSocket();
}

function stopEngine() {
    clearStopIdleTimer();
    if (!isEngineRunning) return;
    isEngineRunning = false;
    clearPingTimer();
    clearReconnectTimer();
    reconnectAttempt = 0;

    if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    }

    if (wsInstance) {
        const ws = wsInstance;
        wsInstance = null;
        safeCloseWs(ws);
    }
}

function subscribeQuotes(callback) {
    if (typeof callback !== 'function') return () => {};
    clearStopIdleTimer();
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
            clearStopIdleTimer();
            // Defer close briefly so React StrictMode remounts / quick route transitions reuse the socket
            stopIdleTimer = setTimeout(() => {
                stopIdleTimer = null;
                if (listeners.size === 0) {
                    stopEngine();
                }
            }, STOP_IDLE_DELAY_MS);
        }
    };
}

// ============================================================================
// PUBLIC HOOKS
// ============================================================================

/**
 * Real-Time TradingView Live Price Hook
 * Connected directly to the backend TradingView WebSocket (${NEXT_PUBLIC_WS_URL}/tradingview).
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
 * Watchlist live price hook directly connected to the backend TradingView WebSocket singleton.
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
            } catch (_) {}
        }
    }, []);

    return { quotes, loading, refreshQuotes };
}
