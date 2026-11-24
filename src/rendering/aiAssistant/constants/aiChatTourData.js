export const AI_CHAT_FEATURE_TOUR = {
    hero: {
        badge: 'INSTITUTIONAL AI TRADING DESK',
        title: 'Your 24/7 AI-Powered Institutional Market Copilot',
        subtitle:
            'Ask questions, inspect real-time market trends, calculate exact risk sizing parameters, and receive data-driven trade setups powered by institutional live market feeds.',
        ctaText: 'Launch AI Market Assistant',
    },
    features: [
        {
            id: '01',
            title: 'Live Market Intelligence',
            desc: 'Query real-time market structure, price momentum, order blocks, and key liquidity zones across global asset classes.',
            badge: 'REAL-TIME LIQUIDITY',
            statLabel: 'Data Latency',
            statValue: '< 50ms',
        },
        {
            id: '02',
            title: 'Multi-Indicator Confluence',
            desc: 'Instant live computation of EMAs (20, 50, 200), RSI, MACD, Bollinger Bands, ATR, SuperTrend, and Pivot Points on live charts.',
            badge: 'QUANT ALGORITHMS',
            statLabel: 'Indicator Models',
            statValue: '45+ Models',
        },
        {
            id: '03',
            title: 'Position Sizing & Capital Shield',
            desc: 'Protect your capital with formulaic position sizing, exact dollar risk limits, and strict Risk-to-Reward Ratio (RRR) enforcement.',
            badge: 'CAPITAL SHIELD',
            statLabel: 'Math Precision',
            statValue: '100.0%',
        },
        {
            id: '04',
            title: 'Chart Vision AI Scanner',
            desc: 'Upload or paste any chart screenshot to instantly identify candlestick structures, chart patterns, and dynamic support/resistance.',
            badge: 'COMPUTER VISION',
            statLabel: 'Detection Speed',
            statValue: '0.8 Sec',
        },
    ],
    steps: [
        {
            step: 1,
            title: 'Select Instrument & Timeframe',
            desc: 'Choose your currency pair or metal and select your trading horizon from 15M up to Daily.',
        },
        {
            step: 2,
            title: 'Ask Plain-Language Questions',
            desc: 'Type questions naturally or click quick preset prompts for rapid intraday analysis.',
        },
        {
            step: 3,
            title: 'Receive Institutional Setups',
            desc: 'Get verified Entry Zones, structural Stop Loss levels, Take Profit targets, and lot sizing.',
        },
    ],
    faqs: [
        {
            q: 'How does the AI Assistant analyze financial markets?',
            a: 'Our engine connects directly to institutional live market feeds, combining algorithmic technical indicators with quantitative risk models to deliver actionable trade insights.',
        },
        {
            q: 'Can the AI calculate my exact position size?',
            a: 'Yes. Simply state your balance, risk percentage, and stop-loss pips to get exact lot sizes and dollar exposure instantly.',
        },
        {
            q: 'Is the market data live or delayed?',
            a: 'All feeds are streamed live in real-time, ensuring price transparency without delay.',
        },
        {
            q: 'Can I analyze my own chart screenshots?',
            a: 'Yes. Drag and drop any chart image into the chat to trigger automatic pattern and support/resistance detection.',
        },
    ],
    comparison: [
        {
            feature: 'Market Price Data',
            generic: '❌ Stale / Outdated static cutoff data',
            copilot: '✅ Live Real-Time Tick & Candle Streams',
        },
        {
            feature: 'Position & Lot Math',
            generic: '⚠️ Prone to math hallucinations & wrong pip values',
            copilot: '✅ 100% Precise Broker-Grade Contract Sizing',
        },
        {
            feature: 'Technical Indicators',
            generic: '❌ Cannot compute live EMAs or SuperTrend',
            copilot: '✅ Live Multi-Indicator Quantitative Algorithms',
        },
        {
            feature: 'Execution Levels',
            generic: '❌ Vague textual speculation',
            copilot: '✅ Actionable Entry, SL, TP1, TP2 & RRR Targets',
        },
        {
            feature: 'Chart Screenshot Vision',
            generic: '⚠️ Generic descriptions without trade logic',
            copilot: '✅ Financial Vision Model + Multi-Timeframe Confluence',
        },
    ],
};
