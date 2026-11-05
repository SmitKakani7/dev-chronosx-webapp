'use client';

import React, { useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';

export function ReferralsTab({
    styles,
    t,
    referralsData = {},
    referralsLoading = false,
    referralsSearch = '',
    setReferralsSearch,
    onPageChange
}) {
    const referrals = referralsData?.referrals || [];
    const totalReferrals = referralsData?.total_referrals ?? referrals.length;
    const totalPurchasedPlan = referralsData?.total_purchased_plan ?? 0;
    const totalAddedBrokerCredit = referralsData?.total_added_broker_credit ?? 0;
    const currentPage = referralsData?.page || 1;
    const totalPages = referralsData?.total_pages || 1;

    // Local search filter across referral attributes
    const filteredReferrals = useMemo(() => {
        if (!referralsSearch.trim()) return referrals;
        const q = referralsSearch.toLowerCase().trim();
        return referrals.filter((item) => {
            const fullName = `${item.first_name || ''} ${item.last_name || ''}`.toLowerCase();
            const email = (item.email || '').toLowerCase();
            const plan = (item.plan_name || '').toLowerCase();
            const status = (item.plan_status || '').toLowerCase();
            return fullName.includes(q) || email.includes(q) || plan.includes(q) || status.includes(q);
        });
    }, [referrals, referralsSearch]);

    const formatCurrency = (val) => {
        const num = Number(val);
        return isNaN(num) ? '0.00' : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    return (
        <div className={styles.tableWrapperCard}>
            <div className={styles.tableToolbar}>
                <div className={styles.tableTitleGroup}>
                    <h3>{t('affiliate.referralsTitle', 'Referral Network Directory')}</h3>
                    <p>{t('affiliate.referralsDesc', 'Real-time directory of users registered via your referral link. Only referrals who buy a plan or deposit count toward your commission.')}</p>
                </div>

                <div className={styles.referralToolbarRight}>
                    <div className={styles.referralStatsGroup}>
                        <div className={styles.referralChip}>
                            <span>{t('affiliate.totalRef', 'Total')}:</span>
                            <strong>{totalReferrals}</strong>
                        </div>
                        <div className={`${styles.referralChip} ${styles.chipSuccess}`}>
                            <span>{t('affiliate.activePlans', 'Plans')}:</span>
                            <strong>{totalPurchasedPlan}</strong>
                        </div>
                        <div className={`${styles.referralChip} ${styles.chipActive}`}>
                            <span>{t('affiliate.brokerFunded', 'Broker Funded')}:</span>
                            <strong>{totalAddedBrokerCredit}</strong>
                        </div>
                    </div>

                    <div className={styles.searchBar}>
                        <input
                            type="text"
                            placeholder={t('affiliate.searchReferralsPlaceholder', 'Search by name, email, or plan...')}
                            value={referralsSearch}
                            onChange={(e) => setReferralsSearch(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <div className={styles.tableScroll}>
                <table className={styles.customTable}>
                    <thead>
                        <tr>
                            <th>{t('affiliate.thTraderUser', 'Trader / User')}</th>
                            <th>{t('affiliate.thQualification', 'Qualification')}</th>
                            <th>{t('affiliate.thJoinedDate', 'Joined Date')}</th>
                            <th>{t('affiliate.thSubscriptionPlan', 'Subscription Plan')}</th>
                            <th>{t('affiliate.thBrokerCredit', 'Broker Credit & Deposit')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {referralsLoading ? (
                            Array.from({ length: 5 }).map((_, idx) => (
                                <tr key={`skel-ref-${idx}`}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div className={styles.skeletonPulse} style={{ width: '34px', height: '34px', borderRadius: '50%' }} />
                                            <div>
                                                <div className={styles.skeletonPulse} style={{ width: '110px', height: '14px', marginBottom: '6px' }} />
                                                <div className={styles.skeletonPulse} style={{ width: '140px', height: '12px' }} />
                                            </div>
                                        </div>
                                    </td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '75px', height: '22px', borderRadius: '99px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '90px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '85px', height: '22px', borderRadius: '99px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '80px', height: '18px' }} /></td>
                                </tr>
                            ))
                        ) : filteredReferrals.length > 0 ? (
                            filteredReferrals.map((ref) => {
                                const fullName = [ref.first_name, ref.last_name].filter(Boolean).join(' ') || t('affiliate.anonymousTrader', 'Trader');
                                const initial = (ref.first_name?.[0] || ref.email?.[0] || 'T').toUpperCase();
                                const joinedDate = ref.joined_at ? new Date(ref.joined_at) : null;

                                // Qualification: purchased_plan or broker deposit > 0 / added_broker_credit
                                const isQualified = Boolean(
                                    ref.purchased_plan ||
                                    ref.added_broker_credit ||
                                    (ref.broker_deposit_amount && Number(ref.broker_deposit_amount) > 0)
                                );

                                // Determine subscription plan status badge (Green if ACTIVE, Red if EXPIRED)
                                const planStatusUpper = String(ref.plan_status || '').toUpperCase().trim();
                                const isExpired = ['EXPIRE', 'EXPIRED', 'INACTIVE', 'CANCELLED', 'CANCELED', 'TERMINATED'].includes(planStatusUpper);
                                const isActive = planStatusUpper === 'ACTIVE' || (!isExpired && ref.purchased_plan);

                                const planBadgeClass = isExpired
                                    ? `${styles.planBadge} ${styles.planExpired}`
                                    : isActive
                                    ? `${styles.planBadge} ${styles.planActive}`
                                    : `${styles.planBadge} ${styles.planNone}`;

                                return (
                                    <tr key={ref.user_id}>
                                        <td>
                                            <div className={styles.userCell}>
                                                <div className={styles.userAvatar}>{initial}</div>
                                                <div className={styles.userInfo}>
                                                    <span className={styles.userName}>{fullName}</span>
                                                    <span className={styles.userEmail}>{ref.email || '—'}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td>
                                            {isQualified ? (
                                                <span className={`${styles.statusBadge} ${styles.statusApproved}`}>
                                                    {t('affiliate.qualified', 'Qualified')}
                                                </span>
                                            ) : (
                                                <span className={`${styles.statusBadge} ${styles.planNone}`} style={{ color: 'rgba(255,255,255,0.45)', border: '1px solid rgba(255,255,255,0.1)' }}>
                                                    {t('affiliate.notQualified', 'Not Qualified')}
                                                </span>
                                            )}
                                        </td>
                                        <td className={styles.dateCol}>
                                            {joinedDate ? (
                                                <>
                                                    {joinedDate.toLocaleDateString()}
                                                    <span className={styles.timeSub}>
                                                        {joinedDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </>
                                            ) : (
                                                '—'
                                            )}
                                        </td>
                                        <td>
                                            {ref.purchased_plan ? (
                                                <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '3px' }}>
                                                    <span className={planBadgeClass}>
                                                        {ref.plan_name || 'Plan'} {ref.plan_status ? `• ${ref.plan_status}` : ''}
                                                    </span>
                                                    {ref.plan_purchased_at && (
                                                        <span className={styles.timeSub} style={{ fontSize: '11px', margin: 0 }}>
                                                            {new Date(ref.plan_purchased_at).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                </div>
                                            ) : (
                                                <span className={`${styles.planBadge} ${styles.planNone}`}>
                                                    {t('affiliate.freeTier', 'Free Tier / No Plan')}
                                                </span>
                                            )}
                                        </td>
                                        <td>
                                            <div className={styles.creditCol}>
                                                {ref.added_broker_credit ? (
                                                    <>
                                                        <span className={styles.creditAmount}>
                                                            +${formatCurrency(ref.broker_deposit_amount)}
                                                        </span>
                                                        <span className={styles.creditSub}>{t('affiliate.creditAdded', 'Credit Added')}</span>
                                                    </>
                                                ) : (
                                                    <span className={styles.creditAmountZero}>
                                                        $0.00 <span className={styles.creditSub}>({t('affiliate.noCredit', 'No credit')})</span>
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={5} className={styles.emptyTableRow}>
                                    {referralsSearch
                                        ? t('affiliate.noMatchingReferrals', 'No referrals matching your search.')
                                        : t('affiliate.noReferralsYet', 'No referrals yet')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className={styles.tablePagination}>
                    <div className={styles.paginationInfo}>
                        {t('affiliate.showingPage', 'Showing page {current} of {total} ({count} referrals)')
                            .replace('{current}', currentPage)
                            .replace('{total}', totalPages)
                            .replace('{count}', totalReferrals)}
                    </div>
                    <div className={styles.paginationActions}>
                        <button
                            type="button"
                            className={styles.pageBtn}
                            disabled={currentPage <= 1 || referralsLoading}
                            onClick={() => onPageChange && onPageChange(currentPage - 1)}
                        >
                            {t('affiliate.prev', 'Previous')}
                        </button>
                        <span className={styles.pageIndicator}>
                            {currentPage} / {totalPages}
                        </span>
                        <button
                            type="button"
                            className={styles.pageBtn}
                            disabled={currentPage >= totalPages || referralsLoading}
                            onClick={() => onPageChange && onPageChange(currentPage + 1)}
                        >
                            {t('affiliate.next', 'Next')}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
