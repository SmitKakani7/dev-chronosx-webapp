'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import SectionHeader from '@/components/sectionHeader';
import CommonCta from '@/components/commonCta';
import styles from './riskManagementOuter.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const getWalkthroughSteps = (t) => [
    {
        step: '01',
        title: t('riskManagementOuter.index.step01Title', 'Select Instrument & Direction'),
        desc: t('riskManagementOuter.index.step01Desc', 'Choose from 24+ supported Forex, Metals, Crypto, and Index pairs with live market tick feeds.'),
        badge: t('riskManagementOuter.index.step01Badge', 'XAUUSD • BUY / LONG'),
        metrics: [
            { label: t('riskManagementOuter.index.step01Metric1Label', 'Live Market Tick'), value: '$3,597.38' },
            { label: t('riskManagementOuter.index.step01Metric2Label', 'Account Balance'), value: '$10,000.00' },
            { label: t('riskManagementOuter.index.step01Metric3Label', 'Direction'), value: t('riskManagementOuter.index.step01Metric3Value', 'BUY / LONG') },
        ],
    },
    {
        step: '02',
        title: t('riskManagementOuter.index.step02Title', 'Configure Risk Budget & ATR Buffer'),
        desc: t('riskManagementOuter.index.step02Desc', 'Set your risk per trade (0.5% – 3%) and let the 14-period Wilder ATR engine place your Stop-Loss beyond institutional liquidity sweeps.'),
        badge: t('riskManagementOuter.index.step02Badge', '1.0% RISK • 14-ATR BUFFER'),
        metrics: [
            { label: t('riskManagementOuter.index.step02Metric1Label', 'Risk Budget'), value: '$100.00 (1%)' },
            { label: t('riskManagementOuter.index.step02Metric2Label', '14-Period ATR'), value: t('riskManagementOuter.index.step02Metric2Value', '174.9 pips') },
            { label: t('riskManagementOuter.index.step02Metric3Label', 'Suggested SL'), value: t('riskManagementOuter.index.step02Metric3Value', '262.4 pips') },
        ],
    },
    {
        step: '03',
        title: t('riskManagementOuter.index.step03Title', 'Run Gemini AI Pre-Trade Audit'),
        desc: t('riskManagementOuter.index.step03Desc', 'Our AI risk engine evaluates multi-timeframe EMA alignment, R:R asymmetry, and red-folder news blackouts in seconds.'),
        badge: t('riskManagementOuter.index.step03Badge', 'AI AUDIT IN PROGRESS'),
        metrics: [
            { label: t('riskManagementOuter.index.step03Metric1Label', 'Trend Alignment'), value: t('riskManagementOuter.index.step03Metric1Value', '20/50 EMA Bullish') },
            { label: t('riskManagementOuter.index.step03Metric2Label', 'R:R Ratio'), value: '1 : 2.20' },
            { label: t('riskManagementOuter.index.step03Metric3Label', 'News Blackout'), value: t('riskManagementOuter.index.step03Metric3Value', 'Clear') },
        ],
    },
    {
        step: '04',
        title: t('riskManagementOuter.index.step04Title', 'Institutional Verdict & Lot Size'),
        desc: t('riskManagementOuter.index.step04Desc', 'Receive a floored broker lot size (0.01 step precision) and a clear GO / CAUTION / NO-GO verdict before executing.'),
        badge: t('riskManagementOuter.index.step04Badge', 'APPROVED • SCORE 86/100'),
        metrics: [
            { label: t('riskManagementOuter.index.step04Metric1Label', 'Position Size'), value: t('riskManagementOuter.index.step04Metric1Value', '0.03 Lots') },
            { label: t('riskManagementOuter.index.step04Metric2Label', 'Max Risk'), value: '$78.72' },
            { label: t('riskManagementOuter.index.step04Metric3Label', 'Potential Gain'), value: '+$173.18' },
        ],
    },
];

