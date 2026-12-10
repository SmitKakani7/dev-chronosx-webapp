'use client';

import React, { useMemo } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import BacktestCandlestickChart from './BacktestCandlestickChart';
import BacktestCharts from './BacktestCharts';
import TradesTable from './TradesTable';
import {
    CoinsCapitalIcon,
    ChartTrendIcon,
    RefreshResetIcon,
    SlidersTuneIcon,
    LightningIcon
} from './StudioIcons';

export default function BacktestResultsView({
    results,
    roundTrips,
    initialCapital = 10000,
    symbol = 'EURUSD',
    interval = '15min',
    quantity = 0.01,
    loading = false
}) {
    const { t } = useLanguage();
    const isLoading = loading || !results;
    const effectiveInterval = results?.execution_interval || results?.executed_payload?.interval || interval;

    if (isLoading) {
        return (
            <div className={styles.resultsContainer}>
                {/* Row 1: KPI Skeleton Cards */}
                <div className={styles.kpiGrid}>
                    {[
                        { label: t('strategyStudio.backtestResultsView.trades', 'Trades'), icon: <RefreshResetIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.winRate', 'Win Rate'), icon: <ChartTrendIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.netPnl', 'Net PnL'), icon: <CoinsCapitalIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.return', 'Return'), icon: <ChartTrendIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.profitFactor', 'Profit Factor'), icon: <SlidersTuneIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.maxDd', 'Max DD'), icon: <ChartTrendIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.wins', 'Wins'), icon: <ChartTrendIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.losses', 'Losses'), icon: <ChartTrendIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.expectancy', 'Expectancy'), icon: <CoinsCapitalIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.avgWin', 'Avg Win'), icon: <CoinsCapitalIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.avgLoss', 'Avg Loss'), icon: <CoinsCapitalIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.sharpe', 'Sharpe'), icon: <SlidersTuneIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.maxGainLoss', 'Max Gain / Loss'), icon: <SlidersTuneIcon size={14} color="#18C98B" /> },
                        { label: t('strategyStudio.backtestResultsView.executionStreaks', 'Execution Streaks'), icon: <LightningIcon size={14} color="#18C98B" /> }
                    ].map((card, idx) => (
                        <div key={idx} className={styles.kpiCard}>
                            <div className={styles.kpiLabel}>
                                <span>{card.label}</span>
                                {card.icon}
                            </div>
                            <div className={styles.kpiValue} style={{ color: '#64748B', opacity: 0.6, fontSize: '18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <span className={styles.liveIndicatorPulse} style={{ display: 'inline-block' }} />
                                {t('strategyStudio.backtestResultsView.loading', 'Loading...')}
                            </div>
                            <div className={styles.kpiSub}>
                                {t('strategyStudio.backtestResultsView.synchronizing', 'Synchronizing dataset')}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Row 2: Market Data & Executions (Candlestick Loader Skeleton) */}
                <BacktestCandlestickChart
                    results={null}
                    roundTrips={[]}
                    symbol={symbol}
                    interval={effectiveInterval}
                    quantity={quantity}
                    capital={initialCapital}
                />

                {/* Row 3: Performance Charts Loader */}
                <BacktestCharts
                    results={null}
                    roundTrips={[]}
                    initialCapital={initialCapital}
                    wins={0}
                    losses={0}
                />
            </div>
        );
    }

    const stats = results?.stats || {};
    const safeTrips = Array.isArray(roundTrips) ? roundTrips : [];

    // Single-pass O(N) memoized metric computation to eliminate multiple array allocations and passes
    const tripsMetrics = useMemo(() => {
        let winCount = 0;
        let lossCount = 0;
        let totalPnl = 0;
        let sumWin = 0;
        let sumLoss = 0;
        let maxG = 0;
        let maxL = 0;

        for (let i = 0; i < safeTrips.length; i++) {
            const pnl = Number(safeTrips[i]?.pnl) || 0;
            totalPnl += pnl;
            if (pnl > 0) {
                winCount++;
                sumWin += pnl;
                if (pnl > maxG) maxG = pnl;
            } else {
                lossCount++;
                sumLoss += Math.abs(pnl);
                if (Math.abs(pnl) > maxL) maxL = Math.abs(pnl);
            }
        }

        return {
            wins: winCount,
            losses: lossCount,
            totalPnL: totalPnl,
            avgWin: winCount > 0 ? sumWin / winCount : 0,
            avgLoss: lossCount > 0 ? sumLoss / lossCount : 0,
            maxGain: maxG,
            maxLoss: maxL
        };
    }, [safeTrips]);
    
    // Total completed trades: extract from top-level, stats, or safeTrips
    const totalCompleted = Number(
        results?.total_trades ?? 
        stats?.trades ?? 
        stats?.total_trades ?? 
        safeTrips.length ?? 
        0
    );

    // Wins and Losses
    const wins = Number(
        results?.wins ?? 
        stats?.win ?? 
        stats?.wins ?? 
        (safeTrips.length > 0 ? tripsMetrics.wins : 0)
    );

    const losses = Number(
        results?.losses ?? 
        stats?.loss ?? 
        stats?.losses ?? 
        (safeTrips.length > 0 ? tripsMetrics.losses : 0)
    );

    // Total PnL
    const rawPnL = results?.pnl ?? results?.net_profit ?? stats?.pnl ?? (safeTrips.length > 0 ? tripsMetrics.totalPnL : 0);
    const totalPnL = parseFloat(Number(rawPnL || 0).toFixed(2));

    // PnL percentage
    const rawPnLPct = results?.pnl_percentage ?? stats?.pnl_percentage ?? (initialCapital > 0 ? (totalPnL / initialCapital) * 100 : 0);
    const pnlPercent = parseFloat(Number(rawPnLPct || 0).toFixed(2));

    // Win rate
    const rawWinRate = results?.win_rate ?? stats?.win_rate ?? (totalCompleted > 0 ? ((wins / totalCompleted) * 100) : 0);
    const winRate = parseFloat(Number(rawWinRate || 0).toFixed(2));

    // Profit factor
    const profitFactor = Number(results?.profit_factor ?? stats?.profit_factor ?? 0);

    // Max Drawdown %
    const maxDrawdown = Number(results?.max_drawdown_percentage ?? stats?.max_drawdown_percentage ?? stats?.max_drawdown ?? 0);

    // Expectancy
    const expectancy = Number(stats?.expectancy ?? results?.expectancy ?? (totalCompleted > 0 ? totalPnL / totalCompleted : 0));

    // Average Win & Average Loss
    const avgWin = Math.abs(Number(stats?.avg_win ?? results?.avg_win ?? tripsMetrics.avgWin));
    const avgLoss = Math.abs(Number(stats?.avg_loss ?? results?.avg_loss ?? tripsMetrics.avgLoss));

    // Sharpe ratio
    const sharpeRatio = Number(stats?.sharpe_ratio ?? results?.sharpe_ratio ?? 0);

    // Max Gain & Max Loss
    const maxGain = Number(
        results?.max_gain ?? 
        stats?.max_gain ?? 
        (safeTrips.length > 0 ? tripsMetrics.maxGain : 0)
    );

    const maxLoss = Math.abs(Number(
        results?.max_loss ?? 
        stats?.max_loss ?? 
        (safeTrips.length > 0 ? tripsMetrics.maxLoss : 0)
    ));

    // Streaks
    const winStreak = Number(results?.win_streak ?? stats?.win_streak ?? 0);
    const lossStreak = Number(results?.loss_streak ?? stats?.loss_streak ?? 0);

    return (
        <div className={styles.resultsContainer} data-lenis-prevent="true">
            {/* Row 1: KPI Cards */}
            <div className={styles.kpiGrid}>
                {/* 1. Trades */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.trades', 'Trades')}</span>
                        <RefreshResetIcon size={14} color="#18C98B" />
                    </div>
                    <div className={styles.kpiValue}>
                        {totalCompleted}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.executions', 'Executions')}
                    </div>
                </div>

                {/* 2. Win Rate */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.winRate', 'Win Rate')}</span>
                        <ChartTrendIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${winRate >= 50 ? styles.positive : styles.negative}`}>
                        {winRate.toFixed(2)}%
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.winsLosses', '{{w}}W / {{l}}L', { w: wins, l: losses })}
                    </div>
                </div>

                {/* 3. Net PnL */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.netPnl', 'Net PnL')}</span>
                        <CoinsCapitalIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${totalPnL >= 0 ? styles.positive : styles.negative}`}>
                        {totalPnL >= 0 
                            ? `+$${totalPnL.toFixed(2)}` 
                            : `-$${Math.abs(totalPnL).toFixed(2)}`}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.netProfitLoss', 'Net profit / loss')}
                    </div>
                </div>

                {/* 4. Return */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.return', 'Return')}</span>
                        <ChartTrendIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${pnlPercent >= 0 ? styles.positive : styles.negative}`}>
                        {pnlPercent >= 0 
                            ? `+${pnlPercent.toFixed(2)}%` 
                            : `-${Math.abs(pnlPercent).toFixed(2)}%`}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.returnOnCapital', 'Return on capital')}
                    </div>
                </div>

                {/* 5. Profit Factor */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.profitFactor', 'Profit Factor')}</span>
                        <SlidersTuneIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${profitFactor >= 1.0 ? styles.positive : (profitFactor > 0 ? styles.negative : '')}`}>
                        {profitFactor.toFixed(2)}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.grossRatio', 'Gross P / L ratio')}
                    </div>
                </div>

                {/* 6. Max DD */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.maxDd', 'Max DD')}</span>
                        <ChartTrendIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.negative}`}>
                        {maxDrawdown.toFixed(2)}%
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.peakToTrough', 'Peak-to-trough')}
                    </div>
                </div>

                {/* 7. Wins */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.wins', 'Wins')}</span>
                        <ChartTrendIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.positive}`}>
                        {wins}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.profitableTrades', 'Profitable trades')}
                    </div>
                </div>

                {/* 8. Losses */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.losses', 'Losses')}</span>
                        <ChartTrendIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.negative}`}>
                        {losses}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.unprofitableTrades', 'Unprofitable trades')}
                    </div>
                </div>

                {/* 9. Expectancy */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.expectancy', 'Expectancy')}</span>
                        <CoinsCapitalIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${expectancy >= 0 ? styles.positive : styles.negative}`}>
                        {expectancy >= 0 
                            ? `+$${expectancy.toFixed(2)}` 
                            : `-$${Math.abs(expectancy).toFixed(2)}`}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.perTradeAverage', 'Per trade average')}
                    </div>
                </div>

                {/* 10. Avg Win */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.avgWin', 'Avg Win')}</span>
                        <CoinsCapitalIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.positive}`}>
                        +${avgWin.toFixed(2)}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.winningAverage', 'Winning average')}
                    </div>
                </div>

                {/* 11. Avg Loss */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.avgLoss', 'Avg Loss')}</span>
                        <CoinsCapitalIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.negative}`}>
                        -${avgLoss.toFixed(2)}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.losingAverage', 'Losing average')}
                    </div>
                </div>

                {/* 12. Sharpe */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.sharpe', 'Sharpe')}</span>
                        <SlidersTuneIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${sharpeRatio >= 1.0 ? styles.positive : (sharpeRatio < 0 ? styles.negative : '')}`}>
                        {sharpeRatio.toFixed(2)}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.riskAdjusted', 'Risk-adjusted')}
                    </div>
                </div>

                {/* 13. Max Gain / Loss */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.maxGainLoss', 'Max Gain / Loss')}</span>
                        <SlidersTuneIcon size={14} color="#18C98B" />
                    </div>
                    <div className={styles.kpiValue}>
                        <span style={{ color: '#10B981' }}>+${maxGain.toFixed(2)}</span>
                        <span style={{ opacity: 0.55, margin: '0 4px' }}>/</span>
                        <span style={{ color: '#F43F5E' }}>-${maxLoss.toFixed(2)}</span>
                    </div>
                    <div className={styles.kpiSub}>
                        Best / Worst trade
                    </div>
                </div>

                {/* 14. Execution Streaks */}
                <div className={styles.kpiCard}>
                    <div className={styles.kpiLabel}>
                        <span>{t('strategyStudio.backtestResultsView.executionStreaks', 'Execution Streaks')}</span>
                        <LightningIcon size={14} color="#18C98B" />
                    </div>
                    <div className={`${styles.kpiValue} ${styles.positive}`}>
                        {t('strategyStudio.backtestResultsView.winStreak', '{{n}} Wins', { n: winStreak })}
                    </div>
                    <div className={styles.kpiSub}>
                        {t('strategyStudio.backtestResultsView.lossStreakMax', '{{n}} Losses max', { n: lossStreak })}
                    </div>
                </div>
            </div>

            {/* Row 2: Market Data & Executions (Candlestick Chart with Entry/Exit Markers) */}
            <BacktestCandlestickChart
                results={results}
                roundTrips={roundTrips}
                symbol={symbol}
                interval={effectiveInterval}
                quantity={quantity}
                capital={initialCapital}
            />

            {/* Row 3: Performance Charts */}
            <BacktestCharts
                results={results}
                roundTrips={roundTrips}
                initialCapital={initialCapital}
                wins={wins}
                losses={losses}
                totalPnL={totalPnL}
                totalTrades={totalCompleted}
            />

            {/* Row 4: Trades Table */}
            <TradesTable
                roundTrips={roundTrips}
                totalTrades={totalCompleted}
                wins={wins}
                losses={losses}
            />
        </div>
    );
}
