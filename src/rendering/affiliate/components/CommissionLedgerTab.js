'use client';

import React, { useState, useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { formatDate, formatTime, formatNumber } from '@/lib/i18n';

export function CommissionLedgerTab({
    styles,
    t,
    ledgerSearch,
    setLedgerSearch,
    filteredLedger = [],
    loading = false,
    minTarget = 11
}) {
    // Status filter: ALL, PAID, PENDING
    const [statusFilter, setStatusFilter] = useState('ALL');

    const displayedLedger = useMemo(() => {
        return (filteredLedger || []).filter((item) => {
            const st = String(item.status || '').toUpperCase().trim();
            const isPaid = st === 'COMPLETED' || st === 'CREDITED' || st === 'PAID';
            const isPending = st === 'HOLD' || st === 'PENDING';

            if (statusFilter === 'PAID') return isPaid;
            if (statusFilter === 'PENDING') return isPending;
            return true;
        });
    }, [filteredLedger, statusFilter]);

    // Derive commission type from plan_name
    const getCommissionType = (planName) => {
        if (!planName) return t('affiliate.typePurchase', 'Plan Purchase');
        const lower = planName.toLowerCase();
        if (lower.includes('deposit')) {
            return t('affiliate.typeDeposit', 'First Deposit');
        }
        return t('affiliate.typePurchase', 'Plan Purchase');
    };

    return (
        <div className={styles.tableWrapperCard}>
            <div className={styles.tableToolbar}>
                <div className={styles.tableTitleGroup}>
                    <h3>{t('affiliate.commissionLedgerTitle', 'Commission History Ledger')}</h3>
                    <p>{t('affiliate.commissionLedgerDesc', 'Real-time audit of commissions credited from referred traders. Held commissions are paid automatically once you reach {min} paying referrals.').replace(/\{min\}/g, String(minTarget))}</p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    {/* Status Filter Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(255,255,255,0.03)', padding: '4px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
                        {[
                            { id: 'ALL', label: t('affiliate.filterAll', 'All') },
                            { id: 'PAID', label: t('affiliate.filterPaid', 'Paid') },
                            { id: 'PENDING', label: t('affiliate.filterPending', 'Pending') }
                        ].map(f => (
                            <button
                                key={f.id}
                                type="button"
                                onClick={() => setStatusFilter(f.id)}
                                style={{
                                    background: statusFilter === f.id ? '#00B7FF' : 'transparent',
                                    color: statusFilter === f.id ? '#040709' : 'rgba(255,255,255,0.6)',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '5px 12px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    transition: 'all 0.15s ease'
                                }}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    <div className={styles.searchBar}>
                        <input
                            type="text"
                            placeholder={t('affiliate.searchPlaceholder', 'Search by trader, ID or status...')}
                            value={ledgerSearch}
                            onChange={(e) => setLedgerSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* Helper Notice Banner */}
            <div style={{
                background: 'rgba(245, 158, 11, 0.08)',
                border: '1px solid rgba(245, 158, 11, 0.25)',
                borderRadius: '10px',
                padding: '10px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '12.5px',
                color: '#F59E0B'
            }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{t('affiliate.heldLedgerNotice', 'Held commissions are paid automatically once you reach 11 paying referrals.')}</span>
            </div>

            <div className={styles.tableScroll}>
                <table className={styles.customTable}>
                    <thead>
                        <tr>
                            <th>{t('affiliate.thDateTime', 'Date & Time')}</th>
                            <th>{t('affiliate.thType', 'Type')}</th>
                            <th>{t('affiliate.thReferredTrader', 'Referred Trader')}</th>
                            <th>{t('affiliate.thDepositVolume', 'Order / Deposit')}</th>
                            <th>{t('affiliate.thTierRate', 'Commission Rate')}</th>
                            <th>{t('affiliate.thCommissionEarned', 'Commission Earned')}</th>
                            <th>{t('affiliate.thStatus', 'Status')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, idx) => (
                                <tr key={`skel-comm-${idx}`}>
                                    <td><div className={styles.skeletonPulse} style={{ width: '110px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '80px', height: '18px', borderRadius: '4px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '130px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '80px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '50px', height: '18px', borderRadius: '99px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '70px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '65px', height: '18px', borderRadius: '4px' }} /></td>
                                </tr>
                            ))
                        ) : displayedLedger.length > 0 ? (
                            displayedLedger.map((item) => {
                                const st = String(item.status || '').toUpperCase().trim();
                                const isHold = st === 'HOLD' || st === 'PENDING';
                                const isPaid = st === 'COMPLETED' || st === 'CREDITED' || st === 'PAID';
                                const typeLabel = getCommissionType(item.plan_name);

                                return (
                                    <tr key={item.id || (item.date || item.created_at) + (item.masked_referee_email || item.trader)}>
                                        <td className={styles.dateCol}>
                                            {formatDate(new Date(item.date || item.created_at))}
                                            <span className={styles.timeSub}>
                                                {formatTime(new Date(item.date || item.created_at), { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </td>
                                        <td>
                                            <span style={{
                                                fontSize: '11px',
                                                fontWeight: 600,
                                                padding: '3px 8px',
                                                borderRadius: '6px',
                                                background: 'rgba(255, 255, 255, 0.06)',
                                                color: 'rgba(255, 255, 255, 0.85)'
                                            }}>
                                                {typeLabel}
                                                {item.plan_name && !item.plan_name.toLowerCase().includes('deposit') ? ` (${item.plan_name})` : ''}
                                            </span>
                                        </td>
                                        <td className={styles.traderCol}>
                                            <strong>{item.masked_referee_email || item.trader || t('affiliate.commissionLedgerTab.trader', 'Trader')}</strong>
                                        </td>
                                        <td>
                                            ${formatNumber(Number(item.order_amount || item.deposit_volume || 0), { minimumFractionDigits: 2 })}
                                        </td>
                                        <td>
                                            {isHold ? (
                                                <span style={{ color: '#F59E0B', fontStyle: 'italic', fontSize: '12px' }}>
                                                    {t('affiliate.pending', 'Pending')}
                                                </span>
                                            ) : (
                                                <span className={styles.tierPill}>
                                                    {item.commission_rate ? `${item.commission_rate}%` : (item.tier_rate || '10%')}
                                                </span>
                                            )}
                                        </td>
                                        <td className={styles.commissionVal}>
                                            {isHold ? (
                                                <span style={{ color: '#F59E0B', fontStyle: 'italic', fontSize: '12px' }}>
                                                    {t('affiliate.pending', 'Pending')}
                                                </span>
                                            ) : (
                                                `+$${formatNumber(Number(item.commission_amount || 0), { minimumFractionDigits: 2 })}`
                                            )}
                                        </td>
                                        <td>
                                            {isHold ? (
                                                <span className={`${styles.statusBadge} ${styles.statusPending}`}>
                                                    {t('affiliate.statusPendingLabel', 'Pending')}
                                                </span>
                                            ) : isPaid ? (
                                                <span className={`${styles.statusBadge} ${styles.statusCredited}`}>
                                                    {t('affiliate.statusPaidLabel', 'Paid')}
                                                </span>
                                            ) : (
                                                <span className={`${styles.statusBadge} ${styles.statusPending}`}>
                                                    {item.status || t('affiliate.statusPendingLabel', 'Pending')}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={7} className={styles.emptyTableRow}>
                                    {ledgerSearch || statusFilter !== 'ALL'
                                        ? t('affiliate.noMatchingRecords', 'No commission records matching your filter.')
                                        : t('affiliate.emptyLedgerNotice', 'Nothing earned yet. You need {min} paying referrals.').replace(/\{min\}/g, String(minTarget))}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
