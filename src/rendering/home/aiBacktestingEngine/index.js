"use client";
import React from 'react';
import styles from './aiBacktestingEngine.module.scss';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { useLanguage } from '@/context/LanguageContext';

const getLeftCards = (t) => [
  {
    id: 'strategy-analysis',
    title: t('aiBacktestingEngine.index.strategyAnalysisTitle', 'Strategy Analysis'),
    description: t(
      'aiBacktestingEngine.index.strategyAnalysisDesc',
      'Evaluate your trading strategies against years of tick-level historical market data across multiple timeframes, volatility regimes, and asset classes before risking live capital.'
    ),
  },
  {
    id: 'smart-optimization',
    title: t('aiBacktestingEngine.index.smartOptimizationTitle', 'Smart Optimization'),
    description: t(
      'aiBacktestingEngine.index.smartOptimizationDesc',
      'Discover data-backed opportunities to refine entry timing, stop-loss placement, and position sizing without overfitting, unlocking stronger risk-adjusted returns.'
    ),
  },
];

const getRightCards = (t) => [
  {
    id: 'performance-insights',
    title: t('aiBacktestingEngine.index.performanceInsightsTitle', 'Performance Insights'),
    description: t(
      'aiBacktestingEngine.index.performanceInsightsDesc',
      'Analyze win rate, profit factor, Sharpe ratio, expectancy, and cumulative equity curves in granular detail to understand exactly where your edge performs best.'
    ),
  },
  {
    id: 'risk-detection',
    title: t('aiBacktestingEngine.index.riskDetectionTitle', 'Risk Detection'),
    description: t(
      'aiBacktestingEngine.index.riskDetectionDesc',
      'Automatically identify hidden drawdowns, over-leveraged exposure, correlation spikes, and tail-risk scenarios so you can harden your execution rules against sudden market shifts.'
    ),
  },
];

// 3D translucent glass pipes with smooth rounded bends connecting cards to the AI processor
const CARD_TRACES = [
  {
    id: 'card-tl',
    d: 'M 180 98 L 328 98 Q 360 98 360 130 L 360 164 Q 360 196 392 196 L 424 196',
    dur: '3.0s',
    delay: '0s',
  },
  {
    id: 'card-bl',
    d: 'M 180 322 L 328 322 Q 360 322 360 290 L 360 256 Q 360 224 392 224 L 424 224',
    dur: '3.0s',
    delay: '0.75s',
  },
  {
    id: 'card-tr',
    d: 'M 820 98 L 672 98 Q 640 98 640 130 L 640 164 Q 640 196 608 196 L 576 196',
    dur: '3.0s',
    delay: '0.35s',
  },
  {
    id: 'card-br',
    d: 'M 820 322 L 672 322 Q 640 322 640 290 L 640 256 Q 640 224 608 224 L 576 224',
    dur: '3.0s',
    delay: '1.1s',
  },
];

