/**
 * Pure Technical Analysis Gauge Calculation & Localization Utility
 * Verified against 5-zone speedometer geometry [-90°, +90°]
 */

export const GAUGE_COLORS = Object.freeze({
    dark: {
        STRONG_SELL: '#F87171',
        SELL: '#FCA5A5',
        NEUTRAL: '#FACC15',
        BUY: '#4ADE80',
        STRONG_BUY: '#22C55E',
        UNAVAILABLE: '#94A3B8',
        needleHub: '#E2E8F0',
        needleBody: '#FFFFFF',
        arcBackground: 'rgba(255, 255, 255, 0.08)',
        pillBackground: 'rgba(255, 255, 255, 0.05)',
        border: 'rgba(255, 255, 255, 0.10)',
    },
    light: {
        STRONG_SELL: '#DC2626',
        SELL: '#EF4444',
        NEUTRAL: '#CA8A04',
        BUY: '#22C55E',
        STRONG_BUY: '#16A34A',
        UNAVAILABLE: '#64748B',
        needleHub: '#0F172A',
        needleBody: '#0F172A',
        arcBackground: 'rgba(0, 0, 0, 0.06)',
        pillBackground: '#F1F5F9',
        border: '#CBD5E1',
    }
});

export const GAUGE_ZONE_BANDS = Object.freeze([
    { code: 'STRONG_SELL', startAngle: -90, endAngle: -54, labelKey: 'strongSell' },
    { code: 'SELL', startAngle: -54, endAngle: -18, labelKey: 'sell' },
    { code: 'NEUTRAL', startAngle: -18, endAngle: 18, labelKey: 'neutral' },
    { code: 'BUY', startAngle: 18, endAngle: 54, labelKey: 'buy' },
    { code: 'STRONG_BUY', startAngle: 54, endAngle: 90, labelKey: 'strongBuy' },
]);

