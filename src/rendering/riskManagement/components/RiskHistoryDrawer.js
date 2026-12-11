'use client';

import React, { useState, useEffect, useMemo } from 'react';
import styles from './riskHistoryDrawer.module.scss';
import TradingViewSymbolIcon from './TradingViewSymbolIcon';
import Loader from '@/components/loader';
import { riskService } from '@/services/riskService';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { localizeServerText, formatDate, formatNumber } from '@/lib/i18n';

export default function RiskHistoryDrawer({
    isOpen,
    onClose,
    onSelectAudit,
    refreshTrigger
}) {
    const { t } = useLanguage();
    const [historyList, setHistoryList] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [deletingId, setDeletingId] = useState(null);

    const fetchHistory = async () => {
        setLoading(true);
        try {
            const res = await riskService.getHistory({ page: 1, limit: 40 });
            if (res) {
                const list = Array.isArray(res) ? res : (res.data || res.history || []);
                setHistoryList(list);
            }
        } catch (err) {
            console.error('Error fetching risk history:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            fetchHistory();
        }
    }, [isOpen, refreshTrigger]);

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (deletingId) return;
        setDeletingId(id);
        try {
            await riskService.deleteHistory(id);
            setHistoryList((prev) => prev.filter((item) => (item.id || item.request_id) !== id));
            toast?.success?.(t('riskManagement.riskHistoryDrawer.removed', 'Audit record removed'));
        } catch (err) {
            console.error('Failed to delete audit record:', err);
            if (err.message) {
                localizeServerText(err.message).then((m) => toast?.error?.(m));
            } else {
                toast?.error?.(t('riskManagement.riskHistoryDrawer.deleteFailed', 'Failed to delete record'));
            }
        } finally {
            setDeletingId(null);
        }
    };

    const filteredList = useMemo(() => {
        if (!searchQuery.trim()) return historyList;
        const q = searchQuery.toLowerCase().trim();
        return historyList.filter((item) => {
            const sym = (item.symbol || '').toLowerCase();
            const verdict = (item.verdict || '').toLowerCase();
            return sym.includes(q) || verdict.includes(q);
        });
    }, [historyList, searchQuery]);

    if (!isOpen) return null;

    return (
        <div
            className={styles.historyDrawerOverlay}
            onClick={onClose}
            onWheel={(e) => e.stopPropagation()}
        >
            <div
                className={styles.historyDrawerContent}
                onClick={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className={styles.drawerHeader}>
                    <div className={styles.headerTitleWrap}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <circle cx="12" cy="12" r="10" />
                            <polyline points="12 6 12 12 16 14" />
                        </svg>
                        <span className={styles.headerTitle}>{t('riskManagement.riskHistoryDrawer.title', 'Risk Audit History')}</span>
                        {historyList.length > 0 && (
                            <span className={styles.countBadge}>{historyList.length}</span>
                        )}
                    </div>
                    <button
                        type="button"
                        className={styles.closeBtn}
                        onClick={onClose}
                        aria-label={t('riskManagement.riskHistoryDrawer.close', 'Close')}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Search Bar */}
                <div className={styles.searchBar}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        type="text"
                        placeholder={t('riskManagement.riskHistoryDrawer.searchPlaceholder', 'Search past audits...')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={styles.searchInput}
                    />
                </div>

                {/* Body List */}
                <div className={styles.drawerBody}>
                    {loading ? (
                        <div style={{ padding: '60px 0', display: 'flex', justifyContent: 'center' }}>
                            <Loader size="md" text={t('riskManagement.riskHistoryDrawer.loading', 'Loading audit history...')} />
                        </div>
                    ) : filteredList.length === 0 ? (
                        <div className={styles.emptyState}>
                            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="1.5">
                                <circle cx="12" cy="12" r="10" />
                                <polyline points="12 6 12 12 16 14" />
                            </svg>
                            <span>{t('riskManagement.riskHistoryDrawer.empty', 'No risk audit snapshots found')}</span>
                        </div>
                    ) : (
                        filteredList.map((item) => {
                            const id = item.id || item.request_id;
                            const isBuy = (item.direction || 'BUY') === 'BUY';
                            const score = item.safety_score ?? item.ai_risk_score ?? 80;

                            return (
                                <div
                                    key={id}
                                    className={styles.auditItemCard}
                                    onClick={() => onSelectAudit(id)}
                                >
                                    <div className={styles.itemTopRow}>
                                        <div className={styles.itemSymbolWrap}>
                                            <TradingViewSymbolIcon symbol={item.symbol} size={20} />
                                            <span className={styles.itemSymbol}>{item.symbol}</span>
                                            <span className={`${styles.dirBadge} ${isBuy ? styles.dirBuy : styles.dirSell}`}>
                                                {item.direction || 'BUY'}
                                            </span>
                                        </div>
                                        <span className={styles.scorePill}>
                                            {score}/100
                                        </span>
                                    </div>

                                    <div className={styles.itemMetaRow}>
                                        <span className={styles.itemDate}>
                                            {item.date_formatted || (item.created_at ? formatDate(item.created_at, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—')}
                                        </span>
                                        <div className={styles.itemStats}>
                                            <span>{t('riskManagement.riskHistoryDrawer.lotsValue', '{{lots}} Lots', { lots: item.lots || '0.01' })}</span>
                                            <span>•</span>
                                            <span>${formatNumber(Number(item.account_balance || item.balance || 0))}</span>
                                            <button
                                                type="button"
                                                className={styles.deleteBtn}
                                                onClick={(e) => handleDelete(e, id)}
                                                title={t('riskManagement.riskHistoryDrawer.delete', 'Delete')}
                                            >
                                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                    <polyline points="3 6 5 6 21 6" />
                                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
