'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { getStoredUser, getStoredUserId } from '@/lib/authSession';
import { affiliateService, validateWalletAddress } from '@/services/affiliateService';
import { toast } from '@/components/toast';
import styles from './affiliate.module.scss';
import {
    UsersGroupIcon,
    WalletCryptoIcon,
    CopyIcon,
    CheckIcon,
    StarIcon,
    QrCodeIcon,
    SparkleIcon
} from './components/AffiliateIcons';
import { WithdrawModal, QrModal } from './components/WithdrawModal';
import { CommissionLedgerTab } from './components/CommissionLedgerTab';
import { WithdrawalsTab } from './components/WithdrawalsTab';
import { ReferralsTab } from './components/ReferralsTab';
import { OverviewTab } from './components/OverviewTab';
import { useAffiliateWebSocket } from './hooks/useAffiliateWebSocket';
import Loader from '@/components/loader';
import { localizeServerText, useServerText, formatNumber } from '@/lib/i18n';

export default function AffiliatePage() {
    const { t } = useLanguage();
    const { theme } = useTheme();
    const user = getStoredUser();
    const userId = getStoredUserId();

    const [activeTab, setActiveTab] = useState('overview'); // overview, ledger, withdrawals, referrals
    const [copiedCode, setCopiedCode] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [showQrModal, setShowQrModal] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const shownError = useServerText(error);

    // Dashboard State
    const [stats, setStats] = useState(null);

    const [commissionHistory, setCommissionHistory] = useState([]);
    const [withdrawalsList, setWithdrawalsList] = useState([]);
    const [referralsData, setReferralsData] = useState({
        total_referrals: 0,
        total_purchased_plan: 0,
        total_added_broker_credit: 0,
        page: 1,
        limit: 20,
        total_pages: 1,
        referrals: []
    });
    const [referralsLoading, setReferralsLoading] = useState(false);
    const [referralsSearch, setReferralsSearch] = useState('');
    const [ledgerSearch, setLedgerSearch] = useState('');

    // Withdrawal Form State
    const [withdrawForm, setWithdrawForm] = useState({
        asset: 'USDT',
        network: 'TRC20',
        wallet_address: '',
        amount: ''
    });
    const [withdrawing, setWithdrawing] = useState(false);

    // Compute active referral code and link dynamically
    const referralCode = useMemo(() => {
        if (stats?.referral_code) return stats.referral_code;
        if (user?.referral_code) return user.referral_code;
        if (userId) return 'REF-' + String(userId).slice(0, 8).toUpperCase();
        return '';
    }, [stats?.referral_code, user?.referral_code, userId]);

    const referralUrl = useMemo(() => {
        if (stats?.referral_link) return stats.referral_link;
        if (!referralCode) return '';
        if (typeof window !== 'undefined') {
            return `${window.location.origin}/signup?ref=${referralCode}`;
        }
        return `https://lunarwolf.ai/signup?ref=${referralCode}`;
    }, [stats?.referral_link, referralCode]);

    const loadReferrals = useCallback(async (page = 1) => {
        try {
            setReferralsLoading(true);
            const res = await affiliateService.getReferralsList({ page, limit: 20 });
            if (res?.status === 'success') {
                setReferralsData(res);
            }
        } catch (err) {
            console.warn('Error loading referrals:', err);
        } finally {
            setReferralsLoading(false);
        }
    }, []);

    const refreshDashboard = useCallback(async () => {
        try {
            const res = await affiliateService.getDashboard();
            if (res?.data) {
                setStats(res.data);
                setError(null);
            } else if (res?.status === 'error') {
                setError(res?.message || t('affiliate.page.refreshDashboardFailed', 'Failed to refresh dashboard'));
            }
        } catch (e) {
            console.warn('Error refreshing dashboard:', e);
        }
    }, []);

    const refreshLedger = useCallback(async () => {
        try {
            const res = await affiliateService.getCommissionHistory({ page: 1, limit: 20 });
            if (res?.data) {
                setCommissionHistory(res.data);
            }
        } catch (e) {
            console.warn('Error refreshing ledger:', e);
        }
    }, []);

    const refreshWithdrawals = useCallback(async () => {
        try {
            const res = await affiliateService.getWithdrawalHistory({ page: 1, limit: 20 });
            if (res?.data) {
                setWithdrawalsList(res.data);
            }
        } catch (e) {
            console.warn('Error refreshing withdrawals:', e);
        }
    }, []);

    const refreshAll = useCallback(() => {
        refreshDashboard();
        refreshLedger();
        refreshWithdrawals();
        loadReferrals(1);
    }, [refreshDashboard, refreshLedger, refreshWithdrawals, loadReferrals]);

    // Connect Real-Time WebSocket for Affiliate Notifications
    useAffiliateWebSocket({
        onReferralJoined: () => {
            loadReferrals(1);
            refreshDashboard();
        },
        onPlanPurchased: () => {
            refreshDashboard();
            refreshLedger();
            loadReferrals(1);
        },
        onFirstDeposit: () => {
            refreshDashboard();
            refreshLedger();
            loadReferrals(1);
        },
        onCommissionReceived: () => {
            refreshDashboard();
            refreshLedger();
        },
        onCommissionReleased: () => {
            refreshAll();
        },
        onWithdrawalApproved: () => {
            refreshWithdrawals();
            refreshDashboard();
        },
        onWithdrawalRejected: () => {
            refreshWithdrawals();
            refreshDashboard();
        },
        onRefreshAll: refreshAll
    });

    // Initial data fetch
    useEffect(() => {
        let isMounted = true;
        async function loadAffiliateData() {
            try {
                setLoading(true);
                const [dashRes, commRes, withRes, refRes] = await Promise.all([
                    affiliateService.getDashboard().catch(() => null),
                    affiliateService.getCommissionHistory({ page: 1, limit: 20 }).catch(() => null),
                    affiliateService.getWithdrawalHistory({ page: 1, limit: 20 }).catch(() => null),
                    affiliateService.getReferralsList({ page: 1, limit: 20 }).catch(() => null),
                ]);

                if (isMounted) {
                    if (dashRes?.data) {
                        setStats(dashRes.data);
                        setError(null);
                    } else if (dashRes?.status === 'error') {
                        setError(dashRes?.message || t('affiliate.page.loadDashboardFailed', 'Failed to load affiliate dashboard'));
                    }
                    if (commRes?.data) {
                        setCommissionHistory(commRes.data);
                    }
                    if (withRes?.data) {
                        setWithdrawalsList(withRes.data);
                    }
                    if (refRes?.status === 'success') {
                        setReferralsData(refRes);
                    }
                }
            } catch (e) {
                console.warn('Error loading affiliate data:', e);
            } finally {
                if (isMounted) setLoading(false);
            }
        }
        loadAffiliateData();
        return () => { isMounted = false; };
    }, []);

    // 1-Click Copy Handlers
    const handleCopyCode = () => {
        if (typeof navigator !== 'undefined') {
            navigator.clipboard.writeText(referralCode);
            setCopiedCode(true);
            toast.success(t('affiliate.page.codeCopied', 'Referral code copied to clipboard!'));
            setTimeout(() => setCopiedCode(false), 2000);
        }
    };

    const handleCopyLink = () => {
        if (typeof navigator !== 'undefined') {
            navigator.clipboard.writeText(referralUrl);
            setCopiedLink(true);
            toast.success(t('affiliate.page.linkCopied', 'Referral link copied to clipboard!'));
            setTimeout(() => setCopiedLink(false), 2000);
        }
    };

    // Social Sharing Triggers
    const shareToTwitter = () => {
        const text = encodeURIComponent(t('affiliate.page.shareTwitterText', 'Join me on Lunar Wolf — the AI trading cockpit for multi-timeframe chart detection & quantitative algorithmic execution. Sign up with my link for exclusive perks:'));
        window.open(`https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(referralUrl)}`, '_blank');
    };

    const shareToTelegram = () => {
        const text = encodeURIComponent(t('affiliate.page.shareTelegramText', 'Elevate your trading with Lunar Wolf AI Desk. Instant vision pattern detection & automated bot strategies.'));
        window.open(`https://t.me/share/url?url=${encodeURIComponent(referralUrl)}&text=${text}`, '_blank');
    };

    const shareToWhatsApp = () => {
        const text = encodeURIComponent(t('affiliate.page.shareWhatsAppText', 'Check out Lunar Wolf AI Trading Assistant: {{url}}', { url: referralUrl }));
        window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
    };

    const shareToLinkedIn = () => {
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(referralUrl)}`, '_blank');
    };

    // Withdrawal submission with client validation & 400 detail handling
    const handleWithdrawSubmit = async (e) => {
        e.preventDefault();
        const numAmount = Number(withdrawForm.amount);
        const minAmount = Number(stats?.min_withdrawal_amount ?? stats?.current_tier?.min_withdrawal ?? 50);

        if (Number(stats.withdrawable_balance || 0) < minAmount) {
            toast.error(t('affiliate.page.minWithdrawal', 'Minimum withdrawal amount is ${{min}}.00 USDT/USDC.', { min: minAmount }));
            return;
        }

        if (isNaN(numAmount) || numAmount < minAmount) {
            toast.error(t('affiliate.page.minWithdrawal', 'Minimum withdrawal amount is ${{min}}.00 USDT/USDC.', { min: minAmount }));
            return;
        }

        if (numAmount > Number(stats.withdrawable_balance || 0)) {
            toast.error(t('affiliate.page.exceedsBalance', 'Requested amount (${{amount}}) exceeds withdrawable balance (${{balance}}).', { amount: numAmount.toFixed(2), balance: Number(stats.withdrawable_balance).toFixed(2) }));
            return;
        }

        // Client-side address validation
        const valRes = validateWalletAddress(withdrawForm.network, withdrawForm.wallet_address);
        if (!valRes.valid) {
            localizeServerText(valRes.message).then((m) => toast.error(m));
            return;
        }

        try {
            setWithdrawing(true);
            const res = await affiliateService.requestWithdrawal({
                amount: numAmount,
                crypto_currency: withdrawForm.asset,
                asset: withdrawForm.asset,
                network: withdrawForm.network,
                wallet_address: withdrawForm.wallet_address.trim()
            });

            // Instant UI balance update
            setStats(prev => ({
                ...prev,
                withdrawable_balance: Math.max(0, Number(prev.withdrawable_balance || 0) - numAmount),
                pending_withdrawal: Number(prev.pending_withdrawal || 0) + numAmount
            }));

            // Append to withdrawal history table
            const newRecord = res?.data || {
                id: 'WTH-' + Math.floor(1000 + Math.random() * 9000),
                created_at: new Date().toISOString(),
                amount: numAmount,
                asset: withdrawForm.asset,
                crypto_currency: withdrawForm.asset,
                network: withdrawForm.network,
                wallet_address: withdrawForm.wallet_address.trim(),
                status: 'PENDING',
                tx_hash: null
            };

            setWithdrawalsList(prev => [newRecord, ...prev]);

            localizeServerText(res?.message || t('affiliate.page.withdrawalSubmitted', 'Withdrawal request submitted! Your balance has been locked for settlement.')).then((m) => toast.success(m));
            setShowWithdrawModal(false);
            setWithdrawForm(prev => ({ ...prev, amount: '', wallet_address: '' }));
            refreshWithdrawals();
        } catch (err) {
            const errorMsg = err?.detail || err?.message || t('affiliate.page.withdrawalFailed', 'Failed to submit withdrawal request.');
            localizeServerText(errorMsg).then((m) => toast.error(m));
        } finally {
            setWithdrawing(false);
        }
    };

    // Filtered ledger history
    const filteredLedger = useMemo(() => {
        if (!ledgerSearch.trim()) return commissionHistory;
        const q = ledgerSearch.toLowerCase();
        return commissionHistory.filter(item =>
            (item.trader || '').toLowerCase().includes(q) ||
            (item.masked_referee_email || '').toLowerCase().includes(q) ||
            (item.id || '').toLowerCase().includes(q) ||
            (item.status || '').toLowerCase().includes(q)
        );
    }, [commissionHistory, ledgerSearch]);

    const safeCurrency = (val) => {
        const num = Number(val);
        return isNaN(num) ? '0.00' : formatNumber(num, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const safeNumber = (val) => {
        const num = Number(val);
        return isNaN(num) ? '0' : formatNumber(num);
    };

    const activeRate = stats?.commission_eligible ? Number(stats?.active_commission_rate || 0) : 0;
    const totalSignups = Number(stats?.total_referrals ?? stats?.referral_count ?? 0);
    const qualifiedPaying = Number(stats?.qualified_referrals ?? stats?.active_traders ?? 0);
    const pendingWithdrawalVal = Number(stats?.pending_withdrawal ?? stats?.pending_lock_balance ?? 0);

    if (loading) {
        return (
            <div className={styles.affiliateLoadingWrapper}>
                <Loader centered size="lg" text={t('affiliate.loading', 'Loading Affiliate Program...')} />
            </div>
        );
    }

    if (error && !stats) {
        return (
            <div className={styles.affiliateLoadingWrapper}>
                <div className={styles.affiliateErrorBox}>
                    <h3>{t('affiliate.errorTitle', 'Unable to load affiliate data')}</h3>
                    <p>{shownError}</p>
                    <button type="button" onClick={refreshAll} className={styles.retryBtn}>
                        {t('affiliate.retry', 'Retry')}
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.affiliatePage}>
            {/* 1. Header Section */}
            <CommonSectionHeader
                badge={t('affiliate.badge', 'LUNAR WOLF PARTNER & AFFILIATE PORTAL')}
                badgeIcon={<SparkleIcon />}
                title={t('affiliate.title', 'Affiliate & Partner Program')}
                subtitle={t('affiliate.subtitle', "Earn recurring crypto commissions across your network's trade volume and deposits with instant on-chain USDT/USDC settlements.")}
                isCard={true}
                rightAction={
                    <button
                        type="button"
                        className={styles.primaryWithdrawBtn}
                        onClick={() => setShowWithdrawModal(true)}
                    >
                        <WalletCryptoIcon />
                        <span>{t('affiliate.requestWithdrawal', 'Request Withdrawal')}</span>
                    </button>
                }
            >
                {/* 2. Top KPI Stats Row */}
                <div className={styles.kpiGrid}>
                    <div className={styles.kpiCard}>
                        <div className={styles.kpiTop}>
                            <span className={styles.kpiLabel}>{t('affiliate.totalEarned', 'Total Earned')}</span>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '60px', height: '18px', borderRadius: '99px' }} />
                            ) : (
                                <span className={styles.kpiBadge}>
                                    {stats?.commission_eligible ? `${activeRate}% Rate` : '0% (Pending)'}
                                </span>
                            )}
                        </div>
                        <div className={styles.kpiValue}>
                            {loading ? (
                                <div className={styles.skeletonPulse} style={{ width: '100px', height: '26px' }} />
                            ) : (
                                `$${safeCurrency(stats.total_earned)}`
                            )}
                        </div>
                        <span className={styles.kpiSub}>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '120px', height: '12px', marginTop: '2px' }} />
                            ) : (
                                t('affiliate.lifetimeRevenue', 'Lifetime partner revenue')
                            )}
                        </span>
                    </div>

                    <div className={`${styles.kpiCard} ${styles.highlightCard}`}>
                        <div className={styles.kpiTop}>
                            <span className={styles.kpiLabel}>{t('affiliate.withdrawableBalance', 'Withdrawable Balance')}</span>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '65px', height: '18px', borderRadius: '99px' }} />
                            ) : (
                                <span className={styles.readyBadge}>{t('affiliate.readyPayout', 'Ready Payout')}</span>
                            )}
                        </div>
                        <div className={styles.kpiValueEmerald}>
                            {loading ? (
                                <div className={styles.skeletonPulse} style={{ width: '110px', height: '28px' }} />
                            ) : (
                                `$${safeCurrency(stats.withdrawable_balance)}`
                            )}
                        </div>
                        <span className={styles.kpiSub}>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '150px', height: '12px', marginTop: '2px' }} />
                            ) : (
                                t('affiliate.availableInstant', 'Available for instant crypto withdrawal')
                            )}
                        </span>
                    </div>

                    <div className={styles.kpiCard}>
                        <div className={styles.kpiTop}>
                            <span className={styles.kpiLabel}>{t('affiliate.pendingLock', 'Pending Withdrawal')}</span>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '55px', height: '18px', borderRadius: '99px' }} />
                            ) : (
                                <span className={styles.pendingBadge}>{t('affiliate.rolling48h', 'Locked')}</span>
                            )}
                        </div>
                        <div className={styles.kpiValueAmber}>
                            {loading ? (
                                <div className={styles.skeletonPulse} style={{ width: '90px', height: '26px' }} />
                            ) : (
                                `$${safeCurrency(pendingWithdrawalVal)}`
                            )}
                        </div>
                        <span className={styles.kpiSub}>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '135px', height: '12px', marginTop: '2px' }} />
                            ) : (
                                t('affiliate.securityWindow', 'Open withdrawal requests')
                            )}
                        </span>
                    </div>

                    <div
                        className={`${styles.kpiCard} ${styles.clickableKpiCard}`}
                        onClick={() => {
                            setActiveTab('referrals');
                            loadReferrals(1);
                            if (typeof document !== 'undefined') {
                                const tabSec = document.getElementById('affiliateTabsSection');
                                if (tabSec) tabSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }
                        }}
                        role="button"
                        tabIndex={0}
                        title={t('affiliate.page.viewReferrals', 'View Referrals')}
                    >
                        <div className={styles.kpiTop}>
                            <span className={styles.kpiLabel}>{t('affiliate.networkReferrals', 'Total Referrals')}</span>
                            <UsersGroupIcon />
                        </div>
                        <div className={styles.kpiValue}>
                            {loading ? (
                                <div className={styles.skeletonPulse} style={{ width: '95px', height: '26px' }} />
                            ) : (
                                <>
                                    {safeNumber(totalSignups)} <span className={styles.unitText}>{t('affiliate.signupsUnit', 'Signups')}</span>
                                </>
                            )}
                        </div>
                        <span className={styles.kpiSub}>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '125px', height: '12px', marginTop: '2px' }} />
                            ) : (
                                `${safeNumber(qualifiedPaying)} ${t('affiliate.payingQualified', 'paying (qualified)')}`
                            )}
                        </span>
                    </div>

                    <div className={styles.kpiCard}>
                        <div className={styles.kpiTop}>
                            <span className={styles.kpiLabel}>{t('affiliate.totalWithdrawn', 'Total Withdrawn')}</span>
                            <WalletCryptoIcon />
                        </div>
                        <div className={styles.kpiValue}>
                            {loading ? (
                                <div className={styles.skeletonPulse} style={{ width: '95px', height: '26px' }} />
                            ) : (
                                `$${safeCurrency(stats.total_withdrawn)}`
                            )}
                        </div>
                        <span className={styles.kpiSub}>
                            {loading ? (
                                <span className={styles.skeletonPulse} style={{ width: '145px', height: '12px', marginTop: '2px' }} />
                            ) : (
                                t('affiliate.processedOnChain', 'Processed on-chain to your wallets')
                            )}
                        </span>
                    </div>
                </div>
            </CommonSectionHeader>

            {/* 3. Navigation Tabs Bar */}
            <div id="affiliateTabsSection" className={styles.tabNavContainer}>
                <div className={styles.tabNavRow}>
                    <button
                        type="button"
                        className={`${styles.tabItem} ${activeTab === 'overview' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('overview')}
                    >
                        <SparkleIcon />
                        <span>{t('affiliate.tabOverview', 'Overview & Referral Link')}</span>
                    </button>
                    <button
                        type="button"
                        className={`${styles.tabItem} ${activeTab === 'ledger' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('ledger')}
                    >
                        <span>{t('affiliate.tabLedger', 'Commission Ledger')}</span>
                        {commissionHistory.length > 0 && <span className={styles.countBadge}>{commissionHistory.length}</span>}
                    </button>
                    <button
                        type="button"
                        className={`${styles.tabItem} ${activeTab === 'withdrawals' ? styles.tabActive : ''}`}
                        onClick={() => setActiveTab('withdrawals')}
                    >
                        <span>{t('affiliate.tabWithdrawals', 'Withdrawals')}</span>
                        {withdrawalsList.length > 0 && <span className={styles.countBadge}>{withdrawalsList.length}</span>}
                    </button>
                    <button
                        type="button"
                        className={`${styles.tabItem} ${activeTab === 'referrals' ? styles.tabActive : ''}`}
                        onClick={() => {
                            setActiveTab('referrals');
                            loadReferrals(1);
                        }}
                    >
                        <UsersGroupIcon />
                        <span>{t('affiliate.tabReferrals', 'Referrals')}</span>
                        {referralsData.total_referrals > 0 && <span className={styles.countBadge}>{referralsData.total_referrals}</span>}
                    </button>
                </div>
            </div>

            {/* 4. Tab Contents */}
            {/* Tab 1: Overview & Referral Link */}
            {activeTab === 'overview' && (
                <OverviewTab
                    styles={styles}
                    t={t}
                    stats={stats}
                    loading={loading}
                    referralCode={referralCode}
                    referralUrl={referralUrl}
                    copiedCode={copiedCode}
                    copiedLink={copiedLink}
                    handleCopyCode={handleCopyCode}
                    handleCopyLink={handleCopyLink}
                    setShowQrModal={setShowQrModal}
                    shareToTwitter={shareToTwitter}
                    shareToTelegram={shareToTelegram}
                    shareToWhatsApp={shareToWhatsApp}
                    shareToLinkedIn={shareToLinkedIn}
                />
            )}

            {/* Tab 2: Commission Ledger Table */}
            {activeTab === 'ledger' && (
                <CommissionLedgerTab
                    styles={styles}
                    t={t}
                    ledgerSearch={ledgerSearch}
                    setLedgerSearch={setLedgerSearch}
                    filteredLedger={filteredLedger}
                    minTarget={Number(stats?.min_referrals_for_commission ?? 11)}
                    loading={loading}
                />
            )}

            {/* Tab 3: Withdrawal History Table */}
            {activeTab === 'withdrawals' && (
                <WithdrawalsTab
                    styles={styles}
                    t={t}
                    withdrawalsList={withdrawalsList}
                    setShowWithdrawModal={setShowWithdrawModal}
                    loading={loading}
                />
            )}

            {/* Tab 4: Referral Network Directory */}
            {activeTab === 'referrals' && (
                <ReferralsTab
                    styles={styles}
                    t={t}
                    referralsData={referralsData}
                    referralsLoading={referralsLoading}
                    referralsSearch={referralsSearch}
                    setReferralsSearch={setReferralsSearch}
                    onPageChange={loadReferrals}
                />
            )}

            {/* 5. Crypto Withdrawal Request Modal */}
            <WithdrawModal
                showWithdrawModal={showWithdrawModal}
                setShowWithdrawModal={setShowWithdrawModal}
                styles={styles}
                t={t}
                handleWithdrawSubmit={handleWithdrawSubmit}
                stats={stats}
                withdrawForm={withdrawForm}
                setWithdrawForm={setWithdrawForm}
                withdrawing={withdrawing}
            />

            {/* 6. QR Code Modal */}
            <QrModal
                showQrModal={showQrModal}
                setShowQrModal={setShowQrModal}
                styles={styles}
                t={t}
                referralUrl={referralUrl}
                referralCode={referralCode}
                handleCopyLink={handleCopyLink}
            />
        </div>
    );
}
