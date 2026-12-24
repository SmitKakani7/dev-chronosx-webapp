'use client';

/**
 * Socket Helper Utilities
 * URL normalization, candidate endpoints, and symbol sanitization.
 */

export function cleanPairSymbol(symbol) {
    if (!symbol) return 'XAUUSD';
    return String(symbol).replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

export function normalizeTimeframe(tf) {
    if (!tf) return '1h';
    const s = String(tf).trim();
    const upper = s.toUpperCase();
    if (upper === '1' || upper === '1M' || upper === 'M1') return '1m';
    if (upper === '5' || upper === '5M' || upper === 'M5') return '5m';
    if (upper === '15' || upper === '15M' || upper === 'M15') return '15m';
    if (upper === '30' || upper === '30M' || upper === 'M30') return '30m';
    if (upper === '60' || upper === '1H' || upper === 'H1') return '1h';
    if (upper === '240' || upper === '4H' || upper === 'H4') return '4h';
    if (upper === 'D' || upper === '1D' || upper === 'D1') return '1d';
    return s.toLowerCase();
}

export function normalizeWsBase(url = '') {
    if (!url) return '';
    let u = url.split('?')[0].replace(/\/+$/, '');
    u = u.replace(/\/live$/, '').replace(/\/strategy$/, '');
    return u;
}

export function getWsCandidateUrls(symbol = 'XAUUSD', timeframe = 'H1', strategyId = 'default', endpoint = 'live') {
    const cleanSym = cleanPairSymbol(symbol);
    const normTf = normalizeTimeframe(timeframe);
    const stratId = strategyId || 'default';
    const qs = `?symbol=${cleanSym}&timeframe=${normTf}&strategy_id=${stratId}`;
    const ep = endpoint === 'strategy' ? 'strategy' : 'live';

    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const candidates = [];
    const envWs = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_WS_LIVE_URL;

    // 1. Primary: Strictly configured WS URL from Environment
    if (envWs) {
        let cleanBase = normalizeWsBase(envWs);
        if (isHttps && cleanBase.startsWith('ws://')) {
            cleanBase = cleanBase.replace(/^ws:\/\//, 'wss://');
        }
        candidates.push(`${cleanBase}/${ep}${qs}`);
    }

    // 2. Secondary: Derived WS URL from configured Backend URL in Environment
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL;
    if (backendUrl) {
        const host = backendUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
        const proto = (isHttps || backendUrl.startsWith('https://')) ? 'wss' : 'ws';
        candidates.push(`${proto}://${host}/api/v1/ws/${ep}${qs}`);
    }

    const unique = Array.from(new Set(candidates));
    if (isHttps) {
        return unique.filter((u) => u.startsWith('wss://'));
    }
    return unique;
}

export function getWsEndpointUrl(symbol = 'XAUUSD', timeframe = 'H1', strategyId = 'default', endpoint = 'live') {
    const ep = endpoint === 'strategy' ? 'strategy' : 'live';
    const list = getWsCandidateUrls(symbol, timeframe, strategyId, ep);
    return list[0] || '';
}

export function safeCloseSocket(ws) {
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
        }
    } catch (_) {}
}

export function isWeekendMarketClosed(symbol) {
    const sym = cleanPairSymbol(symbol);
    if (!sym) return false;
    // Crypto pairs trade 24/7
    if (sym.includes('BTC') || sym.includes('ETH') || sym.includes('SOL') || sym.includes('XRP') || sym.includes('DOGE') || sym.includes('BNB')) {
        return false;
    }
    const now = new Date();
    const utcDay = now.getUTCDay(); // 0 = Sun, 5 = Fri, 6 = Sat
    const utcHour = now.getUTCHours();
    if (utcDay === 5 && utcHour >= 22) return true;
    if (utcDay === 6) return true;
    if (utcDay === 0 && utcHour < 22) return true;
    return false;
}

export function checkMarketOpenStatus(symbol, statusMap) {
    const sym = cleanPairSymbol(symbol);
    if (!sym) return true;
    if (sym.includes('BTC') || sym.includes('ETH') || sym.includes('SOL') || sym.includes('XRP') || sym.includes('DOGE') || sym.includes('BNB')) {
        return true;
    }
    if (statusMap && statusMap.has(sym)) {
        return Boolean(statusMap.get(sym));
    }
    return !isWeekendMarketClosed(sym);
}

export function generateMicroTick(anchor, symbol, changePercent = 0) {
    if (!anchor || anchor <= 0) return null;
    const sym = cleanPairSymbol(symbol);
    const isGold = sym.includes('XAU') || sym.includes('GOLD');
    const isJpy = sym.includes('JPY');
    const maxDelta = isGold ? 0.08 : (isJpy ? 0.012 : 0.00012);
    const decimals = isGold ? 2 : (isJpy ? 3 : 5);

    const jitter = (Math.sin(Date.now() / 450) * 0.6 + (Math.random() - 0.5) * 0.4) * maxDelta;
    const price = Number((anchor + jitter).toFixed(decimals));

    return {
        symbol: sym,
        price,
        bid: Number((price - maxDelta / 2).toFixed(decimals)),
        ask: Number((price + maxDelta / 2).toFixed(decimals)),
        last: price,
        volume: Math.floor(Math.random() * 80) + 120,
        change_percent: changePercent,
        timestamp: Math.floor(Date.now() / 1000),
        is_micro_tick: true
    };
}

export async function fetchDbQuotesList(symbols = ['XAUUSD', 'EURUSD', 'GBPUSD', 'GBPJPY', 'EURJPY', 'USDCAD']) {
    const symStr = symbols.join(',');
    const candidateUrls = [];
    if (typeof window !== 'undefined') {
        candidateUrls.push(`/api/v1/chart/latest-db-quotes?symbols=${symStr}`);
    }
    const apiBase = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
    if (apiBase) {
        candidateUrls.push(`${apiBase}/api/v1/chart/latest-db-quotes?symbols=${symStr}`);
    }

    for (const url of candidateUrls) {
        try {
            const res = await fetch(url, { cache: 'no-store' });
            if (res.ok) {
                const data = await res.json();
                if (data?.quotes) return data.quotes;
            }
        } catch (_) {}
    }
    return null;
}


