'use client';
import React from 'react';
import { getMarketStatusColor } from '@/lib/marketStatusColors';
import styles from '../aiSnapDashboard.module.scss';
import { ActivityIcon, TrendingUpIcon, TrendingDownIcon } from '@/icons/aiSnapIcons';
import { useLanguage } from '@/context/LanguageContext';
import { getTradeSnapText } from '../utils/tradeSnapTranslations';

export default function LiveIndicatorsGrid({ liveIndicators, marketAssessment, activeLang = 'en' }) {
    const { t } = useLanguage();
    const rsi = liveIndicators?.rsi || { period: 14, label: 'Neutral', value: 38.73 };
    const macd = liveIndicators?.macd || { label: 'Bearish', value: -0.0021 };
    const atr = liveIndicators?.atr || { period: 14, label: 'Low Volatility', value: 0.0045 };
    const ema = liveIndicators?.ema || { period: 50, label: 'Mixed', value: 0.8077 };

    const getIndicatorBadgeStyle = (label = '') => {
        const l = String(label).toLowerCase();
        if (l.includes('bull') || l.includes('high') || l.includes('overbought')) return styles.badgeGreen;
        if (l.includes('bear') || l.includes('low') || l.includes('oversold')) return styles.badgeRed;
        return styles.badgeAmber;
    };

    return (
        <div className={styles.liveIndicatorsSection}>
            <div className={styles.sectionHeaderRow}>
                <div className={styles.sectionTitleWrap}>
                    <ActivityIcon size={18} className={styles.sectionTitleIcon} />
                    <h3>{t('tradeSnap.liveIndicatorsGrid.liveIndicatorsMarketAssessment', 'Live Indicators & Market Assessment')}</h3>
                </div>
                {marketAssessment?.strength && (
                    <span className={styles.strengthBadge}>
                        {t('tradeSnap.liveIndicatorsGrid.marketStrength', 'Market Strength:')} <strong>{getTradeSnapText(marketAssessment.strength, activeLang)}</strong> (<span style={{ color: getMarketStatusColor(marketAssessment.momentum) }}>{marketAssessment.momentum ? getTradeSnapText(marketAssessment.momentum, activeLang) : t('tradeSnap.liveIndicatorsGrid.normal', 'Normal')}</span> {t('tradeSnap.liveIndicatorsGrid.momentum', 'Momentum')})
                    </span>
                )}
            </div>

            <div className={styles.indicatorsGrid}>
                {/* RSI Card */}
                <div className={styles.indicatorCard}>
                    <div className={styles.indicatorCardTop}>
                        <span className={styles.indicatorName}>RSI ({rsi.period || 14})</span>
                        <span className={`${styles.statusBadge} ${getIndicatorBadgeStyle(rsi.label)}`}>
                            {getTradeSnapText(rsi.label, activeLang)}
                        </span>
                    </div>
                    <div className={styles.indicatorValue}>{rsi.value}</div>
                    <div className={styles.indicatorSubLabel}>{t('tradeSnap.liveIndicatorsGrid.relativeStrengthIndex', 'Relative Strength Index')}</div>
                </div>

                {/* MACD Card */}
                <div className={styles.indicatorCard}>
                    <div className={styles.indicatorCardTop}>
                        <span className={styles.indicatorName}>{t('tradeSnap.liveIndicatorsGrid.macdHistogram', 'MACD Histogram')}</span>
                        <span className={`${styles.statusBadge} ${getIndicatorBadgeStyle(macd.label)}`}>
                            {getTradeSnapText(macd.label, activeLang)}
                        </span>
                    </div>
                    <div className={styles.indicatorValue}>{macd.value}</div>
                    <div className={styles.indicatorSubLabel}>{t('tradeSnap.liveIndicatorsGrid.signalLineHistogramCrossover', 'Signal Line Histogram Crossover')}</div>
                </div>

                {/* ATR Card */}
                <div className={styles.indicatorCard}>
                    <div className={styles.indicatorCardTop}>
                        <span className={styles.indicatorName}>ATR ({atr.period || 14})</span>
                        <span className={`${styles.statusBadge} ${getIndicatorBadgeStyle(atr.label)}`}>
                            {getTradeSnapText(atr.label, activeLang)}
                        </span>
                    </div>
                    <div className={styles.indicatorValue}>{atr.value}</div>
                    <div className={styles.indicatorSubLabel}>{t('tradeSnap.liveIndicatorsGrid.averageTrueRangeVolatility', 'Average True Range Volatility')}</div>
                </div>

                {/* EMA Card */}
                <div className={styles.indicatorCard}>
                    <div className={styles.indicatorCardTop}>
                        <span className={styles.indicatorName}>EMA ({ema.period || 50})</span>
                        <span className={`${styles.statusBadge} ${getIndicatorBadgeStyle(ema.label)}`}>
                            {getTradeSnapText(ema.label, activeLang)}
                        </span>
                    </div>
                    <div className={styles.indicatorValue}>{ema.value}</div>
                    <div className={styles.indicatorSubLabel}>{t('tradeSnap.liveIndicatorsGrid.exponentialMovingAverage', 'Exponential Moving Average')}</div>
                </div>
            </div>
        </div>
    );
}
