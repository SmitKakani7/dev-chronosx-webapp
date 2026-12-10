'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './liveSizingPreview.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

export default function LiveSizingPreview({ calculation, symbol, isMarketOpen }) {
    const { t } = useLanguage();
    if (!calculation) {
        return (
            <div className={`${commonStyles.card} ${styles.placeholderCard}`}>
                {/* Skeleton Header */}
                <div className={commonStyles.cardHeader}>
                    <div className={styles.skeletonLine} style={{ width: '150px', height: '18px' }} />
                    <div className={styles.skeletonBadge} />
                </div>

                {/* Skeleton Hero Row */}
                <div className={styles.skeletonHeroRow}>
                    <div>
                        <div className={styles.skeletonLine} style={{ width: '85px', height: '10px', marginBottom: '8px' }} />
                        <div className={styles.skeletonLine} style={{ width: '130px', height: '24px' }} />
                    </div>
                    <div>
                        <div className={styles.skeletonLine} style={{ width: '75px', height: '10px', marginBottom: '8px', marginLeft: 'auto' }} />
                        <div className={styles.skeletonLine} style={{ width: '50px', height: '24px', marginLeft: 'auto' }} />
                    </div>
                </div>

                {/* Skeleton Stats Grid */}
                <div className={styles.skeletonStatsGrid}>
                    {[...Array(8)].map((_, i) => (
                        <div key={i} className={styles.skeletonStatItem}>
                            <div className={styles.skeletonLine} style={{ width: '60px', height: '10px' }} />
                            <div className={styles.skeletonLine} style={{ width: '90px', height: '16px' }} />
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const livePrice = Number(calculation.live_price ?? 0);
    const lots = Number(calculation.lots ?? 0.01).toFixed(2);
    const riskAmount = Number(calculation.actual_risk_amount ?? calculation.risk_amount ?? 100).toFixed(2);
    const riskPercent = Number(calculation.actual_risk_percent ?? 1).toFixed(2);
    const potentialProfit = Number(calculation.potential_profit ?? 0).toFixed(2);
    const margin = Number(calculation.margin_required ?? 0).toFixed(2);
    const atr = Number(calculation.atr_pips ?? 0).toFixed(1);
    const slPips = Number(calculation.stop_loss_pips ?? 0).toFixed(1);
    const tpPips = Number(calculation.take_profit_pips ?? 0).toFixed(1);

    // Safe R:R calculation
    const rawRr = Number(calculation.risk_reward);
    const rr = !isNaN(rawRr) && isFinite(rawRr) && rawRr > 0
        ? rawRr.toFixed(2)
        : (Number(slPips) > 0 ? (Number(tpPips) / Number(slPips)).toFixed(2) : '2.20');

    return (
        <div className={`${commonStyles.card} ${styles.previewCard}`}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#18C98B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </svg>
                    {t('riskManagement.liveSizingPreview.title', 'Instant Preview (Pre-Audit)')}
                </h3>
                <span className={`${commonStyles.headerBadge} ${isMarketOpen ? commonStyles.badgeGood : commonStyles.badgeWarning}`}>
                    {isMarketOpen ? t('riskManagement.liveSizingPreview.marketLive', 'MARKET LIVE') : t('riskManagement.liveSizingPreview.sessionClosed', 'SESSION CLOSED')}
                </span>
            </div>

            {/* Price & Lots Hero */}
            <div className={styles.topBanner}>
                <div>
                    <span className={styles.label}>{t('riskManagement.liveSizingPreview.liveMarketTick', 'Live Market Tick')}</span>
                    <div className={styles.priceValue}>
                        ${formatNumber(livePrice, { minimumFractionDigits: 2, maximumFractionDigits: 5 })}
                    </div>
                </div>
                <div className={styles.lotsHeroBox}>
                    <span className={styles.label}>{t('riskManagement.liveSizingPreview.estSafeLots', 'Est. Safe Lots')}</span>
                    <div className={styles.lotsValue}>{lots}</div>
                </div>
            </div>

            {/* Quick Stats Grid */}
            <div className={styles.statsGrid}>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.riskBudget', 'Risk Budget')}</span>
                    <span className={styles.statVal}>${riskAmount} ({riskPercent}%)</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.potentialGain', 'Potential Gain')}</span>
                    <span className={`${styles.statVal} ${styles.profitVal}`}>+${potentialProfit}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.stopLoss', 'Stop Loss')}</span>
                    <span className={styles.statVal}>{t('riskManagement.liveSizingPreview.pipsValue', '{{value}} pips', { value: slPips })}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.takeProfit', 'Take Profit')}</span>
                    <span className={styles.statVal}>{t('riskManagement.liveSizingPreview.pipsValue', '{{value}} pips', { value: tpPips })}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.rrRatio', 'R:R Ratio')}</span>
                    <span className={`${styles.statVal} ${styles.emeraldVal}`}>1 : {rr}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>14-ATR</span>
                    <span className={styles.statVal}>{t('riskManagement.liveSizingPreview.pipsValue', '{{value}} pips', { value: atr })}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.marginRequired', 'Margin Required')}</span>
                    <span className={styles.statVal}>${margin}</span>
                </div>
                <div className={styles.statItem}>
                    <span className={styles.statLabel}>{t('riskManagement.liveSizingPreview.pipValuePerLot', 'Pip Value / Lot')}</span>
                    <span className={styles.statVal}>${Number(calculation.pip_value_per_lot ?? 10).toFixed(2)}</span>
                </div>
            </div>
        </div>
    );
}
