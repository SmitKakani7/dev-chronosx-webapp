"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { AUTOMATED_EA_CONTENT } from '../landingData';
import styles from './AutomatedEaSection.module.scss';
import shared from '../shared.module.scss';

const FEATURE_META = [
  {
    sub: 'Dynamic market-regime logic calibrated for live volatility.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    sub: 'Dedicated optimization around EUR/USD spread and session liquidity.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M14.5 9a3.5 3.5 0 0 0-5 2v2a3.5 3.5 0 0 0 5 2" />
        <path d="M8 11h4M8 13h4" />
      </svg>
    ),
  },
  {
    sub: 'Built-in exposure caps, stop-loss protection, and spread guards.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    sub: 'Guided MT5 onboarding that deploys in minutes without coding.',
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
  },
];

export default function AutomatedEaSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="diagonal-tl" />
      <div className="container">
        <div className={styles.experienceGrid}>
          {/* Left: Headline + Telemetry Strip + CTA */}
          <div className={styles.leftStage}>
            <span className={styles.eyebrow}>{AUTOMATED_EA_CONTENT.badge}</span>
            <h2 className={styles.sectionTitle}>
              {AUTOMATED_EA_CONTENT.title1}{' '}
              <span>{AUTOMATED_EA_CONTENT.title2}</span>
            </h2>
            <p className={styles.sectionDesc}>{AUTOMATED_EA_CONTENT.description}</p>

            <div className={styles.telemetryBar}>
              <div>
                <strong>2015–2026</strong>
                <span>Historical Backtest</span>
              </div>
              <div>
                <strong>EUR/USD</strong>
                <span>Primary Focus</span>
              </div>
              <div>
                <strong>MT5</strong>
                <span>Automated Bridge</span>
              </div>
            </div>

            <div className={styles.ctaWrap}>
              <Link href={AUTOMATED_EA_CONTENT.cta.href} className={shared.primaryBtn}>
                <span>{AUTOMATED_EA_CONTENT.cta.label}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Right: Balanced 2x2 Feature Card Grid */}
          <div className={styles.rightGrid}>
            {AUTOMATED_EA_CONTENT.keyFeatures.map((feat, idx) => {
              const meta = FEATURE_META[idx % FEATURE_META.length];
              return (
                <div key={feat} className={`${shared.glassCard} ${styles.featureCard}`}>
                  <div className={styles.cardTopLine} />
                  <div className={styles.cardHeaderRow}>
                    <span className={styles.rowIcon}>{meta.icon}</span>
                    <span className={styles.rowNum}>{String(idx + 1).padStart(2, '0')}</span>
                  </div>
                  <h3>{feat}</h3>
                  <p>{meta.sub}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Disciplined Execution Sub-Section */}
        <div className={styles.executionBlock}>
          <div className={styles.executionHeader}>
            <h3>{AUTOMATED_EA_CONTENT.execution.title}</h3>
            <p>{AUTOMATED_EA_CONTENT.execution.subtitle}</p>
          </div>
          <div className={styles.executionGrid}>
            {AUTOMATED_EA_CONTENT.execution.cards.map((card, idx) => (
              <div key={card.title} className={`${shared.glassCard} ${styles.stepCard}`}>
                <div className={styles.cardTopLine} />
                <div className={styles.stepHeader}>
                  <span className={styles.stepBadge}>Step {idx + 1}</span>
                  <span className={styles.stepIconBox}>{FEATURE_META[idx % FEATURE_META.length].icon}</span>
                </div>
                <h4>{card.title}</h4>
                <p>{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
