export const HERO_CONTENT = {
  badge: 'LUNAR WOLF ECOSYSTEM',
  title: 'Beyond Trading. Beyond Automation.',
  subtitle: 'Your Gateway to AI Trading, Algorithmic Automation and Financial Intelligence.',
  primaryCta: { label: 'Explore Ecosystem', href: '#ecosystem-overview' },
  highlights: [
    { value: '4–8%', label: 'Monthly Growth*' },
    { value: '50K+', label: 'Active Traders' },
    { value: '99.9%', label: 'Uptime' },
  ],
};

export const ECOSYSTEM_CONTENT = {
  badge: 'ECOSYSTEM OVERVIEW',
  title1: 'One Ecosystem.',
  title2: 'Multiple Opportunities.',
  description: 'Automate, Analyze, Compete, Learn and Grow with Lunar Wolf.',
  items: [
    {
      id: 'automated-ea',
      title: 'Automated EA',
      tagline: 'Trade Smarter.',
      desc: 'Trading automation and algorithmic partnerships built for disciplined EUR/USD execution.',
      href: '/automate-ea',
    },
    {
      id: 'lunar-intelligence',
      title: 'Lunar Intelligence',
      tagline: 'Power with AI.',
      desc: 'White-label AI trading intelligence platform with institutional-grade analytics and signals.',
      href: '/intelligence',
    },
    {
      id: 'competitions',
      title: 'Competitions',
      tagline: 'Compete & Win.',
      desc: 'Trading challenges and live Lunar Arena events designed to test your strategy.',
      href: '/lunar-arena',
    },
    {
      id: 'courses',
      title: 'Courses',
      tagline: 'Learn & Master.',
      desc: 'Courses in trading, algorithm development, and arbitrage.',
      href: '/education',
    },
  ],
};

export const AUTOMATED_EA_CONTENT = {
  badge: 'FLAGSHIP EXPERT ADVISOR',
  title1: 'Built for EURUSD.',
  title2: 'Backtested Since 2015.',
  description:
    'Our flagship Lunar Wolf EA is designed with adaptive market logic, focused on EURUSD, and built for consistent performance.',
  keyFeatures: [
    'Adaptive Strategy',
    'EURUSD Focused',
    'Risk-Aware Architecture',
    'Beginner-Friendly Setup',
  ],
  cta: { label: 'Learn More', href: '/automate-ea' },
  execution: {
    title: 'Designed for Disciplined Automated Execution',
    subtitle: 'Experience structured automated trading with predefined execution rules and monitoring.',
    cards: [
      {
        title: 'Predefined Strategy Rules',
        desc: 'Execute trades strictly according to predefined strategy conditions.',
        detail: 'Deterministic entry, exit, and filter rules evaluated automatically before every position.',
      },
      {
        title: 'Reduced Manual Monitoring',
        desc: 'Automate trading operations and reduce the need for constant manual monitoring.',
        detail: 'Continuous MT5 execution monitors setups seamlessly while you stay focused on strategy.',
      },
      {
        title: 'Market-Hours Monitoring',
        desc: 'Monitor market hours, spreads, and predefined trading conditions.',
        detail: 'Built-in session and volatility filters help avoid erratic off-hour liquidity spikes.',
      },
      {
        title: 'No Upfront Platform Subscription Fee*',
        desc: '*Performance-based fee as per service terms.',
        detail: 'Transparent monthly performance-aligned structure while funds stay inside your broker account.',
      },
    ],
  },
};

export const WHY_CHOOSE_FEATURES = [
  {
    title: 'Structured Automated Execution',
    description: 'Automated execution designed to support disciplined participation',
    top: '55%',
    left: '10%',
    mobileTop: '40%',
    mobileLeft: '20%',
  },
  {
    title: 'EURUSD-Focused Validation',
    description: 'Built on rigorous testing and market logic',
    top: '78%',
    left: '48%',
    mobileTop: '55%',
    mobileLeft: '80%',
  },
  {
    title: 'Your Broker. Your Funds.',
    description: 'Full control over your funds at all times',
    top: '72%',
    left: '75%',
    mobileTop: '75%',
    mobileLeft: '20%',
  },
  {
    title: 'FLEXIBLE SCALABILITY',
    description: 'Adaptable to various risk profiles and goals',
    top: '35%',
    left: '90%',
    mobileTop: '85%',
    mobileLeft: '70%',
  },
];

