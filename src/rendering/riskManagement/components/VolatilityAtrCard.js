'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './cards.module.scss';

export default function VolatilityAtrCard({ data, stopLossPips }) {
    if (!data) return null;

    const atr = Number(data.current_14_atr ?? 30).toFixed(1);
    const slMin = Number(data.suggested_sl_min ?? 45).toFixed(1);
    const slMax = Number(data.suggested_sl_max ?? 55).toFixed(1);
    const message = data.status_message || 'Stop loss is aligned with standard ATR volatility.';
    const note = data.suggested_sl_text || 'SL is in safe volatility buffer.';

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                    Volatility Check & Noise Buffer
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeInfo}`}>
                    14-H1 WILDER ATR
                </span>
            </div>

            {/* ATR Value & Status */}
            <div className={styles.atrRow}>
                <div>
                    <span className={styles.atrLabel}>Current 14-Period ATR</span>
                    <div className={styles.atrValue}>
                        {atr} <span className={styles.atrUnit}>pips</span>
                    </div>
                </div>
                <div className={styles.slBandBox}>
                    <span className={styles.bandLabel}>Suggested Safe Buffer</span>
                    <span className={styles.bandRange}>{slMin} – {slMax} pips</span>
                    <span className={styles.bandRatio}>(1.5x – 1.6x ATR)</span>
                </div>
            </div>

            {/* Message Box */}
            <div className={styles.atrMessageBox}>
                <div className={styles.atrMessagePrimary}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span>{message}</span>
                </div>
                {note && <div className={styles.atrMessageSub}>{note}</div>}
            </div>

            {stopLossPips && (
                <div className={styles.slCurrentRow}>
                    <span>Configured Stop Loss:</span>
                    <strong>{stopLossPips} pips</strong>
                </div>
            )}
        </div>
    );
}