const getCapabilities = (t) => [
    {
        tag: t('riskManagementOuter.index.cap1Tag', 'CAPITAL PRESERVATION'),
        title: t('riskManagementOuter.index.cap1Title', 'Strict Lot Step Precision'),
        desc: t('riskManagementOuter.index.cap1Desc', 'Position sizes are always floored to exact broker lot steps (0.01 lot) so you never silently exceed your pre-calculated dollar risk limit.'),
    },
    {
        tag: t('riskManagementOuter.index.cap2Tag', 'STOP-HUNT DEFENSE'),
        title: t('riskManagementOuter.index.cap2Title', '14-Period Wilder ATR Buffer'),
        desc: t('riskManagementOuter.index.cap2Desc', 'Automatically calculates volatility noise buffers so your Stop-Loss sits safely outside routine spread widening and liquidity sweeps.'),
    },
    {
        tag: t('riskManagementOuter.index.cap3Tag', 'GEMINI AI VERIFICATION'),
        title: t('riskManagementOuter.index.cap3Title', 'Pre-Trade Institutional Audit'),
        desc: t('riskManagementOuter.index.cap3Desc', 'Validates your setup against 20 & 50 EMA trend alignment, minimum 1:1.5 Risk-to-Reward asymmetry, and high-impact economic events.'),
    },
    {
        tag: t('riskManagementOuter.index.cap4Tag', 'EXECUTION AUDIT'),
        title: t('riskManagementOuter.index.cap4Title', '6-Gate Safety Protocol'),
        desc: t('riskManagementOuter.index.cap4Desc', 'Every trade is scored across 6 institutional risk gates before you risk a single dollar of live capital.'),
    },
];