export const AUTOMATED_EA_EXPLORE_CONTENT = {
  badge: 'AUTOMATED EA',
  title1: 'Automated',
  title2: 'EA',
  description: 'Explore pricing, rentals and collaboration opportunities for our automated EAs — built for MT5 accounts with transparent performance alignment.',
  cta: { label: 'Explore EA', href: '/automate-ea' },
  secondaryCta: { label: 'View Collaborations', href: '/collaboration' },
  tracks: [
    {
      tag: 'MT5 READY',
      title: 'EA Access & Licensing',
      desc: 'Deploy our flagship EUR/USD Expert Advisor directly inside your broker-controlled MT5 environment.',
    },
    {
      tag: '24/5 ACTIVE',
      title: 'Managed EA Rentals',
      desc: 'Flexible monthly rental plans engineered for consistent market-hours automation without manual intervention.',
    },
    {
      tag: 'PARTNERSHIPS',
      title: 'IB & Desk Collaborations',
      desc: 'Partner with Lunar Wolf through affiliate tiers, broker introductions, and institutional collaboration models.',
    },
  ],
};

export const LUNAR_INTELLIGENCE_CONTENT = {
  badge: 'WHITE-LABEL AI PLATFORM',
  title1: 'Lunar',
  title2: 'Intelligence',
  description:
    'Launch your own white-label AI trading platform powered by Lunar Wolf, featuring AI Chat, AI Chart Scanner, and Strategy-Based Signals.',
  cta: { label: 'Get White-Label', href: '/white-label' },
  pillars: [
    {
      id: 'ai-chat',
      label: 'AI Chat',
      tag: 'CONVERSATIONAL AI',
      detail: 'Analyzes market data and answers traders’ questions on setups, structure, and risk in real time.',
      prompt: 'Analyze EUR/USD 4H structure before London session open.',
      responseTitle: 'Bullish Structure Above 1.0840 Support',
      responseBody:
        'Higher lows remain intact across H4 candles. Watch 1.0885 liquidity sweep for continuation toward 1.0935 with ATR stop guard.',
      metrics: [
        { k: 'Context Window', v: 'Multi-Pair Macro & PA' },
        { k: 'Response Mode', v: 'Real-Time Insights' },
        { k: 'Risk Guidance', v: 'Built-In Position Framing' },
      ],
    },
    {
      id: 'ai-chart-scanner',
      label: 'AI Chart Scanner',
      tag: 'VISION OCR',
      detail: 'Scans live market screenshots, identifies chart patterns and key zones, and outputs clear signals.',
      prompt: 'Scanning uploaded EUR/USD M30 chart screenshot…',
      responseTitle: 'Ascending Triangle Breakout Detected',
      responseBody:
        'Detected resistance compression at 1.0872 with rising buyer volume. Signal output generated with predefined SL/TP zones.',
      metrics: [
        { k: 'Pattern Vision', v: 'Screenshot OCR & Levels' },
        { k: 'Signal Output', v: 'Entry · SL · Target Zones' },
        { k: 'Timeframes', v: 'M5 to Daily Charts' },
      ],
    },
    {
      id: 'strategy-signals',
      label: 'Strategy-Based Signals',
      tag: 'QUANT ENGINE',
      detail: 'Generates structured trading signals grounded in proven rule-based strategies and market confluence.',
      prompt: 'Evaluating Quantitative Trend & Momentum Playbook',
      responseTitle: 'EUR/USD Long Setup • 1:2.4 R:R',
      responseBody:
        'Triggered by multi-timeframe trend alignment, pullback confirmation, and spread threshold clearance during peak liquidity.',
      metrics: [
        { k: 'Signal Basis', v: 'Rule-Based Confluence' },
        { k: 'Discipline', v: 'Predefined SL & R:R' },
        { k: 'Asset Scope', v: 'Forex · Crypto · Gold' },
      ],
    },
  ],
};

