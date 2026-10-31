import { NextResponse } from 'next/server';
import { serverFetch } from '@/lib/serverFetch';

export const dynamic = 'force-dynamic';

export async function GET(request) {
    const searchParams = request.nextUrl.searchParams;
    const symbol = searchParams.get('symbol') || 'XAUUSD';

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
            const url = `${base}/api/v1/chart/live-price?symbol=${encodeURIComponent(symbol)}`;
            const res = await serverFetch(url, {
                timeoutMs: 3000,
                clientSignal: request.signal,
                closeConnection: true,
                headers: {
                    'accept': 'application/json',
                    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ChronosXApp'
                }
            });

            if (res.ok) {
                const data = await res.json();
                if (data && data.success) {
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

    return NextResponse.json({ success: false, error: 'Failed to fetch live price from MT5' }, { status: 502 });
}
