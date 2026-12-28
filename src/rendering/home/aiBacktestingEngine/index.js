"use client";
import React from 'react';
import styles from './aiBacktestingEngine.module.scss';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { useLanguage } from '@/context/LanguageContext';

const getLeftCards = (t) => [
  {
    id: 'strategy-analysis',
    title: t('aiBacktestingEngine.index.strategyAnalysisTitle', '01. Historical Strategy Testing'),
    description: t(
      'aiBacktestingEngine.index.strategyAnalysisDesc',
      'Test your trading strategies using historical market data. See how your rules perform across different market conditions before applying them to live trades.'
    ),
  },
  {
    id: 'smart-optimization',
    title: t('aiBacktestingEngine.index.smartOptimizationTitle', '03. Strategy Optimization'),
    description: t(
      'aiBacktestingEngine.index.smartOptimizationDesc',
      'Adjust entry rules, stop-loss levels, take-profit targets, and trading parameters to find settings that align with your trading strategy.'
    ),
  },
];

const getRightCards = (t) => [
  {
    id: 'performance-insights',
    title: t('aiBacktestingEngine.index.performanceInsightsTitle', '02. Performance Analytics'),
    description: t(
      'aiBacktestingEngine.index.performanceInsightsDesc',
      "Understand your strategy's performance with detailed metrics, including win rate, profit factor, maximum drawdown, risk-to-reward ratio, and total returns."
    ),
  },
  {
    id: 'risk-detection',
    title: t('aiBacktestingEngine.index.riskDetectionTitle', '04. Advanced Risk Analysis'),
    description: t(
      'aiBacktestingEngine.index.riskDetectionDesc',
      "Identify potential drawdowns, losing streaks, market exposure, and risk weaknesses to better understand your strategy's limitations before live execution."
    ),
  },
];

// Smooth curved energy streams connecting the 4 cards into the circular orbital core
const ENERGY_STREAMS = [
  { id: 'stream-tl', d: 'M 250 105 C 335 105, 345 182, 412 198', dur: '2.8s', delay: '0s' },
  { id: 'stream-bl', d: 'M 250 315 C 335 315, 345 238, 412 222', dur: '2.8s', delay: '0.7s' },
  { id: 'stream-tr', d: 'M 750 105 C 665 105, 655 182, 588 198', dur: '2.8s', delay: '0.35s' },
  { id: 'stream-br', d: 'M 750 315 C 665 315, 655 238, 588 222', dur: '2.8s', delay: '1.05s' },
];

export default function AiBacktestingEngine() {
  const { t } = useLanguage();
  return (
    <section className={styles.backtestingSection}>
      <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="moon-tr" withSmoke />
      <div className="container">
        <SectionHeader
          align="center"
          badge={t('aiBacktestingEngine.index.badge', 'FOUR KEY FEATURES')}
          title1={t('aiBacktestingEngine.index.title1', 'Test Your Trading Strategy &')}
          title2={t('aiBacktestingEngine.index.title2', 'Master Backtesting Basics.')}
          description={t(
            'aiBacktestingEngine.index.description',
            "Don't risk real capital on an untested strategy. Use Lunar Wolf Backtesting to test trading ideas against historical market data, measure performance, optimize trading rules, and identify potential risks before entering live markets."
          )}
        />

        <div className={styles.engineStage}>
          <div className={styles.stageRadialGlow} aria-hidden="true" />

          {/* Curved Animated Data Streams (Card-to-Orbital Core) */}
          <svg
            className={styles.circuitSvg}
            viewBox="0 0 1000 420"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="streamFlowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#00B7FF" />
                <stop offset="50%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#14d890" />
              </linearGradient>
            </defs>

            {ENERGY_STREAMS.map((stream) => (
              <g key={stream.id}>
                <path
                  d={stream.d}
                  className={styles.streamAura}
                  stroke="rgba(0, 183, 255, 0.16)"
                  strokeWidth="10"
                  strokeLinecap="round"
                />
                <path
                  d={stream.d}
                  className={styles.streamBase}
                  stroke="rgba(129, 217, 255, 0.28)"
                  strokeWidth="2"
                  strokeDasharray="4 5"
                  strokeLinecap="round"
                />
                <path
                  d={stream.d}
                  pathLength="100"
                  className={styles.streamPulse}
                  stroke="url(#streamFlowGrad)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  style={{ animationDuration: stream.dur, animationDelay: stream.delay }}
                />
              </g>
            ))}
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

          {/* Center Animated Orbital Simulation & Equity-Curve Core */}
          <div className={styles.centerWrapper}>
            <div className={styles.enginePulseRing} aria-hidden="true" />
            <div className={styles.orbitRingOuter} aria-hidden="true">
              <span className={styles.orbitNode} />
              <span className={styles.orbitNode} />
              <span className={styles.orbitNode} />
              <span className={styles.orbitNode} />
            </div>
            <div className={styles.orbitRingInner} aria-hidden="true" />

            <div className={styles.engineCore}>
              <div className={styles.radarSweep} aria-hidden="true" />

              {/* Animated Live-Drawing Equity Curve Backdrop */}
              <svg className={styles.coreChartSvg} viewBox="0 0 180 90" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="coreCurveFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="coreCurveStroke" x1="0" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#38bdf8" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
                <line x1="12" y1="68" x2="168" y2="68" stroke="rgba(186, 230, 253, 0.14)" strokeDasharray="3 4" />
                <path
                  d="M14 68 C34 64, 44 50, 62 54 C78 58, 92 34, 112 38 C130 42, 146 18, 166 14 L166 86 L14 86 Z"
                  fill="url(#coreCurveFill)"
                />
                <path
                  d="M14 68 C34 64, 44 50, 62 54 C78 58, 92 34, 112 38 C130 42, 146 18, 166 14"
                  pathLength="100"
                  stroke="url(#coreCurveStroke)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className={styles.animatedCurve}
                />
                <circle cx="166" cy="14" r="3.5" fill="#34d399" className={styles.nodeDot} />
              </svg>

              <span className={styles.engineLabel}>
                {t('aiBacktestingEngine.index.engineLine1', 'Backtesting')}
                <br />
                {t('aiBacktestingEngine.index.engineLine2', 'Engine')}
              </span>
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
