"use client";
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { AUTOMATED_EA_CONTENT } from '../landingData';
import styles from './AutomatedEaSection.module.scss';
import shared from '../shared.module.scss';

const FEATURE_DETAILS = [
  {
    sub: 'Regime-switching logic calibrated for trending breakouts and range sessions.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    sub: 'Deeply optimized since 2015 around EUR/USD spreads and session liquidity.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M14.5 9a3.5 3.5 0 0 0-5 2v2a3.5 3.5 0 0 0 5 2" />
        <path d="M8 11h4M8 13h4" />
      </svg>
    ),
  },
  {
    sub: 'Predefined stop-loss protection, drawdown guardrails, and spread thresholds.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
  },
  {
    sub: 'Guided MT5 broker bridge deploys onto your account in minutes without coding.',
    icon: (
      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
      </svg>
    ),
  },
];

export default function AutomatedEaSection() {
  const executionCards = AUTOMATED_EA_CONTENT.execution.cards;
  const [activeStep, setActiveStep] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const stageRef = useRef(null);
  const cardRefs = useRef([]);
  const [connectorPaths, setConnectorPaths] = useState({ width: 1120, height: 460, paths: [] });

  const updateConnectors = useCallback(() => {
    const stageEl = stageRef.current;
    if (!stageEl || cardRefs.current.length < 4) return;
    const stageRect = stageEl.getBoundingClientRect();
    const rects = cardRefs.current.map((el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left - stageRect.left,
        right: r.right - stageRect.left,
        top: r.top - stageRect.top,
        bottom: r.bottom - stageRect.top,
        cx: r.left - stageRect.left + r.width / 2,
      };
    });

    if (rects.some((r) => !r)) return;
    const [c0, c1, c2, c3] = rects;

    const p1Y = c0.top + Math.max(18, (c1.top - c0.top) * 0.38);
    const r1 = Math.max(4, Math.min(16, (c1.top - p1Y) * 0.48));
    const p1 = `M ${c0.right} ${p1Y} L ${c1.cx - r1} ${p1Y} Q ${c1.cx} ${p1Y} ${c1.cx} ${p1Y + r1} L ${c1.cx} ${Math.max(p1Y + r1 + 4, c1.top - 2)}`;

    const p2Mid = (c0.bottom + c2.top) * 0.48;
    const p2Y = Math.min(c1.bottom - 18, Math.max(c0.bottom + 22, p2Mid));
    const r2 = Math.max(4, Math.min(16, (c2.top - p2Y) * 0.48));
    const p2 = `M ${c1.left} ${p2Y} L ${c2.cx + r2} ${p2Y} Q ${c2.cx} ${p2Y} ${c2.cx} ${p2Y + r2} L ${c2.cx} ${Math.max(p2Y + r2 + 4, c2.top - 2)}`;

    const p3Y = c2.top + Math.max(18, (c3.top - c2.top) * 0.38);
    const r3 = Math.max(4, Math.min(16, (c3.top - p3Y) * 0.48));
    const p3 = `M ${c2.right} ${p3Y} L ${c3.cx - r3} ${p3Y} Q ${c3.cx} ${p3Y} ${c3.cx} ${p3Y + r3} L ${c3.cx} ${Math.max(p3Y + r3 + 4, c3.top - 2)}`;

    setConnectorPaths({
      width: stageRect.width,
      height: stageRect.height,
      paths: [p1, p2, p3],
    });
  }, []);

  useEffect(() => {
    const rafId = requestAnimationFrame(updateConnectors);
    const settleTimer = setTimeout(updateConnectors, 220);
    if (typeof ResizeObserver === 'undefined' || !stageRef.current) {
      return () => {
        cancelAnimationFrame(rafId);
        clearTimeout(settleTimer);
      };
    }
    const ro = new ResizeObserver(updateConnectors);
    ro.observe(stageRef.current);
    window.addEventListener('resize', updateConnectors);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(settleTimer);
      ro.disconnect();
      window.removeEventListener('resize', updateConnectors);
    };
  }, [updateConnectors]);

  useEffect(() => {
    if (isPaused) return undefined;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % executionCards.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [isPaused, executionCards.length]);

  return (
    <>
      {/* Section 2: Built for EURUSD (Full-Viewport Left-Anchored Cyber Wolf + Right Spec Stage) */}
      <section className={`${shared.section} ${styles.eaSection}`}>
        <WolfSectionBackdrop orbPattern="diagonal-tl" withSmoke />

        <div className={styles.wolfSentinelStage} aria-hidden="true">
          <div className={styles.sentinelAura} />
          <img src="/assets/lunar/dollar.webp" alt="" className={styles.coinWatermark} />
          <img
            src="/assets/lunar/wolf.png"
            alt="Lunar Wolf Algorithmic EA Sentinel"
            className={styles.sentinelWolfImg}
          />
        </div>

        <div className={`container-xl ${styles.eaContainer}`}>
          <div className={styles.sentinelGrid}>
            <div className={styles.specColumn}>
              <span className={styles.eyebrow}>{AUTOMATED_EA_CONTENT.badge}</span>
              <h2 className={styles.sectionTitle}>
                {AUTOMATED_EA_CONTENT.title1}{' '}
                <span>{AUTOMATED_EA_CONTENT.title2}</span>
              </h2>
              <p className={styles.sectionDesc}>{AUTOMATED_EA_CONTENT.description}</p>

              <div className={styles.telemetryStrip}>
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

              <div className={styles.featureList}>
                {AUTOMATED_EA_CONTENT.keyFeatures.map((feat, idx) => {
                  const meta = FEATURE_DETAILS[idx % FEATURE_DETAILS.length];
                  return (
                    <div key={feat} className={styles.featureItem}>
                      <span className={styles.featureIcon}>{meta.icon}</span>
                      <div>
                        <h3>{feat}</h3>
                        <p>{meta.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={styles.ctaWrap}>
                <Link href={AUTOMATED_EA_CONTENT.cta.href} className={shared.primaryBtn}>
                  <span>{AUTOMATED_EA_CONTENT.cta.label}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Clean Animated Zig-Zag Execution Flow */}
      <section
        className={`${shared.section} ${styles.executionSection}`}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <WolfSectionBackdrop orbPattern="center-halo" />

        <div className="container">
          <div className={styles.executionWrapper}>
            <div className={styles.executionHeader}>
              <h2>{AUTOMATED_EA_CONTENT.execution.title}</h2>
              <p>{AUTOMATED_EA_CONTENT.execution.subtitle}</p>
            </div>

            <div className={styles.zigZagStage} ref={stageRef}>
              {/* Dynamically Measured Dashed Connector Paths (Step 1 -> 2 -> 3 -> 4) */}
              {connectorPaths.paths.length > 0 && (
                <svg
                  className={styles.zigZagSvg}
                  viewBox={`0 0 ${connectorPaths.width} ${connectorPaths.height}`}
                  aria-hidden="true"
                >
                  <defs>
                    <marker
                      id="flowArrow"
                      viewBox="0 0 10 10"
                      refX="6"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 1 1 L 9 5 L 1 9 z" fill="rgba(129, 217, 255, 0.72)" />
                    </marker>
                  </defs>
                  {connectorPaths.paths.map((d, i) => (
                    <g key={i}>
                      <path d={d} fill="none" className={styles.connectorTrack} markerEnd="url(#flowArrow)" />
                      <path
                        d={d}
                        fill="none"
                        className={`${styles.connectorPulse} ${activeStep === i || activeStep === i + 1 ? styles.connectorPulseActive : ''}`}
                      />
                    </g>
                  ))}
                </svg>
              )}

              <div className={styles.zigZagGrid}>
                {executionCards.map((card, idx) => {
                  const isOffset = idx % 2 === 1;
                  const isActive = idx === activeStep;
                  const meta = FEATURE_DETAILS[idx % FEATURE_DETAILS.length];
                  return (
                    <div
                      key={card.title}
                      ref={(el) => { cardRefs.current[idx] = el; }}
                      onMouseEnter={() => setActiveStep(idx)}
                      onClick={() => setActiveStep(idx)}
                      className={`${styles.flowCard} ${isOffset ? styles.flowCardRight : styles.flowCardLeft} ${isActive ? styles.flowCardActive : ''}`}
                    >
                      <div className={styles.flowCardHead}>
                        <div className={styles.flowTitleGroup}>
                          <span className={styles.flowIcon}>{meta.icon}</span>
                          <h3>{card.title}</h3>
                        </div>
                        <span className={styles.flowStepPill}>0{idx + 1}</span>
                      </div>
                      <p>{card.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
