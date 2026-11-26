'use client';

import React, { useState } from 'react';
import styles from './volatilityAtrCard.module.scss';

export default function VolatilityAtrCard({ data, calculationResult, stopLossPips }) {
    const [isCollapsed, setIsCollapsed] = useState(false);

    // Dynamic ATR from calculation or backend
    const rawAtr = Number(
        data?.current_14_atr
        ?? data?.atr
        ?? data?.atr_pips
        ?? calculationResult?.atr_pips
        ?? 142.9
    );
    const atr = rawAtr.toFixed(1);

    // Dynamic Stop Loss configured by user
    const userSlRaw = stopLossPips !== undefined && stopLossPips !== null
        ? Number(stopLossPips)
        : (calculationResult?.stop_loss_pips !== undefined
            ? Number(calculationResult.stop_loss_pips)
            : (data?.user_sl !== undefined ? Number(data.user_sl) : 214.4));
    const userSl = userSlRaw.toFixed(1);

    // Dynamic Recommended Zone (1.5x ATR)
    const recZoneRaw = data?.suggested_sl_min !== undefined
        ? Number(data.suggested_sl_min)
        : rawAtr * 1.5;
    const recZone = recZoneRaw.toFixed(1);

    // Dynamic Suggested SL Buffer range (1.5x - 2.2x ATR)
    const slMin = data?.suggested_sl_min !== undefined
        ? Math.round(Number(data.suggested_sl_min))
        : Math.round(rawAtr * 1.5);

    const slMax = data?.suggested_sl_max !== undefined
        ? Math.round(Number(data.suggested_sl_max))
        : Math.round(rawAtr * 2.2);

    // Dynamic slider thumb percentage
    const maxReference = Math.max(slMax * 1.15, userSlRaw * 1.15, 100);
    const progressPct = Math.min(Math.max((userSlRaw / maxReference) * 100, 5), 95);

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

                <button
                    type="button"
                    className={`${styles.collapseBtn} ${isCollapsed ? styles.collapseBtnRotated : ''}`}
                    onClick={() => setIsCollapsed((prev) => !prev)}
                    aria-label="Toggle volatility card collapse"
                >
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
                        <polyline points="18 15 12 9 6 15" />
                    </svg>
                </button>
            </div>

            {/* Collapsible Card Content */}
            {!isCollapsed && (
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
                            style={{ left: `${progressPct}%` }}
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
            )}
        </div>
    );
}