// Exact ditto motherboard trace pattern on all 4 sides (extended slightly longer)
const MOTHERBOARD_TRACES = [
  // Top side
  { id: 'mt-1', d: 'M 454 118 L 454 90 L 434 70 L 434 38', end: [434, 38], dur: '2.6s', delay: '0.1s' },
  { id: 'mt-2', d: 'M 467 118 L 467 74', end: [467, 74], dur: '2.1s', delay: '0.5s' },
  { id: 'mt-3', d: 'M 480 118 L 480 50 L 461 31', end: [461, 31], dur: '2.8s', delay: '0.9s' },
  { id: 'mt-4', d: 'M 498 118 L 498 58', end: [498, 58], dur: '2.3s', delay: '0.3s' },
  { id: 'mt-5', d: 'M 514 118 L 514 50 L 533 31', end: [533, 31], dur: '2.8s', delay: '0.7s' },
  { id: 'mt-6', d: 'M 526 118 L 526 74', end: [526, 74], dur: '2.1s', delay: '1.1s' },
  { id: 'mt-7', d: 'M 538 118 L 538 54', end: [538, 54], dur: '2.4s', delay: '0.4s' },
  { id: 'mt-8', d: 'M 550 118 L 550 74 L 574 50', end: [574, 50], dur: '2.7s', delay: '1.3s' },

  // Bottom side (exact ditto)
  { id: 'mb-1', d: 'M 454 302 L 454 330 L 434 350 L 434 382', end: [434, 382], dur: '2.6s', delay: '0.2s' },
  { id: 'mb-2', d: 'M 467 302 L 467 346', end: [467, 346], dur: '2.1s', delay: '0.6s' },
  { id: 'mb-3', d: 'M 480 302 L 480 370 L 461 389', end: [461, 389], dur: '2.8s', delay: '1.0s' },
  { id: 'mb-4', d: 'M 498 302 L 498 362', end: [498, 362], dur: '2.3s', delay: '0.4s' },
  { id: 'mb-5', d: 'M 514 302 L 514 370 L 533 389', end: [533, 389], dur: '2.8s', delay: '0.8s' },
  { id: 'mb-6', d: 'M 526 302 L 526 346', end: [526, 346], dur: '2.1s', delay: '1.2s' },
  { id: 'mb-7', d: 'M 538 302 L 538 366', end: [538, 366], dur: '2.4s', delay: '0.5s' },
  { id: 'mb-8', d: 'M 550 302 L 550 346 L 574 370', end: [574, 370], dur: '2.7s', delay: '1.4s' },

  // Left side (exact ditto)
  { id: 'ml-1', d: 'M 424 164 L 396 164 L 376 144 L 344 144', end: [344, 144], dur: '2.6s', delay: '0.15s' },
  { id: 'ml-2', d: 'M 424 177 L 380 177', end: [380, 177], dur: '2.1s', delay: '0.55s' },
  { id: 'ml-3', d: 'M 424 190 L 356 190 L 337 171', end: [337, 171], dur: '2.8s', delay: '0.95s' },
  { id: 'ml-4', d: 'M 424 208 L 364 208', end: [364, 208], dur: '2.3s', delay: '0.35s' },
  { id: 'ml-5', d: 'M 424 224 L 356 224 L 337 243', end: [337, 243], dur: '2.8s', delay: '0.75s' },
  { id: 'ml-6', d: 'M 424 236 L 380 236', end: [380, 236], dur: '2.1s', delay: '1.15s' },
  { id: 'ml-7', d: 'M 424 248 L 360 248', end: [360, 248], dur: '2.4s', delay: '0.45s' },
  { id: 'ml-8', d: 'M 424 260 L 380 260 L 356 284', end: [356, 284], dur: '2.7s', delay: '1.35s' },

  // Right side (exact ditto)
  { id: 'mr-1', d: 'M 576 164 L 604 164 L 624 144 L 656 144', end: [656, 144], dur: '2.6s', delay: '0.25s' },
  { id: 'mr-2', d: 'M 576 177 L 620 177', end: [620, 177], dur: '2.1s', delay: '0.65s' },
  { id: 'mr-3', d: 'M 576 190 L 644 190 L 663 171', end: [663, 171], dur: '2.8s', delay: '1.05s' },
  { id: 'mr-4', d: 'M 576 208 L 636 208', end: [636, 208], dur: '2.3s', delay: '0.45s' },
  { id: 'mr-5', d: 'M 576 224 L 644 224 L 663 243', end: [663, 243], dur: '2.8s', delay: '0.85s' },
  { id: 'mr-6', d: 'M 576 236 L 620 236', end: [620, 236], dur: '2.1s', delay: '1.25s' },
  { id: 'mr-7', d: 'M 576 248 L 640 248', end: [640, 248], dur: '2.4s', delay: '0.55s' },
  { id: 'mr-8', d: 'M 576 260 L 620 260 L 644 284', end: [644, 284], dur: '2.7s', delay: '1.45s' },
];

