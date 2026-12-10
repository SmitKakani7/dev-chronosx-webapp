'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useBrokerCredits } from '@/hooks/useBrokerCredits';
import { formatNumber } from '@/lib/i18n';
import styles from '../dashboard.module.scss';
import fifoStyles from './dashboardFifoCard.module.scss';

const FIFO_BROKER_NAME = 'FIFO Markets';

function fmtNum(val, fallback = '0') {
    const n = Number(val);
    return Number.isFinite(n) ? formatNumber(n) : fallback;
}

function getStageBadgeLabel(status, fifoResult, t) {
    if (fifoResult?.status === 'waiting') {
        return t('dashboard.fifo.stageWaiting', 'Deposit Waiting');
    }
    if (status?.account_linked) {
        return t('dashboard.fifo.stageLinked', 'Linked');
    }
    return t('dashboard.fifo.stageNotLinked', 'Not Linked');
}

export default function DashboardFifoBrokerCard({ stats, router }) {
    const { t } = useLanguage();
    const {
        status,
        email,
        loading,
        submitting,
        error,
        lastNotice,
        fifoResult,
        submitManualRequest,
    } = useBrokerCredits({
        broker: FIFO_BROKER_NAME,
        enabled: true,
    });

    const [selectedAccount, setSelectedAccount] = useState('ALL');
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef(null);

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
        if (Array.isArray(fifoResult?.accounts) && fifoResult.accounts.length > 0) {
            return fifoResult.accounts;
        }
        const rawList = fifoResult?.fifo_check_lot_response?.Data?.List;
        if (Array.isArray(rawList) && rawList.length > 0) {
            return rawList.map((item) => ({
                account_number: String(item.AccountNumber ?? ''),
                account_balance: Number(item.AccountBalance ?? 0),
                lot_count: Number(item.Lot ?? 0),
                credits_awarded: 0,
            }));
        }
        return [];
    }, [fifoResult]);

    // Keep 'ALL' (Data.Result total) selected by default; reset to 'ALL' if selected account disappears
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

    const accountCount = fifoResult?.account_count ?? accounts.length;
    const totalBalance = useMemo(() => {
        const rawTotal = fifoResult?.fifo_check_lot_response?.Data?.Result?.AccountBalance;
        if (rawTotal !== undefined && rawTotal !== null) return Number(rawTotal);
        return accounts.reduce((sum, acc) => sum + Number(acc?.account_balance || 0), 0);
    }, [fifoResult, accounts]);

    const displayBalance = activeAccountObj
        ? Number(activeAccountObj.account_balance ?? 0)
        : totalBalance;

    const totalResultLots = fifoResult?.fifo_check_lot_response?.Data?.Result?.Lot ?? fifoResult?.total_lots ?? 0;
    const displayLots = activeAccountObj
        ? Number(activeAccountObj.lot_count ?? 0)
        : Number(totalResultLots);

    const displayCreditsAwarded = activeAccountObj
        ? Number(activeAccountObj.credits_awarded ?? 0)
        : Number(fifoResult?.credits_awarded ?? 0);

    const availableCredits =
        fifoResult?.available_credits ??
        status?.available_credits ??
        stats?.available_credits ??
        0;

    const isEmailValid = Boolean(email && email.trim().includes('@'));

    const dropdownOptions = useMemo(() => {
        const allLabel = accounts.length > 0
            ? t('dashboard.fifo.allAccountsCount', 'All Accounts ({{count}})', { count: accountCount })
            : status?.account_number
                ? `${t('dashboard.fifo.accNoPrefix', 'Acc No:')} ${status.account_number}`
                : t('dashboard.fifo.allAccounts', 'All Accounts');

        return [
            { value: 'ALL', label: allLabel, meta: null },
            ...accounts.map((acc) => ({
                value: String(acc.account_number),
                label: `${t('dashboard.fifo.accNoPrefix', 'Acc No:')} ${acc.account_number}`,
                meta: `${fmtNum(acc.lot_count)} lots · $${fmtNum(acc.account_balance)}`,
            })),
        ];
    }, [accounts, accountCount, status?.account_number, t]);

    const selectedOptionLabel = useMemo(() => {
        const found = dropdownOptions.find((opt) => opt.value === String(selectedAccount));
        return found ? found.label : dropdownOptions[0]?.label || 'All Accounts';
    }, [dropdownOptions, selectedAccount]);

    const handleSyncLot = () => {
        if (!isEmailValid || submitting) return;
        submitManualRequest({
            accountNumberOverride: selectedAccount !== 'ALL' ? selectedAccount : undefined,
            directLot: true,
        });
    };

    return (
        <div className={styles.dailyStatsSideCard}>
            {/* Header */}
            <div className={styles.dailyStatsHeader}>
                <div className={styles.headerTitleWrap}>
                    <span>{FIFO_BROKER_NAME}</span>
                    <span className={fifoStyles.stageBadge}>
                        {getStageBadgeLabel(status, fifoResult, t)}
                    </span>
                </div>

                <div className={fifoStyles.headerActions}>
                    <div className={fifoStyles.accountDropdown} ref={dropdownRef}>
                        <button
                            type="button"
                            className={`${fifoStyles.accountTrigger} ${dropdownOpen ? fifoStyles.accountTriggerOpen : ''}`}
                            onClick={() => setDropdownOpen((prev) => !prev)}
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

                        {dropdownOpen && (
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

                    <button
                        type="button"
                        className={fifoStyles.syncLotBtn}
                        onClick={handleSyncLot}
                        disabled={submitting || !isEmailValid}
                        title={t('dashboard.fifo.syncLotTooltip', 'Sync live closed lots & claim lot credits (direct_lot: true)')}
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
                            className={submitting ? fifoStyles.spinIcon : ''}
                        >
                            <polyline points="23 4 23 10 17 10" />
                            <polyline points="1 20 1 14 7 14" />
                            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                        </svg>
                        <span>{submitting ? t('dashboard.fifo.syncing', 'Syncing...') : t('dashboard.fifo.syncLot', 'Sync Lot')}</span>
                    </button>
                </div>
            </div>

            {/* 2x2 Detail Boxes matching existing Dashboard UI */}
            <div className={styles.dailyStatsRows}>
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
                        {loading && !status && !fifoResult ? (
                            <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                        ) : (
                            <span className={styles.statBigNum}>${fmtNum(displayBalance, '0.00')}</span>
                        )}
                    </div>
                </div>

                {/* Box 2: Closed Lots */}
                <div className={styles.statPillRow}>
                    <div className={styles.rowTopHeader}>
                        <div className={styles.rowTitleWrap}>
                            <span className={styles.rowTitle}>{t('dashboard.fifo.closedLots', 'Closed Lots')}</span>
                            <span className={styles.rowDesc}>
                                {fifoResult?.lot_count !== undefined && !activeAccountObj
                                    ? t('dashboard.fifo.newLotsCredited', '+{{count}} new lots credited', { count: fmtNum(fifoResult.lot_count) })
                                    : t('dashboard.fifo.fromFifoCheckLot', 'Live FIFO /check/lot')}
                            </span>
                        </div>
                        <div className={`${styles.rowIconWrap} ${styles.greenIcon}`}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                            </svg>
                        </div>
                    </div>

                    <div className={styles.bigNumWrap}>
                        {loading && !status && !fifoResult ? (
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
                        {loading && !status && !fifoResult ? (
                            <span className={`${styles.skeletonPulse} ${styles.skeletonStatNum}`} />
                        ) : (
                            <span className={styles.statBigNum}>{fmtNum(displayLots)}</span>
                        )}
                    </div>

                    <span className={styles.rowDesc}>
                        {fifoResult?.status
                            ? `${t('dashboard.fifo.lastStatus', 'Status')}: ${fifoResult.status}`
                            : t('dashboard.fifo.volumeSubDesc', 'Synced from live FIFO Markets trade history')}
                    </span>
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
                        <span className={styles.statBigNum}>
                            {activeAccountObj
                                ? activeAccountObj.account_number
                                : fmtNum(accountCount)}
                        </span>
                    </div>

                    <span className={styles.rowDesc}>
                        {activeAccountObj
                            ? t('dashboard.fifo.accNoLabel', 'Acc No: {{acc}}', { acc: activeAccountObj.account_number })
                            : t('dashboard.fifo.allAccountsSummary', 'All Accounts ({{count}})', { count: fmtNum(accountCount) })}
                    </span>
                </div>
            </div>

            {error && <div className={fifoStyles.errorText}>{error}</div>}
            {!error && lastNotice && <div className={fifoStyles.noticeText}>{lastNotice}</div>}
        </div>
    );
}