export const TECHNICAL_I18N = Object.freeze({
    en: {
        summary: 'Summary',
        trend: 'Trend',
        momentum: 'Momentum',
        volume: 'Volume',
        volatility: 'Volatility',
        price_action: 'Price Action',
        strongSell: 'Strong Sell',
        sell: 'Sell',
        neutral: 'Neutral',
        buy: 'Buy',
        strongBuy: 'Strong Buy',
        unavailable: 'Unavailable',
        liveData: 'Live Data',
        marketClosed: 'Market Closed',
        provisionalCandle: 'Forming Candle (Values change until close)',
        marketConditions: 'Market Volatility & Regime',
        keyLevels: 'Pivot Points & Key Levels',
        tradeSetup: 'Actionable Trade Plan',
        entry: 'Entry',
        stopLoss: 'Stop Loss',
        takeProfit: 'Take Profit',
        riskReward: 'R:R Ratio',
        invalidation: 'Invalidation',
        rationale: 'Rationale',
        viewIndicators: 'View Indicators',
        hideIndicators: 'Hide Indicators',
    },
    hi: {
        summary: 'सारांश',
        trend: 'ट्रेंड',
        momentum: 'मोमेंटम',
        volume: 'वॉल्यूम',
        volatility: 'वोलैटिलिटी',
        price_action: 'प्राइस एक्शन',
        strongSell: 'मजबूत बिक्री',
        sell: 'बिक्री',
        neutral: 'तटस्थ',
        buy: 'खरीदें',
        strongBuy: 'मजबूत खरीद',
        unavailable: 'अनुपलब्ध',
        liveData: 'लाइव डेटा',
        marketClosed: 'बाज़ार बंद',
        provisionalCandle: 'बनती मोमबत्ती (बंद होने तक मान बदल सकते हैं)',
        marketConditions: 'बाज़ार अस्थिरता और व्यवस्था',
        keyLevels: 'पिवट स्तर और मुख्य स्तर',
        tradeSetup: 'ट्रेड सेटअप',
        entry: 'एंट्री',
        stopLoss: 'स्टॉप लॉस',
        takeProfit: 'टेक प्रॉफिट',
        riskReward: 'जोखिम-इनाम (R:R)',
        invalidation: 'अमान्यता',
        rationale: 'तर्क',
        viewIndicators: 'संकेतक देखें',
        hideIndicators: 'संकेतक छुपाएं',
    },
    gu: {
        summary: 'સારાંશ',
        trend: 'ટ્રેન્ડ',
        momentum: 'મોમેન્ટમ',
        volume: 'વોલ્યુમ',
        volatility: 'વોલેટિલિટી',
        price_action: 'પ્રાઇસ એક્શન',
        strongSell: 'મજબૂત વેચો',
        sell: 'વેચો',
        neutral: 'તટસ્થ',
        buy: 'ખરીદો',
        strongBuy: 'મજબૂત ખરીદો',
        unavailable: 'અપ્રાપ્ય',
        liveData: 'લાઈવ ડેટા',
        marketClosed: 'બજાર બંધ',
        provisionalCandle: 'બનતી કેન્ડલ (બંધ થવા સુધી મૂલ્યો બદલાઈ શકે છે)',
        marketConditions: 'બજાર વોલેટિલિટી અને માળખું',
        keyLevels: 'પિવટ લેવલ અને કી લેવલ',
        tradeSetup: 'ટ્રેડ સેટઅપ',
        entry: 'એન્ટ્રી',
        stopLoss: 'સ્ટોપ લોસ',
        takeProfit: 'ટેક પ્રોફિટ',
        riskReward: 'જોખમ-વળતર (R:R)',
        invalidation: 'અમાન્યતા',
        rationale: 'તર્ક',
        viewIndicators: 'ઇન્ડિકેટર જુઓ',
        hideIndicators: 'ઇન્ડિકેટર છુપાવો',
    },
    hinglish: {
        summary: 'Summary',
        trend: 'Trend',
        momentum: 'Momentum',
        volume: 'Volume',
        volatility: 'Volatility',
        price_action: 'Price Action',
        strongSell: 'Strong Sell',
        sell: 'Sell',
        neutral: 'Neutral',
        buy: 'Buy',
        strongBuy: 'Strong Buy',
        unavailable: 'Unavailable',
        liveData: 'Live Market',
        marketClosed: 'Market Closed',
        provisionalCandle: 'Forming Candle (Close hone tak values change hongi)',
        marketConditions: 'Market Volatility & State',
        keyLevels: 'Pivots & Key Levels',
        tradeSetup: 'Trade Setup',
        entry: 'Entry Level',
        stopLoss: 'Stop Loss (SL)',
        takeProfit: 'Target (TP)',
        riskReward: 'Risk-Reward Ratio',
        invalidation: 'Invalidation',
        rationale: 'Rationale',
        viewIndicators: 'View Indicators',
        hideIndicators: 'Hide Indicators',
    },
    gujlish: {
        summary: 'Summary',
        trend: 'Trend',
        momentum: 'Momentum',
        volume: 'Volume',
        volatility: 'Volatility',
        price_action: 'Price Action',
        strongSell: 'Strong Sell',
        sell: 'Sell',
        neutral: 'Neutral',
        buy: 'Buy',
        strongBuy: 'Strong Buy',
        unavailable: 'Unavailable',
        liveData: 'Live Market',
        marketClosed: 'Market Closed',
        provisionalCandle: 'Forming Candle (Bandh thava sudhi badlai sake)',
        marketConditions: 'Market Volatility & State',
        keyLevels: 'Pivots & Key Levels',
        tradeSetup: 'Trade Setup',
        entry: 'Entry Level',
        stopLoss: 'Stop Loss (SL)',
        takeProfit: 'Target (TP)',
        riskReward: 'Risk-Reward Ratio',
        invalidation: 'Invalidation',
        rationale: 'Rationale',
        viewIndicators: 'View Indicators',
        hideIndicators: 'Hide Indicators',
    }
});

/**
 * Pure gauge metric computation from counts.
 * Returns clamped angle [-90, +90], score [-1, +1], percent [0, 100], and rating code.
 */
export function computeGaugeMetrics({ buy = 0, sell = 0, neutral = 0, total = 0, indicators = [] } = {}) {
    let b = Number(buy) || 0;
    let s = Number(sell) || 0;
    let n = Number(neutral) || 0;

    // Fallback: compute from indicators if counts are 0 but indicators exist
    if (b === 0 && s === 0 && n === 0 && Array.isArray(indicators) && indicators.length > 0) {
        indicators.forEach((ind) => {
            const sig = String(ind?.signal || ind?.vote || '').toUpperCase();
            if (sig.includes('BUY')) b += 1;
            else if (sig.includes('SELL')) s += 1;
            else if (sig.includes('NEUTRAL')) n += 1;
        });
    }

    const evaluated = b + s + n;
    const resolvedTotal = total > 0 ? total : (evaluated || (Array.isArray(indicators) ? indicators.length : 0));

    if (evaluated <= 0) {
        return {
            evaluated: 0,
            total: resolvedTotal,
            buy: 0,
            sell: 0,
            neutral: 0,
            score: 0,
            needleAngleDeg: 0,
            needlePercent: 50,
            ratingCode: 'UNAVAILABLE',
            rating: 'Unavailable',
        };
    }

    const score = Number(((b - s) / evaluated).toFixed(4)); // [-1.0, +1.0]
    const clampedScore = Math.max(-1, Math.min(1, score));
    const rawAngle = clampedScore * 90;
    const needleAngleDeg = Number(Math.max(-90, Math.min(90, rawAngle)).toFixed(1));
    const needlePercent = Number((((clampedScore + 1) / 2) * 100).toFixed(1));

    let ratingCode = 'NEUTRAL';
    let rating = 'Neutral';

    if (clampedScore <= -0.50) {
        ratingCode = 'STRONG_SELL';
        rating = 'Strong Sell';
    } else if (clampedScore <= -0.10) {
        ratingCode = 'SELL';
        rating = 'Sell';
    } else if (clampedScore < 0.10) {
        ratingCode = 'NEUTRAL';
        rating = 'Neutral';
    } else if (clampedScore < 0.50) {
        ratingCode = 'BUY';
        rating = 'Buy';
    } else {
        ratingCode = 'STRONG_BUY';
        rating = 'Strong Buy';
    }

    return {
        evaluated,
        total: resolvedTotal,
        buy: b,
        sell: s,
        neutral: n,
        score: clampedScore,
        needleAngleDeg,
        needlePercent,
        ratingCode,
        rating,
    };
}

