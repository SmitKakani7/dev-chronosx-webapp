'use client';

import React, { useState, useEffect } from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './riskHistoryTab.module.scss';
import RiskDetailModal from './RiskDetailModal';
import Loader from '@/components/loader';
import { riskService } from '@/services/riskService';
import { toast } from '@/components/toast';

export default function RiskHistoryTab({ refreshTrigger }) {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [symbolFilter, setSymbolFilter] = useState('');
    const [selectedRecordId, setSelectedRecordId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const limit = 15;

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const res = await riskService.getHistory({
                page,
                limit,
                symbol: symbolFilter.trim(),
            });
            const items = res?.data || (Array.isArray(res) ? res : []);
            setHistory(items);
        } catch (err) {
            console.error('Failed to load risk history:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [page, symbolFilter, refreshTrigger]);

    const handleDelete = async (id, e) => {
        e.stopPropagation();
        if (!window.confirm('Are you sure you want to delete this risk audit record?')) {
            return;
        }

        setDeletingId(id);
        try {
            await riskService.deleteHistory(id);
            toast?.success?.('Risk audit record deleted.');
            setHistory((prev) => prev.filter((item) => item.id !== id));
        } catch (err) {
            console.error('Failed to delete history item:', err);
            toast?.error?.(err.message || 'Failed to delete record');
        } finally {
            setDeletingId(null);
        }
    };

    const getVerdictBadgeClass = (v) => {
        if (v === 'ENTER_NOW') return commonStyles.badgeGood;
        if (v === 'WAIT') return commonStyles.badgeWarning;
        return commonStyles.badgeDanger;
    };

    return (
        <div className={`${commonStyles.card} ${styles.historyContainer}`}>
            {/* Table Controls */}
            <div className={styles.controlsBar}>
                <div className={styles.searchWrapper}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
                    <input
                        type="text"
                        placeholder="Filter by symbol (e.g. XAUUSD)..."
                        className={styles.filterInput}
                        value={symbolFilter}
                        onChange={(e) => {
                            setSymbolFilter(e.target.value);
                            setPage(1);
                        }}
                    />
                </div>
                <button
                    type="button"
                    className={styles.refreshBtn}
                    onClick={fetchHistory}
                    disabled={loading}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
                    Refresh
                </button>
            </div>

            {/* Table / List View */}
            <div className={styles.tableResponsive}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Date & Time</th>
                            <th>Symbol</th>
                            <th>Direction</th>
                            <th>Entry</th>
                            <th>Balance</th>
                            <th>Risk %</th>
                            <th>Lots</th>
                            <th>R:R</th>
                            <th>Safety Score</th>
                            <th>Verdict</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr>
                                <td colSpan="11" className={styles.loadingCell}>
                                    <div style={{ padding: '36px 0', display: 'flex', justifyContent: 'center' }}>
                                        <Loader size="md" text="Loading audit history..." />
                                    </div>
                                </td>
                            </tr>
                        ) : history.length === 0 ? (
                            <tr>
                                <td colSpan="11" className={styles.emptyCell}>
                                    No past risk management audits found. Run a new analysis above!
                                </td>
                            </tr>
                        ) : (
                            history.map((row) => (
                                <tr
                                    key={row.id || row.request_id}
                                    className={styles.row}
                                    onClick={() => setSelectedRecordId(row.id)}
                                >
                                    <td className={styles.dateCell}>
                                        {row.date_formatted || (row.created_at ? new Date(row.created_at).toLocaleString() : '—')}
                                    </td>
                                    <td className={styles.symbolCell}>
                                        <strong>{row.symbol}</strong>
                                    </td>
                                    <td>
                                        <span className={`${styles.dirPill} ${row.direction === 'BUY' ? styles.dirBuy : styles.dirSell}`}>
                                            {row.direction || 'BUY'}
                                        </span>
                                    </td>
                                    <td>${Number(row.entry_price || 0).toFixed(2)}</td>
                                    <td>${Number(row.account_balance || row.balance || 0).toLocaleString()}</td>
                                    <td>{row.risk_percent}%</td>
                                    <td className={styles.lotsCell}>{row.lots || '0.01'}</td>
                                    <td>{row.risk_reward || '1 : 2.0'}</td>
                                    <td>
                                        <span className={styles.scorePill}>
                                            {row.safety_score ?? row.ai_risk_score ?? 80}/100
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`${styles.verdictPill} ${getVerdictBadgeClass(row.verdict)}`}>
                                            {row.verdict || 'WAIT'}
                                        </span>
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                        <div className={styles.actionsGroup}>
                                            <button
                                                type="button"
                                                className={styles.viewBtn}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setSelectedRecordId(row.id);
                                                }}
                                            >
                                                View
                                            </button>
                                            <button
                                                type="button"
                                                className={styles.deleteBtn}
                                                disabled={deletingId === row.id}
                                                onClick={(e) => handleDelete(row.id, e)}
                                                title="Delete record"
                                            >
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination Controls */}
            <div className={styles.paginationRow}>
                <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                    Previous
                </button>
                <span className={styles.pageIndicator}>Page {page}</span>
                <button
                    type="button"
                    className={styles.pageBtn}
                    disabled={history.length < limit}
                    onClick={() => setPage((p) => p + 1)}
                >
                    Next
                </button>
            </div>

            {/* Detail Snapshot Modal */}
            {selectedRecordId && (
                <RiskDetailModal
                    recordId={selectedRecordId}
                    onClose={() => setSelectedRecordId(null)}
                />
            )}
        </div>
    );
}
