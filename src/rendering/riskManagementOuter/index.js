'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import styles from './riskManagementOuter.module.scss';

const WALKTHROUGH_STEPS = [
    {
        step: '01',
        title: 'Select Instrument & Direction',
        desc: 'Choose from 24+ supported Forex, Metals, Crypto, and Index pairs with live market tick feeds.',
        badge: 'XAUUSD • BUY / LONG',
        metrics: [
            { label: 'Live Market Tick', value: '$3,597.38' },
            { label: 'Account Balance', value: '$10,000.00' },
            { label: 'Direction', value: 'BUY / LONG' },
        ],
    },
    {
        step: '02',
        title: 'Configure Risk Budget & ATR Buffer',
        desc: 'Set your risk per trade (0.5% – 3%) and let the 14-period Wilder ATR engine place your Stop-Loss beyond institutional liquidity sweeps.',
        badge: '1.0% RISK • 14-ATR BUFFER',
        metrics: [
            { label: 'Risk Budget', value: '$100.00 (1%)' },
            { label: '14-Period ATR', value: '174.9 pips' },
            { label: 'Suggested SL', value: '262.4 pips' },
        ],
    },
    {
        step: '03',
        title: 'Run Gemini AI Pre-Trade Audit',
        desc: 'Our AI risk engine evaluates multi-timeframe EMA alignment, R:R asymmetry, and red-folder news blackouts in seconds.',
        badge: 'AI AUDIT IN PROGRESS',
        metrics: [
            { label: 'Trend Alignment', value: '20/50 EMA Bullish' },
            { label: 'R:R Ratio', value: '1 : 2.20' },
            { label: 'News Blackout', value: 'Clear' },
        ],
    },
    {
        step: '04',
        title: 'Institutional Verdict & Lot Size',
        desc: 'Receive a floored broker lot size (0.01 step precision) and a clear GO / CAUTION / NO-GO verdict before executing.',
        badge: 'APPROVED • SCORE 86/100',
        metrics: [
            { label: 'Position Size', value: '0.03 Lots' },
            { label: 'Max Risk', value: '$78.72' },
            { label: 'Potential Gain', value: '+$173.18' },
        ],
    },
];

const CAPABILITIES = [
    {
        tag: 'CAPITAL PRESERVATION',
        title: 'Strict Lot Step Precision',
        desc: 'Position sizes are always floored to exact broker lot steps (0.01 lot) so you never silently exceed your pre-calculated dollar risk limit.',
    },
    {
        tag: 'STOP-HUNT DEFENSE',
        title: '14-Period Wilder ATR Buffer',
        desc: 'Automatically calculates volatility noise buffers so your Stop-Loss sits safely outside routine spread widening and liquidity sweeps.',
    },
    {
        tag: 'GEMINI AI VERIFICATION',
        title: 'Pre-Trade Institutional Audit',
        desc: 'Validates your setup against 20 & 50 EMA trend alignment, minimum 1:1.5 Risk-to-Reward asymmetry, and high-impact economic events.',
    },
    {
        tag: 'EXECUTION AUDIT',
        title: '6-Gate Safety Protocol',
        desc: 'Every trade is scored across 6 institutional risk gates before you risk a single dollar of live capital.',
    },
];

