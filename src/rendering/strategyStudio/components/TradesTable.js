'use client';

import React, { useState, useMemo } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

const formatPrice = (val) => {
    if (val === undefined || val === null || isNaN(Number(val))) return '—';
    const num = Number(val);
    return num.toFixed(4).replace(/0+$/, '').replace(/\.$/, '.00');
};

const formatPnL = (val) => {
    if (val === undefined || val === null || isNaN(Number(val))) return '$0.00';
    const num = Number(val);
    const sign = num > 0 ? '+' : '';
    return `${sign}$${num.toFixed(2)}`;
};

const formatBalance = (val) => {
    if (val === undefined || val === null || isNaN(Number(val))) return '$10,000.00';
    return `$${formatNumber(Number(val), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export default function TradesTable({
    roundTrips = [],
    totalTrades = 0,
    wins = 0,
    losses = 0
}) {
    const { t: tx } = useLanguage();
    const triggerLabel = (trig) => {
        if (trig === 'TARGET') return tx('strategyStudio.tradesTable.trigTarget', 'TARGET');
        if (trig === 'STOPLOSS') return tx('strategyStudio.tradesTable.trigStoploss', 'STOPLOSS');
        if (trig === 'TRAILING') return tx('strategyStudio.tradesTable.trigTrailing', 'TRAILING');
        return trig;
    };
    const [filter, setFilter] = useState('all');
    const [visibleCount, setVisibleCount] = useState(100);

    const safeRoundTrips = Array.isArray(roundTrips) ? roundTrips : [];

    const filteredTrades = useMemo(() => {
        if (filter === 'win') return safeRoundTrips.filter(t => (Number(t?.pnl) || 0) > 0);
        if (filter === 'loss') return safeRoundTrips.filter(t => (Number(t?.pnl) || 0) < 0);
        return safeRoundTrips;
    }, [safeRoundTrips, filter]);

    const displayedTrades = useMemo(() => {
        return filteredTrades.slice(0, visibleCount);
    }, [filteredTrades, visibleCount]);

    const counts = useMemo(() => {
        if (safeRoundTrips.length === 0) {
            return { total: totalTrades, wins, losses };
        }
        let w = 0;
        let l = 0;
        for (let i = 0; i < safeRoundTrips.length; i++) {
            const pnl = Number(safeRoundTrips[i]?.pnl) || 0;
            if (pnl > 0) w++;
            else if (pnl < 0) l++;
        }
        return { total: safeRoundTrips.length, wins: w, losses: l };
    }, [safeRoundTrips, totalTrades, wins, losses]);

    const displayTotal = counts.total;
    const displayWins = counts.wins;
    const displayLosses = counts.losses;

    return (
        <div className={styles.tableCard}>
            <div className={styles.tableHeader}>
                <h3>{tx('strategyStudio.tradesTable.title', 'Detailed Trades Execution Log ({{n}})', { n: displayTotal })}</h3>
                <div className={styles.filterPills}>
                    <button
                        type="button"
                        className={`${styles.filterBtn} ${filter === 'all' ? styles.active : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        {tx('strategyStudio.tradesTable.allTrades', 'All Trades ({{n}})', { n: displayTotal })}
                    </button>
                    <button
                        type="button"
                        className={`${styles.filterBtn} ${filter === 'win' ? styles.active : ''}`}
                        onClick={() => setFilter('win')}
                    >
                        {tx('strategyStudio.tradesTable.wins', 'Wins ({{n}})', { n: displayWins })}
                    </button>
                    <button
                        type="button"
                        className={`${styles.filterBtn} ${filter === 'loss' ? styles.active : ''}`}
                        onClick={() => setFilter('loss')}
                    >
                        {tx('strategyStudio.tradesTable.losses', 'Losses ({{n}})', { n: displayLosses })}
                    </button>
                </div>
            </div>

            <div className={styles.tableWrapper}>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>{tx('strategyStudio.tradesTable.entryDate', 'Entry Date')}</th>
                            <th>{tx('strategyStudio.tradesTable.entryPrice', 'Entry Price')}</th>
                            <th>{tx('strategyStudio.tradesTable.exitDate', 'Exit Date')}</th>
                            <th>{tx('strategyStudio.tradesTable.exitPrice', 'Exit Price')}</th>
                            <th>{tx('strategyStudio.tradesTable.side', 'Side')}</th>
                            <th>{tx('strategyStudio.tradesTable.trigger', 'Trigger')}</th>
                            <th>{tx('strategyStudio.tradesTable.tradePnl', 'Trade P&L')}</th>
                            <th>{tx('strategyStudio.tradesTable.balance', 'Balance')}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredTrades.length === 0 ? (
                            <tr>
                                <td colSpan="9" className={styles.emptyTradesCell}>
                                    <div className={styles.emptyTradesContent}>
                                        {displayTotal > 0 ? (
                                            <span>
                                                {tx('strategyStudio.tradesTable.backendExecution', 'Backend Engine Execution:')} <strong>{displayTotal}</strong> {tx('strategyStudio.tradesTable.aggregateComputed', 'aggregate trades computed ({{w}} wins / {{l}} losses).', { w: displayWins, l: displayLosses })}
                                            </span>
                                        ) : (
                                            <span>{tx('strategyStudio.tradesTable.noSignals', 'No trade signals generated for this backtest dataset.')}</span>
                                        )}
                                    </div>
                                </td>
                            </tr>
                        ) : (
                            displayedTrades.map((t, idx) => {
                                const pnlNum = Number(t?.pnl) || 0;
                                const isWin = pnlNum > 0;
                                const side = String(t?.side || 'BUY').toUpperCase();
                                const isBuy = side === 'BUY';
                                const trigger = String(t?.trigger || (isWin ? 'TARGET' : 'STOPLOSS')).toUpperCase();
                                const triggerClass = trigger.includes('TARGET') || trigger.includes('TP')
                                    ? styles.target
                                    : trigger.includes('STOPLOSS') || trigger.includes('SL') || trigger.includes('TRAILING')
                                    ? styles.stoploss
                                    : '';

                                return (
                                    <tr key={t?.index || idx + 1}>
                                        <td className={styles.indexCell}>{t?.index || idx + 1}</td>
                                        <td>{t?.entryDate || '—'}</td>
                                        <td>{formatPrice(t?.entryPrice)}</td>
                                        <td>{t?.exitDate || '—'}</td>
                                        <td>{formatPrice(t?.exitPrice)}</td>
                                        <td>
                                            <span className={isBuy ? styles.badgeBuy : styles.badgeSell}>
                                                {isBuy ? tx('strategyStudio.tradesTable.buy', 'BUY') : side === 'SELL' ? tx('strategyStudio.tradesTable.sell', 'SELL') : side}
                                            </span>
                                        </td>
                                        <td>
                                            <span className={`${styles.badgeTrigger} ${triggerClass}`}>
                                                {triggerLabel(trigger)}
                                            </span>
                                        </td>
                                        <td className={isWin ? styles.pnlWin : styles.pnlLoss}>
                                            {formatPnL(pnlNum)}
                                        </td>
                                        <td className={styles.balanceCell}>
                                            {formatBalance(t?.runningBalance)}
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
            {filteredTrades.length > visibleCount && (
                <div style={{ textAlign: 'center', padding: '12px 0' }}>
                    <button
                        type="button"
                        className={styles.filterBtn}
                        onClick={() => setVisibleCount(prev => prev + 100)}
                    >
                        {tx('strategyStudio.tradesTable.loadMore', 'Load More Trades ({{shown}} of {{total}})', { shown: visibleCount, total: filteredTrades.length })}
                    </button>
                </div>
            )}
        </div>
    );
}
