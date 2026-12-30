'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
    getMarketplaceErrorMessage,
    getMarketplaceStrategies,
} from '@/services/marketplaceService';
import {
    flattenMyRequests,
    formatMarketplaceDate,
    isMarketplaceUserLoggedIn,
    normalizePaginatedResponse,
} from '@/utils/marketplaceHelpers';
import listStyles from '../styles/eaMarketplace.module.scss';
import tableStyles from '../styles/requestModal.module.scss';

const PAGE_LIMIT = 20;

const REQUEST_STATUS_MAP = {
    pending: { label: 'Pending', tone: 'pending' },
    in_review: { label: 'In review', tone: 'review' },
    approved: { label: 'Approved', tone: 'approved' },
    rejected: { label: 'Rejected', tone: 'rejected' },
};

function getStatusMeta(status) {
    const key = String(status || '').trim().toLowerCase();
    return REQUEST_STATUS_MAP[key] || { label: status || 'Pending', tone: 'pending' };
}

/**
 * My Requests table calling GET /api/v1/marketplace/strategies?only_my_requests=true.
 * Displays both new email-only requests (with workflow status) and legacy plan snapshots.
 */
export default function MyRequestsTable({ refreshKey = 0, basePath = '/ea-marketplace' }) {
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [authChecked, setAuthChecked] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [rows, setRows] = useState([]);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        const check = () => {
            setIsLoggedIn(isMarketplaceUserLoggedIn());
            setAuthChecked(true);
        };
        check();
        window.addEventListener('user:updated', check);
        window.addEventListener('auth:logout', check);
        return () => {
            window.removeEventListener('user:updated', check);
            window.removeEventListener('auth:logout', check);
        };
    }, []);

    const fetchMyRequests = useCallback(async (targetPage) => {
        if (!isMarketplaceUserLoggedIn()) return;
        setLoading(true);
        setError('');
        try {
            const raw = await getMarketplaceStrategies({
                only_my_requests: true,
                page: targetPage,
                limit: PAGE_LIMIT,
            });
            const normalized = normalizePaginatedResponse(raw, PAGE_LIMIT);
            const flattened = flattenMyRequests(normalized.items);
            setRows(flattened);
            setTotal(normalized.total);
        } catch (err) {
            if (err?.status === 401) {
                setIsLoggedIn(false);
                setRows([]);
                return;
            }
            setError(getMarketplaceErrorMessage(err, 'Unable to load your requests.'));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!authChecked || !isLoggedIn) return;
        fetchMyRequests(page);
    }, [authChecked, isLoggedIn, page, refreshKey, fetchMyRequests]);

    if (!authChecked) return null;

    if (!isLoggedIn) {
        return (
            <div className={listStyles.stateCard}>
                <div className={listStyles.stateIcon}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                </div>
                <h3>Sign in to view your requests</h3>
                <p>Log in to your Lunar Wolf account to review your submitted EA strategy requests and statuses.</p>
                <Link
                    href={`/login?redirect=${encodeURIComponent(`${basePath}?tab=my-requests`)}`}
                    className={listStyles.primaryActionBtn}
                >
                    Log In
                </Link>
            </div>
        );
    }

    if (loading) {
        return (
            <div className={tableStyles.tableCard}>
                <div className={tableStyles.tableHeader}>
                    <h3>My Requests</h3>
                </div>
                <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {[1, 2, 3].map((idx) => (
                        <div key={idx} className={listStyles.skeletonBlock} style={{ height: '42px', width: '100%' }} />
                    ))}
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className={listStyles.stateCard}>
                <h3>Could not load requests</h3>
                <p>{error}</p>
                <button
                    type="button"
                    className={listStyles.primaryActionBtn}
                    onClick={() => fetchMyRequests(page)}
                >
                    Retry
                </button>
            </div>
        );
    }

    if (rows.length === 0) {
        return (
            <div className={listStyles.stateCard}>
                <div className={listStyles.stateIcon}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                        <polyline points="14 2 14 8 20 8" />
                    </svg>
                </div>
                <h3>No requests submitted yet</h3>
                <p>Browse available trading strategies and click Request Now on any strategy to submit your first request.</p>
            </div>
        );
    }

    const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

    return (
        <div>
            <div className={tableStyles.tableCard}>
                <div className={tableStyles.tableHeader}>
                    <h3>My Requests</h3>
                    <span>{rows.length} request{rows.length === 1 ? '' : 's'} shown</span>
                </div>

                <div className={tableStyles.tableScroll}>
                    <table className={tableStyles.requestsTable}>
                        <thead>
                            <tr>
                                <th>Request #</th>
                                <th>Strategy</th>
                                <th>Email</th>
                                <th>Status</th>
                                <th>Submitted On</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((req) => {
                                const statusMeta = getStatusMeta(req.status);

                                return (
                                    <tr key={req.id || req.request_number}>
                                        <td>
                                            <span className={tableStyles.requestNumberBadge}>
                                                {req.request_number || '—'}
                                            </span>
                                        </td>
                                        <td>
                                            {req.strategy_slug ? (
                                                <Link
                                                    href={`${basePath}/${encodeURIComponent(req.strategy_slug)}`}
                                                    className={tableStyles.strategyLinkCell}
                                                >
                                                    {req.strategy_name_snapshot}
                                                </Link>
                                            ) : (
                                                req.strategy_name_snapshot
                                            )}
                                        </td>
                                        <td>{req.user_email || '—'}</td>
                                        <td>
                                            <span
                                                className={`${tableStyles.statusBadge} ${tableStyles[`status_${statusMeta.tone}`]}`}
                                            >
                                                {statusMeta.label}
                                            </span>
                                        </td>
                                        <td>{formatMarketplaceDate(req.created_at)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {totalPages > 1 && (
                <div className={listStyles.pagination}>
                    <button
                        type="button"
                        className={listStyles.pageBtn}
                        disabled={page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                        Previous
                    </button>
                    <span className={listStyles.resultsCount}>
                        Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                    </span>
                    <button
                        type="button"
                        className={listStyles.pageBtn}
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
}
