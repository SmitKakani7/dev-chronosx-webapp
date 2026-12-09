'use client';

import React from 'react';
import Input from '@/components/input';
import BrokerRequestsHistory from '@/components/brokerCredits/BrokerRequestsHistory';
import { formatLotCreditCopy } from '@/services/brokerCreditsService';
import { renderWithBoldPlaceholders } from './modalHelpers';
import styles from './neweraCreditsModal.module.scss';
import { useServerText } from '@/lib/i18n';

/**
 * Renders Phase 1 (Link/Welcome), Phase 2 (Deposit), Phase 3 (Lots),
 * and the compact request history drawer inside NeweraCreditsModal.
 */
function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export default function ModalPhaseContent({
    t,
    brokerName,
    isApi,
    isFifo,
    stage,
    isPhase1,
    isPhase2,
    isPhase3,
    isAlreadyConnected,
    welcomeReceived,
    linkedAccount,
    availableCredits,
    email,
    setEmail,
    accountNumber,
    setAccountNumber,
    submitting,
    error,
    lastNotice,
    latestRejectedForStage,
    registerUrl,
    handleRegisterRedirect,
    handlePhase1Submit,
    handlePhase2Or3Action,
    resolvedWelcomeMsg,
    resolvedRegisterMsg,
    resolvedLinkMsg,
    placeholderReplacements,
    thresholdText,
    depositCreditsVal,
    settings,
    allRequests,
    brokerRequests,
    requestsLoading,
    showHistory,
    setShowHistory,
}) {
    const renderConnectedBanner = () => (
        <div className={styles.alreadyConnectedBanner}>
            <div className={styles.connectedIcon}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                </svg>
            </div>
            <div className={styles.connectedText}>
                <span className={styles.connectedTitle}>
                    {t('neweraModal.alreadyConnectedTitle', 'Account Already Connected')}
                </span>
                <span className={styles.connectedSubtitle}>
                    {linkedAccount
                        ? t('neweraModal.alreadyConnectedWithAcc', 'Your {broker} account (#{account}) is active and connected.')
                            .replace('{broker}', brokerName)
                            .replace('{account}', linkedAccount)
                        : t('neweraModal.alreadyConnectedDesc', 'Your {broker} account is active and connected to your profile.')
                            .replace('{broker}', brokerName)}
                </span>
            </div>
        </div>
    );

    return (
        <>
            {/* PHASE 1: Link Account / Welcome Bonus */}
            {isPhase1 && (
                <>
                    <h2 id="modal-title" className={styles.title}>
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                            <path d="M20 12v10H4V12" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M22 7H2v5h20V7z" fill="rgba(16, 185, 129, 0.2)" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M12 22V7" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>{welcomeReceived ? t('neweraModal.modalPhaseContent.linkBrokerAccount', 'Link {{broker}} Account', { broker: brokerName }) : t('neweraModal.welcomeBonus', 'Welcome Bonus')}</span>
                    </h2>

                    <div className={styles.welcomeText}>
                        <p>{renderWithBoldPlaceholders(resolvedWelcomeMsg, placeholderReplacements)}</p>
                    </div>

                    {latestRejectedForStage && (
                        <div className={styles.rejectedBanner} role="alert">
                            <strong>{t('neweraModal.modalPhaseContent.prevRejected', 'Previous request rejected:')}</strong>{' '}
                            {latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('neweraModal.modalPhaseContent.checkDetails', 'Please check your details and submit again.')}
                        </div>
                    )}

                    <div className={styles.optionsContainer}>
                        {/* Step 1: Register */}
                        <div className={styles.optionCard}>
                            <div className={styles.optionHeader}>
                                <span className={styles.badgeStep}>1</span>
                                <h3>{t('neweraModal.createNewAccount', 'Create New Account')}</h3>
                            </div>
                            <p className={styles.optionDesc}>
                                {renderWithBoldPlaceholders(resolvedRegisterMsg, placeholderReplacements)}
                            </p>
                            <button
                                type="button"
                                className={styles.registerBtn}
                                onClick={handleRegisterRedirect}
                                disabled={!registerUrl}
                            >
                                <span>{t('neweraModal.registerAccountBtn', 'Register Account')}</span>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                    <polyline points="15 3 21 3 21 9" />
                                    <line x1="10" y1="14" x2="21" y2="3" />
                                </svg>
                            </button>
                        </div>

                        {/* Step 2: Link Account */}
                        <div className={styles.optionCard}>
                            <div className={styles.optionHeader}>
                                <span className={styles.badgeStep}>2</span>
                                <h3>{t('neweraModal.linkExistingAccount', 'Link Existing Account')}</h3>
                            </div>
                            <p className={styles.optionDesc}>
                                {renderWithBoldPlaceholders(resolvedLinkMsg, placeholderReplacements)}
                            </p>

                            {!isApi && !isFifo && stage === 'account_pending' ? (
                                <div className={styles.linkForm}>
                                    <span className={styles.pendingBadge}>
                                        <span className={`${styles.pulseDot} ${styles.amberDot}`} />
                                        {t('neweraModal.modalPhaseContent.verificationInProgress', 'Verification in progress')}
                                    </span>
                                    <div className={styles.inputWrapper}>
                                        <Input
                                            type="text"
                                            name="account_number"
                                            value={linkedAccount || accountNumber || t('neweraModal.modalPhaseContent.submitted', 'Submitted')}
                                            onChange={() => { }}
                                            disabled
                                        />
                                    </div>
                                </div>
                            ) : (
                                <form onSubmit={handlePhase1Submit} className={styles.linkForm}>
                                    {!isApi && !isFifo && (
                                        <div className={styles.inputWrapper}>
                                            <Input
                                                type="text"
                                                inputMode="numeric"
                                                pattern="[0-9]+"
                                                placeholder={t('neweraModal.modalPhaseContent.accountNumberPlaceholder', 'Account Number (e.g. 778899)')}
                                                name="account_number"
                                                value={accountNumber}
                                                onKeyDown={(e) => {
                                                    if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                                                        e.preventDefault();
                                                    }
                                                }}
                                                onChange={(e) => {
                                                    const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                                                    setAccountNumber(digitsOnly);
                                                }}
                                                required
                                                disabled={submitting}
                                            />
                                        </div>
                                    )}
                                    <div className={styles.inputWrapper}>
                                        <Input
                                            type="email"
                                            placeholder={t('neweraModal.enterEmailPlaceholder', 'Enter Email Address')}
                                            name="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            disabled
                                        />
                                    </div>
                                    {error && <p className={styles.error} role="alert"><ServerText text={error} /></p>}
                                    <button
                                        type="submit"
                                        className={styles.submitBtn}
                                        disabled={
                                            submitting ||
                                            !email.trim() ||
                                            !email.includes('@') ||
                                            (!isApi && !isFifo && !accountNumber.trim())
                                        }
                                    >
                                        {submitting ? (
                                            <>
                                                <span className={styles.spinner} />
                                                <span>{t('neweraModal.linkingBtn', 'Linking...')}</span>
                                            </>
                                        ) : (
                                            <span>{t('neweraModal.linkAccountBtn', 'Link Account')}</span>
                                        )}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </>
            )}

            {/* PHASE 2: Deposit Bonus */}
            {isPhase2 && (
                <div className={styles.phaseContainer}>
                    {!isApi && !isFifo && isAlreadyConnected && renderConnectedBanner()}
                    <h2 id="modal-title" className={styles.title}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                            <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>{t('neweraModal.depositBonusTitle', 'Deposit & Earn More Credits')}</span>
                    </h2>

                    <div className={styles.autoStatusCard}>
                        {((!isFifo && linkedAccount) || email) && (
                            <div className={styles.accountInfoBadge}>
                                {!isFifo && linkedAccount && <span>{t('neweraModal.modalPhaseContent.accountNumberLabel', 'Account: #{{account}}', { account: linkedAccount })}</span>}
                                {!isFifo && linkedAccount && email && <span>•</span>}
                                {email && (
                                    <>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                            <polyline points="22,6 12,13 2,6" />
                                        </svg>
                                        <span>{t('neweraModal.linkedEmail', 'Linked Email:')} {email}</span>
                                    </>
                                )}
                            </div>
                        )}

                        <p className={styles.statusMessage}>
                            {thresholdText && depositCreditsVal ? (
                                (isApi || isFifo) ? (
                                    <>{t('neweraModal.modalPhaseContent.depositForCredits', 'Deposit {{amount}} into your {{broker}} trading account to receive {{credits}} additional credits.', { amount: thresholdText, broker: brokerName, credits: depositCreditsVal })}</>
                                ) : (
                                    <>{t('neweraModal.modalPhaseContent.depositAtLeastForCredits', 'Deposit at least {{amount}} into your {{broker}} account to receive {{credits}} deposit credits.', { amount: thresholdText, broker: brokerName, credits: depositCreditsVal })}</>
                                )
                            ) : thresholdText ? (
                                <>{t('neweraModal.modalPhaseContent.depositAtLeastFirst', 'Deposit at least {{amount}} into your {{broker}} account first, then claim your deposit credit.', { amount: thresholdText, broker: brokerName })}</>
                            ) : (
                                <>{t('neweraModal.modalPhaseContent.makeDepositFirst', 'Make a qualifying deposit into your {{broker}} account first, then claim your deposit credit.', { broker: brokerName })}</>
                            )}
                        </p>

                        {latestRejectedForStage && (
                            <div className={styles.rejectedBanner} role="alert">
                                <strong>{t('neweraModal.modalPhaseContent.prevDepositRejected', 'Previous deposit request rejected:')}</strong>{' '}
                                {latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('neweraModal.modalPhaseContent.verifyDeposit', 'Please verify your deposit and try again.')}
                            </div>
                        )}

                        {error && <p className={styles.error} role="alert"><ServerText text={error} /></p>}

                        <div className={styles.statusIndicator}>
                            {!isApi && !isFifo && stage === 'deposit_pending' ? (
                                <>
                                    <div className={`${styles.pulseDot} ${styles.amberDot}`} />
                                    <span>{t('neweraModal.modalPhaseContent.depositVerificationInProgress', 'Deposit verification in progress')}</span>
                                </>
                            ) : submitting ? (
                                <>
                                    <div className={styles.pulseDot} />
                                    <span>
                                        {isApi
                                            ? t('neweraModal.modalPhaseContent.syncingCredits', 'Syncing credits from {{broker}}...', { broker: brokerName })
                                            : isFifo
                                            ? t('neweraModal.modalPhaseContent.verifyingDeposit', 'Verifying deposit from {{broker}}...', { broker: brokerName })
                                            : t('neweraModal.modalPhaseContent.submittingDeposit', 'Submitting deposit request...')}
                                    </span>
                                </>
                            ) : (
                                <>
                                    {(isApi || isFifo) && (
                                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                            <polyline points="22 4 12 14.01 9 11.01" />
                                        </svg>
                                    )}
                                    <span>{lastNotice ? <ServerText text={lastNotice} /> : ((isApi || isFifo) ? t('neweraModal.checkedJustNow', 'Checked just now.') : t('neweraModal.modalPhaseContent.readyVerifyDeposit', 'Ready to verify your deposit.'))}</span>
                                    <button
                                        type="button"
                                        className={styles.recheckBtn}
                                        onClick={handlePhase2Or3Action}
                                        disabled={submitting}
                                    >
                                        {isApi ? t('neweraModal.modalPhaseContent.syncCredits', 'Sync Credits') : isFifo ? t('neweraModal.checkAgainBtn', 'Check Again') : t('neweraModal.modalPhaseContent.claimDepositCredit', 'Claim deposit credit')}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* PHASE 3: Lot Volume Credits */}
            {isPhase3 && (
                <div className={styles.phaseContainer}>
                    {!isApi && !isFifo && isAlreadyConnected && renderConnectedBanner()}
                    <h2 id="modal-title" className={styles.title}>
                        <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span>{t('neweraModal.earnByTradingTitle', 'Earn Credits by Trading')}</span>
                    </h2>

                    <div className={styles.autoStatusCard}>
                        {((!isFifo && linkedAccount) || email) && (
                            <div className={styles.accountInfoBadge}>
                                {!isFifo && linkedAccount && <span>{t('neweraModal.modalPhaseContent.accountNumberLabel', 'Account: #{{account}}', { account: linkedAccount })}</span>}
                                {!isFifo && linkedAccount && email && <span>•</span>}
                                {email && (
                                    <>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                                            <polyline points="22,6 12,13 2,6" />
                                        </svg>
                                        <span>{t('neweraModal.linkedEmail', 'Linked Email:')} {email}</span>
                                    </>
                                )}
                            </div>
                        )}

                        <p className={styles.statusMessage}>
                            {stage === 'lot_broker_inactive' ? (
                                <>{t('neweraModal.modalPhaseContent.lotOnlyActive', 'Lot credits are only available on the active broker.')}</>
                            ) : stage === 'waiting' ? (
                                <>{t('neweraModal.modalPhaseContent.useRemaining', 'Use your remaining {{credits}} credits to unlock lot credits.', { credits: availableCredits ?? 0 })}</>
                            ) : (
                                <ServerText text={formatLotCreditCopy(settings, brokerName, isFifo)} />
                            )}
                        </p>

                        {isFifo && stage === 'lot' && (
                            <div className={styles.inputWrapper}>
                                <Input
                                    type="email"
                                    placeholder={t('neweraModal.enterFifoEmailPlaceholder', 'Enter FIFO Account Email')}
                                    name="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    disabled
                                />
                            </div>
                        )}

                        {latestRejectedForStage && (
                            <div className={styles.rejectedBanner} role="alert">
                                <strong>{t('neweraModal.modalPhaseContent.prevLotRejected', 'Previous lot request rejected:')}</strong>{' '}
                                {latestRejectedForStage.rejected_reason ? <ServerText text={latestRejectedForStage.rejected_reason} /> : t('neweraModal.modalPhaseContent.checkLots', 'Please check your closed lots and submit again.')}
                            </div>
                        )}

                        {error && <p className={styles.error} role="alert"><ServerText text={error} /></p>}

                        {stage !== 'lot_broker_inactive' && (
                            <div className={styles.statusIndicator}>
                                {!isApi && !isFifo && stage === 'lot_pending' ? (
                                    <>
                                        <div className={`${styles.pulseDot} ${styles.amberDot}`} />
                                        <span>{t('neweraModal.modalPhaseContent.lotVerificationInProgress', 'Lot verification in progress')}</span>
                                        <button type="button" className={styles.recheckBtn} disabled>
                                            {t('neweraModal.modalPhaseContent.claimLotCredits', 'Claim lot credits')}
                                        </button>
                                    </>
                                ) : stage === 'waiting' ? (
                                    <>
                                        <span>{t('neweraModal.modalPhaseContent.remainingCredits', 'Remaining credits: {{credits}}', { credits: availableCredits ?? 0 })}</span>
                                        <button type="button" className={styles.recheckBtn} disabled>
                                            {t('neweraModal.modalPhaseContent.claimLotCredits', 'Claim lot credits')}
                                        </button>
                                    </>
                                ) : submitting ? (
                                    <>
                                        <div className={styles.pulseDot} />
                                        <span>{isApi ? t('neweraModal.modalPhaseContent.syncingVolume', 'Syncing trading volume...') : isFifo ? t('neweraModal.modalPhaseContent.verifyingLots', 'Verifying closed lots...') : t('neweraModal.modalPhaseContent.submittingLot', 'Submitting lot request...')}</span>
                                    </>
                                ) : (
                                    <>
                                        {(isApi || isFifo) && (
                                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                                                <polyline points="22 4 12 14.01 9 11.01" />
                                            </svg>
                                        )}
                                        <span>{lastNotice ? <ServerText text={lastNotice} /> : ((isApi || isFifo) ? t('neweraModal.checkedJustNow', 'Checked just now.') : t('neweraModal.modalPhaseContent.readyClaimLot', 'Ready to claim closed lot credits.'))}</span>
                                        <button
                                            type="button"
                                            className={styles.recheckBtn}
                                            onClick={handlePhase2Or3Action}
                                            disabled={submitting || (isFifo && (!email.trim() || !email.includes('@')))}
                                        >
                                            {isApi ? t('neweraModal.modalPhaseContent.syncCredits', 'Sync Credits') : isFifo ? t('neweraModal.checkAgainBtn', 'Check Again') : t('neweraModal.modalPhaseContent.claimLotCredits', 'Claim lot credits')}
                                        </button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Optional Compact Request History Drawer (hidden for FIFO Markets auto-sync) */}
            {!isFifo && allRequests.length > 0 && (
                <div className={styles.historyFooter}>
                    <button
                        type="button"
                        className={styles.historyToggleLink}
                        onClick={() => setShowHistory((prev) => !prev)}
                    >
                        {showHistory
                            ? t('neweraModal.modalPhaseContent.hideHistory', 'Hide request history')
                            : t('neweraModal.modalPhaseContent.viewRequests', 'View my credit requests ({{count}})', { count: allRequests.length })}
                    </button>
                    {showHistory && (
                        <BrokerRequestsHistory
                            brokerName={brokerName}
                            brokerRequests={brokerRequests}
                            allRequests={allRequests}
                            loading={requestsLoading}
                        />
                    )}
                </div>
            )}
        </>
    );
}
