import { tabPresets } from './analystData';

// Localized copy for the AI Analyst demo terminal. Non-text fields (time, chartData) come from analystData.
export function getTabPresets(t) {
  return {
    chat: {
      ...tabPresets.chat,
      user: t('homeSections.aiAnalyst.presets.chat.user', 'Analyze top intraday breakout setups with institutional volume surges.'),
      intro: t('homeSections.aiAnalyst.presets.chat.intro', 'High-conviction institutional breakout detected on Gold (XAU/USD):'),
      bullets: [
        t('homeSections.aiAnalyst.presets.chat.bullet1', 'H1 Order Block breached with +2.8x volume surge & 1 : 2.6 R:R.'),
      ],
      pills: [
        t('homeSections.aiAnalyst.presets.chat.pill1', 'XAU/USD Breakout'),
        t('homeSections.aiAnalyst.presets.chat.pill2', 'Volume Surge'),
        t('homeSections.aiAnalyst.presets.chat.pill3', 'H1 Order Block'),
        t('homeSections.aiAnalyst.presets.chat.pill4', 'Liquidity Map'),
      ],
    },
    chart: {
      ...tabPresets.chart,
      user: t('homeSections.aiAnalyst.presets.chart.user', 'Generate automated strategy parameters & optimal R:R for EUR/USD.'),
      intro: t('homeSections.aiAnalyst.presets.chart.intro', 'MetaTrader 5 Confluence & Execution Parameters:'),
      bullets: [
        t('homeSections.aiAnalyst.presets.chart.bullet1', 'Asian liquidity sweep confirmed at 1.0845 with 50 EMA dynamic rebound.'),
      ],
      pills: [
        t('homeSections.aiAnalyst.presets.chart.pill1', 'EUR/USD Confluence'),
        t('homeSections.aiAnalyst.presets.chart.pill2', 'Execution'),
        t('homeSections.aiAnalyst.presets.chart.pill3', 'London Killzone'),
        t('homeSections.aiAnalyst.presets.chart.pill4', 'Dynamic SL/TP'),
      ],
    },
    sliders: {
      ...tabPresets.sliders,
      user: t('homeSections.aiAnalyst.presets.sliders.user', 'Scan watchlist for active Fair Value Gaps (FVG) and liquidity sweeps.'),
      intro: t('homeSections.aiAnalyst.presets.sliders.intro', 'Real-Time Scanner — Unmitigated FVGs & Institutional Pools:'),
      bullets: [
        t('homeSections.aiAnalyst.presets.sliders.bullet1', '4H Bullish FVG imbalance retested with clean London open buyer absorption.'),
      ],
      pills: [
        t('homeSections.aiAnalyst.presets.sliders.pill1', 'GBP/USD FVG'),
        t('homeSections.aiAnalyst.presets.sliders.pill2', 'Imbalance Fill'),
        t('homeSections.aiAnalyst.presets.sliders.pill3', 'Order Flow'),
        t('homeSections.aiAnalyst.presets.sliders.pill4', 'Session High Target'),
      ],
    },
    report: {
      ...tabPresets.report,
      user: t('homeSections.aiAnalyst.presets.report.user', 'Audit my last 50 closed trades and detect behavioral execution leaks.'),
      intro: t('homeSections.aiAnalyst.presets.report.intro', 'Performance Audit & Behavioral Diagnostics:'),
      bullets: [
        t('homeSections.aiAnalyst.presets.report.bullet1', 'London/NY killzone filtering eliminates 62% of drawdown (2.41 Profit Factor).'),
      ],
      pills: [
        t('homeSections.aiAnalyst.presets.report.pill1', 'Trade Statement Audit'),
        t('homeSections.aiAnalyst.presets.report.pill2', 'Leak Detection'),
        t('homeSections.aiAnalyst.presets.report.pill3', 'Win Rate Optimizer'),
        t('homeSections.aiAnalyst.presets.report.pill4', 'Risk Matrix'),
      ],
    },
  };
}

export function getFeaturePoints(t) {
  return [
    {
      num: '01',
      title: t('homeSections.aiAnalyst.point1Title', 'Insights Based on Live Market Data'),
      desc: t('homeSections.aiAnalyst.point1Desc', 'Get AI-powered insights from live market data, scanner results, and active charts. Understand what is happening in the market instead of relying on general or outdated information.'),
    },
    {
      num: '02',
      title: t('homeSections.aiAnalyst.point2Title', 'Trading Decisions Backed by Algorithms'),
      desc: t('homeSections.aiAnalyst.point2Desc', "Understand the signals, chart patterns, and breakout conditions identified by the platform's trading algorithms. Get clear explanations of why a setup appears and what market conditions support it."),
    },
    {
      num: '03',
      title: t('homeSections.aiAnalyst.point3Title', 'Clear Answers Without Guesswork'),
      desc: t('homeSections.aiAnalyst.point3Desc', 'Not every market condition offers a good trading opportunity. When signals are weak or market conditions are unclear, Lunar Wolf helps you understand the risks and avoid decisions based on guesswork.'),
    },
  ];
}
