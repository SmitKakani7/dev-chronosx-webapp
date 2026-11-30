'use client';

import React, { useState, useEffect } from 'react';
import styles from './volatilityAtrCard.module.scss';

export default function VolatilityAtrCard({ data, volatility, calculationResult, aiAdvisor, stopLossPips }) {
    const [animProgress, setAnimProgress] = useState(0);
    // Extract dynamic Stop Loss from inputs, calculation result, or AI summary
    let resolvedSl = stopLossPips !== undefined && stopLossPips !== null ? Number(stopLossPips) : null;
    if (resolvedSl === null && calculationResult?.stop_loss_pips !== undefined) {
        resolvedSl = Number(calculationResult.stop_loss_pips);
    }
    if (resolvedSl === null && data?.user_sl !== undefined) {
        resolvedSl = Number(data.user_sl);
    }
    if (resolvedSl === null && aiAdvisor?.summary_banner) {
        const m = aiAdvisor.summary_banner.match(/stop of\s*([\d\.]+)\s*pips/i);
        if (m) resolvedSl = Number(m[1]);
    }
    const userSlRaw = resolvedSl !== null && !isNaN(resolvedSl) ? resolvedSl : 50.0;
    const userSl = userSlRaw.toFixed(1);

    // Extract dynamic ATR from volatility check, calculation result, or AI advisor text
    let resolvedAtr = null;
    if (volatility?.atr_pips !== undefined) resolvedAtr = Number(volatility.atr_pips);
    else if (data?.current_14_atr !== undefined) resolvedAtr = Number(data.current_14_atr);
    else if (data?.atr !== undefined) resolvedAtr = Number(data.atr);
    else if (data?.atr_pips !== undefined) resolvedAtr = Number(data.atr_pips);
    else if (calculationResult?.atr_pips !== undefined) resolvedAtr = Number(calculationResult.atr_pips);
    else if (aiAdvisor?.summary_banner) {
        const m = aiAdvisor.summary_banner.match(/ATR\s*([\d\.]+)/i);
        if (m) resolvedAtr = Number(m[1]);
    }

    // Check AI checks array for specific Volatility Alert check text (e.g. "ATR (226.7 pips)")
    if (resolvedAtr === null && Array.isArray(aiAdvisor?.checks)) {
        const volCheck = aiAdvisor.checks.find((c) => /volatility/i.test(c.name));
        if (volCheck?.note) {
            const m = volCheck.note.match(/ATR\s*\(([\d\.]+)\s*pips\)/i);
            if (m) resolvedAtr = Number(m[1]);
        }
    }
    const rawAtr = resolvedAtr !== null && !isNaN(resolvedAtr) && resolvedAtr > 0 ? resolvedAtr : 168.2;
    const atr = rawAtr.toFixed(1);

    // Dynamic Suggested SL Buffer range (extract from volatility.suggested_sl_pips or data)
    let resolvedSlMin = null;
    let resolvedSlMax = null;

    if (Array.isArray(volatility?.suggested_sl_pips) && volatility.suggested_sl_pips.length >= 2) {
        resolvedSlMin = Number(volatility.suggested_sl_pips[0]);
        resolvedSlMax = Number(volatility.suggested_sl_pips[1]);
    } else if (data?.suggested_sl_min && data?.suggested_sl_max) {
        resolvedSlMin = Number(data.suggested_sl_min);
        resolvedSlMax = Number(data.suggested_sl_max);
    }

    if ((resolvedSlMin === null || resolvedSlMax === null) && Array.isArray(aiAdvisor?.checks)) {
        const volCheck = aiAdvisor.checks.find((c) => /volatility/i.test(c.name));
        if (volCheck?.note) {
            const m = volCheck.note.match(/Suggested SL:\s*([\d\.]+)\s*-\s*([\d\.]+)\s*pips/i);
            if (m) {
                resolvedSlMin = Number(m[1]);
                resolvedSlMax = Number(m[2]);
            }
        }
    }

    const slMin = resolvedSlMin !== null ? Math.round(resolvedSlMin) : Math.round(rawAtr * 1.5);
    const slMax = resolvedSlMax !== null ? Math.round(resolvedSlMax) : Math.round(rawAtr * 2.2);
    const recZone = (resolvedSlMin !== null ? resolvedSlMin : rawAtr * 1.5).toFixed(1);

    // Dynamic slider thumb percentage
    const maxReference = Math.max(slMax * 1.15, userSlRaw * 1.15, 100);
    const progressPct = Math.min(Math.max((userSlRaw / maxReference) * 100, 5), 95);

    useEffect(() => {
        setAnimProgress(0);
        const timer = setTimeout(() => setAnimProgress(1), 60);
        return () => clearTimeout(timer);
    }, [userSlRaw, rawAtr]);

    const animatedLeft = progressPct * animProgress;

    return (
        <div className={styles.volatilityCard}>
            {/* Header with Pulse Icon, Title & Collapse Chevron */}
            <div className={styles.headerRow}>
                <div className={styles.headerLeft}>
                    <div className={styles.iconBox}>
                        <svg
                            width="18"
                            height="18"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                        </svg>
                    </div>
                    <h3 className={styles.cardTitle}>
                        Market Volatility Verification (ATR – 14)
                    </h3>
                </div>
            </div>

            {/* Always Open Card Content */}
            <div className={styles.cardBody}>
                {/* Status Labels Row: Your SL | Current ATR | Rec. 1.5x Zone */}
                    <div className={styles.metricsRow}>
                        <div className={styles.yourSlPill}>
                            <span>Your SL: {userSl} pips</span>
                        </div>
                        <div className={styles.metricCenter}>
                            Current ATR 14: <strong>{atr} pips</strong>
                        </div>
                        <div className={styles.metricRight}>
                            Rec. 1.5x Zone: <strong>{recZone} pips</strong>
                        </div>
                    </div>

                    {/* Continuous Gradient Slider Track */}
                    <div className={styles.sliderTrackContainer}>
                        <div className={styles.gradientBar} />
                        <div
                            className={styles.sliderThumb}
                            style={{
                                left: `${animatedLeft}%`,
                                transition: 'left 0.85s cubic-bezier(0.16, 1, 0.3, 1)',
                            }}
                        />
                    </div>

                    {/* Suggested SL Banner with Lightbulb Icon */}
                    <div className={styles.suggestedBanner}>
                        <div className={styles.lightbulbBox}>
                            <svg
                                width="16"
                                height="16"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M9 18h6" />
                                <path d="M10 22h4" />
                                <path d="M12 2a7 7 0 0 0-7 7c0 2.5 1.5 4.5 3 6h8c1.5-1.5 3-3.5 3-6a7 7 0 0 0-7-7z" />
                            </svg>
                        </div>
                        <div className={styles.suggestedContent}>
                            <span className={styles.suggestedTitle}>
                                SUGGESTED SL:
                            </span>
                            <span className={styles.suggestedPill}>
                                {slMin} – {slMax} pips
                            </span>
                            <span className={styles.bannerDivider}>|</span>
                            <span className={styles.bufferNote}>
                                1.5x ATR Volatility Buffer Protection
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        );
}