export default function RiskManagementOuter() {
    const [activeStep, setActiveStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);

    useEffect(() => {
        if (!isPlaying) return;
        const timer = setInterval(() => {
            setActiveStep((prev) => (prev + 1) % WALKTHROUGH_STEPS.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [isPlaying]);

    const current = WALKTHROUGH_STEPS[activeStep];

    return (
        <div className={styles.pageWrapper}>
            {/* Section 1: Hero */}
            <section className={styles.heroSection}>
                <div className={styles.container}>
                    <span className={styles.heroBadge}>INSTITUTIONAL RISK ENGINE</span>
                    <h1 className={styles.heroTitle}>
                        PRE-TRADE RISK MANAGEMENT{' '}
                        <span className={styles.accent}>THAT PROTECTS CAPITAL</span>
                    </h1>
                    <p className={styles.heroSubtitle}>
                        Calculate broker-floored position sizes, apply 14-period Wilder ATR volatility
                        buffers, and run Gemini AI pre-trade verification before placing any order.
                    </p>
                    <div className={styles.heroActions}>
                        <Link href="/risk-management" className={styles.primaryBtn}>
                            Launch Risk Audit
                        </Link>
                        <a href="#walkthrough" className={styles.secondaryBtn}>
                            See How It Works
                        </a>
                    </div>
                </div>
            </section>

            {/* Section 2: Interactive Walkthrough (Video-Style Auto-Playing Demo) */}
            <section id="walkthrough" className={styles.walkthroughSection}>
                <div className={styles.container}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTag}>INTERACTIVE WALKTHROUGH</span>
                        <h2 className={styles.sectionTitle}>How to Use AI Risk Management</h2>
                        <p className={styles.sectionDesc}>
                            Watch the 4-step institutional workflow from trade parameters to final AI verdict.
                        </p>
                    </div>

                    <div className={styles.playerShell}>
                        <div className={styles.playerTopBar}>
                            <div className={styles.playerDots}>
                                <span />
                                <span />
                                <span />
                            </div>
                            <span className={styles.playerLabel}>Pre-Trade Risk Audit — Live Tool Walkthrough</span>
                            <button
                                type="button"
                                className={styles.playToggleBtn}
                                onClick={() => setIsPlaying((p) => !p)}
                            >
                                {isPlaying ? 'Pause Demo' : 'Play Demo'}
                            </button>
                        </div>

                        <div className={styles.playerBody}>
                            <div className={styles.stepsList}>
                                {WALKTHROUGH_STEPS.map((item, idx) => (
                                    <button
                                        key={item.step}
                                        type="button"
                                        className={`${styles.stepCard} ${idx === activeStep ? styles.stepCardActive : ''}`}
                                        onClick={() => {
                                            setActiveStep(idx);
                                            setIsPlaying(false);
                                        }}
                                    >
                                        <span className={styles.stepNum}>{item.step}</span>
                                        <div>
                                            <h4>{item.title}</h4>
                                            <p>{item.desc}</p>
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <div className={styles.previewStage}>
                                <div className={styles.previewBadge}>{current.badge}</div>
                                <h3 className={styles.previewTitle}>{current.title}</h3>
                                <p className={styles.previewDesc}>{current.desc}</p>

                                <div className={styles.previewMetrics}>
                                    {current.metrics.map((m) => (
                                        <div key={m.label} className={styles.metricBox}>
                                            <span>{m.label}</span>
                                            <strong>{m.value}</strong>
                                        </div>
                                    ))}
                                </div>

                                <div className={styles.progressTrack}>
                                    {WALKTHROUGH_STEPS.map((item, idx) => (
                                        <div
                                            key={item.step}
                                            className={`${styles.progressSegment} ${idx === activeStep ? styles.progressActive : ''} ${idx < activeStep ? styles.progressDone : ''}`}
                                        />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 3: Core Capabilities */}
            <section className={styles.capabilitiesSection}>
                <div className={styles.container}>
                    <div className={styles.sectionHeader}>
                        <span className={styles.sectionTag}>CORE CAPABILITIES</span>
                        <h2 className={styles.sectionTitle}>Built for Capital Preservation</h2>
                    </div>

                    <div className={styles.capabilitiesGrid}>
                        {CAPABILITIES.map((cap) => (
                            <div key={cap.title} className={styles.capCard}>
                                <span className={styles.capTag}>{cap.tag}</span>
                                <h3>{cap.title}</h3>
                                <p>{cap.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Section 4: Real Analysis Output Preview */}
            <section className={styles.analysisSection}>
                <div className={styles.container}>
                    <div className={styles.analysisCard}>
                        <div className={styles.analysisLeft}>
                            <span className={styles.sectionTag}>REAL ANALYSIS PREVIEW</span>
                            <h2>Instant Pre-Audit &amp; Verdict Breakdown</h2>
                            <p>
                                Every audit returns exact margin requirements, pip values, ATR volatility
                                buffers, and an AI-verified Risk Score so you never enter a trade blind.
                            </p>
                            <ul className={styles.analysisList}>
                                <li>Floored lot size calculation (0.01 step precision)</li>
                                <li>Dynamic 14-period Wilder ATR stop-loss validation</li>
                                <li>Minimum 1:1.5 Risk-to-Reward enforcement</li>
                                <li>Red-folder economic event blackout check</li>
                            </ul>
                        </div>

                        <div className={styles.analysisRight}>
                            <div className={styles.verdictMock}>
                                <div className={styles.verdictHeader}>
                                    <span>VERDICT: APPROVED</span>
                                    <strong>Score: 86 / 100</strong>
                                </div>
                                <div className={styles.verdictGrid}>
                                    <div>
                                        <span>Recommended Lot</span>
                                        <strong>0.03 Lots</strong>
                                    </div>
                                    <div>
                                        <span>Risk Budget</span>
                                        <strong>$78.72 (0.79%)</strong>
                                    </div>
                                    <div>
                                        <span>R:R Ratio</span>
                                        <strong>1 : 2.20</strong>
                                    </div>
                                    <div>
                                        <span>14-Period ATR</span>
                                        <strong>174.9 pips</strong>
                                    </div>
                                    <div>
                                        <span>Margin Required</span>
                                        <strong>$107.92</strong>
                                    </div>
                                    <div>
                                        <span>Pip Value / Lot</span>
                                        <strong>$10.00</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 5: Final CTA */}
            <section className={styles.ctaSection}>
                <div className={styles.container}>
                    <div className={styles.ctaBox}>
                        <h2>Ready to Audit Your Next Trade?</h2>
                        <p>
                            Eliminate guesswork, protect your account balance, and trade with
                            institutional-grade risk discipline.
                        </p>
                        <Link href="/risk-management" className={styles.primaryBtn}>
                            Open AI Risk Management
                        </Link>
                    </div>
                </div>
            </section>
        </div>
    );
}
