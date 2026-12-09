'use client';

import React from 'react';
import Loader from '@/components/loader';
import { useBrokerCredits } from '@/hooks/useBrokerCredits';
import { formatLotCreditCopy } from '@/services/brokerCreditsService';
import BrokerRequestsHistory from './BrokerRequestsHistory';
import FifoLotSummary from './FifoLotSummary';
import styles from './brokerCredits.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { useServerText, formatNumber } from '@/lib/i18n';

function formatThreshold(val) {
    if (!val) return null;
    const str = String(val).trim();
    return str.startsWith('$') ? str : `$${str}`;
}

function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export default function BrokerCreditsCard({
    broker,
    variant = 'page', // 'page' | 'modal'
    showHistory = true,
    registerUrl = '',
    onCreditsEarned = null,
}) {
    const { t } = useLanguage();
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
            {t('brokerCredits.brokerCreditsCard.claimLotNow', 'Claim lot credits now')}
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
                    ? t('brokerCredits.brokerCreditsCard.linkYourAccount', 'Link your {{broker}} account', { broker: brokerName })
                    : t('brokerCredits.brokerCreditsCard.getWelcomeCredits', 'Get welcome credits');

                const description = welcomeReceived
                    ? (isFifo
                        ? t('brokerCredits.brokerCreditsCard.enterEmailToLink', 'Enter your {{broker}} account email to link and verify your account.', { broker: brokerName })
                        : t('brokerCredits.brokerCreditsCard.enterNumberAndEmail', 'Enter your {{broker}} account number and email to link your account for admin verification.', { broker: brokerName }))
                    : (isFifo
                        ? t('brokerCredits.brokerCreditsCard.linkToVerifyAuto', 'Link your {{broker}} trading account to verify automatically and claim your welcome credits.', { broker: brokerName })
                        : t('brokerCredits.brokerCreditsCard.linkToSubmit', 'Link your {{broker}} trading account to submit for verification and claim your welcome credits.', { broker: brokerName }));

                return (
                    <form onSubmit={handleManualSubmit} className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>{heading}</h4>
                        <p className={styles.stageDescription}>{description}</p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>{t('brokerCredits.brokerCreditsCard.prevLinkRejected', 'Previous link request rejected')}</span>
                                <span>{latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('brokerCredits.brokerCreditsCard.checkDetails', 'Please check your account details and submit again.')}</span>
                            </div>
                        )}

                        <div className={styles.formGrid}>
                            {!isFifo && (
                                <div className={styles.singleField}>
                                    <label className={styles.fieldLabel} htmlFor={`broker-acc-${brokerName}`}>
                                        {t('brokerCredits.brokerCreditsCard.accountNumber', 'Account Number')}
                                    </label>
                                    <input
                                        id={`broker-acc-${brokerName}`}
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]+"
                                        className={styles.fieldInput}
                                        placeholder={t('brokerCredits.brokerCreditsCard.accountNumberPlaceholder', 'e.g. 778899')}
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
                                    {t('brokerCredits.brokerCreditsCard.brokerAccountEmail', 'Broker Account Email')}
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
                                <span>{submitting ? t('brokerCredits.brokerCreditsCard.submitting', 'Submitting...') : t('brokerCredits.brokerCreditsCard.linkAccount', 'Link Account')}</span>
                            </button>
                            {renderDirectLotButton()}
                            {effectiveRegisterUrl && (
                                <a
                                    href={effectiveRegisterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.secondaryBtn}
                                >
                                    {t('brokerCredits.brokerCreditsCard.registerWith', 'Register with {{broker}}', { broker: brokerName })}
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
                            {t('brokerCredits.brokerCreditsCard.verificationInProgress', 'Verification in progress')}
                        </span>
                        <p className={styles.stageDescription}>
                            {t('brokerCredits.brokerCreditsCard.linkAwaiting', 'Your {{broker}} account link request is awaiting admin verification. We will notify you as soon as it is reviewed.', { broker: brokerName })}
                        </p>
                        <div className={styles.formGrid}>
                            {!isFifo && (
                                <div className={styles.singleField}>
                                    <label className={styles.fieldLabel}>{t('brokerCredits.brokerCreditsCard.accountNumber', 'Account Number')}</label>
                                    <input
                                        type="text"
                                        className={styles.fieldInput}
                                        value={linkedAccount || accountNumber || t('brokerCredits.brokerCreditsCard.submitted', 'Submitted')}
                                        disabled
                                    />
                                </div>
                            )}
                            <div className={styles.singleField}>
                                <label className={styles.fieldLabel}>{t('brokerCredits.brokerCreditsCard.email', 'Email')}</label>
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
                    ? t('brokerCredits.brokerCreditsCard.depositAtLeast', 'Deposit at least {{amount}} into your account first.', { amount: thresholdText })
                    : t('brokerCredits.brokerCreditsCard.makeDeposit', 'Make a qualifying deposit into your account first.');
                const rewardText = settings.depositCredits
                    ? t('brokerCredits.brokerCreditsCard.claimDepositCredits', 'Claim {{credits}} deposit credits once your deposit is settled.', { credits: settings.depositCredits })
                    : t('brokerCredits.brokerCreditsCard.claimDepositCredit', 'Claim your deposit credit once your deposit is settled.');

                return (
                    <div className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>{t('brokerCredits.brokerCreditsCard.claimDepositCreditTitle', 'Claim deposit credit')}</h4>
                        <p className={styles.stageDescription}>
                            <strong>{hint}</strong> {rewardText}
                        </p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>{t('brokerCredits.brokerCreditsCard.prevDepositRejected', 'Previous deposit request rejected')}</span>
                                <span>{latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('brokerCredits.brokerCreditsCard.verifyDeposit', 'Please verify your deposit and try again.')}</span>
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
                                <span>{submitting ? t('brokerCredits.brokerCreditsCard.submitting', 'Submitting...') : t('brokerCredits.brokerCreditsCard.claimDepositCreditTitle', 'Claim deposit credit')}</span>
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
                            {t('brokerCredits.brokerCreditsCard.depositVerificationInProgress', 'Deposit verification in progress')}
                        </span>
                        <p className={styles.stageDescription}>
                            {t('brokerCredits.brokerCreditsCard.depositUnderReview', 'Your {{broker}} deposit credit request is under review by an administrator.', { broker: brokerName })}
                        </p>
                    </div>
                );

            case 'waiting':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.waiting}`}>
                            {t('brokerCredits.brokerCreditsCard.creditsActive', 'Credits active')}
                        </span>
                        <p className={styles.stageDescription}>
                            {t('brokerCredits.brokerCreditsCard.useRemaining', 'Use your remaining {{credits}} credits to unlock lot credits.', { credits: availableCredits ?? 0 })}
                        </p>
                        <div className={styles.actionsRow}>
                            <button type="button" className={styles.primaryBtn} disabled>
                                {t('brokerCredits.brokerCreditsCard.claimLotCredits', 'Claim lot credits')}
                            </button>
                        </div>
                    </div>
                );

            case 'lot':
                return (
                    <div className={styles.stagePanel}>
                        <h4 className={styles.stageHeadline}>{t('brokerCredits.brokerCreditsCard.claimLotCredits', 'Claim lot credits')}</h4>
                        <p className={styles.stageDescription}>
                            <ServerText text={formatLotCreditCopy(settings, brokerName, isFifo)} />
                        </p>

                        {latestRejectedForStage && (
                            <div className={`${styles.alertBox} ${styles.rejectedBox}`} role="alert">
                                <span className={styles.alertTitle}>{t('brokerCredits.brokerCreditsCard.prevLotRejected', 'Previous lot request rejected')}</span>
                                <span>{latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('brokerCredits.brokerCreditsCard.verifyLot', 'Please verify your closed lot volume and try again.')}</span>
                            </div>
                        )}

                        {isFifo && (
                            <div className={styles.singleField} style={{ marginBottom: '12px' }}>
                                <label className={styles.fieldLabel} htmlFor={`broker-lot-email-${brokerName}`}>
                                    {t('brokerCredits.brokerCreditsCard.brokerNameAccountEmail', '{{broker}} Account Email', { broker: brokerName })}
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
                                <span>{submitting ? (isFifo ? t('brokerCredits.brokerCreditsCard.checkingLots', 'Checking lots...') : t('brokerCredits.brokerCreditsCard.submitting', 'Submitting...')) : t('brokerCredits.brokerCreditsCard.claimLotCredits', 'Claim lot credits')}</span>
                            </button>
                        </div>
                    </div>
                );

            case 'lot_pending':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.pending}`}>
                            <span className={styles.pulseDot} />
                            {t('brokerCredits.brokerCreditsCard.lotVerificationInProgress', 'Lot verification in progress')}
                        </span>
                        <p className={styles.stageDescription}>
                            {t('brokerCredits.brokerCreditsCard.lotBeingVerified', 'Your {{broker}} lot credit request is currently being verified by an administrator.', { broker: brokerName })}
                        </p>
                        <div className={styles.actionsRow}>
                            <button type="button" className={styles.primaryBtn} disabled>
                                {t('brokerCredits.brokerCreditsCard.claimLotCredits', 'Claim lot credits')}
                            </button>
                        </div>
                    </div>
                );

            case 'lot_broker_inactive':
                return (
                    <div className={styles.stagePanel}>
                        <span className={`${styles.statusBadge} ${styles.inactive}`}>
                            {t('brokerCredits.brokerCreditsCard.lotUnavailable', 'Lot credits unavailable')}
                        </span>
                        <p className={styles.stageDescription}>
                            {t('brokerCredits.brokerCreditsCard.lotOnlyActive', 'Lot credits are only available on the active broker.')}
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
            ? t('brokerCredits.brokerCreditsCard.connectYourAccount', 'Connect your {{broker}} account', { broker: brokerName })
            : !depositReceived
            ? t('brokerCredits.brokerCreditsCard.syncDepositCredits', 'Sync deposit credits')
            : stage === 'lot_broker_inactive'
            ? t('brokerCredits.brokerCreditsCard.lotUnavailable', 'Lot credits unavailable')
            : t('brokerCredits.brokerCreditsCard.syncLotCredits', 'Sync trading lot credits');

        const helperText = isNotLinked
            ? t('brokerCredits.brokerCreditsCard.syncEmailAuto', 'Sync your {{broker}} email automatically via API to claim your welcome credits.', { broker: brokerName })
            : !depositReceived
            ? (thresholdText
                ? t('brokerCredits.brokerCreditsCard.depositThenSync', 'Deposit at least {{amount}} into your {{broker}} account, then sync to receive your deposit credits.', { amount: thresholdText, broker: brokerName })
                : t('brokerCredits.brokerCreditsCard.onceDepositSettles', 'Once your qualifying deposit settles in {{broker}}, sync below to claim deposit credits.', { broker: brokerName }))
            : stage === 'lot_broker_inactive'
            ? t('brokerCredits.brokerCreditsCard.lotOnlyActive', 'Lot credits are only available on the active broker.')
            : (availableCredits !== undefined && availableCredits !== null && Number(availableCredits) > 0)
            ? t('brokerCredits.brokerCreditsCard.useRemaining', 'Use your remaining {{credits}} credits to unlock lot credits.', { credits: availableCredits })
            : t('brokerCredits.brokerCreditsCard.syncTradingAccount', 'Sync your {{broker}} trading account to claim credits for closed lots.', { broker: brokerName });

        const disableSync = submitting || !email.trim() || stage === 'lot_broker_inactive';

        return (
            <form onSubmit={handleApiSubmit} className={styles.stagePanel}>
                <h4 className={styles.stageHeadline}>{heading}</h4>
                <p className={styles.stageDescription}>{helperText}</p>

                <div className={styles.singleField}>
                    <label className={styles.fieldLabel} htmlFor={`api-broker-email-${brokerName}`}>
                        {t('brokerCredits.brokerCreditsCard.brokerNameAccountEmail', '{{broker}} Account Email', { broker: brokerName })}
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
                                <span>{t('brokerCredits.brokerCreditsCard.balance', 'Balance')}</span>
                                <strong>${formatNumber(Number(apiSyncResult.balance))}</strong>
                            </div>
                        )}
                        {apiSyncResult.deposit !== undefined && apiSyncResult.deposit !== null && (
                            <div className={styles.apiMetricBox}>
                                <span>{t('brokerCredits.brokerCreditsCard.deposit', 'Deposit')}</span>
                                <strong>${formatNumber(Number(apiSyncResult.deposit))}</strong>
                            </div>
                        )}
                        {apiSyncResult.new_lots !== undefined && apiSyncResult.new_lots !== null && (
                            <div className={styles.apiMetricBox}>
                                <span>{t('brokerCredits.brokerCreditsCard.newLots', 'New Lots')}</span>
                                <strong>{apiSyncResult.new_lots}</strong>
                            </div>
                        )}
                    </div>
                )}

                <div className={styles.actionsRow}>
                    {stage !== 'lot_broker_inactive' && (
                        <button type="submit" className={styles.primaryBtn} disabled={disableSync}>
                            {submitting && <span className={styles.spinner} />}
                            <span>{submitting ? t('brokerCredits.brokerCreditsCard.syncing', 'Syncing...') : isNotLinked ? t('brokerCredits.brokerCreditsCard.linkAndSync', 'Link & Sync Account') : t('brokerCredits.brokerCreditsCard.syncCredits', 'Sync Credits')}</span>
                        </button>
                    )}
                    {effectiveRegisterUrl && (
                        <a
                            href={effectiveRegisterUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.secondaryBtn}
                        >
                            {t('brokerCredits.brokerCreditsCard.registerAccount', 'Register Account')}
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
                        <h3 className={styles.cardTitle}>{t('brokerCredits.brokerCreditsCard.brokerCredits', '{{broker}} Credits', { broker: brokerName })}</h3>
                        <p className={styles.cardSub}>
                            {isApiBroker
                                ? t('brokerCredits.brokerCreditsCard.apiSyncDesc', 'Automatic API credit sync for welcome, deposit, and traded lots.')
                                : isFifo
                                ? t('brokerCredits.brokerCreditsCard.fifoSyncDesc', 'Automatic FIFO API verification for welcome, deposit, and closed live lots.')
                                : t('brokerCredits.brokerCreditsCard.manualDesc', 'Link your account and submit requests verified by our admin team.')}
                        </p>
                    </div>
                </div>

                <div className={styles.actionsRow}>
                    <span className={`${styles.kindBadge} ${!isApiBroker && !isFifo ? styles.manualBadge : ''}`}>
                        {isApiBroker ? t('brokerCredits.brokerCreditsCard.autoSync', 'Auto Sync') : isFifo ? t('brokerCredits.brokerCreditsCard.fifoAutoSync', 'FIFO Auto Sync') : t('brokerCredits.brokerCreditsCard.manualVerification', 'Manual Verification')}
                    </span>
                    <button
                        type="button"
                        className={styles.historyToggleBtn}
                        onClick={refreshStatus}
                        disabled={loading || submitting}
                        title={t('brokerCredits.brokerCreditsCard.refreshStatus', 'Refresh status')}
                    >
                        {t('brokerCredits.brokerCreditsCard.refresh', 'Refresh')}
                    </button>
                </div>
            </div>

            {loading ? (
                <div className={styles.loadingWrap}>
                    <Loader size="md" />
                    <span>{t('brokerCredits.brokerCreditsCard.loadingStatus', 'Loading {{broker}} credit status...', { broker: brokerName })}</span>
                </div>
            ) : (
                <>
                    {status && (
                        <div className={styles.summaryStrip}>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>{t('brokerCredits.brokerCreditsCard.linkedAccount', 'Linked Account')}</span>
                                <span className={`${styles.summaryValue} ${(linkedAccount || status?.account_linked) ? styles.positive : styles.muted}`}>
                                    {linkedAccount || (status?.account_linked ? t('brokerCredits.brokerCreditsCard.linked', 'Linked') : t('brokerCredits.brokerCreditsCard.notLinked', 'Not linked'))}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>{t('brokerCredits.brokerCreditsCard.availableCredits', 'Available Credits')}</span>
                                <span className={`${styles.summaryValue} ${styles.positive}`}>
                                    {availableCredits !== undefined && availableCredits !== null ? availableCredits : '—'}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>{t('brokerCredits.brokerCreditsCard.welcomeCredit', 'Welcome Credit')}</span>
                                <span className={`${styles.summaryValue} ${welcomeReceived ? styles.positive : styles.muted}`}>
                                    {welcomeReceived ? t('brokerCredits.brokerCreditsCard.received', 'Received') : t('brokerCredits.brokerCreditsCard.eligible', 'Eligible')}
                                </span>
                            </div>
                            <div className={styles.summaryItem}>
                                <span className={styles.summaryLabel}>{t('brokerCredits.brokerCreditsCard.depositCredit', 'Deposit Credit')}</span>
                                <span className={`${styles.summaryValue} ${depositReceived ? styles.positive : styles.muted}`}>
                                    {depositReceived ? t('brokerCredits.brokerCreditsCard.received', 'Received') : t('brokerCredits.brokerCreditsCard.eligible', 'Eligible')}
                                </span>
                            </div>
                        </div>
                    )}

                    {isApiBroker ? renderApiBrokerPanel() : renderManualStage()}

                    {isFifo && <FifoLotSummary result={fifoResult} />}

                    {lastNotice && (
                        <div className={`${styles.alertBox} ${styles.noticeBox}`} role="status">
                            <span><ServerText text={lastNotice} /></span>
                        </div>
                    )}

                    {error && (
                        <div className={`${styles.alertBox} ${styles.errorBox}`} role="alert">
                            <span><ServerText text={error} /></span>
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
