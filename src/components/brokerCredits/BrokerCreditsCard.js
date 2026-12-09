'use client';

import React from 'react';
import Loader from '@/components/loader';
import { useBrokerCredits } from '@/hooks/useBrokerCredits';
import { formatLotCreditCopy } from '@/services/brokerCreditsService';
import BrokerRequestsHistory from './BrokerRequestsHistory';
import FifoLotSummary from './FifoLotSummary';
import styles from './brokerCredits.module.scss';

function formatThreshold(val) {
    if (!val) return null;
    const str = String(val).trim();
    return str.startsWith('$') ? str : `$${str}`;
}

export default function BrokerCreditsCard({
    broker,
    variant = 'page', // 'page' | 'modal'
    showHistory = true,
    registerUrl = '',
    onCreditsEarned = null,
}) {
    const {
        brokerName,
        isApiBroker,
        isFifoBroker: isFifo,
        status,
        settings,
        email,
        setEmail,
        accountNumber,
        setAccountNumber,
        loading,
        requestsLoading,
        submitting,
        error,
        lastNotice,
        apiSyncResult,
        fifoResult,
        brokerRequests,
        allRequests,
        latestRejectedForStage,
        refreshStatus,
        submitManualRequest,
        syncApiBroker,
    } = useBrokerCredits({
        broker,
        enabled: Boolean(broker),
        autoSyncApiOnFocus: variant === 'modal',
        onCreditsEarned,
    });

    const stage = status?.stage || 'account_not_linked';
    const welcomeReceived = Boolean(status?.welcome_received ?? apiSyncResult?.welcome_credits_awarded);
    const depositReceived = Boolean(status?.deposit_received ?? apiSyncResult?.deposit_credits_awarded);
    const availableCredits = status?.available_credits;
    const linkedAccount = status?.account_number || (apiSyncResult?.mt5_id ? String(apiSyncResult.mt5_id) : '');
    const effectiveRegisterUrl = registerUrl || broker?.websiteUrl || broker?.website_url || '';

    const handleManualSubmit = (e) => {
        e?.preventDefault?.();
        submitManualRequest();
    };

    // FIFO only: jump straight to Step 3 (lot claim) without linking / welcome / deposit
    const handleDirectLotClaim = (e) => {
        e?.preventDefault?.();
        submitManualRequest({ directLot: true });
    };

    const renderDirectLotButton = () => (isFifo ? (
        <button
            type="button"
            className={styles.secondaryBtn}
            onClick={handleDirectLotClaim}
            disabled={submitting || !email.trim() || !email.includes('@')}
        >
            Claim lot credits now
        </button>
    ) : null);

    const handleApiSubmit = (e) => {
        e?.preventDefault?.();
        syncApiBroker();
    };

    const thresholdText = formatThreshold(settings.depositThreshold);

    const renderManualStage = () => {
        switch (stage) {
            case 'account_not_linked': {
                const heading = welcomeReceived
                    ? `Link your ${brokerName} account`
                    : 'Get welcome credits';

                const description = welcomeReceived
                    ? (isFifo
                        ? `Enter your ${brokerName} account email to link and verify your account.`
                        : `Enter your ${brokerName} account number and email to link your account for admin verification.`)
                    : (isFifo
                        ? `Link your ${brokerName} trading account to verify automatically and claim your welcome credits.`
                        : `Link your ${brokerName} trading account to submit for verification and claim your welcome credits.`);

                return (
                    <form onSubmit={handleManualSubmit} className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>{heading}</h4>
                        <p className={styles.stageDescription}>{description}</p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>Previous link request rejected</span>
                                <span>{latestRejectedForStage.rejected_reason || 'Please check your account details and submit again.'}</span>
                            </div>
                        )}

                        <div className={styles.formGrid}>
                            {!isFifo && (
                                <div className={styles.singleField}>
                                    <label className={styles.fieldLabel} htmlFor={`broker-acc-${brokerName}`}>
                                        Account Number
                                    </label>
                                    <input
                                        id={`broker-acc-${brokerName}`}
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]+"
                                        className={styles.fieldInput}
                                        placeholder="e.g. 778899"
                                        value={accountNumber}
                                        onKeyDown={(e) => {
                                            if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                                                e.preventDefault();
                                            }
                                        }}
                                        onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))}
                                        required
                                        disabled={submitting}
                                    />
                                </div>
                            )}
                            <div className={styles.singleField}>
                                <label className={styles.fieldLabel} htmlFor={`broker-email-${brokerName}`}>
                                    Broker Account Email
                                </label>
                                <input
                                    id={`broker-email-${brokerName}`}
                                    type="email"
                                    className={styles.fieldInput}
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled
                                />
                            </div>
                        </div>

                        <div className={styles.actionsRow}>
                            <button
                                type="submit"
                                className={styles.primaryBtn}
                                disabled={submitting || (!isFifo && !accountNumber.trim()) || !email.trim()}
                            >
                                {submitting && <span className={styles.spinner} />}
                                <span>{submitting ? 'Submitting...' : 'Link Account'}</span>
                            </button>
                            {renderDirectLotButton()}
                            {effectiveRegisterUrl && (
                                <a
                                    href={effectiveRegisterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.secondaryBtn}
                                >
                                    Register with {brokerName}
                                </a>
                            )}
                        </div>
                    </form>
                );
            }

            case 'account_pending':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.pending}`}>
                            <span className={styles.pulseDot} />
                            Verification in progress
                        </span>
                        <p className={styles.stageDescription}>
                            Your {brokerName} account link request is awaiting admin verification. We will notify you as soon as it is reviewed.
                        </p>
                        <div className={styles.formGrid}>
                            {!isFifo && (
                                <div className={styles.singleField}>
                                    <label className={styles.fieldLabel}>Account Number</label>
                                    <input
                                        type="text"
                                        className={styles.fieldInput}
                                        value={linkedAccount || accountNumber || 'Submitted'}
                                        disabled
                                    />
                                </div>
                            )}
                            <div className={styles.singleField}>
                                <label className={styles.fieldLabel}>Email</label>
                                <input
                                    type="email"
                                    className={styles.fieldInput}
                                    value={email || ''}
                                    disabled
                                />
                            </div>
                        </div>
                    </div>
                );

            case 'deposit': {
                const hint = thresholdText
                    ? `Deposit at least ${thresholdText} into your account first.`
                    : 'Make a qualifying deposit into your account first.';
                const rewardText = settings.depositCredits
                    ? `Claim ${settings.depositCredits} deposit credits once your deposit is settled.`
                    : 'Claim your deposit credit once your deposit is settled.';

                return (
                    <div className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>Claim deposit credit</h4>
                        <p className={styles.stageDescription}>
                            <strong>{hint}</strong> {rewardText}
                        </p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>Previous deposit request rejected</span>
                                <span>{latestRejectedForStage.rejected_reason || 'Please verify your deposit and try again.'}</span>
                            </div>
                        )}

                        <div className={styles.actionsRow}>
                            <button
                                type="button"
                                className={styles.primaryBtn}
                                onClick={handleManualSubmit}
                                disabled={submitting}
                            >
                                {submitting && <span className={styles.spinner} />}
                                <span>{submitting ? 'Submitting...' : 'Claim deposit credit'}</span>
                            </button>
                            {renderDirectLotButton()}
                        </div>
                    </div>
                );
            }

            case 'deposit_pending':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.pending}`}>
                            <span className={styles.pulseDot} />
                            Deposit verification in progress
                        </span>
                        <p className={styles.stageDescription}>
                            Your {brokerName} deposit credit request is under review by an administrator.
                        </p>
                    </div>
                );

            case 'waiting':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.waiting}`}>
                            Credits active
                        </span>
                        <p className={styles.stageDescription}>
                            Use your remaining <strong>{availableCredits ?? 0}</strong> credits to unlock lot credits.
                        </p>
                        <div className={styles.actionsRow}>
                            <button type="button" className={styles.primaryBtn} disabled>
                                Claim lot credits
                            </button>
                        </div>
                    </div>
                );

            case 'lot':
                return (
                    <div className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>Claim lot credits</h4>
                        <p className={styles.stageDescription}>
                            {formatLotCreditCopy(settings, brokerName, isFifo)}
                        </p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>Previous lot request rejected</span>
                                <span>{latestRejectedForStage.rejected_reason || 'Please verify your closed lot volume and try again.'}</span>
                            </div>
                        )}

                        {isFifo && (
                            <div className={styles.singleField} style={{ marginBottom: '12px' }}>
                                <label className={styles.fieldLabel} htmlFor={`broker-lot-email-${brokerName}`}>
                                    {brokerName} Account Email
                                </label>
                                <input
                                    id={`broker-lot-email-${brokerName}`}
                                    type="email"
                                    className={styles.fieldInput}
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled
                                />
                            </div>
                        )}

                        <div className={styles.actionsRow}>
                            <button
                                type="button"
                                className={styles.primaryBtn}
                                onClick={handleManualSubmit}
                                disabled={submitting || (isFifo && (!email.trim() || !email.includes('@')))}
                            >
                                {submitting && <span className={styles.spinner} />}
                                <span>{submitting ? (isFifo ? 'Checking lots...' : 'Submitting...') : 'Claim lot credits'}</span>
                            </button>
                        </div>
                    </div>
                );

            case 'lot_pending':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.pending}`}>
                            <span className={styles.pulseDot} />
                            Lot verification in progress
                        </span>
                        <p className={styles.stageDescription}>
                            Your {brokerName} lot credit request is currently being verified by an administrator.
                        </p>
                        <div className={styles.actionsRow}>
                            <button type="button" className={styles.primaryBtn} disabled>
                                Claim lot credits
                            </button>
                        </div>
                    </div>
                );

            case 'lot_broker_inactive':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.inactive}`}>
                            Lot credits unavailable
                        </span>
                        <p className={styles.stageDescription}>
                            Lot credits are only available on the active broker.
                        </p>
                    </div>
                );

            default:
                return null;
        }
    };

    const renderApiBrokerPanel = () => {
        const isNotLinked = !status?.account_linked && !welcomeReceived;
        const heading = isNotLinked
            ? `Connect your ${brokerName} account`
            : !depositReceived
            ? 'Sync deposit credits'
            : stage === 'lot_broker_inactive'
            ? 'Lot credits unavailable'
            : 'Sync trading lot credits';

        const helperText = isNotLinked
            ? `Sync your ${brokerName} email automatically via API to claim your welcome credits.`
            : !depositReceived
            ? (thresholdText
                ? `Deposit at least ${thresholdText} into your ${brokerName} account, then sync to receive your deposit credits.`
                : `Once your qualifying deposit settles in ${brokerName}, sync below to claim deposit credits.`)
            : stage === 'lot_broker_inactive'
            ? 'Lot credits are only available on the active broker.'
            : (availableCredits !== undefined && availableCredits !== null && Number(availableCredits) > 0)
            ? `Use your remaining ${availableCredits} credits to unlock lot credits.`
            : `Sync your ${brokerName} trading account to claim credits for closed lots.`;

        const disableSync = submitting || !email.trim() || stage === 'lot_broker_inactive';

        return (
            <form onSubmit={handleApiSubmit} className={styles.stagePanel}>
                <h4 className={styles.stageHeadline}>{heading}</h4>
                <p className={styles.stageDescription}>{helperText}</p>

                <div className={styles.singleField}>
                    <label className={styles.fieldLabel} htmlFor={`api-broker-email-${brokerName}`}>
                        {brokerName} Account Email
                    </label>
                    <input
                        id={`api-broker-email-${brokerName}`}
                        type="email"
                        className={styles.fieldInput}
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        disabled
                    />
                </div>

                {apiSyncResult && (
                    <div className={styles.apiMetricsRow}>
                        {apiSyncResult.balance !== undefined && apiSyncResult.balance !== null && (
                            <div className={styles.apiMetricBox}>
                                <span>Balance</span>
                                <strong>${Number(apiSyncResult.balance).toLocaleString()}</strong>
                            </div>
                        )}
                        {apiSyncResult.deposit !== undefined && apiSyncResult.deposit !== null && (
                            <div className={styles.apiMetricBox}>
                                <span>Deposit</span>
                                <strong>${Number(apiSyncResult.deposit).toLocaleString()}</strong>
                            </div>
                        )}
                        {apiSyncResult.new_lots !== undefined && apiSyncResult.new_lots !== null && (
                            <div className={styles.apiMetricBox}>
                                <span>New Lots</span>
                                <strong>{apiSyncResult.new_lots}</strong>
                            </div>
                        )}
                    </div>
                )}

                <div className={styles.actionsRow}>
                    {stage !== 'lot_broker_inactive' && (
                        <button type="submit" className={styles.primaryBtn} disabled={disableSync}>
                            {submitting && <span className={styles.spinner} />}
                            <span>{submitting ? 'Syncing...' : isNotLinked ? 'Link & Sync Account' : 'Sync Credits'}</span>
                        </button>
                    )}
                    {effectiveRegisterUrl && (
                        <a
                            href={effectiveRegisterUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.secondaryBtn}
                        >
                            Register Account
                        </a>
                    )}
                </div>
            </form>
        );
    };

    return (
        <div className={`${styles.creditsCard} ${variant === 'modal' ? styles.modalVariant : ''}`}>
            <div className={styles.cardHeader}>
                <div className={styles.headerTitleGroup}>
                    <div className={styles.headerIcon}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                        </svg>
                    </div>
                    <div>
                        <h3 className={styles.cardTitle}>{brokerName} Credits</h3>
                        <p className={styles.cardSub}>
                            {isApiBroker
                                ? 'Automatic API credit sync for welcome, deposit, and traded lots.'
                                : isFifo
                                ? 'Automatic FIFO API verification for welcome, deposit, and closed live lots.'
                                : 'Link your account and submit requests verified by our admin team.'}
                        </p>
                    </div>
                </div>

                <div className={styles.actionsRow}>
                    <span className={`${styles.kindBadge} ${!isApiBroker && !isFifo ? styles.manualBadge : ''}`}>
                        {isApiBroker ? 'Auto Sync' : isFifo ? 'FIFO Auto Sync' : 'Manual Verification'}
                    </span>
                    <button
                        type="button"
                        className={styles.historyToggleBtn}
                        onClick={refreshStatus}
                        disabled={loading || submitting}
                        title="Refresh status"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {loading ? (
                <div className={styles.loadingWrap}>
                    <Loader size="md" />
                    <span>Loading {brokerName} credit status...</span>
                </div>
            ) : (
                <>
                    {status && (
                        <div className={styles.summaryStrip}>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>Linked Account</span>
                                <span className={`${styles.summaryValue} ${(linkedAccount || status?.account_linked) ? styles.positive : styles.muted}`}>
                                    {linkedAccount || (status?.account_linked ? 'Linked' : 'Not linked')}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>Available Credits</span>
                                <span className={`${styles.summaryValue} ${styles.positive}`}>
                                    {availableCredits !== undefined && availableCredits !== null ? availableCredits : '—'}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>Welcome Credit</span>
                                <span className={`${styles.summaryValue} ${welcomeReceived ? styles.positive : styles.muted}`}>
                                    {welcomeReceived ? 'Received' : 'Eligible'}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>Deposit Credit</span>
                                <span className={`${styles.summaryValue} ${depositReceived ? styles.positive : styles.muted}`}>
                                    {depositReceived ? 'Received' : 'Eligible'}
                                </span>
                            </div>
                        </div>
                    )}

                    {isApiBroker ? renderApiBrokerPanel() : renderManualStage()}

                    {isFifo && <FifoLotSummary result={fifoResult} />}

                    {lastNotice && (
                        <div className={`${styles.alertBox} ${styles.noticeBox}`} role="status">
                            <span>{lastNotice}</span>
                        </div>
                    )}

                    {error && (
                        <div className={`${styles.alertBox} ${styles.errorBox}`} role="alert">
                            <span>{error}</span>
                        </div>
                    )}

                    {!isFifo && showHistory && (!isApiBroker || allRequests.length > 0) && (
                        <BrokerRequestsHistory
                            brokerName={brokerName}
                            brokerRequests={brokerRequests}
                            allRequests={allRequests}
                            loading={requestsLoading}
                        />
                    )}
                </>
            )}
        </div>
    );
}
