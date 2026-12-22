import { NextResponse } from 'next/server';
import tvBridgeModule from '@/server/tvBridge';

const tvBridge = tvBridgeModule.tvBridge || globalThis.__tvBridge;

// Sub-second in-memory cache to eliminate rate limits while ensuring real-time sync with TradingView charts
let cachedQuotes = null;
let lastFetchTime = 0;
let inFlightPromise = null;
const CACHE_TTL_MS = 150;

export async function GET(request) {
    const now = Date.now();

    // 1. Prioritize live TradingView WebSocket streaming quotes (0ms latency, exact chart match)
    const wsQuotes = tvBridge ? tvBridge.getQuotes() : null;
    if (wsQuotes && Object.keys(wsQuotes).length >= 5) {
        return NextResponse.json({
            success: true,
            quotes: wsQuotes,
            source: 'tv-websocket',
            timestamp: now
        });
    }

    if (cachedQuotes && (now - lastFetchTime) < CACHE_TTL_MS) {
        return NextResponse.json({
            success: true,
            quotes: cachedQuotes,
            cached: true,
            timestamp: now
        });
    }

    if (inFlightPromise) {
        try {
            const result = await inFlightPromise;
            return NextResponse.json({
                success: true,
                quotes: result || cachedQuotes || {},
                timestamp: now
            });
        } catch (_) {}
    }

    const doFetch = async () => {
        const [cfdRes, forexRes] = await Promise.all([
            fetch('https://scanner.tradingview.com/cfd/scan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LunarWolfApp'
                },
                body: JSON.stringify({
                    symbols: { tickers: ['OANDA:XAUUSD'] },
                    columns: ['close', 'bid', 'ask', 'change', 'change_abs', 'high', 'low', 'open']
                }),
                cache: 'no-store'
            }).then(r => r.ok ? r.json() : null).catch(() => null),

            fetch('https://scanner.tradingview.com/forex/scan', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LunarWolfApp'
                },
                body: JSON.stringify({
                    symbols: { tickers: ['FX:EURUSD', 'FX:GBPUSD', 'FX:GBPJPY', 'FX:EURJPY', 'FX:USDCAD'] },
                    columns: ['close', 'bid', 'ask', 'change', 'change_abs', 'high', 'low', 'open']
                }),
                cache: 'no-store'
            }).then(r => r.ok ? r.json() : null).catch(() => null)
        ]);

        const quotesMap = {};
        const allItems = [...(cfdRes?.data || []), ...(forexRes?.data || [])];

        for (const item of allItems) {
            const s = item.s || '';
            const row = item.d;
            if (!row || row.length < 5) continue;
            const [close, bid, ask, changePercent, changeAbs, high, low, open] = row;

            let stdPair = 'XAU/USD';
            let keyPlain = 'XAUUSD';
            if (s.includes('XAU') || s.includes('GOLD')) {
                stdPair = 'XAU/USD';
                keyPlain = 'XAUUSD';
            } else if (s.includes('EURUSD')) {
                stdPair = 'EUR/USD';
                keyPlain = 'EURUSD';
            } else if (s.includes('GBPUSD')) {
                stdPair = 'GBP/USD';
                keyPlain = 'GBPUSD';
            } else if (s.includes('GBPJPY')) {
                stdPair = 'GBP/JPY';
                keyPlain = 'GBPJPY';
            } else if (s.includes('EURJPY')) {
                stdPair = 'EUR/JPY';
                keyPlain = 'EURJPY';
            } else if (s.includes('USDCAD')) {
                stdPair = 'USD/CAD';
                keyPlain = 'USDCAD';
            }

            // TradingView chart candles and price scale strictly track the real-time Close (last traded price)
            const livePrice = Number(close ?? bid ?? 0);
            const numClose = Number(close ?? livePrice);
            const numChangePct = Number(changePercent || 0);
            const numChangeAbs = Number(changeAbs || 0);

            const quoteObj = {
                symbol: stdPair,
                tvSymbol: s,
                price: livePrice,
                bid: Number(bid || livePrice),
                ask: Number(ask || livePrice),
                close: numClose,
                changePercent: numChangePct,
                changeAbs: numChangeAbs,
                high: Number(high || livePrice),
                low: Number(low || livePrice),
                open: Number(open || livePrice),
                isUp: numChangePct >= 0,
                timestamp: now
            };

            // Map both slashed and unslashed versions for easy access
            quotesMap[stdPair] = quoteObj;
            quotesMap[keyPlain] = quoteObj;
            quotesMap[s] = quoteObj;
        }

        if (Object.keys(quotesMap).length > 0) {
            cachedQuotes = { ...(cachedQuotes || {}), ...quotesMap };
            lastFetchTime = Date.now();
        }

        return cachedQuotes || quotesMap;
    };

    inFlightPromise = doFetch().finally(() => {
        inFlightPromise = null;
    });

    try {
        const result = await inFlightPromise;
        return NextResponse.json({
            success: true,
            quotes: result || cachedQuotes || {},
            timestamp: Date.now()
        });
    } catch (_) {
        return NextResponse.json({
            success: true,
            quotes: cachedQuotes || {},
            timestamp: Date.now()
        });
    }
}
