'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { getStoredUser } from '@/lib/authSession';
import { notifyCreditsUpdated, openCreditsModal, refreshCreditsFromServer } from '@/lib/credits';
import { formatNumber } from '@/lib/i18n';
import { toast } from '@/components/toast';
import {
    BROKER_STATUS_REFRESH_EVENT,
    brokerCreditsApi,
    dispatchBrokerStatusRefresh,
    extractBrokerError,
} from '@/services/brokerCreditsService';
import styles from '../dashboard.module.scss';
import fifoStyles from './dashboardFifoCard.module.scss';

const FIFO_BROKER_NAME = 'FIFO Markets';

function fmtNum(val, fallback = '0') {
    const n = Number(val);
    return val != null && Number.isFinite(n) ? formatNumber(n) : fallback;
}

export default function DashboardFifoBrokerCard() {
    const { t } = useLanguage();
    const [mt5Data, setMt5Data] = useState(null);
    const [brokerStatus, setBrokerStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState('ALL');
    const [dropdownOpen, setDropdownOpen] = useState(false);

    const dropdownRef = useRef(null);
    const hasFetchedRef = useRef(false);

    const fetchMt5Data = useCallback(async () => {
        setLoading(true);
        try {
            const statusRes = await brokerCreditsApi.getStatus(FIFO_BROKER_NAME);
            const nextStatus = statusRes && typeof statusRes === 'object' ? statusRes : null;
            setBrokerStatus(nextStatus);

            const linked = Boolean(
                nextStatus && (
                    nextStatus.account_linked ||
                    nextStatus.is_linked ||
                    nextStatus.is_connected ||
                    (nextStatus.stage &&
                        nextStatus.stage !== 'account_not_linked' &&
                        nextStatus.stage !== 'account_pending')
                )
            );

            if (linked) {
                const mt5Res = await brokerCreditsApi.getFifoMt5Data();
                setMt5Data(mt5Res && typeof mt5Res === 'object' ? mt5Res : null);
            } else {
                setMt5Data(null);
            }
        } catch {
            setMt5Data(null);
            setBrokerStatus(null);
        } finally {
            setLoading(false);
        }
    }, []);

    // Fetch GET /api/v1/broker/fifo/mt5-data once per page load
    useEffect(() => {
        if (hasFetchedRef.current) return;
        hasFetchedRef.current = true;
        fetchMt5Data();
    }, [fetchMt5Data]);

    // Refresh if user links/updates broker account via the modal on Dashboard
    useEffect(() => {
        const handleRefresh = (evt) => {
            if (evt?.detail?.source === 'dashboardCard') return;
            fetchMt5Data();
        };
        window.addEventListener(BROKER_STATUS_REFRESH_EVENT, handleRefresh);
        return () => window.removeEventListener(BROKER_STATUS_REFRESH_EVENT, handleRefresh);
    }, [fetchMt5Data]);

    useEffect(() => {
        if (!dropdownOpen) return;
        const handleOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setDropdownOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [dropdownOpen]);

    const accounts = useMemo(() => {
        return Array.isArray(mt5Data?.accounts) ? mt5Data.accounts : [];
    }, [mt5Data]);

    const accountCount = useMemo(() => {
        if (mt5Data?.account_count != null && Number.isFinite(Number(mt5Data.account_count))) {
            return Number(mt5Data.account_count);
        }
        return accounts.length;
    }, [mt5Data, accounts.length]);

    const isLinked = useMemo(() => {
        if (brokerStatus) {
            return Boolean(
                brokerStatus.account_linked ||
                brokerStatus.is_linked ||
                brokerStatus.is_connected ||
                (brokerStatus.stage &&
                    brokerStatus.stage !== 'account_not_linked' &&
                    brokerStatus.stage !== 'account_pending')
            );
        }
        return Boolean(mt5Data?.account_linked || mt5Data?.is_linked || mt5Data?.is_connected);
    }, [brokerStatus, mt5Data]);

    // Keep 'ALL' selected by default; reset to 'ALL' if selected account disappears
    useEffect(() => {
        if (selectedAccount === 'ALL') return;
        const exists = accounts.some((acc) => String(acc.account_number) === String(selectedAccount));
        if (!exists) {
            setSelectedAccount('ALL');
        }
    }, [accounts, selectedAccount]);

    const activeAccountObj = useMemo(() => {
        if (selectedAccount === 'ALL') return null;
        return accounts.find((acc) => String(acc.account_number) === String(selectedAccount)) || null;
    }, [accounts, selectedAccount]);

    const totalBalance = useMemo(() => {
        if (mt5Data?.account_balance != null) return mt5Data.account_balance;
        if (accounts.length > 0) {
            return accounts.reduce((sum, acc) => sum + Number(acc.balance ?? 0), 0);
        }
        return 0;
    }, [mt5Data, accounts]);

    const totalLots = useMemo(() => {
        if (mt5Data?.total_lots != null) return mt5Data.total_lots;
        if (accounts.length > 0) {
            return accounts.reduce((sum, acc) => sum + Number(acc.lots ?? 0), 0);
        }
        return 0;
    }, [mt5Data, accounts]);

    const totalVolume = useMemo(() => {
        if (mt5Data?.total_volume != null) return mt5Data.total_volume;
        if (accounts.some((acc) => acc.volume != null)) {
            return accounts.reduce((sum, acc) => sum + Number(acc.volume ?? 0), 0);
        }
        return totalLots;
    }, [mt5Data, accounts, totalLots]);

    const displayBalance = activeAccountObj ? activeAccountObj.balance : totalBalance;
    const displayLots = activeAccountObj ? activeAccountObj.lots : totalLots;
    const displayVolume = activeAccountObj ? (activeAccountObj.volume ?? activeAccountObj.lots) : totalVolume;

    const dropdownOptions = useMemo(() => {
        const allLabel = t('dashboard.fifo.allAccounts', 'All Accounts');

        return [
            { value: 'ALL', label: allLabel, meta: null },
            ...accounts.map((acc) => ({
                value: String(acc.account_number),
                label: `${t('dashboard.fifo.accNoPrefix', 'Acc No:')} ${acc.account_number}`,
                meta: acc.lots != null && acc.balance != null
                    ? `${fmtNum(acc.lots)} lots · $${fmtNum(acc.balance)}`
                    : null,
            })),
        ];
    }, [accounts, t]);

    const selectedOptionLabel = useMemo(() => {
        const found = dropdownOptions.find((opt) => opt.value === String(selectedAccount));
        return found ? found.label : dropdownOptions[0]?.label || 'All Accounts';
    }, [dropdownOptions, selectedAccount]);

    const isLotStage = useMemo(() => {
        return Boolean(
            brokerStatus &&
            (brokerStatus.stage === 'lot' || brokerStatus.deposit_received === true)
        );
    }, [brokerStatus]);

    const showBlurLock = !loading && !isLinked;

    const handleOpenBrokerModal = () => {
        openCreditsModal();
    };

    const handleSyncCredits = async () => {
        if (syncing) return;
        const storedUser = getStoredUser();
        const targetEmail = String(
            mt5Data?.email || brokerStatus?.email || storedUser?.email || ''
        ).trim().toLowerCase();

        if (!targetEmail) {
            toast.error(t('dashboard.fifo.missingEmail', 'Linked broker email not found.'));
            return;
        }

        setSyncing(true);
        try {
            const res = await brokerCreditsApi.submitRequest({
                broker_name: FIFO_BROKER_NAME,
                email: targetEmail,
                account_number: activeAccountObj?.account_number || brokerStatus?.account_number || null,
                request_type: null,
                direct_lot: isLotStage,
            });
            const payload = res?.data || res || {};
            const msg = res?.message || payload?.message || '';
            const reqStatus = payload?.status;
            const creditsAwarded = Number(payload?.credits_awarded || 0);

            if (payload?.broker_status) {
                setBrokerStatus(payload.broker_status);
            }
            if (reqStatus === 'approved' && creditsAwarded > 0) {
                if (payload?.available_credits !== undefined && payload?.available_credits !== null) {
                    notifyCreditsUpdated(Number(payload.available_credits));
                }
                const refreshed = await refreshCreditsFromServer(true);
                if (refreshed === null && payload?.available_credits == null) {
                    notifyCreditsUpdated();
                }
            }
            if (msg) {
                if (reqStatus === 'waiting' || reqStatus === 'no_new_lots' || reqStatus === 'insufficient_lots') {
                    toast(msg);
                } else {
                    toast.success(msg);
                }
            }
            dispatchBrokerStatusRefresh({ broker_name: FIFO_BROKER_NAME, source: 'dashboardCard' });
            await fetchMt5Data();
        } catch (err) {
            const { message } = extractBrokerError(
                err,
                isLotStage
                    ? t('dashboard.fifo.syncLotsFailed', 'Unable to sync lots credits. Please try again.')
                    : t('dashboard.fifo.syncFailed', 'Unable to sync deposit credits. Please try again.')
            );
            toast.error(message);
        } finally {
            setSyncing(false);
        }
    };

    return (
        <div className={`${styles.dailyStatsSideCard} ${styles.lunarEdgeAccent}`}>
            {/* Header */}
            <div className={styles.dailyStatsHeader}>
                <div className={styles.headerTitleWrap}>
                    <span>{FIFO_BROKER_NAME}</span>
                    <span className={`${fifoStyles.stageBadge} ${isLinked ? fifoStyles.stageLinked : fifoStyles.stageNotLinked}`}>
                        {isLinked
                            ? t('dashboard.fifo.stageLinked', 'Linked')
                            : t('dashboard.fifo.stageNotLinked', 'Not Linked')}
                    </span>
                </div>

                <div className={fifoStyles.headerActions}>
                    {isLinked && mt5Data && (
                        <button
                            type="button"
                            className={fifoStyles.syncDepositBtn}
                            onClick={handleSyncCredits}
                            disabled={syncing}
                        >
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={syncing ? fifoStyles.spinIcon : ''}
                            >
                                <polyline points="23 4 23 10 17 10" />
                                <polyline points="1 20 1 14 7 14" />
                                <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                            </svg>
                            <span>
                                {syncing
                                    ? t('dashboard.fifo.syncingCredits', 'Syncing...')
                                    : isLotStage
                                        ? t('dashboard.fifo.syncLotsCredits', 'Sync Lots Credits')
                                        : t('dashboard.fifo.syncDepositCredits', 'Sync Deposit Credits')}
                            </span>
                        </button>
                    )}

                    <div className={fifoStyles.accountDropdown} ref={dropdownRef}>
                        <button
                            type="button"
                            className={`${fifoStyles.accountTrigger} ${dropdownOpen ? fifoStyles.accountTriggerOpen : ''}`}
                            onClick={() => isLinked && setDropdownOpen((prev) => !prev)}
                            disabled={!isLinked}
                            aria-haspopup="listbox"
                            aria-expanded={dropdownOpen}
                            aria-label={t('dashboard.fifo.accountDropdown', 'Select MT5 Account Number')}
                        >
                            <span className={fifoStyles.accountTriggerLabel}>{selectedOptionLabel}</span>
                            <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={`${fifoStyles.chevronIcon} ${dropdownOpen ? fifoStyles.chevronRotated : ''}`}
                            >
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </button>

                        {dropdownOpen && isLinked && (
                            <div className={fifoStyles.accountMenu} role="listbox">
                                {dropdownOptions.map((opt) => {
                                    const isSelected = String(selectedAccount) === opt.value;
                                    return (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            role="option"
                                            aria-selected={isSelected}
                                            className={`${fifoStyles.accountOption} ${isSelected ? fifoStyles.accountOptionActive : ''}`}
                                            onClick={() => {
                                                setSelectedAccount(opt.value);
                                                setDropdownOpen(false);
                                            }}
                                        >
                                            <span className={fifoStyles.optionTextWrap}>
                                                <span className={fifoStyles.optionTitle}>{opt.label}</span>
                                                {opt.meta && <span className={fifoStyles.optionMeta}>{opt.meta}</span>}
                                            </span>
                                            {isSelected && (
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className={fifoStyles.optionCheck}>
                                                    <polyline points="20 6 9 17 4 12" />
                                                </svg>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* 2x2 Detail Boxes with subtle blur & unlock overlay when not linked */}
            <div className={fifoStyles.statsBlurContainer}>
                <div className={`${styles.dailyStatsRows} ${showBlurLock ? fifoStyles.blurredStats : ''}`}>
                    {/* Box 1: Account Balance */}
                    <div className={styles.statPillRow}>
                        <div className={styles.rowTopHeader}>
                            <div className={styles.rowTitleWrap}>
                                <span className={styles.rowTitle}>{t('dashboard.fifo.accountBalance', 'Account Balance')}</span>
                                <span className={styles.rowDesc}>
                                    {activeAccountObj
                                        ? `${t('dashboard.fifo.accNoPrefix', 'Acc No:')} ${activeAccountObj.account_number}`
                                        : t('dashboard.fifo.accountsFound', '{{count}} MT5 accounts', { count: accountCount })}
                                </span>
                            </div>
                            <div className={`${styles.rowIconWrap} ${styles.greenIcon}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <rect x="2" y="6" width="20" height="13" rx="2" fill="currentColor" fillOpacity="0.2" />
                                    <path d="M16 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z" fill="currentColor" />
                                    <path d="M6 6V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v2" />
                                </svg>
                            </div>
                        </div>

                        <div className={styles.bigNumWrap}>
                            {loading ? (
                                <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                            ) : (
                                <span className={styles.statBigNum}>{displayBalance != null ? `$${fmtNum(displayBalance)}` : '$0'}</span>
                            )}
                        </div>
                    </div>

                    {/* Box 2: Closed Lots */}
                    <div className={styles.statPillRow}>
                        <div className={styles.rowTopHeader}>
                            <div className={styles.rowTitleWrap}>
                                <span className={styles.rowTitle}>{t('dashboard.fifo.closedLots', 'Closed Lots')}</span>
                                <span className={styles.rowDesc}>
                                    {t('dashboard.fifo.closedLotsDesc', 'Closed trading lots')}
                                </span>
                            </div>
                            <div className={`${styles.rowIconWrap} ${styles.greenIcon}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                                </svg>
                            </div>
                        </div>

                        <div className={styles.bigNumWrap}>
                            {loading ? (
                                <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                            ) : (
                                <span className={styles.statBigNum}>{fmtNum(displayLots)}</span>
                            )}
                        </div>
                    </div>

                    {/* Box 3: Volume */}
                    <div className={styles.statPillRow}>
                        <div className={styles.rowTopHeader}>
                            <div className={styles.rowTitleWrap}>
                                <span className={styles.rowTitle}>{t('dashboard.fifo.volume', 'Volume')}</span>
                                <span className={styles.rowDesc}>
                                    {activeAccountObj
                                        ? t('dashboard.fifo.accountVolumeDesc', 'Traded lot volume for selected account')
                                        : t('dashboard.fifo.totalVolumeDesc', 'Combined traded lot volume across accounts')}
                                </span>
                            </div>
                            <div className={`${styles.rowIconWrap} ${styles.greenIcon}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" />
                                    <path d="M9 12l2 2 4-4" />
                                </svg>
                            </div>
                        </div>

                        <div className={styles.bigNumWrap}>
                            {loading ? (
                                <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                            ) : (
                                <span className={styles.statBigNum}>{fmtNum(displayVolume)}</span>
                            )}
                        </div>
                    </div>

                    {/* Box 4: Account Number */}
                    <div className={styles.statPillRow}>
                        <div className={styles.rowTopHeader}>
                            <div className={styles.rowTitleWrap}>
                                <span className={styles.rowTitle}>{t('dashboard.fifo.accountNumber', 'Account Number')}</span>
                                <span className={styles.rowDesc}>
                                    {activeAccountObj
                                        ? t('dashboard.fifo.selectedAccountDesc', 'Active MT5 trading account selected')
                                        : t('dashboard.fifo.totalAccountsDesc', 'Total MT5 accounts linked to this profile')}
                                </span>
                            </div>
                            <div className={`${styles.rowIconWrap} ${styles.greenIcon}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="currentColor" fillOpacity="0.25" />
                                </svg>
                            </div>
                        </div>

                        <div className={styles.bigNumWrap}>
                            {loading ? (
                                <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                            ) : (
                                <span className={styles.statBigNum}>
                                    {activeAccountObj
                                        ? activeAccountObj.account_number
                                        : fmtNum(accountCount)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {showBlurLock && (
                    <div
                        role="button"
                        tabIndex={0}
                        className={fifoStyles.unlockOverlay}
                        onClick={handleOpenBrokerModal}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleOpenBrokerModal();
                            }
                        }}
                        aria-label={t('dashboard.fifo.unlockTitle', 'Unlock Your Trading Dashboard')}
                    >
                        <div className={fifoStyles.unlockCard}>
                            <div className={fifoStyles.unlockHeader}>
                                <div className={fifoStyles.unlockIconBadge}>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                    </svg>
                                </div>
                                <div className={fifoStyles.unlockTitleGroup}>
                                    <h4 className={fifoStyles.unlockTitle}>
                                        {t('dashboard.fifo.unlockTitle', 'Unlock Your Trading Dashboard')}
                                    </h4>
                                    <p className={fifoStyles.unlockSubtitle}>
                                        {t(
                                            'dashboard.fifo.unlockSubtitle',
                                            'Connect your FIFO Markets account to access your live trading insights and exclusive reward benefits.'
                                        )}
                                    </p>
                                </div>
                            </div>

                            <div className={fifoStyles.unlockSection}>
                                <span className={fifoStyles.unlockSectionLabel}>
                                    {t('dashboard.fifo.howToStart', 'How to get started:')}
                                </span>
                                <ul className={fifoStyles.unlockList}>
                                    <li>{t('dashboard.fifo.stepConnect', 'Connect your existing FIFO Markets account.')}</li>
                                    <li>{t('dashboard.fifo.stepRegister', 'Don’t have an account? Register with FIFO Markets.')}</li>
                                    <li>{t('dashboard.fifo.stepDeposit', 'Make a deposit into your FIFO Markets account to become eligible for reward credits.')}</li>
                                </ul>
                            </div>

                            <div className={fifoStyles.unlockRewardBox}>
                                <p className={fifoStyles.unlockRewardDesc}>
                                    {t(
                                        'dashboard.fifo.earnRewardCreditsDesc',
                                        'Deposit into your FIFO Markets account and enjoy reward credits to explore Lunar Wolf’s AI-powered trading features.'
                                    )}
                                </p>
                                <button
                                    type="button"
                                    className={fifoStyles.unlockCtaBtn}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleOpenBrokerModal();
                                    }}
                                >
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 12 20 22 4 22 4 12" />
                                        <rect x="2" y="7" width="20" height="5" />
                                        <line x1="12" y1="22" x2="12" y2="7" />
                                        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                                        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                                    </svg>
                                    <span>{t('dashboard.fifo.earnRewardCredits', 'Earn Reward Credits')}</span>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={fifoStyles.unlockCtaArrow}>
                                        <polyline points="9 18 15 12 9 6" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