export const COMPETITIONS_CONTENT = {
  badge: 'TRADING COMPETITIONS',
  title1: 'Challenge Yourself.',
  title2: 'Compete.',
  description: 'Join exciting trading competitions in the Lunar Arena, test your execution against live leaderboards, and showcase disciplined risk-adjusted performance.',
  leaderboardTitle: 'Leaderboard – Top 3',
  highlights: [
    { value: 'Top 3', label: 'Verified Standings' },
    { value: 'Multi-Pair', label: 'EUR/USD & XAU/USD' },
    { value: 'Live Score', label: 'Risk-Adjusted Points' },
  ],
  topThree: [
    { rank: 1, trader: 'Trader Alpha', badge: '1st Place', pair: 'EUR/USD', score: '98.4 pts', pct: 98 },
    { rank: 2, trader: 'Algo Master', badge: '2nd Place', pair: 'EUR/USD', score: '94.1 pts', pct: 94 },
    { rank: 3, trader: 'Wolf Trader', badge: '3rd Place', pair: 'XAU/USD', score: '90.7 pts', pct: 90 },
  ],
};

export const COMMUNITIES_CONTENT = {
  badge: 'TELEGRAM COMMUNITIES',
  title1: 'Connect With the',
  title2: 'Trading Community',
  description: 'Join our growing trading community on Telegram to stay updated on market structure, EA releases, live competition results, and peer insights.',
  cta: { label: 'Join Community', href: 'https://t.me/lunarwolfai' },
  channels: [
    { title: 'Daily Market Briefings', desc: 'Key EUR/USD session liquidity notes & macro event catalysts.' },
    { title: 'EA Updates & Guides', desc: 'Release notes, MT5 setup walkthroughs, and parameter tips.' },
    { title: 'Global Trader Network', desc: 'Connect directly with active algorithmic & discretionary traders.' },
  ],
};

export const COURSES_CONTENT = {
  badge: 'EDUCATION',
  title1: 'Learn. Develop.',
  title2: 'Master.',
  description: 'Explore expert-led courses in trading, algo development and arbitrage designed to build real technical mastery.',
  categories: [
    {
      tag: 'FOUNDATION',
      title: 'Forex Trading Courses',
      href: '/education/categories/forex',
      desc: 'Master price structure, liquidity sessions, and disciplined FX risk management.',
      topics: ['Market Sessions', 'Price Action', 'Drawdown Control'],
    },
    {
      tag: 'AUTOMATION',
      title: 'Algo Trading Courses',
      href: '/education/categories/algo',
      desc: 'Design, test, and deploy rule-based Expert Advisors for MetaTrader 5.',
      topics: ['MT5 Architecture', 'Backtesting Rigor', 'Execution Logic'],
    },
    {
      tag: 'QUANTITATIVE',
      title: 'Arbitrage Courses',
      href: '/education/categories/arbitrage',
      desc: 'Understand cross-venue pricing inefficiencies, spread dynamics, and latency.',
      topics: ['Spread Mechanics', 'Latency Control', 'Hedging Models'],
    },
    {
      tag: 'NEURAL AI',
      title: 'AI Trading Courses',
      href: '/education/categories/ai',
      desc: 'Apply neural chart scanning, sentiment models, and AI risk audits in practice.',
      topics: ['AI Chart Vision', 'Signal Filtering', 'Strategy Validation'],
    },
  ],
  cta: { label: 'Explore Courses', href: '/education' },
};

export const FINAL_CTA_CONTENT = {
  badge: 'LUNAR WOLF ECOSYSTEM',
  title1: 'Ready to Explore the',
  title2: 'Lunar Wolf Ecosystem?',
  description: 'Automate. Analyze. Compete. Learn. Grow.',
  primaryBtnText: 'Get Started Now',
  primaryBtnAction: '/automate-ea',
};
