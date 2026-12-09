'use client';

import React from 'react';
import styles from './brokerCredits.module.scss';

function fmtNum(val) {
    const n = Number(val);
    return Number.isFinite(n) ? n.toLocaleString() : '—';
}

/** Renders the FIFO /check/lot summary returned by POST /broker/link-account. */
export default function FifoLotSummary({ result }) {
    if (!result) return null;
    const accounts = Array.isArray(result.accounts) ? result.accounts : [];

    return (
        <div className={styles.stagePanel}>
            <div className={styles.apiMetricsRow}>
                <div className={styles.apiMetricBox}>
                    <span>Accounts</span>
                    <strong>{fmtNum(result.account_count ?? accounts.length)}</strong>
                </div>
                <div className={styles.apiMetricBox}>
                    <span>Total Lots</span>
                    <strong>{fmtNum(result.total_lots)}</strong>
                </div>
                <div className={styles.apiMetricBox}>
                    <span>Credits Awarded</span>
                    <strong>{fmtNum(result.credits_awarded ?? 0)}</strong>
                </div>
            </div>

            {accounts.length > 0 && (
                <div className={styles.apiMetricsRow}>
                    {accounts.map((acc) => (
                        <div key={acc.account_number} className={styles.apiMetricBox}>
                            <span>#{acc.account_number}</span>
                            <strong>{fmtNum(acc.lot_count)} lots</strong>
                            <span>
                                ${fmtNum(acc.account_balance)} · +{fmtNum(acc.credits_awarded ?? 0)} credits
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
