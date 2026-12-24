'use client';

import React from 'react';
import styles from './brokerCredits.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

function fmtNum(val) {
    const n = Number(val);
    return Number.isFinite(n) ? formatNumber(n) : '—';
}

/** Renders the FIFO /check/lot summary returned by POST /broker/link-account. */
export default function FifoLotSummary({ result }) {
    const { t } = useLanguage();
    if (!result) return null;
    const accounts = Array.isArray(result.accounts) ? result.accounts : [];

    return (
        <div className={styles.stagePanel}>
            <div className={styles.apiMetricsRow}>
                <div className={styles.apiMetricBox}>
                    <span>{t('brokerCredits.fifoLotSummary.accounts', 'Accounts')}</span>
                    <strong>{fmtNum(result.account_count ?? accounts.length)}</strong>
                </div>
                <div className={styles.apiMetricBox}>
                    <span>{t('brokerCredits.fifoLotSummary.totalLots', 'Total Lots')}</span>
                    <strong>{fmtNum(result.total_lots)}</strong>
                </div>
                <div className={styles.apiMetricBox}>
                    <span>{t('brokerCredits.fifoLotSummary.creditsAwarded', 'Credits Awarded')}</span>
                    <strong>{fmtNum(result.credits_awarded ?? 0)}</strong>
                </div>
            </div>

            {accounts.length > 0 && (
                <div className={styles.apiMetricsRow}>
                    {accounts.map((acc) => (
                        <div key={acc.account_number} className={styles.apiMetricBox}>
                            <span>#{acc.account_number}</span>
                            <strong>{t('brokerCredits.fifoLotSummary.lotsValue', '{{count}} lots', { count: fmtNum(acc.lot_count) })}</strong>
                            <span>
                                {t('brokerCredits.fifoLotSummary.balanceCredits', '${{balance}} · +{{credits}} credits', { balance: fmtNum(acc.account_balance), credits: fmtNum(acc.credits_awarded ?? 0) })}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
