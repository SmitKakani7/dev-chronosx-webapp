export const getFeatureData = (t) => [
  {
    id: 0,
    step: '01',
    modelKey: 'Neural-v4.2',
    name: 'Neural Engine',
    badge: t('homeSections.aiAssistant.feature0.badge', 'LIVE REASONING'),
    title: t('homeSections.aiAssistant.feature0.title', 'Instant AI Market Insights'),
    desc: t('homeSections.aiAssistant.feature0.desc', 'Receive real-time multi-modal market analysis, structural pattern recognition, and high-probability setup alerts with institutional precision.'),
    metric: t('homeSections.aiAssistant.feature0.metric', 'Latency: < 12ms • Multi-Asset'),
    iconType: 'lightning'
  },
  {
    id: 1,
    step: '02',
    modelKey: 'GPT-4o Vision',
    name: 'Vision Analysis',
    badge: t('homeSections.aiAssistant.feature1.badge', 'AUTO STRUCTURE'),
    title: t('homeSections.aiAssistant.feature1.title', 'Smarter Automated Analysis'),
    desc: t('homeSections.aiAssistant.feature1.desc', 'AI dynamically scans chart structures, detects liquidity imbalances, and maps harmonic key levels 24/7.'),
    metric: t('homeSections.aiAssistant.feature1.metric', 'Pattern Engine: Vision-v4.2 • 98.4%'),
    iconType: 'robot'
  },
  {
    id: 2,
    step: '03',
    modelKey: 'DeepReasoning',
    name: 'Decision Guard',
    badge: t('homeSections.aiAssistant.feature2.badge', 'DECISION COPILOT'),
    title: t('homeSections.aiAssistant.feature2.title', 'Real-Time Decision Support'),
    desc: t('homeSections.aiAssistant.feature2.desc', 'Execute trades backed by automated risk calibration, dynamic target projections, and intelligent trailing guard protection.'),
    metric: t('homeSections.aiAssistant.feature2.metric', 'Risk Engine: Auto Calibration • Dynamic Guard'),
    iconType: 'gauge'
  }
];

