'use client';

import React, { useState, useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { affiliateService } from '@/services/affiliateService';
import { RefereeRow } from './RefereeRow';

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

    // Nested sub-referral state
    const [expandedIds, setExpandedIds] = useState([]);
    const [nestedData, setNestedData] = useState({});
    const [nestedLoading, setNestedLoading] = useState({});

    const toggleExpand = async (userId) => {
        if (!userId) return;
        const isExpanded = expandedIds.includes(userId);
        if (isExpanded) {
            setExpandedIds(prev => prev.filter(id => id !== userId));
            return;
        }

        setExpandedIds(prev => [...prev, userId]);
        if (nestedData[userId]) return;

        setNestedLoading(prev => ({ ...prev, [userId]: true }));
        try {
            const subList = await affiliateService.getNestedReferrals(userId);
            setNestedData(prev => ({ ...prev, [userId]: subList }));
        } catch (err) {
            console.warn('Failed to load nested referrals for user:', userId, err);
            setNestedData(prev => ({ ...prev, [userId]: [] }));
        } finally {
            setNestedLoading(prev => ({ ...prev, [userId]: false }));
        }
    };

    // Local search filter across referral attributes
    const filteredReferrals = useMemo(() => {
        if (!referralsSearch.trim()) return referrals;
        const q = referralsSearch.toLowerCase().trim();
        return referrals.filter((item) => {
            const fullName = `${item.first_name || ''} ${item.last_name || ''}`.toLowerCase();
            const email = (item.email || '').toLowerCase();
            const phone = (item.phone_number || '').toLowerCase();
            const plan = (item.plan_name || '').toLowerCase();
            const status = (item.plan_status || '').toLowerCase();
            const refCount = String(item.referred_count ?? '');
            return fullName.includes(q) || email.includes(q) || phone.includes(q) || plan.includes(q) || status.includes(q) || refCount.includes(q);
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
                            <strong>{referralsSearch.trim() ? filteredReferrals.length : totalReferrals}</strong>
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
                            <th>{t('affiliate.thEmail', 'Email / Phone')}</th>
                            <th>{t('affiliate.thQualification', 'Qualification')}</th>
                            <th>{t('affiliate.thJoinedDate', 'Joined Date')}</th>
                            <th>{t('affiliate.thSubscriptionPlan', 'Subscription Plan')}</th>
                            <th>{t('affiliate.thBrokerDeposits', 'Broker Deposits')}</th>
                            <th>{t('affiliate.thReferrals', 'Referrals')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {referralsLoading ? (
                            Array.from({ length: 5 }).map((_, idx) => (
                                <tr key={`skel-ref-${idx}`}>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                            <div className={styles.skeletonPulse} style={{ width: '34px', height: '34px', borderRadius: '50%' }} />
                                            <div className={styles.skeletonPulse} style={{ width: '110px', height: '14px' }} />
                                        </div>
                                    </td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '130px', height: '14px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '75px', height: '22px', borderRadius: '99px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '90px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '85px', height: '22px', borderRadius: '99px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '80px', height: '18px' }} /></td>
                                    <td><div className={styles.skeletonPulse} style={{ width: '40px', height: '22px', borderRadius: '99px' }} /></td>
                                </tr>
                            ))
                        ) : filteredReferrals.length > 0 ? (
                            filteredReferrals.map((ref, idx) => (
                                <RefereeRow
                                    key={ref.user_id || ref.id || `ref_${idx}`}
                                    referee={ref}
                                    depth={0}
                                    isLast={idx === filteredReferrals.length - 1}
                                    expandedIds={expandedIds}
                                    toggleExpand={toggleExpand}
                                    nestedData={nestedData}
                                    nestedLoading={nestedLoading}
                                    styles={styles}
                                    t={t}
                                    formatCurrency={formatCurrency}
                                />
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} className={styles.emptyTableRow}>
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