/**
 * Resolve full display data for a GaugeMeterItem, including localized texts and colors.
 */
export function resolveGaugeData(item = {}, isDark = true, lang = 'en') {
    const counts = item.counts || {};
    const computed = computeGaugeMetrics({
        buy: counts.buy,
        sell: counts.sell,
        neutral: counts.neutral,
        total: counts.total,
        indicators: item.indicators,
    });

    const activeRatingCode = item.rating_code || computed.ratingCode;
    const palette = isDark ? GAUGE_COLORS.dark : GAUGE_COLORS.light;
    const activeColor = palette[activeRatingCode] || palette.NEUTRAL;

    // Localization
    const langKey = TECHNICAL_I18N[lang] ? lang : 'en';
    const dict = TECHNICAL_I18N[langKey];

    const titleKey = item.id || 'summary';
    const localizedTitle = dict[titleKey] || item.title || titleKey.toUpperCase();

    const ratingKeyMap = {
        STRONG_SELL: 'strongSell',
        SELL: 'sell',
        NEUTRAL: 'neutral',
        BUY: 'buy',
        STRONG_BUY: 'strongBuy',
        UNAVAILABLE: 'unavailable',
    };
    const localizedRating = dict[ratingKeyMap[activeRatingCode]] || computed.rating;

    // Use server angle if explicitly provided and valid, otherwise fallback to computed
    let angle = typeof item.needle_angle_deg === 'number' && !isNaN(item.needle_angle_deg)
        ? Math.max(-90, Math.min(90, item.needle_angle_deg))
        : computed.needleAngleDeg;

    return {
        id: item.id || 'summary',
        title: localizedTitle,
        rating: localizedRating,
        ratingCode: activeRatingCode,
        score: typeof item.score === 'number' ? item.score : computed.score,
        needleAngleDeg: angle,
        needlePercent: computed.needlePercent,
        activeColor,
        counts: {
            buy: computed.buy,
            sell: computed.sell,
            neutral: computed.neutral,
            evaluated: computed.evaluated,
            total: computed.total,
        },
        indicators: Array.isArray(item.indicators) ? item.indicators : [],
    };
}

/**
 * Helper to generate an SVG arc path between two angles (in degrees, where 0° is UP)
 */
export function describeArc(cx, cy, rInner, rOuter, startAngle, endAngle) {
    const toRad = (deg) => ((deg - 90) * Math.PI) / 180;

    const startRad = toRad(startAngle);
    const endRad = toRad(endAngle);

    const x1 = cx + rOuter * Math.cos(startRad);
    const y1 = cy + rOuter * Math.sin(startRad);
    const x2 = cx + rOuter * Math.cos(endRad);
    const y2 = cy + rOuter * Math.sin(endRad);

    const x3 = cx + rInner * Math.cos(endRad);
    const y3 = cy + rInner * Math.sin(endRad);
    const x4 = cx + rInner * Math.cos(startRad);
    const y4 = cy + rInner * Math.sin(startRad);

    const largeArcFlag = Math.abs(endAngle - startAngle) <= 180 ? '0' : '1';

    return [
        `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
        `A ${rOuter} ${rOuter} 0 ${largeArcFlag} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
        `L ${x3.toFixed(2)} ${y3.toFixed(2)}`,
        `A ${rInner} ${rInner} 0 ${largeArcFlag} 0 ${x4.toFixed(2)} ${y4.toFixed(2)}`,
        'Z',
    ].join(' ');
}