export default function RiskManagementOuter() {
    const { t } = useLanguage();
    const WALKTHROUGH_STEPS = getWalkthroughSteps(t);
    const CAPABILITIES = getCapabilities(t);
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
                    <span className={styles.heroBadge}>{t('riskManagementOuter.index.heroBadge', 'INSTITUTIONAL RISK ENGINE')}</span>
                    <h1 className={styles.heroTitle}>
                        {t('riskManagementOuter.index.heroTitle1', 'PRE-TRADE RISK MANAGEMENT')}{' '}
                        <span className={styles.accent}>{t('riskManagementOuter.index.heroTitle2', 'THAT PROTECTS CAPITAL')}</span>
                    </h1>
                    <p className={styles.heroSubtitle}>
                        {t('riskManagementOuter.index.heroSubtitle', 'Calculate broker-floored position sizes, apply 14-period Wilder ATR volatility buffers, and run Gemini AI pre-trade verification before placing any order.')}
                    </p>
                    <div className={styles.heroActions}>
                        <Link href="/risk-management" className={styles.primaryBtn}>
                            {t('riskManagementOuter.index.launchRiskAudit', 'Launch Risk Audit')}
                        </Link>
                        <a href="#walkthrough" className={styles.secondaryBtn}>
                            {t('riskManagementOuter.index.seeHowItWorks', 'See How It Works')}
                        </a>
                    </div>
                </div>
            </section>

            {/* Section 2: Interactive Walkthrough (Video-Style Auto-Playing Demo) */}
            <section id="walkthrough" className={styles.walkthroughSection}>
                <div className={styles.container}>
                    <SectionHeader
                        badge={t('riskManagementOuter.index.walkthroughBadge', 'INTERACTIVE WALKTHROUGH')}
                        title1={t('riskManagementOuter.index.walkthroughTitle1', 'How to Use')}
                        title2={t('riskManagementOuter.index.walkthroughTitle2', 'AI Risk Management')}
                        description={t('riskManagementOuter.index.walkthroughDesc', 'Watch the 4-step institutional workflow from trade parameters to final AI verdict.')}
                    />

                    <div className={styles.playerShell}>
                        <div className={styles.playerTopBar}>
                            <div className={styles.playerDots}>
                                <span />
                                <span />
                                <span />
                            </div>
                            <span className={styles.playerLabel}>{t('riskManagementOuter.index.playerLabel', 'Pre-Trade Risk Audit — Live Tool Walkthrough')}</span>
                            <button
                                type="button"
                                className={styles.playToggleBtn}
                                onClick={() => setIsPlaying((p) => !p)}
                            >
                                {isPlaying ? t('riskManagementOuter.index.pauseDemo', 'Pause Demo') : t('riskManagementOuter.index.playDemo', 'Play Demo')}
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
                    <SectionHeader
                        badge={t('riskManagementOuter.index.capBadge', 'CORE CAPABILITIES')}
                        title1={t('riskManagementOuter.index.capTitle1', 'Built for')}
                        title2={t('riskManagementOuter.index.capTitle2', 'Capital Preservation')}
                    />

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
                            <span className={styles.sectionTag}>{t('riskManagementOuter.index.analysisTag', 'REAL ANALYSIS PREVIEW')}</span>
                            <h2>{t('riskManagementOuter.index.analysisTitle', 'Instant Pre-Audit & Verdict Breakdown')}</h2>
                            <p>
                                {t('riskManagementOuter.index.analysisDesc', 'Every audit returns exact margin requirements, pip values, ATR volatility buffers, and an AI-verified Risk Score so you never enter a trade blind.')}
                            </p>
                            <ul className={styles.analysisList}>
                                <li>{t('riskManagementOuter.index.li1', 'Floored lot size calculation (0.01 step precision)')}</li>
                                <li>{t('riskManagementOuter.index.li2', 'Dynamic 14-period Wilder ATR stop-loss validation')}</li>
                                <li>{t('riskManagementOuter.index.li3', 'Minimum 1:1.5 Risk-to-Reward enforcement')}</li>
                                <li>{t('riskManagementOuter.index.li4', 'Red-folder economic event blackout check')}</li>
                            </ul>
                        </div>

                        <div className={styles.analysisRight}>
                            <div className={styles.verdictMock}>
                                <div className={styles.verdictHeader}>
                                    <span>{t('riskManagementOuter.index.verdictApproved', 'VERDICT: APPROVED')}</span>
                                    <strong>{t('riskManagementOuter.index.score', 'Score: 86 / 100')}</strong>
                                </div>
                                <div className={styles.verdictGrid}>
                                    <div>
                                        <span>{t('riskManagementOuter.index.recommendedLot', 'Recommended Lot')}</span>
                                        <strong>{t('riskManagementOuter.index.step4Metric1Value', '0.03 Lots')}</strong>
                                    </div>
                                    <div>
                                        <span>{t('riskManagementOuter.index.riskBudget', 'Risk Budget')}</span>
                                        <strong>$78.72 (0.79%)</strong>
                                    </div>
                                    <div>
                                        <span>{t('riskManagementOuter.index.rrRatio', 'R:R Ratio')}</span>
                                        <strong>1 : 2.20</strong>
                                    </div>
                                    <div>
                                        <span>{t('riskManagementOuter.index.atr14', '14-Period ATR')}</span>
                                        <strong>{t('riskManagementOuter.index.step2Metric2Value', '174.9 pips')}</strong>
                                    </div>
                                    <div>
                                        <span>{t('riskManagementOuter.index.marginRequired', 'Margin Required')}</span>
                                        <strong>$107.92</strong>
                                    </div>
                                    <div>
                                        <span>{t('riskManagementOuter.index.pipValuePerLot', 'Pip Value / Lot')}</span>
                                        <strong>$10.00</strong>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Section 5: Final CTA */}
            <CommonCta
                badge={t('riskManagementOuter.index.ctaBadge', 'INSTITUTIONAL RISK AUDIT')}
                title1={t('riskManagementOuter.index.ctaTitle1', 'Ready to Audit')}
                title2={t('riskManagementOuter.index.ctaTitle2', 'Your Next Trade?')}
                description={t('riskManagementOuter.index.ctaDesc', 'Eliminate guesswork, protect your account balance, and trade with institutional-grade risk discipline.')}
                primaryBtnText={t('riskManagementOuter.index.ctaBtn', 'Open AI Risk Management')}
                primaryBtnAction="/risk-management"
            />
        </div>
    );
}