export const getModelConfigurations = (t) => ({
  'Neural-v4.2': {
    name: 'Lunar Wolf Neural Engine v4.2',
    category: t('homeSections.aiAssistant.neural.category', 'Multi-Modal Reasoning'),
    activeTabLabel: t('homeSections.aiAssistant.neural.activeTabLabel', 'REAL-TIME ANALYSIS'),
    prompt: t('homeSections.aiAssistant.neural.prompt', 'Identify structural liquidity gaps and optimal risk-reward parameters for high-probability setups.'),
    confidence: t('homeSections.aiAssistant.neural.confidence', '98.4% Confluence Score'),
    recommendation: t('homeSections.aiAssistant.neural.recommendation', 'STRUCTURAL BREAKOUT VALIDATED'),
    statusTag: t('homeSections.aiAssistant.neural.statusTag', 'HIGH ACCURACY'),
    pipelineSteps: [
      { step: '01', name: t('homeSections.aiAssistant.neural.pipeline1Name', 'Pattern Recognition'), status: t('homeSections.aiAssistant.neural.pipeline1Status', 'Structure Identified'), detail: t('homeSections.aiAssistant.neural.pipeline1Detail', 'Harmonic Confluence & Breakout Zone') },
      { step: '02', name: t('homeSections.aiAssistant.neural.pipeline2Name', 'Liquidity Analysis'), status: t('homeSections.aiAssistant.neural.pipeline2Status', 'Sweep Confirmed'), detail: t('homeSections.aiAssistant.neural.pipeline2Detail', 'Institutional Volume Footprint') },
      { step: '03', name: t('homeSections.aiAssistant.neural.pipeline3Name', 'Risk Calibration'), status: t('homeSections.aiAssistant.neural.pipeline3Status', 'Guard Active'), detail: t('homeSections.aiAssistant.neural.pipeline3Detail', 'Auto Trailing Guard Locked (1:3.4 R:R)') }
    ],
    keyTakeaways: [
      { label: t('homeSections.aiAssistant.neural.takeaway1Label', 'Market Structure'), val: t('homeSections.aiAssistant.neural.takeaway1Val', 'Higher High Breakout Confirmed'), color: 'gold' },
      { label: t('homeSections.aiAssistant.neural.takeaway2Label', 'Confidence Score'), val: t('homeSections.aiAssistant.neural.takeaway2Val', '98.4% Neural Confluence'), color: 'green' },
      { label: t('homeSections.aiAssistant.neural.takeaway3Label', 'Risk Calibration'), val: t('homeSections.aiAssistant.neural.takeaway3Val', 'Auto Trailing Guard Locked'), color: 'cyan' }
    ],
    logs: [
      { time: '17:12:42', type: 'engine', text: t('homeSections.aiAssistant.neural.log1', 'Neural Engine verified multi-timeframe trend alignment across all timeframes.') },
      { time: '17:12:38', type: 'orderflow', text: t('homeSections.aiAssistant.neural.log2', 'Pattern Detector matched 98.4% similarity against historical dataset.') },
      { time: '17:12:30', type: 'risk', text: t('homeSections.aiAssistant.neural.log3', 'Risk Guard calibrated automated trailing protection with 1:3.4 ratio.') }
    ]
  },
  'GPT-4o Vision': {
    name: 'GPT-4o Vision Copilot',
    category: t('homeSections.aiAssistant.vision.category', 'Computer Vision'),
    activeTabLabel: t('homeSections.aiAssistant.vision.activeTabLabel', 'PATTERN DETECTION'),
    prompt: t('homeSections.aiAssistant.vision.prompt', 'Scan multi-timeframe price action to detect liquidity sweeps and key support-resistance zones.'),
    confidence: t('homeSections.aiAssistant.vision.confidence', '97.8% Precision Rating'),
    recommendation: t('homeSections.aiAssistant.vision.recommendation', 'LIQUIDITY SWEEP DETECTED'),
    statusTag: t('homeSections.aiAssistant.vision.statusTag', 'AUTO STRUCTURE'),
    pipelineSteps: [
      { step: '01', name: t('homeSections.aiAssistant.vision.pipeline1Name', 'Visual Scanner'), status: t('homeSections.aiAssistant.vision.pipeline1Status', 'Chart Processed'), detail: t('homeSections.aiAssistant.vision.pipeline1Detail', 'Multi-Timeframe Spatial Mapping') },
      { step: '02', name: t('homeSections.aiAssistant.vision.pipeline2Name', 'Structure Engine'), status: t('homeSections.aiAssistant.vision.pipeline2Status', 'Imbalance Mapped'), detail: t('homeSections.aiAssistant.vision.pipeline2Detail', 'Fair Value Gap Detected') },
      { step: '03', name: t('homeSections.aiAssistant.vision.pipeline3Name', 'Target Generator'), status: t('homeSections.aiAssistant.vision.pipeline3Status', 'Projection Ready'), detail: t('homeSections.aiAssistant.vision.pipeline3Detail', 'Dynamic Fibonacci Target 61.8%') }
    ],
    keyTakeaways: [
      { label: t('homeSections.aiAssistant.vision.takeaway1Label', 'Visual Mapping'), val: t('homeSections.aiAssistant.vision.takeaway1Val', 'Multi-Timeframe Spatial Mesh'), color: 'cyan' },
      { label: t('homeSections.aiAssistant.vision.takeaway2Label', 'Imbalance Engine'), val: t('homeSections.aiAssistant.vision.takeaway2Val', 'Fair Value Gap Cleared'), color: 'green' },
      { label: t('homeSections.aiAssistant.vision.takeaway3Label', 'Accuracy Rating'), val: t('homeSections.aiAssistant.vision.takeaway3Val', '97.8% Precision Score'), color: 'gold' }
    ],
    logs: [
      { time: '17:12:44', type: 'engine', text: t('homeSections.aiAssistant.vision.log1', 'GPT-4o Vision Engine analyzed spatial chart vectors and key levels.') },
      { time: '17:12:36', type: 'orderflow', text: t('homeSections.aiAssistant.vision.log2', 'Fair Value Gap mapped with 97.8% confidence on 1H timeframe.') },
      { time: '17:12:28', type: 'risk', text: t('homeSections.aiAssistant.vision.log3', 'Target projection calibrated for optimal risk-adjusted reward.') }
    ]
  },
  'DeepReasoning': {
    name: 'DeepReasoning Risk Engine',
    category: t('homeSections.aiAssistant.deep.category', 'Autonomous Guard'),
    activeTabLabel: t('homeSections.aiAssistant.deep.activeTabLabel', 'RISK COPILOT'),
    prompt: t('homeSections.aiAssistant.deep.prompt', 'Calculate dynamic position sizing and automated trailing stop-loss parameters.'),
    confidence: t('homeSections.aiAssistant.deep.confidence', '99.1% Guard Reliability'),
    recommendation: t('homeSections.aiAssistant.deep.recommendation', 'AUTOMATED RISK GUARD ACTIVE'),
    statusTag: t('homeSections.aiAssistant.deep.statusTag', 'DYNAMIC GUARD'),
    pipelineSteps: [
      { step: '01', name: t('homeSections.aiAssistant.deep.pipeline1Name', 'Volatility Engine'), status: t('homeSections.aiAssistant.deep.pipeline1Status', 'Metrics Scanned'), detail: t('homeSections.aiAssistant.deep.pipeline1Detail', 'Real-Time Volatility Guard') },
      { step: '02', name: t('homeSections.aiAssistant.deep.pipeline2Name', 'R:R Optimizer'), status: t('homeSections.aiAssistant.deep.pipeline2Status', 'Ratio Calibrated'), detail: t('homeSections.aiAssistant.deep.pipeline2Detail', 'Optimal Risk Ceiling Applied') },
      { step: '03', name: t('homeSections.aiAssistant.deep.pipeline3Name', 'Stop Protection'), status: t('homeSections.aiAssistant.deep.pipeline3Status', 'Trailing Active'), detail: t('homeSections.aiAssistant.deep.pipeline3Detail', 'Dynamic Stop Loss Safeguard') }
    ],
    keyTakeaways: [
      { label: t('homeSections.aiAssistant.deep.takeaway1Label', 'Volatility Guard'), val: t('homeSections.aiAssistant.deep.takeaway1Val', 'Real-Time Volatility Scanned'), color: 'green' },
      { label: t('homeSections.aiAssistant.deep.takeaway2Label', 'Risk Ratio'), val: t('homeSections.aiAssistant.deep.takeaway2Val', '1 : 3.8 Optimal Calibration'), color: 'gold' },
      { label: t('homeSections.aiAssistant.deep.takeaway3Label', 'Guard Status'), val: t('homeSections.aiAssistant.deep.takeaway3Val', '99.1% Dynamic Protection'), color: 'cyan' }
    ],
    logs: [
      { time: '17:12:45', type: 'engine', text: t('homeSections.aiAssistant.deep.log1', 'DeepReasoning Engine computed real-time volatility distribution.') },
      { time: '17:12:40', type: 'orderflow', text: t('homeSections.aiAssistant.deep.log2', 'Optimal risk ratio calculated at 1:3.8 risk-reward balance.') },
      { time: '17:12:32', type: 'risk', text: t('homeSections.aiAssistant.deep.log3', 'Dynamic trailing guard active with automated risk mitigation.') }
    ]
  }
});
