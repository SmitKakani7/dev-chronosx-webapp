'use client';

import React, { useState, useEffect, useRef, memo } from 'react';
import styles from './aiStrategy.module.scss';
import { SearchIcon } from '@/icons/aiStrategyIcons';
import { useLanguage } from '@/context/LanguageContext';
import { useTradingViewWatchlistQuotes } from '@/components/tradingView';

const PAIRS = [
    "XAU/USD",
    "EUR/USD",
    "GBP/USD",
    "GBP/JPY",
    "EUR/JPY",
    "USD/CAD"
];

function formatPairPrice(price, symbol) {
    if (price === undefined || price === null || isNaN(price)) return '-';
    const num = Number(price);
    const symUpper = (symbol || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (symUpper.includes('XAU') || symUpper.includes('GOLD')) {
        return num.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    }
    if (symUpper.endsWith('JPY')) {
        return num.toFixed(3);
    }
    if (symUpper === 'EURUSD' || symUpper === 'GBPUSD' || symUpper === 'USDCAD') {
        return num.toFixed(5);
    }
    return num < 10 ? num.toFixed(5) : num.toFixed(2);
}

// Watchlist item with real-time direct TradingView price quote
const WatchlistItem = memo(({ pair, quote, isActive, onClick }) => {
    const [tickClass, setTickClass] = useState('normal');
    const prevPriceRef = useRef(0);

    const price = quote?.price;

    useEffect(() => {
        if (!price) return;
        const prev = prevPriceRef.current;
        if (prev > 0 && price !== prev) {
            setTickClass(price > prev ? 'upTick' : 'downTick');
            const timer = setTimeout(() => setTickClass('normal'), 600);
            return () => clearTimeout(timer);
        }
        prevPriceRef.current = price;
    }, [price]);

    if (!quote || quote.price === undefined || quote.price === null) {
        return (
            <div
                onClick={onClick}
                className={`${styles.quoteWatchlistItem} ${styles.watchlistSkeletonItem} ${isActive ? styles.quoteActiveItem : ''}`}
            >
                <div className={styles.quoteItemLeft}>
                    <span className={styles.quoteSymbolName}>{pair}</span>
                </div>
                <div className={styles.quoteItemRight}>
                    <div className={`${styles.skeletonPulse} ${styles.skelPrice}`} />
                    <div className={`${styles.skeletonPulse} ${styles.skelPct}`} />
                </div>
            </div>
        );
    }

    const changePct = Number(quote.changePercent || 0);
    const isNegative = changePct < 0;
    const isPositive = changePct >= 0;

    const formattedPrice = formatPairPrice(quote.price, pair);

    const pctClass = isNegative ? styles.pctDown : styles.pctUp;
    const priceClass = isNegative ? styles.priceDown : styles.priceUp;
    const rowToneClass = isNegative ? styles.rowBearish : styles.rowBullish;

    return (
        <div
            onClick={onClick}
            className={`${styles.quoteWatchlistItem} ${rowToneClass} ${isActive ? styles.quoteActiveItem : ''} ${tickClass === 'upTick' ? styles.itemUpTick : tickClass === 'downTick' ? styles.itemDownTick : ''}`}
        >
            <div className={styles.quoteItemLeft}>
                <span className={styles.quoteSymbolName}>{pair}</span>
            </div>

            <div className={styles.quoteItemRight}>
                <span className={`${styles.quotePrice} ${priceClass}`}>{formattedPrice}</span>
                <span className={`${styles.quoteChangePct} ${pctClass}`}>
                    {`${isPositive ? '+' : ''}${changePct.toFixed(2)}%`}
                </span>
            </div>
        </div>
    );
});

WatchlistItem.displayName = 'WatchlistItem';

export default function WatchlistPanel({ selectedSymbol, onSelectSymbol, globalTimeframe, addLog, activeAnalysis, onActivePriceUpdate }) {
    const { t } = useLanguage();
    const [searchQuery, setSearchQuery] = useState('');
    const { quotes } = useTradingViewWatchlistQuotes({ pollInterval: 800 });

    // Sync selected symbol's direct TradingView price to the strategy chart header and OHLC analysis
    useEffect(() => {
        if (!selectedSymbol || !onActivePriceUpdate) return;
        const q = quotes[selectedSymbol];
        if (q && q.price) {
            onActivePriceUpdate({
                symbol: selectedSymbol,
                price: q.price,
                open: q.open,
                high: q.high,
                low: q.low,
                close: q.price,
                change: q.changeAbs,
                changePct: q.changePercent
            });
        }
    }, [selectedSymbol, quotes, onActivePriceUpdate]);

    const filteredPairs = PAIRS.filter(pair =>
        pair.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className={styles.watchlistPanel}>
            {/* Watchlist Header */}
            <div className={styles.watchlistHeader}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                    <h3>{t('aiStrategy.watchlistTitle', 'Watchlist')}</h3>
                    <span style={{
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        backgroundColor: 'rgba(16, 185, 129, 0.12)',
                        color: '#10b981',
                        border: '1px solid rgba(16, 185, 129, 0.25)'
                    }}>
                        <span style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: '#10b981',
                            boxShadow: '0 0 6px #10b981'
                        }} />
                        {t('aiStrategy.watchlistPanel.liveFeed', 'TradingView Live Feed')}
                    </span>
                </div>
            </div>

            {/* Search Box */}
            <div className={styles.watchlistSearchContainer}>
                <SearchIcon className={styles.searchIcon} />
                <input
                    type="text"
                    placeholder={t('aiStrategy.searchPairs', 'Search pairs...')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={styles.watchlistSearchInput}
                />
                {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className={styles.searchClearBtn}>×</button>
                )}
            </div>

            {/* Quote Columns Header */}
            <div className={styles.quoteColumnHeader}>
                <div className={styles.colHeaderLeft}>
                    <span>{t('aiStrategy.colSymbol', 'Symbol')}</span>
                </div>
                <div className={styles.colHeaderRight}>
                    <span className={styles.colHeaderPrice}>{t('aiStrategy.colPrice', 'Price')}</span>
                </div>
            </div>

            {/* Pairs Quote List */}
            <div className={styles.watchlistItemsList}>
                {filteredPairs.length > 0 ? (
                    filteredPairs.map(pair => {
                        const isSelected = selectedSymbol
                            ? pair.replace('/', '').replace(' ', '').toUpperCase() === selectedSymbol.replace('/', '').replace(' ', '').toUpperCase()
                            : false;

                        return (
                            <WatchlistItem
                                key={pair}
                                pair={pair}
                                quote={quotes[pair]}
                                isActive={isSelected}
                                onClick={() => onSelectSymbol(pair)}
                            />
                        );
                    })
                ) : (
                    <div className={styles.noPairsFound}>{t('aiStrategy.watchlistPanel.noPairsMatch', 'No pairs match "{{query}}"', { query: searchQuery })}</div>
                )}
            </div>
        </div>
    );
}
