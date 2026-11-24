'use client';

import React from 'react';
import { Phone } from './AffiliateIcons';

/**
 * Recursive Referee Row Component
 * Renders a referral row at any nesting depth (0 = top-level, 1 = sub-referral, 2 = sub-sub-referral, etc.).
 * Displays email in a separate column, referral count badge, and expand/collapse chevron when refCount > 0.
 */
export function RefereeRow({
    referee,
    depth = 0,
    isLast = false,
    expandedIds = [],
    toggleExpand,
    nestedData = {},
    nestedLoading = {},
    styles,
    t,
    formatCurrency,
}) {
    if (!referee) return null;

    const userId = referee.user_id || referee.id;
    const fullName = [referee.first_name, referee.last_name].filter(Boolean).join(' ') || t('affiliate.anonymousTrader', 'Trader');
    const initial = (referee.first_name?.[0] || referee.email?.[0] || 'T').toUpperCase();
    const joinedDate = referee.joined_at ? new Date(referee.joined_at) : null;

    const isQualified = Boolean(
        referee.purchased_plan ||
        referee.added_broker_credit ||
        (referee.broker_deposit_amount && Number(referee.broker_deposit_amount) > 0)
    );

    const planStatusUpper = String(referee.plan_status || '').toUpperCase().trim();
    const isExpired = ['EXPIRE', 'EXPIRED', 'INACTIVE', 'CANCELLED', 'CANCELED', 'TERMINATED'].some((st) => planStatusUpper.includes(st));
    const isActive = planStatusUpper === 'ACTIVE' || (!isExpired && Boolean(referee.purchased_plan));

    const planBadgeClass = isExpired
        ? `${styles.planBadge} ${styles.planExpired}`
        : isActive
        ? `${styles.planBadge} ${styles.planActive}`
        : `${styles.planBadge} ${styles.planNone}`;

    const refCount = Number(referee.referred_count) || 0;
    const hasSub = refCount > 0;
    const isExpanded = expandedIds.includes(userId);
    const subList = nestedData[userId] || [];
    const isSubLoading = Boolean(nestedLoading[userId]);

    return (
        <React.Fragment>
            <tr
                className={`${hasSub ? styles.subExpandableRow : ''} ${isExpanded ? styles.subExpandedRowActive : ''}`}
                style={hasSub ? { cursor: 'pointer' } : undefined}
                onClick={() => hasSub && toggleExpand(userId)}
            >
                <td>
                    {depth === 0 ? (
                        <div className={styles.userCell}>
                            <div className={styles.userAvatar}>{initial}</div>
                            <div className={styles.userInfo}>
                                <span className={styles.userName}>{fullName}</span>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.treeCell}>
                            <span className={styles.treeBranchConnector} title={`Level ${depth} Referral`}>
                                <svg width="14" height="20" viewBox="0 0 16 24" fill="none">
                                    <path
                                        d={isLast ? 'M 3 0 L 3 12 Q 3 15 7 15 L 14 15' : 'M 3 0 L 3 24 M 3 12 Q 3 15 7 15 L 14 15'}
                                        stroke="#18C98B"
                                        strokeWidth="1.5"
                                        strokeOpacity={depth === 1 ? '0.5' : '0.7'}
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    />
                                </svg>
                            </span>
                            <div className={styles.subAvatar}>{initial}</div>
                            <span className={styles.userName}>{fullName}</span>
                        </div>
                    )}
                </td>
                <td className={styles.emailCol}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <span>{referee.email || '—'}</span>
                        {referee.phone_number && (
                            <div style={{ fontSize: '11px', color: '#10b981', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '3px' }}>
                                <Phone size={10} />
                                <span>{referee.phone_number}</span>
                            </div>
                        )}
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
                    {referee.purchased_plan ? (
                        <div style={{ display: 'inline-flex', flexDirection: 'column', gap: '3px' }}>
                            <span className={planBadgeClass}>
                                {referee.plan_name || 'Plan'} {referee.plan_status ? `• ${referee.plan_status}` : ''}
                            </span>
                            {referee.plan_purchased_at && (
                                <span className={styles.timeSub} style={{ fontSize: '11px', margin: 0 }}>
                                    {new Date(referee.plan_purchased_at).toLocaleDateString()}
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
                        {referee.added_broker_credit ? (
                            <>
                                <span className={styles.creditAmount}>
                                    +${formatCurrency(referee.broker_deposit_amount)}
                                </span>
                                <span className={styles.creditSub}>{t('affiliate.depositAdded', 'Deposit Added')}</span>
                            </>
                        ) : (
                            <span className={styles.creditAmountZero}>
                                $0.00 <span className={styles.creditSub}>({t('affiliate.noDeposit', 'No deposit')})</span>
                            </span>
                        )}
                    </div>
                </td>
                <td>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span
                            className={`${styles.referralCountBadge} ${!hasSub ? styles.countZero : ''}`}
                            style={hasSub ? { cursor: 'pointer', background: 'rgba(24, 201, 139, 0.2)', borderColor: '#18C98B' } : undefined}
                            title={hasSub ? (isExpanded ? 'Collapse sub-referrals' : 'View sub-referrals') : undefined}
                        >
                            {refCount}
                        </span>
                        {hasSub && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    toggleExpand(userId);
                                }}
                                className={styles.nestedChevronBtn}
                                title={isExpanded ? 'Collapse sub-referrals' : 'View sub-referrals'}
                            >
                                <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    style={{
                                        transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                        transition: 'transform 0.2s ease',
                                        color: isExpanded ? '#18C98B' : 'rgba(255,255,255,0.6)'
                                    }}
                                >
                                    <polyline points="6 9 12 15 18 9" />
                                </svg>
                            </button>
                        )}
                    </div>
                </td>
            </tr>

            {hasSub && isExpanded && (
                <tr className={styles.nestedExpandedRow}>
                    <td colSpan={7} className={styles.nestedExpandedCell}>
                        <div
                            className={styles.nestedRefereeContainer}
                            style={{
                                marginLeft: `${Math.min(depth * 14 + 14, 56)}px`,
                                borderLeft: `3px solid ${depth % 2 === 0 ? '#18C98B' : '#20DF9A'}`
                            }}
                        >
                            <div className={styles.nestedHeader}>
                                <span className={styles.nestedBadge}>
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                    <span>{fullName}&apos;s Direct Referrals ({refCount})</span>
                                </span>
                            </div>

                            {isSubLoading ? (
                                <div className={styles.nestedLoadingWrap}>
                                    <div className={styles.skeletonPulse} style={{ width: '100%', height: '36px', borderRadius: '6px' }} />
                                </div>
                            ) : subList.length === 0 ? (
                                <div className={styles.nestedEmptyWrap}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#18C98B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'inline-block', verticalAlign: 'middle', marginRight: '6px' }}>
                                        <circle cx="12" cy="12" r="10" />
                                        <line x1="12" y1="16" x2="12" y2="12" />
                                        <line x1="12" y1="8" x2="12.01" y2="8" />
                                    </svg>
                                    <span>{t('affiliate.noSubReferrals', 'No sub-referrals found for this user.')}</span>
                                </div>
                            ) : (
                                <div className={styles.nestedTableWrapper}>
                                    <table className={styles.nestedTable}>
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
                                            {subList.map((childRef, cIdx) => (
                                                <RefereeRow
                                                    key={childRef.user_id || childRef.id || `sub_${depth + 1}_${cIdx}`}
                                                    referee={childRef}
                                                    depth={depth + 1}
                                                    isLast={cIdx === subList.length - 1}
                                                    expandedIds={expandedIds}
                                                    toggleExpand={toggleExpand}
                                                    nestedData={nestedData}
                                                    nestedLoading={nestedLoading}
                                                    styles={styles}
                                                    t={t}
                                                    formatCurrency={formatCurrency}
                                                />
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </td>
                </tr>
            )}
        </React.Fragment>
    );
}