export default function AiBacktestingEngine() {
  const { t } = useLanguage();
  return (
    <section className={styles.backtestingSection}>
      <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="moon-tr" withSmoke />
      <div className="container">
        <SectionHeader
          align="center"
          badge={t('aiBacktestingEngine.index.badge', 'NEURAL SIMULATION CORE')}
          title1={t('aiBacktestingEngine.index.title1', 'Simulate Before')}
          title2={t('aiBacktestingEngine.index.title2', 'You Trade')}
          description={t('aiBacktestingEngine.index.description', 'Validate every strategy against historical market regimes with real-time risk, performance, and optimization telemetry.')}
        />

        <div className={styles.engineStage}>
          <div className={styles.stageRadialGlow} aria-hidden="true" />

          {/* Desktop / Tablet SVG Circuit Layer */}
          <svg
            className={styles.circuitSvg}
            viewBox="0 0 1000 420"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="traceBaseGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(0, 183, 255, 0.2)" />
                <stop offset="50%" stopColor="rgba(182, 255, 234, 0.45)" />
                <stop offset="100%" stopColor="rgba(0, 183, 255, 0.2)" />
              </linearGradient>

              <linearGradient id="signalFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00B7FF" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#00B7FF" />
              </linearGradient>
            </defs>

            {/* Ultra-thin Symmetrical Motherboard Traces */}
            <g>
              {MOTHERBOARD_TRACES.map((trace) => (
                <g key={trace.id}>
                  <path
                    d={trace.d}
                    className={styles.traceLine}
                    stroke="rgba(0, 183, 255, 0.22)"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d={trace.d}
                    pathLength="100"
                    className={styles.traceSignal}
                    stroke="url(#signalFlowGrad)"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDuration: trace.dur, animationDelay: trace.delay }}
                  />
                  <circle
                    cx={trace.end[0]}
                    cy={trace.end[1]}
                    r="1.7"
                    className={styles.nodeDot}
                    style={{ animationDelay: trace.delay }}
                  />
                </g>
              ))}
            </g>

            {/* 3D Translucent Glass Pipes (Card-to-Processor) with Internal Glow Flow */}
            <g>
              {CARD_TRACES.map((trace) => (
                <g key={trace.id}>
                  {/* Soft outer aura */}
                  <path
                    d={trace.d}
                    className={styles.pipeAura}
                    stroke="rgba(0, 183, 255, 0.34)"
                    strokeWidth="22"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Translucent emerald-glass outer body */}
                  <path
                    d={trace.d}
                    className={styles.pipeBody}
                    stroke="rgba(12, 46, 38, 0.85)"
                    strokeWidth="15"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Bright glass bevel rim */}
                  <path
                    d={trace.d}
                    stroke="rgba(0, 183, 255, 0.48)"
                    strokeWidth="12.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Luminous inner glass highlight */}
                  <path
                    d={trace.d}
                    stroke="rgba(182, 255, 234, 0.28)"
                    strokeWidth="7.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Bright inner teal core */}
                  <path
                    d={trace.d}
                    stroke="rgba(0, 183, 255, 0.65)"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Flowing glow signal inside the pipe */}
                  <path
                    d={trace.d}
                    pathLength="100"
                    className={styles.cardSignal}
                    stroke="url(#signalFlowGrad)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ animationDuration: trace.dur, animationDelay: trace.delay }}
                  />
                </g>
              ))}
            </g>
          </svg>

          {/* Left Column Cards */}
          <div className={styles.cardColumn}>
            {getLeftCards(t).map((card) => (
              <div key={card.id} className={styles.infoCard}>
                <h3 className={styles.cardTitle}>{card.title}</h3>
                <p className={styles.cardDesc}>{card.description}</p>
              </div>
            ))}
          </div>

          {/* Central Layered 3D Glass AI Processor with Edge Pins */}
          <div className={styles.centerWrapper}>
            <div className={styles.enginePulseRing} aria-hidden="true" />
            <div className={styles.pinsTop} aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div className={styles.pinsBottom} aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div className={styles.pinsLeft} aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div className={styles.pinsRight} aria-hidden="true">
              <span /><span /><span /><span /><span />
            </div>
            <div className={styles.engineOuterFrame}>
              <div className={styles.engineCore}>
                <span className={styles.engineLabel}>
                  {t('aiBacktestingEngine.index.engineLine1', 'Backtesting')}
                  <br />
                  {t('aiBacktestingEngine.index.engineLine2', 'Engine')}
                </span>
                <div className={styles.coreSparkles} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column Cards */}
          <div className={styles.cardColumn}>
            {getRightCards(t).map((card) => (
              <div key={card.id} className={styles.infoCard}>
                <h3 className={styles.cardTitle}>{card.title}</h3>
                <p className={styles.cardDesc}>{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
