'use client';

import React, { useState } from 'react';
import styles from './brokerCredits.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { formatDateTime, useServerText } from '@/lib/i18n';

function formatReqDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return formatDateTime(d, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatRequestType(type, t) {
    const kind = String(type || '').toLowerCase();
    if (kind === 'welcome') return t('brokerCredits.brokerRequestsHistory.typeWelcome', 'Welcome');
    if (kind === 'link') return t('brokerCredits.brokerRequestsHistory.typeLink', 'Account Link');
    if (kind === 'deposit') return t('brokerCredits.brokerRequestsHistory.typeDeposit', 'Deposit');
    if (kind === 'lot') return t('brokerCredits.brokerRequestsHistory.typeLot', 'Lot Volume');
    return type || t('brokerCredits.brokerRequestsHistory.typeRequest', 'Request');
}

function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export default function BrokerRequestsHistory({
    brokerName,
    brokerRequests = [],
    allRequests = [],
    loading = false,
}) {
    const { t } = useLanguage();
    const [showAllBrokers, setShowAllBrokers] = useState(false);

    const hasOtherBrokerRequests = allRequests.length > brokerRequests.length;
    const rows = showAllBrokers ? allRequests : brokerRequests;

    return (
        <div className={styles.historySection}>
            <div className={styles.historyHeader}>
                <h4>
                    {showAllBrokers
                        ? t('brokerCredits.brokerRequestsHistory.allRequests', 'All Credit Requests ({{count}})', { count: rows.length })
                        : t('brokerCredits.brokerRequestsHistory.brokerRequests', '{{broker}} Credit Requests ({{count}})', { broker: brokerName || t('brokerCredits.brokerRequestsHistory.broker', 'Broker'), count: rows.length })}
                </h4>

                {hasOtherBrokerRequests && (
                    <button
                        type="button"
                        className={styles.historyToggleBtn}
                        onClick={() => setShowAllBrokers((prev) => !prev)}
                    >
                        {showAllBrokers ? t('brokerCredits.brokerRequestsHistory.showOnly', 'Show {{broker}} only', { broker: brokerName }) : t('brokerCredits.brokerRequestsHistory.showAll', 'Show all brokers ({{count}})', { count: allRequests.length })}
                    </button>
                )}
            </div>

            {loading && rows.length === 0 ? (
                <p className={styles.emptyHistory}>{t('brokerCredits.brokerRequestsHistory.loading', 'Loading request history...')}</p>
            ) : rows.length === 0 ? (
                <p className={styles.emptyHistory}>{t('brokerCredits.brokerRequestsHistory.empty', 'No credit requests submitted yet.')}</p>
            ) : (
                <div className={styles.historyList}>
                    {rows.map((req) => {
                        const statusKey = String(req?.status || 'pending').toLowerCase();
                        const statusClass =
                            statusKey === 'approved'
                                ? styles.approved
                                : statusKey === 'rejected'
                                ? styles.rejected
                                : styles.pending;

                        return (
                            <div key={req.id} className={styles.historyItem}>
                                <div className={styles.historyTopRow}>
                                    <div className={styles.historyBadges}>
                                        <span className={styles.typePill}>{formatRequestType(req.request_type, t)}</span>
                                        {req.broker_name && <span className={styles.brokerTag}>{req.broker_name}</span>}
                                    </div>
                                    <span className={`${styles.reqStatusPill} ${statusClass}`}>
                                        {statusKey === 'approved' ? t('brokerCredits.brokerRequestsHistory.approved', 'approved') : statusKey === 'rejected' ? t('brokerCredits.brokerRequestsHistory.rejected', 'rejected') : statusKey === 'pending' ? t('brokerCredits.brokerRequestsHistory.pending', 'pending') : statusKey}
                                    </span>
                                </div>

                                <div className={styles.historyMeta}>
                                    {req.account_number && (
                                        <span>{t('brokerCredits.brokerRequestsHistory.account', 'Account:')} <strong>{req.account_number}</strong></span>
                                    )}
                                    {req.credits_awarded !== undefined && req.credits_awarded !== null && statusKey === 'approved' && (
                                        <span>{t('brokerCredits.brokerRequestsHistory.awarded', 'Awarded:')} <strong>{t('brokerCredits.brokerRequestsHistory.awardedCredits', '+{{credits}} credits', { credits: req.credits_awarded })}</strong></span>
                                    )}
                                    {req.lots_from && (
                                        <span>
                                            {t('brokerCredits.brokerRequestsHistory.window', 'Window:')} <strong>{formatReqDate(req.lots_from)}</strong>
                                            {req.lots_to ? ` → ${formatReqDate(req.lots_to)}` : ` → ${t('brokerCredits.brokerRequestsHistory.now', 'now')}`}
                                        </span>
                                    )}
                                    <span>{t('brokerCredits.brokerRequestsHistory.submitted', 'Submitted:')} <strong>{formatReqDate(req.created_at)}</strong></span>
                                    {req.approved_at && (
                                        <span>{t('brokerCredits.brokerRequestsHistory.approvedAt', 'Approved:')} <strong>{formatReqDate(req.approved_at)}</strong></span>
                                    )}
                                </div>

                                {statusKey === 'rejected' && req.rejected_reason && (
                                    <p className={styles.rejectedReasonText} role="alert">
                                        <strong>{t('brokerCredits.brokerRequestsHistory.rejectionReason', 'Rejection reason:')}</strong> <ServerText text={req.rejected_reason} />
                                    </p>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
