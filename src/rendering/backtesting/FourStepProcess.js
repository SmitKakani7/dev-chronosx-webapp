"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { authNavigate } from '@/lib/authRedirect';
import SectionHeader from '@/components/sectionHeader';
import styles from './backtesting.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const GearIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
  </svg>
);

const PlayIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="5 3 19 12 5 21 5 3" />
  </svg>
);

const ChartPieIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  </svg>
);

const RefreshIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </svg>
);

const getSteps = (t) => [
  {
    num: "01",
    icon: <GearIcon />,
    title: t('backtesting.fourStepProcess.setYourParameters', 'Set Your Parameters'),
    desc: t('backtesting.fourStepProcess.chooseTheSymbolTimeframe', 'Choose the symbol, timeframe, historical date range, capital, and select the strategy or bot you want to test.')
  },
  {
    num: "02",
    icon: <PlayIcon />,
    title: t('backtesting.fourStepProcess.runTheBacktest', 'Run the Backtest'),
    desc: t('backtesting.fourStepProcess.lunarWolfProcessesHistoricalMarket', 'Lunar Wolf processes historical market data and simulates your strategy based on the configured rules and conditions.')
  },
  {
    num: "03",
    icon: <ChartPieIcon />,
    title: t('backtesting.fourStepProcess.analyzeResults', 'Analyze Results'),
    desc: t('backtesting.fourStepProcess.reviewPerformanceMetricsEquity', 'Review performance metrics, equity curves, drawdown, trade statistics, and individual trades in detail.')
  },
  {
    num: "04",
    icon: <RefreshIcon />,
    title: t('backtesting.fourStepProcess.refineImprove', 'Refine & Improve'),
    desc: t('backtesting.fourStepProcess.adjustYourSettingsTest', 'Adjust your settings, test again, compare results, and continuously refine your strategy.')
  }
];

export default function FourStepProcess({ onCtaClick }) {
  const { t } = useLanguage();
  const STEPS = getSteps(t);
  const router = useRouter();

  const handleStartNow = () => {
    if (onCtaClick) {
      onCtaClick();
    } else {
      authNavigate(router, '/dashboard');
    }
  };

  return (
    <section className={styles.stepsSection}>
      <div className="container">
        {/* Header */}
        <SectionHeader
          badge={t('backtesting.fourStepProcess.workflowProcess', 'WORKFLOW PROCESS')}
          title1={t('backtesting.fourStepProcess.backtestingMadeSimple', 'Backtesting Made Simple')}
          title2={t('backtesting.fourStepProcess.in4Steps', 'in 4 Steps')}
          description={t('backtesting.fourStepProcess.getStartedInMinutes', 'Get started in minutes and turn your trading ideas into data-backed strategies.')}
        />

        {/* Steps Grid */}
        <div className={styles.stepsGrid}>
          {STEPS.map((step, index) => (
            <motion.div
              key={index}
              className={styles.stepCard}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              whileHover={{ y: -6 }}
            >
              <div className={styles.stepHeader}>
                <span className={styles.stepNumber}>{step.num}</span>
                <div className={styles.stepIconWrap}>
                  {step.icon}
                </div>
              </div>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepDesc}>{step.desc}</p>
            </motion.div>
          ))}
        </div>

        {/* CTA Button */}
        <motion.div
          className={styles.stepsCtaRow}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
        >
          <button
            type="button"
            className={styles.primaryCtaBtn}
            onClick={handleStartNow}
          >
            <span>{t('backtesting.fourStepProcess.startNow', 'START NOW')}</span>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
