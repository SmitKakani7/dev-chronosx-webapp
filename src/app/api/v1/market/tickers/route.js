import { NextResponse } from 'next/server';
import { serverFetch } from '@/lib/serverFetch';

// In-memory cache for 2 seconds (near real-time)
let cacheData = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 2000;

async function fetchScannerSafe(url, symbols, signal) {
    try {
        const res = await serverFetch(url, {
            method: 'POST',
            timeoutMs: 5000,
            clientSignal: signal,
            closeConnection: true,
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ChronosXApp'
            },
            body: JSON.stringify({
                symbols: { tickers: symbols },
                columns: ['close', 'change', 'Recommend.All']
            }),
            cache: 'no-store'
        });

        if (res.ok) {
            return await res.json();
        }
        await res.body?.cancel().catch(() => {});
        return { data: [] };
    } catch {
        return { data: [] };
    }
}

export async function GET(request) {
    const now = Date.now();
    if (cacheData && now - lastFetchTime < CACHE_TTL_MS) {
        return NextResponse.json({ success: true, data: cacheData, cached: true });
    }

    try {
        const forexSymbols = [
            'FX:EURUSD',
            'FX:GBPUSD',
            'FX:USDJPY',
            'FX:AUDUSD',
            'FX:USDCHF',
            'FX:USDCAD',
            'FX:NZDUSD',
            'FX:GBPJPY',
            'FX:EURJPY',
            'FX:EURGBP',
            'FX:AUDJPY',
            'FX:EURAUD',
            'FX:CADJPY',
            'FX:GBPAUD',
            'FX:EURCAD'
        ];

        const cfdSymbols = [
            'TVC:SILVER',
            'TVC:USOIL'
        ];

        const clientSignal = request?.signal;
        const [forexRes, cfdRes] = await Promise.all([
            fetchScannerSafe('https://scanner.tradingview.com/forex/scan', forexSymbols, clientSignal),
            fetchScannerSafe('https://scanner.tradingview.com/cfd/scan', cfdSymbols, clientSignal)
        ]);

        const resultMap = {};

        const processItems = (items = []) => {
            items.forEach((item) => {
                if (!item || !item.s || !Array.isArray(item.d)) return;
                const rawSymbol = item.s;
                const cleanKey = rawSymbol.split(':').pop().toUpperCase();
                // Never allow 3rd party scanner to overwrite MT5 Gold quotes
                if (cleanKey === 'XAUUSD' || cleanKey === 'GOLD') return;

                const [close, changePct, score] = item.d;

                if (close === undefined || close === null) return;

                let signal = 'BULLISH';
                if (score > 0.5) {
                    signal = 'STRONG BUY';
                } else if (score > 0.1) {
                    signal = 'BULLISH';
                } else if (score < -0.5) {
                    signal = 'STRONG SELL';
                } else if (score < -0.1) {
                    signal = 'BEARISH';
                } else {
                    signal = 'CONFLUENCE';
                }

                const isUp = (changePct ?? 0) >= 0;
                const formattedChange = `${isUp ? '+' : ''}${(changePct ?? 0).toFixed(2)}%`;

                // Format price appropriately
                let formattedPrice = '';
                if (cleanKey.includes('JPY')) {
                    formattedPrice = Number(close).toFixed(3);
                } else if (cleanKey === 'SILVER' || cleanKey === 'XAGUSD') {
                    formattedPrice = Number(close).toFixed(2);
                } else if (cleanKey === 'USOIL') {
                    formattedPrice = Number(close).toFixed(2);
                } else {
                    formattedPrice = Number(close).toFixed(4);
                }

                resultMap[cleanKey] = {
                    price: formattedPrice,
                    rawPrice: close,
                    change: formattedChange,
                    rawChange: changePct,
                    isUp,
                    signal
                };

                if (cleanKey === 'SILVER' && !resultMap['XAGUSD']) {
                    resultMap['XAGUSD'] = resultMap['SILVER'];
                }
            });
        };

        processItems(forexRes?.data);
        processItems(cfdRes?.data);

        // Overlay authoritative MT5 quotes from backend (strictly enforces MT5 terminal pricing)
        const candidateBases = Array.from(new Set([
            (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, ''),
            (process.env.BACKEND_URL || '').replace(/\/+$/, ''),
            'http://localhost:8000',
            'http://127.0.0.1:8000',
            'http://192.168.0.26:8000',
            'https://api.chronosx.com'
        ])).filter(Boolean);

        for (const base of candidateBases) {
            try {
                const mt5Res = await serverFetch(`${base}/api/v1/chart/latest-db-quotes?symbols=XAUUSD,EURUSD,GBPUSD,USDJPY,USDCHF,USDCAD,AUDUSD,NZDUSD,GBPJPY,EURJPY,EURGBP,AUDJPY,EURAUD,CADJPY,GBPAUD,EURCAD,XAGUSD,USOIL`, {
                    timeoutMs: 2500,
                    closeConnection: true,
                    cache: 'no-store'
                });
                if (mt5Res && mt5Res.ok) {
                    const mt5Data = await mt5Res.json();
                    if (mt5Data && mt5Data.quotes) {
                        Object.entries(mt5Data.quotes).forEach(([sym, q]) => {
                            const rawPrice = parseFloat(q.price ?? q.close);
                            if (!isNaN(rawPrice) && rawPrice > 0) {
                                const changePct = parseFloat(q.change_percent || 0);
                                const isUp = changePct >= 0;
                                const formattedChange = `${isUp ? '+' : ''}${changePct.toFixed(2)}%`;
                                let formattedPrice = '';
                                if (sym === 'XAUUSD' || sym === 'GOLD') {
                                    formattedPrice = Number(rawPrice).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
                                } else if (sym.includes('JPY')) {
                                    formattedPrice = Number(rawPrice).toFixed(3);
                                } else if (sym === 'SILVER' || sym === 'XAGUSD' || sym === 'USOIL') {
                                    formattedPrice = Number(rawPrice).toFixed(2);
                                } else {
                                    formattedPrice = Number(rawPrice).toFixed(rawPrice < 10 ? 5 : 2);
                                }
                                resultMap[sym] = {
                                    ...(resultMap[sym] || {}),
                                    price: formattedPrice,
                                    rawPrice: rawPrice,
                                    change: formattedChange,
                                    rawChange: changePct,
                                    isUp,
                                    signal: (resultMap[sym]?.signal) || (isUp ? 'BULLISH' : 'BEARISH'),
                                    source: 'mt5'
                                };
                                if (sym === 'XAUUSD') {
                                    resultMap['GOLD'] = resultMap['XAUUSD'];
                                }
                            }
                        });
                        break; // Successfully loaded MT5 quotes
                    }
                }
            } catch (_) {}
        }

        cacheData = resultMap;
        lastFetchTime = now;

        return NextResponse.json({ success: true, data: resultMap });
    } catch (err) {
        console.error('TradingView scanner fetch error:', err);
        return NextResponse.json({ success: false, error: err.message }, { status: 500 });
    }
}
