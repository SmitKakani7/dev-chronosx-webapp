import { NextResponse } from 'next/server';
import { serverFetch } from '@/lib/serverFetch';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    const searchParams = request.nextUrl.searchParams;
    const symbols = searchParams.get('symbols') || 'XAUUSD,EURUSD,GBPUSD,USDJPY,USDCHF,USDCAD,AUDUSD,NZDUSD,GBPJPY,EURJPY,EURGBP,AUDJPY,EURAUD,CADJPY,GBPAUD,EURCAD,XAGUSD,USOIL';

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
            const url = `${base}/api/v1/chart/latest-db-quotes?symbols=${encodeURIComponent(symbols)}`;
            const res = await serverFetch(url, {
                timeoutMs: 3000,
                clientSignal: request.signal,
                closeConnection: true,
                headers: {
                    'accept': 'application/json',
                    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) LunarWolfApp'
                }
            });

            if (res.ok) {
                const data = await res.json();
                if (data && (data.quotes || data.success)) {
                    return NextResponse.json(data, {
                        headers: {
                            'Access-Control-Allow-Origin': '*',
                            'Cache-Control': 'no-cache, no-store, must-revalidate'
                        }
                    });
                }
            } else {
                await res.body?.cancel().catch(() => {});
            }
        } catch (_) {}
    }

    return NextResponse.json({ success: false, quotes: {} }, { status: 502 });
}
