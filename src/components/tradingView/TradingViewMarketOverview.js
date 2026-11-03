'use client';

import React, { useState, useEffect, useRef, memo } from 'react';
import { useRouter } from 'next/navigation';
import { useTheme } from '@/context/ThemeContext';
import { useTradingViewWatchlistQuotes } from './useTradingViewLivePrice';
import InstrumentIcon from '@/rendering/dashboard/components/InstrumentIcon';
import styles from './tradingView.module.scss';

const DEFAULT_PAIRS = [
    { symbol: 'XAUUSD', name: 'XAU/USD', desc: 'Gold / US Dollar' },
    { symbol: 'EURUSD', name: 'EUR/USD', desc: 'EUR / USD' },
    { symbol: 'GBPUSD', name: 'GBP/USD', desc: 'GBP / USD' },
    { symbol: 'GBPJPY', name: 'GBP/JPY', desc: 'GBP / JPY' },
    { symbol: 'EURJPY', name: 'EUR/JPY', desc: 'EUR / JPY' },
    { symbol: 'USDCAD', name: 'USD/CAD', desc: 'USD / CAD' }
];

function formatDisplayPrice(price, symbol) {
    if (typeof price !== 'number' || isNaN(price) || price <= 0) return '—';
    const s = String(symbol || '').toUpperCase();
    if (s.includes('XAU') || s.includes('GOLD')) return price.toFixed(3);
    if (s.includes('JPY')) return price.toFixed(3);
    return price.toFixed(5);
}

const MarketRowItem = memo(function MarketRowItem({ item, quote, router }) {
    const [tickDirection, setTickDirection] = useState(null);
    const prevPriceRef = useRef(quote?.price || 0);
    const flashTimerRef = useRef(null);

    const price = quote?.price || 0;

    useEffect(() => {
        if (price > 0 && prevPriceRef.current > 0 && price !== prevPriceRef.current) {
            setTickDirection(price > prevPriceRef.current ? 'up' : 'down');
            if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
            flashTimerRef.current = setTimeout(() => setTickDirection(null), 450);
        }
        if (price > 0) {
            prevPriceRef.current = price;
        }
    }, [price]);

    const changePct = typeof quote?.changePercent === 'number' ? quote.changePercent : 0;
    const changeAbs = typeof quote?.changeAbs === 'number' ? quote.changeAbs : 0;
    const isPositive = quote?.isUp ?? (changePct >= 0);
    const sign = isPositive ? '+' : '';

    return (
        <div
            className={styles.marketRow}
            onClick={() => router.push(`/en/ai-assistant?pair=${item.symbol}`)}
        >
            {/* 1. Instrument Column */}
            <div className={styles.rowColInstrument}>
                <div className={styles.instrumentIconWrap}>
                    <InstrumentIcon symbol={item.symbol} />
                </div>
                <div className={styles.instrumentTextStack}>
                    <span className={styles.instrumentTicker}>{item.symbol}</span>
                    <span className={styles.instrumentDesc}>{item.desc}</span>
                </div>
            </div>

            {/* 2. Price Column (Moved to middle!) */}
            <div className={styles.rowColPrice}>
                <span className={`${styles.priceValue} ${tickDirection === 'up' ? styles.priceUp : tickDirection === 'down' ? styles.priceDown : ''}`}>
                    {price > 0 ? formatDisplayPrice(price, item.symbol) : '—'}
                </span>
            </div>

            {/* 3. 24h Change Column */}
            <div className={styles.rowColChange}>
                <span className={isPositive ? styles.changeBadgeUp : styles.changeBadgeDown}>
                    {sign}{changePct.toFixed(2)}%
                </span>
                <span className={`${styles.changeAbsText} ${isPositive ? styles.changeTextUp : styles.changeTextDown}`}>
                    {sign}{formatDisplayPrice(Math.abs(changeAbs), item.symbol)}
                </span>
            </div>
        </div>
    );
});

function TradingViewMarketOverviewComponent({
    height = 'auto',
    className = '',
    style = {}
}) {
    const router = useRouter();
    const { theme } = useTheme();
    const isLight = theme === 'light';
    const { quotes } = useTradingViewWatchlistQuotes();

    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (quotes && Object.keys(quotes).length >= 4) {
            const timer = setTimeout(() => setIsLoading(false), 250);
            return () => clearTimeout(timer);
        }
        const timer = setTimeout(() => setIsLoading(false), 1800);
        return () => clearTimeout(timer);
    }, [quotes]);

    const heightStyle = typeof height === 'number' ? `${height}px` : height;

    return (
        <div
            className={`${styles.chartWrapper} ${styles.marketOverviewWrapper || ''} ${isLight ? styles.lightTheme : ''} ${className}`}
            style={{
                height: heightStyle,
                minHeight: typeof height === 'number' ? `${height}px` : 'auto',
                flex: 'none',
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                ...style
            }}
        >
            {/* Table Row Skeleton Overlay while connecting */}
            <div
                className={`${styles.tableSkeletonOverlay} ${isLight ? styles.skeletonLight : ''} ${!isLoading ? styles.skeletonHidden : ''}`}
                aria-hidden={!isLoading}
            >
                {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <div className={styles.tableSkeletonRow} key={idx}>
                        <div className={styles.skeletonInstrumentCol}>
                            <div className={`${styles.skeletonIcon} ${styles.skeletonPulse}`} />
                            <div className={styles.skeletonTextStack}>
                                <div
                                    className={`${styles.skeletonTicker} ${styles.skeletonPulse}`}
                                    style={{ width: idx % 2 === 0 ? '62px' : '70px' }}
                                />
                                <div
                                    className={`${styles.skeletonSub} ${styles.skeletonPulse}`}
                                    style={{ width: idx % 2 === 0 ? '88px' : '98px' }}
                                />
                            </div>
                        </div>
                        <div className={styles.skeletonPriceCol}>
                            <div
                                className={`${styles.skeletonPrice} ${styles.skeletonPulse}`}
                                style={{ width: idx === 0 ? '78px' : '64px' }}
                            />
                        </div>
                        <div className={styles.skeletonChangeCol}>
                            <div className={`${styles.skeletonChangeBadge} ${styles.skeletonPulse}`} />
                        </div>
                    </div>
                ))}
            </div>

            {/* Native Real-time Market Overview Rows (Price in Middle!) */}
            <div className={styles.marketTableContainer}>
                {DEFAULT_PAIRS.map((item) => {
                    const quote = quotes[item.symbol] || quotes[item.name] || quotes[`OANDA:${item.symbol}`] || quotes[`FX:${item.symbol}`];
                    return (
                        <MarketRowItem
                            key={item.symbol}
                            item={item}
                            quote={quote}
                            router={router}
                        />
                    );
                })}
            </div>
        </div>
    );
}

export const TradingViewMarketOverview = memo(TradingViewMarketOverviewComponent);
export default TradingViewMarketOverview;
