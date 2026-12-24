'use client';

export const normalizeInterval = (tf) => {
    if (!tf) return null;
    let s = String(tf).toLowerCase().trim().replace(/\s+/g, '');
    // Strip accidental 'min'/'mins' glued onto any already-unitized timeframe (e.g. 4hourmin, 4hmin, 1dmin, 15mmin)
    s = s.replace(/^(\d+(?:min|mins|m|h|hr|hrs|hour|hours|d|day|days|w|wk|week|weeks|mth|mon|month|months))mins?$/i, '$1');
    s = s.replace(/^(\d+(?:hour|day|week|month))s$/i, '$1');
    if (['1d', '1day', 'daily', 'd1', 'day'].includes(s)) return '1day';
    if (['1h', '60m', '60min', '1hour', 'h1', '1hr'].includes(s)) return '60min';
    if (['2h', '2hour', 'h2', '2hr'].includes(s)) return '2hour';
    if (['3h', '3hour', 'h3', '3hr'].includes(s)) return '3hour';
    if (['4h', '4hour', 'h4', '4hr'].includes(s)) return '4hour';
    if (['1w', '1week', 'weekly', 'w1'].includes(s)) return '1week';
    if (['1mth', '1month', 'monthly'].includes(s)) return '1month';
    if (['45m', '45min', 'm45'].includes(s)) return '45min';
    if (['30m', '30min', 'm30'].includes(s)) return '30min';
    if (['15m', '15min', 'm15'].includes(s)) return '15min';
    if (['10m', '10min', 'm10'].includes(s)) return '10min';
    if (['5m', '5min', 'm5'].includes(s)) return '5min';
    if (/^\d+$/.test(s)) return `${s}min`;
    return s;
};

export const normalizeSymbol = (sym) => {
    if (!sym) return null;
    if (Array.isArray(sym)) sym = sym[0];
    const s = String(sym).toUpperCase().replace(/[\/\-_]/g, '').trim();
    const map = {
        'GOLD': 'XAUUSD',
        'BTC': 'BTCUSD',
        'ETH': 'ETHUSD',
        'SOL': 'SOLUSD'
    };
    return map[s] || s;
};

export const extractParamsFromChatAndContext = ({ text = '', extraData = null, draft = null, strategy = null, messages = [] }) => {
    const res = {};

    // 1. Direct from draft & strategy
    if (draft?.instrument || draft?.symbol) res.symbol = normalizeSymbol(draft.instrument || draft.symbol);
    if (draft?.timeframe || draft?.interval) res.interval = normalizeInterval(draft.timeframe || draft.interval);
    if (draft?.capital || draft?.inital_capital) res.capital = Number(draft.capital || draft.inital_capital);
    if (draft?.quantity || draft?.lots) res.quantity = Math.min(Math.max(parseFloat(draft.quantity || draft.lots) || 0.01, 0.01), 1);

    if (strategy?.stock_name || strategy?.symbol) res.symbol = res.symbol || normalizeSymbol(strategy.stock_name || strategy.symbol);
    if (strategy?.interval || strategy?.timeframe) res.interval = res.interval || normalizeInterval(strategy.interval || strategy.timeframe);

    // 2. From QA answers in the wizard
    const qaItems = extraData?.qaList || [];
    qaItems.forEach((qa) => {
        const str = `${qa.answer || ''} ${qa.label || ''} ${qa.value || ''} ${qa.question || ''}`;
        
        const symMatch = str.match(/\b(GBPJPY|EURJPY|EURUSD|GBPUSD|USDCAD|XAUUSD|BTCUSD|ETHUSD|US30|SOLUSD|AUDUSD|NZDUSD|USDJPY|EURGBP|NAS100)\b/i);
        if (symMatch && !res.symbol) res.symbol = normalizeSymbol(symMatch[1]);

        const intvMatch = str.match(/\b(1day|1d|daily|60min|1h|1hr|30min|30m|15min|15m|5min|5m)\b/i);
        if (intvMatch && !res.interval) res.interval = normalizeInterval(intvMatch[1]);

        const capMatch = str.match(/\$?\s*([0-9]{3,7})\s*(?:capital|balance|usd|\$)/i);
        if (capMatch && !res.capital) res.capital = Number(capMatch[1]);

        const qtyMatch = str.match(/\b(0\.01|0\.05|0\.10|0\.1|0\.50|0\.5|1\.00|1)\s*(?:lots?|micro|mini|std)?\b/i);
        if (qtyMatch && !res.quantity) res.quantity = parseFloat(qtyMatch[1]);
    });

    // 3. From text and recent messages in reverse order
    const allTexts = [text];
    if (Array.isArray(messages)) {
        for (let i = messages.length - 1; i >= Math.max(0, messages.length - 8); i--) {
            const m = messages[i];
            if (m?.text) allTexts.push(m.text);
            if (m?.draft?.instrument && !res.symbol) res.symbol = normalizeSymbol(m.draft.instrument);
            if (m?.draft?.timeframe && !res.interval) res.interval = normalizeInterval(m.draft.timeframe);
        }
    }

    const combined = allTexts.join(' ');

    if (!res.symbol) {
        const symMatch = combined.match(/\b(GBPJPY|EURJPY|EURUSD|GBPUSD|USDCAD|XAUUSD|BTCUSD|ETHUSD|US30|SOLUSD|AUDUSD|NZDUSD|USDJPY|EURGBP|NAS100)\b/i);
        if (symMatch) res.symbol = normalizeSymbol(symMatch[1]);
    }

    if (!res.interval) {
        const intvMatch = combined.match(/\b(1day|1d|daily|60min|1h|1hr|30min|30m|15min|15m|5min|5m)\b/i);
        if (intvMatch) res.interval = normalizeInterval(intvMatch[1]);
    }

    if (!res.capital) {
        const capMatch = combined.match(/\$?\s*([0-9]{4,7})\s*(?:capital|balance|usd|\$)/i);
        if (capMatch) res.capital = Number(capMatch[1]);
    }

    return res;
};
