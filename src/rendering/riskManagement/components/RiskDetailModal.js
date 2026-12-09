'use client';

import React, { useState, useEffect } from 'react';
import styles from './riskDetailModal.module.scss';
import Loader from '@/components/loader';
import { riskService } from '@/services/riskService';
import { useLanguage } from '@/context/LanguageContext';
import { useServerText, formatNumber } from '@/lib/i18n';

function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

export default function RiskDetailModal({ recordId, onClose }) {
    const { t } = useLanguage();
    const [loading, setLoading] = useState(true);
    const [detail, setDetail] = useState(null);
    const [showRawJson, setShowRawJson] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!recordId) return;
        let isMounted = true;
        const fetchDetail = async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await riskService.getHistoryDetail(recordId);
                if (isMounted) {
                    setDetail(res.data || res);
                }
            } catch (err) {
                console.error('Failed to fetch audit detail:', err);
                if (isMounted) setError(err.message || t('riskManagement.riskDetailModal.loadFailed', 'Failed to load audit snapshot'));
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        fetchDetail();
        return () => { isMounted = false; };
    }, [recordId]);

    if (!recordId) return null;

    const verdict = detail?.verdict || 'WAIT';
    const reasons = Array.isArray(detail?.verdict_reasons) ? detail.verdict_reasons : [];

    const getVerdictClass = (v) => {
        if (v === 'ENTER_NOW') return styles.verdictEnter;
        if (v === 'WAIT') return styles.verdictWait;
        return styles.verdictAvoid;
    };

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className={styles.modalHeader}>
                    <div className={styles.headerTitleRow}>
                        <div className={styles.symbolBadge}>{detail?.symbol || t('riskManagement.riskDetailModal.audit', 'AUDIT')}</div>
                        <span className={`${styles.directionBadge} ${detail?.direction === 'BUY' ? styles.buyBadge : styles.sellBadge}`}>
                            {detail?.direction || 'BUY'}
                        </span>
                        <h2 className={styles.modalTitle}>{t('riskManagement.riskDetailModal.title', 'Historical Risk Audit Snapshot')}</h2>
                    </div>
                    <button type="button" className={styles.closeBtn} onClick={onClose}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                    </button>
                </div>

                {loading ? (
                    <div style={{ padding: '48px 0', display: 'flex', justifyContent: 'center' }}>
                        <Loader size="md" text={t('riskManagement.riskDetailModal.unpacking', 'Unpacking institutional risk snapshot...')} />
                    </div>
                ) : error ? (
                    <div className={styles.errorBox}><ServerText text={error} /></div>
                ) : detail ? (
                    <div className={styles.modalBody}>
                        {/* Verdict Ribbon */}
                        <div className={`${styles.verdictRibbon} ${getVerdictClass(verdict)}`}>
                            <div className={styles.ribbonLeft}>
                                <span className={styles.verdictTag}>{verdict}</span>
                                <span className={styles.confidenceTag}>
                                    {t('riskManagement.riskDetailModal.confidence', 'Confidence: {{value}}', { value: detail.verdict_confidence || 'HIGH' })}
                                </span>
                                <span className={styles.scoreTag}>
                                    {t('riskManagement.riskDetailModal.safetyScore', 'Safety Score: {{score}}/100 ({{rating}})', { score: detail.safety_score ?? 80, rating: detail.rating || t('riskManagement.riskDetailModal.healthy', 'Healthy') })}
                                </span>
                            </div>
                            <div className={styles.createdDate}>{detail.created_at}</div>
                        </div>

                        {/* Executive AI Summary */}
                        {detail.ai_summary && (
                            <div className={styles.summaryBanner}>
                                <span className={styles.sparkle}>✨</span>
                                <p><ServerText text={detail.ai_summary} /></p>
                            </div>
                        )}

                        {/* Verdict Reasons */}
                        {reasons.length > 0 && (
                            <div className={styles.reasonsBox}>
                                <div className={styles.reasonsTitle}>{t('riskManagement.riskDetailModal.verificationFactors', 'Verification Factors:')}</div>
                                {reasons.map((r, i) => (
                                    <div key={i} className={styles.reasonRow}>
                                        <span className={styles.dot} />
                                        <span><ServerText text={r} /></span>
                                    </div>
                                ))}
                            </div>
                        )}

                        {/* Sizing & Execution Matrix */}
                        <div className={styles.matrixGrid}>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.calculatedLots', 'Calculated Lots')}</span>
                                <span className={`${styles.matrixValue} ${styles.lotsValue}`}>{detail.lots || detail.position_size || '0.01'}</span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.accountBalance', 'Account Balance')}</span>
                                <span className={styles.matrixValue}>${formatNumber(Number(detail.account_balance || 10000))}</span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.riskBudget', 'Risk Budget')}</span>
                                <span className={styles.matrixValue}>{detail.risk_percent}%</span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.riskToReward', 'Risk-to-Reward')}</span>
                                <span className={`${styles.matrixValue} ${styles.rrValue}`}>1 : {detail.risk_reward || '2.0'}</span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.entryPrice', 'Entry Price')}</span>
                                <span className={styles.matrixValue}>${Number(detail.entry_price || 0).toFixed(2)}</span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.stopLossTrigger', 'Stop Loss Trigger')}</span>
                                <span className={`${styles.matrixValue} ${styles.slValue}`}>
                                    ${Number(detail.stop_loss_price || 0).toFixed(2)} ({t('riskManagement.riskDetailModal.pipsValue', '{{value}} pips', { value: detail.stop_loss_pips })})
                                </span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.takeProfitTrigger', 'Take Profit Trigger')}</span>
                                <span className={`${styles.matrixValue} ${styles.tpValue}`}>
                                    ${Number(detail.take_profit_price || 0).toFixed(2)} ({t('riskManagement.riskDetailModal.pipsValue', '{{value}} pips', { value: detail.take_profit_pips })})
                                </span>
                            </div>
                            <div className={styles.matrixItem}>
                                <span className={styles.matrixLabel}>{t('riskManagement.riskDetailModal.marginRequired', 'Margin Required')}</span>
                                <span className={styles.matrixValue}>${Number(detail.margin_required || 0).toFixed(2)}</span>
                            </div>
                        </div>

                        {/* Raw JSON Toggle */}
                        <div className={styles.rawJsonSection}>
                            <button
                                type="button"
                                className={styles.rawToggleBtn}
                                onClick={() => setShowRawJson(!showRawJson)}
                            >
                                {showRawJson ? t('riskManagement.riskDetailModal.hideRawJson', 'Hide Raw Audit JSON') : t('riskManagement.riskDetailModal.inspectRawJson', 'Inspect Raw Audit Payload (JSON)')}
                            </button>
                            {showRawJson && (
                                <pre className={styles.rawJsonBlock}>
                                    {JSON.stringify(detail.full_response || detail, null, 2)}
                                </pre>
                            )}
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
