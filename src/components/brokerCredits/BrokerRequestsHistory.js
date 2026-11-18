'use client';

import React, { useState } from 'react';
import styles from './brokerCredits.module.scss';

function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function formatRequestType(type) {
    const t = String(type || '').toLowerCase();
    if (t === 'welcome') return 'Welcome';
    if (t === 'link') return 'Account Link';
    if (t === 'deposit') return 'Deposit';
    if (t === 'lot') return 'Lot Volume';
    return type || 'Request';
}

export default function BrokerRequestsHistory({
    brokerName,
    brokerRequests = [],
    allRequests = [],
    loading = false,
}) {
    const [showAllBrokers, setShowAllBrokers] = useState(false);

    const hasOtherBrokerRequests = allRequests.length > brokerRequests.length;
    const rows = showAllBrokers ? allRequests : brokerRequests;

    return (
        <div className={styles.historySection}>
            <div className={styles.historyHeader}>
                <h4>
                    {showAllBrokers
                        ? `All Credit Requests (${rows.length})`
                        : `${brokerName || 'Broker'} Credit Requests (${rows.length})`}
                </h4>

                {hasOtherBrokerRequests && (
                    <button
                        type="button"
                        className={styles.historyToggleBtn}
                        onClick={() => setShowAllBrokers((prev) => !prev)}
                    >
                        {showAllBrokers ? `Show ${brokerName} only` : `Show all brokers (${allRequests.length})`}
                    </button>
                )}
            </div>

            {loading && rows.length === 0 ? (
                <p className={styles.emptyHistory}>Loading request history...</p>
            ) : rows.length === 0 ? (
                <p className={styles.emptyHistory}>No credit requests submitted yet.</p>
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
                                        <span className={styles.typePill}>{formatRequestType(req.request_type)}</span>
                                        {req.broker_name && <span className={styles.brokerTag}>{req.broker_name}</span>}
                                    </div>
                                    <span className={`${styles.reqStatusPill} ${statusClass}`}>
                                        {statusKey}
                                    </span>
                                </div>

                                <div className={styles.historyMeta}>
                                    {req.account_number && (
                                        <span>Account: <strong>{req.account_number}</strong></span>
                                    )}
                                    {req.credits_awarded !== undefined && req.credits_awarded !== null && statusKey === 'approved' && (
                                        <span>Awarded: <strong>+{req.credits_awarded} credits</strong></span>
                                    )}
                                    {req.lots_from && (
                                        <span>
                                            Window: <strong>{formatDate(req.lots_from)}</strong>
                                            {req.lots_to ? ` → ${formatDate(req.lots_to)}` : ' → now'}
                                        </span>
                                    )}
                                    <span>Submitted: <strong>{formatDate(req.created_at)}</strong></span>
                                    {req.approved_at && (
                                        <span>Approved: <strong>{formatDate(req.approved_at)}</strong></span>
                                    )}
                                </div>

                                {statusKey === 'rejected' && req.rejected_reason && (
                                    <p className={styles.rejectedReasonText} role="alert">
                                        <strong>Rejection reason:</strong> {req.rejected_reason}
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
