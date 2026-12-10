'use client';

import React, { useEffect, useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { openCreditsModal } from '@/lib/credits';
import { getMqlDownloadCredits } from '@/lib/toolCredits';
import styles from '../styles/strategyStudio.module.scss';
import { ChartTrendIcon, ChevronRightMiniIcon, DownloadFileIcon } from './StudioIcons';
import { useMqlDownload } from '../hooks/useMqlDownload';

function formatStatValue(it) {
    if (it.val == null || isNaN(Number(it.val))) return '—';
    const num = Number(it.val);
    const d = it.d ?? 2;
    if (it.isCurrency) {
        if (it.forcePos) return `+$${Math.abs(num).toFixed(d)}`;
        if (it.forceNeg) return `-$${Math.abs(num).toFixed(d)}`;
        if (num > 0) return `+$${num.toFixed(d)}`;
        if (num < 0) return `-$${Math.abs(num).toFixed(d)}`;
        return `$${num.toFixed(d)}`;
    }
    if (it.isPercent) {
        if (it.isPnl) {
            if (num > 0) return `+${num.toFixed(d)}%`;
            if (num < 0) return `-${Math.abs(num).toFixed(d)}%`;
            return `${num.toFixed(d)}%`;
        }
        return `${num.toFixed(d)}%`;
    }
    return num.toFixed(d);
}

export default function StrategyBacktestCard({
    result,
    sessionId = null,
    strategy = null,
    strategyId = null,
    isBacktestOpen = false,
    onViewDetails,
    onCloseDetails,
    onToggleDetails
}) {
    const { theme } = useTheme();
    const { t, isRTL = false } = useLanguage();
    const isLight = theme === 'light';
    const [dynamicMqlCredits, setDynamicMqlCredits] = useState(result?.mql_download_credits ?? null);

    useEffect(() => {
        if (result?.mql_download_credits != null) {
            setDynamicMqlCredits(result.mql_download_credits);
            return;
        }
        let active = true;
        getMqlDownloadCredits()
            .then((val) => {
                if (active && val != null) setDynamicMqlCredits(val);
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, [result?.mql_download_credits]);

    const resolvedStrategy = strategy || result?.strategy || result?.strategy_json || null;
    const resolvedStrategyId = strategyId || result?.strategy_id || resolvedStrategy?.strategy_id || resolvedStrategy?.id || null;
    const resolvedSessionId = sessionId || result?.session_id || null;
    const {
        downloadingMql,
        mqlError,
        isInsufficientCredits,
        requiredCreditsOverride,
        handleDownloadMql,
    } = useMqlDownload({
        sessionId: resolvedSessionId,
        strategyId: resolvedStrategyId,
        strategy: resolvedStrategy,
        isHistorical: false,
    });
    const mqlDownloadCredits = requiredCreditsOverride ?? result?.mql_download_credits ?? dynamicMqlCredits;

    if (!result) return null;

    if (!result.success) {
        const errorText = (typeof result.detail === 'string' ? result.detail : result.detail?.message) || result.message || result.error || t('strategyStudio.strategyBacktestCard.executionFailed', 'Backtest execution failed');
        const errorsList = result.errors || [];
        const isCreditErr =
            String(errorText).toLowerCase().includes('insufficient credit') ||
            String(errorText).toLowerCase().includes('out of credit') ||
            String(errorText).toLowerCase().includes('not enough credit') ||
            result.error_code === 'INSUFFICIENT_CREDITS' ||
            result.detail?.error_code === 'INSUFFICIENT_CREDITS';

        return (
            <div className={styles.copilotCard}>
                <div className={styles.cardHeaderRow}>
                    <h2 className={styles.cardTitle}>{t('strategyStudio.strategyBacktestCard.backtestResult', 'Backtest Result')}</h2>
                </div>
                <div className={styles.validationErrors}>
                    <strong>{errorText}</strong>
                    {isCreditErr && (
                        <div style={{ marginTop: '12px' }}>
                            <button
                                type="button"
                                onClick={() => openCreditsModal()}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    background: '#18c98b',
                                    color: '#030b08',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '6px 14px',
                                    fontSize: '12px',
                                    fontWeight: '600',
                                    cursor: 'pointer',
                                    transition: 'opacity 0.2s ease'
                                }}
                            >
                                {t('strategyStudio.topUpCredits', 'Top Up Credits')}
                            </button>
                        </div>
                    )}
                    {errorsList.length > 0 && (
                        <ul>
                            {errorsList.map((e, idx) => (
                                <li key={idx}>{e}</li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        );
    }

    const st = result.stats || {};
    const items = [
        { label: t('strategyStudio.trades', 'Trades'), val: result.total_trades, d: 0 },
        { label: t('strategyStudio.winRate', 'Win Rate'), val: result.win_rate, d: 2, isPercent: true },
        { label: t('strategyStudio.netPnl', 'Net PnL'), val: result.pnl, d: 2, isCurrency: true, isPnl: true },
        { label: t('strategyStudio.returnLabel', 'Return'), val: result.pnl_percentage, d: 2, isPercent: true, isPnl: true },
        { label: t('strategyStudio.profitFactor', 'Profit Factor'), val: result.profit_factor, d: 2 },
        { label: t('strategyStudio.maxDd', 'Max DD'), val: result.max_drawdown_percentage, d: 2, isPercent: true },
        { label: t('strategyStudio.wins', 'Wins'), val: result.wins, d: 0 },
        { label: t('strategyStudio.losses', 'Losses'), val: result.losses, d: 0 },
        { label: t('strategyStudio.expectancy', 'Expectancy'), val: st.expectancy, d: 2, isCurrency: true, isPnl: true },
        { label: t('strategyStudio.avgWin', 'Avg Win'), val: st.avg_win, d: 2, isCurrency: true, forcePos: true },
        { label: t('strategyStudio.avgLoss', 'Avg Loss'), val: st.avg_loss, d: 2, isCurrency: true, forceNeg: true },
        { label: t('strategyStudio.sharpe', 'Sharpe'), val: st.sharpe_ratio, d: 2 },
    ];

    const positions = (result.data && result.data[0] && result.data[0].positions) || [];

    const getPnlClass = (val) => {
        const num = Number(val);
        if (num > 0) return styles.pos;
        if (num < 0) return styles.neg;
        return '';
    };

    return (
        <div className={styles.copilotCard} dir={isRTL ? 'rtl' : undefined}>
            <div className={styles.cardHeaderRow}>
                <h2 className={styles.cardTitle}>{t('strategyStudio.backtestResults', 'Backtest Results')}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className={`${styles.stageChip} ${styles.chipReady}`}>{t('strategyStudio.complete', 'Complete')}</span>
                    {/* Removed duplicate View Details */}
                </div>
            </div>

            {/* 12 Key Performance Metrics Grid */}
            <div className={styles.statsGrid}>
                {items.map((it, idx) => {
                    const num = Number(it.val);
                    const pnlClass = it.isPnl ? getPnlClass(num) : (it.forcePos ? styles.pos : (it.forceNeg ? styles.neg : ''));
                    return (
                        <div key={idx} className={styles.statItem}>
                            <b className={pnlClass}>{formatStatValue(it)}</b>
                            <span>{it.label}</span>
                        </div>
                    );
                })}
            </div>

            {/* Executed Positions / Trades Table */}
            <div className={styles.tableWrap}>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>{t('strategyStudio.strategyBacktestCard.side', 'Side')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.entry', 'Entry')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.entryPx', 'Entry Px')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.exit', 'Exit')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.exitPx', 'Exit Px')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.reason', 'Reason')}</th>
                            <th>{t('strategyStudio.strategyBacktestCard.pnl', 'PnL')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {positions && positions.length > 0 ? (
                            <>
                                {positions.slice(0, 50).map((p) => {
                                    const pnlNum = Number(p.pnl);
                                    return (
                                        <tr key={p.position_id}>
                                            <td>{p.position_id}</td>
                                            <td>{p.type}</td>
                                            <td>{p.entry_time}</td>
                                            <td>{p.entry_price}</td>
                                            <td>{p.exit_time || '—'}</td>
                                            <td>{p.exit_price ?? '—'}</td>
                                            <td>{p.exit_trigger || p.status || '—'}</td>
                                            <td className={getPnlClass(pnlNum)}>
                                                {pnlNum > 0 ? `+$${pnlNum.toFixed(2)}` : (pnlNum < 0 ? `-$${Math.abs(pnlNum).toFixed(2)}` : `$${pnlNum.toFixed(2)}`)}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {positions.length > 50 && (
                                    <tr>
                                        <td colSpan="8" style={{ textAlign: 'center', padding: '10px 12px', color: '#94a3b8', fontSize: '11px', background: 'rgba(255,255,255,0.02)' }}>
                                            {t('strategyStudio.strategyBacktestCard.showingFirst50', 'Showing first 50 of {{n}} positions • Click below to view all in Details & Charts', { n: positions.length })}
                                        </td>
                                    </tr>
                                )}
                            </>
                        ) : (
                            <tr>
                                <td colSpan="8" style={{ textAlign: 'center', padding: '16px' }}>
                                    {t('strategyStudio.strategyBacktestCard.noPositions', 'No trade positions executed in this backtest window.')}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Bottom Action: Toggle Detailed Backtest & Charts Panel */}
            {(onViewDetails || onToggleDetails) && (
                <div className={styles.cardFooterActionRow}>
                    <button
                        type="button"
                        className={`${styles.btnOpenFullAnalysis} ${isLight ? styles.btnOpenFullAnalysisLight : ''}`}
                        onClick={onToggleDetails || (isBacktestOpen ? onCloseDetails : onViewDetails)}
                        title={isBacktestOpen ? t('strategyStudio.strategyBacktestCard.hidePanel', 'Hide Detailed Backtest Panel') : t('strategyStudio.strategyBacktestCard.openPanel', 'Open Detailed Backtest Panel')}
                    >
                        <ChartTrendIcon size={14} color="currentColor" />
                        <span>{isBacktestOpen ? t('strategyStudio.hideDetailsCharts', 'Hide Details & Charts') : t('strategyStudio.viewDetailsCharts', 'View Details & Charts')}</span>
                        <ChevronRightMiniIcon
                            size={12}
                            color="currentColor"
                            style={{
                                transform: isBacktestOpen ? 'rotate(90deg)' : 'none',
                                transition: 'transform 0.2s ease'
                            }}
                        />
                    </button>
                </div>
            )}

            {/* Full-Width Highlighted MQL5 Download Section (post-backtest only) */}
            <div
                style={{
                    width: '100%',
                    marginTop: '14px',
                    padding: '14px 16px',
                    borderRadius: '12px',
                    background: isLight
                        ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.12) 0%, rgba(5, 150, 105, 0.06) 100%)'
                        : 'linear-gradient(135deg, rgba(24, 201, 139, 0.16) 0%, rgba(16, 185, 129, 0.06) 100%)',
                    border: '1px solid rgba(24, 201, 139, 0.45)',
                    boxShadow: '0 4px 18px rgba(24, 201, 139, 0.12)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    boxSizing: 'border-box',
                }}
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ fontSize: '13.5px', fontWeight: 700, color: isLight ? '#065f46' : '#ecfdf5' }}>
                        {t('strategyStudio.exportMqlTitle', 'Export MQL5 Expert Advisor (.mq5)')}
                    </div>
                    <div style={{ fontSize: '12px', lineHeight: 1.45, color: isLight ? '#047857' : '#a7f3d0' }}>
                        {mqlDownloadCredits != null
                            ? t('strategyStudio.mqlCreditNote', 'Note: Downloading this MQL5 code will deduct {{n}} credits from your available balance.', { n: mqlDownloadCredits })
                            : t('strategyStudio.mqlCreditNoteGeneric', 'Note: Downloading this MQL5 code will deduct credits from your available balance.')}
                    </div>
                </div>

                <button
                    type="button"
                    className={styles.btnPrimaryAction}
                    style={{
                        width: '100%',
                        padding: '10px 16px',
                        fontSize: '13px',
                        fontWeight: 800,
                        boxShadow: '0 4px 14px rgba(24, 201, 139, 0.35)',
                    }}
                    onClick={handleDownloadMql}
                    disabled={downloadingMql}
                    title={t('strategyStudio.downloadMqlTitle', 'Download MQL5 Expert Advisor (.mq5)')}
                >
                    <DownloadFileIcon size={15} color="currentColor" />
                    <span>
                        {downloadingMql
                            ? t('strategyStudio.downloadingMql', 'Generating MQL5...')
                            : mqlDownloadCredits != null
                                ? t('strategyStudio.strategyBacktestCard.downloadMqlWithCredits', 'Download MQL5 ({{n}} Credits)', { n: mqlDownloadCredits })
                                : t('strategyStudio.downloadMql', 'Download MQL5')}
                    </span>
                </button>

                {mqlError && (
                    <div
                        style={{
                            fontSize: '12px',
                            color: '#fca5a5',
                            background: 'rgba(239, 68, 68, 0.14)',
                            border: '1px solid rgba(239, 68, 68, 0.4)',
                            borderRadius: '8px',
                            padding: '8px 10px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                        }}
                    >
                        <span>{mqlError}</span>
                        {isInsufficientCredits && (
                            <button
                                type="button"
                                onClick={() => openCreditsModal()}
                                style={{
                                    background: '#18c98b',
                                    color: '#030b08',
                                    border: 'none',
                                    borderRadius: '6px',
                                    padding: '4px 10px',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                }}
                            >
                                {t('strategyStudio.topUpCredits', 'Top Up Credits')}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
