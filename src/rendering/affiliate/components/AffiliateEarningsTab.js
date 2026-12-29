'use client';

import React from 'react';
import { formatDate, formatTime, formatNumber } from '@/lib/i18n';
import { formatWalletTxDescription } from '@/lib/tournamentHelpers';

export function AffiliateEarningsTab({
    styles,
    t,
    earnings = [],
    loading = false,
}) {
    return (
        <div className={styles.tableWrapperCard}>
            <div className={styles.tableToolbar}>
                <div className={styles.tableTitleGroup}>
                    <h3>{t('affiliate.earningsTitle', 'All Affiliate Earnings')}</h3>
                    <p>{t('affiliate.earningsDesc', 'Every commission paid into your wallet — plan purchases, admin awards, and tournament referrals.')}</p>
                </div>
            </div>

            <div className={styles.tableScroll}>
                <table className={styles.customTable}>
                    <thead>
                        <tr>
                            <th>{t('affiliate.thDateTime', 'Date & Time')}</th>
                            <th>{t('affiliate.thDetails', 'Details')}</th>
                            <th>{t('affiliate.thAmount', 'Amount')}</th>
                            <th>{t('affiliate.thWalletBalance', 'Wallet Balance')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, idx) => (
                                <tr key={`skel-earn-${idx}`}>
                                    <td><div className={styles.skeletonPulse} style={{ width: '110px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '220px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '80px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '85px', height: '18px' }} /></td>
                                </tr>
                            ))
                        ) : earnings.length > 0 ? (
                            earnings.map((item, idx) => {
                                const desc = formatWalletTxDescription(item.type, item.description);
                                const dateObj = new Date(item.created_at || Date.now());
                                return (
                                    <tr key={item.id || `earn-${idx}`}>
                                        <td className={styles.dateCol}>
                                            {formatDate(dateObj)}
                                            <span className={styles.timeSub}>
                                                {formatTime(dateObj, { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </td>
                                        <td>{desc || t('affiliate.typeCommission', 'Affiliate commission')}</td>
                                        <td className={styles.commissionVal}>
                                            +${formatNumber(Number(item.amount || 0), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                        </td>
                                        <td>
                                            {item.balance_after !== undefined && item.balance_after !== null
                                                ? `$${formatNumber(Number(item.balance_after), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                                                : '—'}
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={4} className={styles.emptyTableRow}>
                                    {t('affiliate.noEarningsYet', 'No entries yet.')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
