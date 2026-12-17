'use client';

import { getStoredValue, removeStoredValue } from '@/lib/lunarWolfStorage';

const BOT_SESSION_STORAGE_KEY = 'lunarwolf_ai_bot_studio_session';

/**
 * Strips heavy chart candle arrays before storing in localStorage
 * to prevent QuotaExceededError and main UI thread freezes.
 */
function sanitizeResultsForStorage(results) {
    if (!results || typeof results !== 'object') return null;
    const sanitized = { ...results };
    delete sanitized.candles;
    delete sanitized.market_data;
    delete sanitized.plot;
    delete sanitized.stock_data;
    delete sanitized.chart_candles;
    if (Array.isArray(sanitized.data)) {
        sanitized.data = sanitized.data.map(d => {
            if (!d || typeof d !== 'object') return d;
            const copy = { ...d };
            delete copy.candles;
            delete copy.market_data;
            delete copy.plot;
            delete copy.stock_data;
            delete copy.chart_candles;
            return copy;
        });
    }
    return sanitized;
}

/**
 * Save active Bot Builder session state into localStorage
 */
export function saveStudioSession(sessionState) {
    if (typeof window === 'undefined' || !sessionState) return;
    try {
        const {
            sessionId,
            messages = [],
            currentDraft = null,
            currentStrategy = null,
            results = null,
            roundTrips = [],
            executedParams = null,
            symbol = 'XAUUSD',
            interval = '15min',
            fromDate = '',
            toDate = '',
            capital = 10000,
            quantity = 0.01,
            marketMode = 'Forex',
            isBacktestPanelOpen = false
        } = sessionState;

        // Only persist if there is meaningful data to save
        if (messages.length === 0 && !currentDraft && !currentStrategy && !results) {
            return;
        }

        const sanitizedResults = sanitizeResultsForStorage(results);

        const payload = {
            sessionId,
            messages,
            currentDraft,
            currentStrategy,
            results: sanitizedResults,
            roundTrips,
            executedParams,
            symbol,
            interval,
            fromDate,
            toDate,
            capital,
            quantity,
            marketMode,
            isBacktestPanelOpen,
            timestamp: Date.now()
        };

        localStorage.setItem(BOT_SESSION_STORAGE_KEY, JSON.stringify(payload));

        if (sessionId && messages && messages.length > 0) {
            try {
                const historyRaw = getStoredValue(localStorage, 'lunarwolf_ai_bot_studio_history');
                let historyList = historyRaw ? JSON.parse(historyRaw) : [];
                if (!Array.isArray(historyList)) historyList = [];
                const firstUserMsg = messages.find(m => m.role === 'user' || m.sender === 'user')?.text || 'Strategy Studio Chat';
                const summary = currentStrategy?.strategy_name || firstUserMsg.slice(0, 45);
                const existingIdx = historyList.findIndex(h => (h.session_id || h.id) === sessionId);
                const entry = {
                    session_id: sessionId,
                    id: sessionId,
                    title: summary,
                    summary,
                    created_at: new Date().toISOString(),
                    messages_count: messages.length,
                    strategy_name: currentStrategy?.strategy_name || ''
                };
                if (existingIdx >= 0) {
                    historyList[existingIdx] = { ...historyList[existingIdx], ...entry };
                } else {
                    historyList.unshift(entry);
                }
                localStorage.setItem('lunarwolf_ai_bot_studio_history', JSON.stringify(historyList.slice(0, 50)));
            } catch (_) {}
        }
    } catch (err) {
        console.warn('Could not save Bot Studio session to localStorage:', err);
    }
}

/**
 * Load active Bot Builder session state from localStorage
 */
export function loadStudioSession() {
    if (typeof window === 'undefined') return null;
    try {
        const raw = getStoredValue(localStorage, BOT_SESSION_STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
            return parsed;
        }
    } catch (err) {
        console.warn('Could not load Bot Studio session from localStorage:', err);
    }
    return null;
}

/**
 * Remove a deleted session from cached Bot Studio history & active session snapshot.
 */
export function removeStudioHistoryEntry(sessionId) {
    if (typeof window === 'undefined' || !sessionId) return;
    try {
        const raw = getStoredValue(localStorage, 'lunarwolf_ai_bot_studio_history');
        if (raw) {
            const list = JSON.parse(raw);
            if (Array.isArray(list)) {
                const filtered = list.filter((item) => (item?.session_id || item?.id) !== sessionId);
                localStorage.setItem('lunarwolf_ai_bot_studio_history', JSON.stringify(filtered));
            }
        }
    } catch (_) {}

    try {
        const active = loadStudioSession();
        if (active?.sessionId === sessionId) {
            clearStudioSession();
        }
    } catch (_) {}
}

/**
 * Clear the persisted Bot Builder session state from localStorage
 */
export function clearStudioSession() {
    if (typeof window === 'undefined') return;
    try {
        removeStoredValue(localStorage, BOT_SESSION_STORAGE_KEY);
    } catch (err) {
        console.warn('Could not clear Bot Studio session from localStorage:', err);
    }
}
