'use client';
import React from 'react';
import styles from '../aiSnapDashboard.module.scss';
import { ClockIcon, TrendingUpIcon, TrendingDownIcon, ActivityIcon, CheckCircle2Icon } from '@/icons/aiSnapIcons';
import { useLanguage } from '@/context/LanguageContext';
import { getTradeSnapText } from '../utils/tradeSnapTranslations';

function formatCurrentAssetPrice(price, symbol) {
    if (price === null || price === undefined || price === '—' || price === '-') return '—';
    const raw = String(price).trim();
    if (!raw) return '—';

    const cleanNumStr = raw.replace(/[$,\s]/g, '');
    const num = parseFloat(cleanNumStr);
    if (isNaN(num)) return raw.startsWith('$') ? raw : `$${raw}`;

    const s = String(symbol || '').toUpperCase();
    const isGold = s.includes('XAU') || s.includes('GOLD');
    const isJpy = s.endsWith('JPY');
    const isForex = !isGold && !isJpy && s.length === 6;

    // Currency prefix: Gold / Crypto / Stocks usually show $, but Forex pairs (EURUSD, GBPUSD, etc.) are exchange rate ratios and should not have $!
    const prefix = isForex || isJpy ? '' : '$';

    if (cleanNumStr.includes('.')) {
        const decPart = cleanNumStr.split('.')[1];
        if (/^0+$/.test(decPart)) {
            const dec = isGold ? 2 : (isJpy ? 3 : (isForex ? 5 : 2));
            return `${prefix}${num.toFixed(dec)}`;
        }
        const dec = Math.min(Math.max(decPart.length, 2), 5);
        return `${prefix}${num.toFixed(dec)}`;
    }

    const dec = isGold ? 2 : (isJpy ? 3 : (isForex ? 5 : 2));
    return `${prefix}${num.toFixed(dec)}`;
}

export default function AnalysisSummaryHeader({
    symbol,
    timeframe,
    currentPrice,
    volume,
    change,
    isChartValid,
    onOpenTimeframeModal,
    onDownloadPdf,
    isExporting,
    activeLang = 'en'
}) {
    const { t } = useLanguage();
    const isChangePositive = typeof change === 'string' ? !change.startsWith('-') : change >= 0;
    const formattedPrice = formatCurrentAssetPrice(currentPrice, symbol);

    return (
        <div className={styles.summaryHeaderGrid}>
            {/* Top Bar: Symbol Title + Timeframe + Validation Badge */}
            <div className={styles.symbolBadgeWrap}>
                <h1 className={styles.symbolTitle}>{symbol || 'USDCHF'}</h1>
                <button
                    type="button"
                    className={styles.timeframePill}
                    onClick={onOpenTimeframeModal}
                    title={getTradeSnapText('Click to change analysis timeframe horizon', activeLang)}
                >
                    <ClockIcon size={13} /> {timeframe || '15M'}
                </button>
                {isChartValid !== undefined && (
                    <span className={`${styles.validChartBadge} ${isChartValid ? styles.validGreen : styles.validRed}`}>
                        <CheckCircle2Icon size={12} /> {isChartValid ? getTradeSnapText('Valid Chart', activeLang) : getTradeSnapText('Invalid Chart', activeLang)}
                    </span>
                )}
            </div>

            {/* Middle Focus Block: Current Price */}
            <div className={styles.priceHeroBlock}>
                <div className={styles.priceHeroLabel}>{getTradeSnapText('CURRENT ASSET PRICE', activeLang)}</div>
                <div className={styles.priceHeroValueRow}>
                    <span className={styles.priceHeroMainVal}>{formattedPrice}</span>
                    <span className={styles.liveStatusTag}>
                        <span className={styles.livePulseDot} /> {getTradeSnapText('LIVE', activeLang)}
                    </span>
                </div>
            </div>

            {/* Bottom Metrics Row: Uniform 3-Box Grid */}
            <div className={styles.summaryMetricsGrid}>
                <div className={styles.metricBox}>
                    <span className={styles.metricLabel}>{getTradeSnapText('VOLUME', activeLang)}</span>
                    <span className={styles.metricVal}>{volume || '—'}</span>
                </div>

                <div className={styles.metricBox}>
                    <span className={styles.metricLabel}>{getTradeSnapText('24H CHANGE', activeLang)}</span>
                    <div className={`${styles.changeBadge} ${isChangePositive ? styles.changeGreen : styles.changeRed}`}>
                        {isChangePositive ? <TrendingUpIcon size={13} /> : <TrendingDownIcon size={13} />}
                        <span>{change || '-0.04%'}</span>
                    </div>
                </div>

                <div className={styles.metricBox}>
                    <span className={styles.metricLabel}>{getTradeSnapText('MARKET FREQUENCY', activeLang)}</span>
                    <span className={styles.metricVal}>
                        <ActivityIcon size={14} /> {getTradeSnapText('Realtime AI', activeLang)}
                    </span>
                </div>
            </div>
        </div>
    );
}
