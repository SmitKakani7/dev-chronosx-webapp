'use client';

import React, { memo } from 'react';
import styles from './aiStrategy.module.scss';
import { useTheme } from '@/context/ThemeContext';
import { TradingViewChart } from '@/components/tradingView/TradingViewChart';

const DEFAULT_AI_STRATEGY_STUDIES = Object.freeze([]);

function ChartPanelComponent({
    symbol = 'XAU/USD',
    strategyId,
    timeframe = '1H',
    nearestSupport,
    nearestResistance,
    onRefreshNeeded,
    livePriceInfo
}) {
    const { theme } = useTheme();
    const isDark = theme !== 'light';

    return (
        <div className={styles.chartPanel}>
            {/* Header: Pair, Timeframe badge, Live Feed status */}
            <div className={styles.chartPanelHeader}>
                <div className={styles.chartTitleArea}>
                    <h3>{symbol}</h3>
                    <span className={styles.chartTimeframeBadge}>{timeframe}</span>
                </div>

                {nearestSupport && nearestResistance && (
                    <div className={styles.chartHeaderOHLCInfo}>
                        <div className={styles.ohlcItem}>
                            <span className={styles.ohlcLabel}>R:</span>
                            <span className={`${styles.ohlcValue} ${styles.itemBearish}`}>
                                {Number(nearestResistance).toFixed(2)}
                            </span>
                        </div>
                        <div className={styles.ohlcItem}>
                            <span className={styles.ohlcLabel}>S:</span>
                            <span className={`${styles.ohlcValue} ${styles.itemBullish}`}>
                                {Number(nearestSupport).toFixed(2)}
                            </span>
                        </div>
                    </div>
                )}
            </div>

            {/* TradingView Interactive Chart */}
            <div
                className={styles.chartCanvasContainer}
                style={{
                    minHeight: '440px',
                    height: '100%',
                    position: 'relative',
                    display: 'flex',
                    flexDirection: 'column'
                }}
            >
                <TradingViewChart
                    symbol={symbol}
                    interval={timeframe}
                    height="100%"
                    hideTopToolbar={false}
                    hideSideToolbar={false}
                    hideLegend={false}
                    allowSymbolChange={false}
                    studies={DEFAULT_AI_STRATEGY_STUDIES}
                />
            </div>
        </div>
    );
}

export const ChartPanel = memo(ChartPanelComponent);
export default ChartPanel;
