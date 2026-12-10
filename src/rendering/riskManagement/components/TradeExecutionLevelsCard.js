'use client';

import React from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './tradeExecutionLevelsCard.module.scss';
import { useLanguage } from '@/context/LanguageContext';

export default function TradeExecutionLevelsCard({
    market,
    position,
    inputs,
    volatility,
    calculationResult,
    symbol = 'XAU/USD'
}) {
    const { t } = useLanguage();
    // Resolve dynamic price levels
    const entryPrice = Number(inputs?.entry_price || market?.live_price || calculationResult?.entry_price || 0);
    const livePrice = Number(market?.live_price || entryPrice);
    const slPrice = Number(position?.stop_loss_price || (entryPrice > 0 ? entryPrice - 5 : 0));
    const tpPrice = Number(position?.take_profit_price || (entryPrice > 0 ? entryPrice + 11 : 0));
    const direction = (inputs?.direction || calculationResult?.direction || 'BUY').toUpperCase();

    const deviation = Number(market?.entry_deviation_pips ?? 0);
    const entryStatus = market?.entry_status || t('riskManagement.tradeExecutionLevelsCard.valid', 'VALID');
    const potentialProfit = Number(position?.potential_profit ?? calculationResult?.potential_profit ?? 0).toFixed(2);
    const monetaryRisk = Number(position?.risk_amount ?? calculationResult?.actual_risk_amount ?? 0).toFixed(2);
    const suggestedLots = volatility?.suggested_lots_with_suggested_sl ?? '0.04';

    // Precision formatting based on instrument asset class
    const decimals = entryPrice > 0 && entryPrice < 10 ? 4 : 2;
    const formatPrice = (val) => (val > 0 ? val.toFixed(decimals) : '—');

    // Calculate vertical percentages for SVG ladder chart
    const minP = Math.min(slPrice, entryPrice, livePrice) * 0.9985;
    const maxP = Math.max(tpPrice, entryPrice, livePrice) * 1.0015;
    const range = Math.max(maxP - minP, 0.001);

    const getY = (price) => {
        const pct = (price - minP) / range;
        return 220 - pct * 180; // mapped to SVG height (20 to 200)
    };

    const yTp = getY(tpPrice);
    const yEntry = getY(entryPrice);
    const yLive = getY(livePrice);
    const ySl = getY(slPrice);

    return (
        <div className={commonStyles.card}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <line x1="18" y1="20" x2="18" y2="10" />
                        <line x1="12" y1="20" x2="12" y2="4" />
                        <line x1="6" y1="20" x2="6" y2="14" />
                    </svg>
                    {t('riskManagement.tradeExecutionLevelsCard.title', 'Execution Levels & Price Targets')}
                </h3>
                <span className={`${commonStyles.headerBadge} ${commonStyles.badgeGood}`}>
                    {t('riskManagement.tradeExecutionLevelsCard.liveMarketSync', 'LIVE MARKET SYNC')}
                </span>
            </div>

            <div className={styles.chartContainer}>
                {/* SVG Visual Price Ladder Chart */}
                <div className={styles.ladderWrap}>
                    <svg viewBox="0 0 460 220" className={styles.ladderSvg}>
                        {/* Background Zone Fill for Profit Area */}
                        <polygon
                            points={`100,${yTp} 380,${yTp} 380,${yEntry} 100,${yEntry}`}
                            fill="rgba(24, 201, 139, 0.06)"
                        />
                        {/* Background Zone Fill for Risk Area */}
                        <polygon
                            points={`100,${yEntry} 380,${yEntry} 380,${ySl} 100,${ySl}`}
                            fill="rgba(239, 68, 68, 0.06)"
                        />

                        {/* Take Profit Target Line */}
                        <line x1="100" y1={yTp} x2="380" y2={yTp} stroke="#18C98B" strokeWidth="2.5" strokeDasharray="5 3" />
                        <circle cx="100" cy={yTp} r="4" fill="#18C98B" />
                        <text x="390" y={yTp + 4} fill="#18C98B" fontSize="12" fontWeight="700">
                            {t('riskManagement.tradeExecutionLevelsCard.tpLabel', 'TP: {{price}} (+${{profit}})', { price: formatPrice(tpPrice), profit: potentialProfit })}
                        </text>

                        {/* Live Market Price Dot & Glow */}
                        <line x1="100" y1={yLive} x2="380" y2={yLive} stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.8" />
                        <circle cx="240" cy={yLive} r="6" fill="#38bdf8" />
                        <circle cx="240" cy={yLive} r="10" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeOpacity="0.5" />
                        <text x="40" y={yLive + 4} fill="#38bdf8" fontSize="11" fontWeight="800" textAnchor="end">
                            {t('riskManagement.tradeExecutionLevelsCard.liveLabel', 'LIVE {{price}}', { price: formatPrice(livePrice) })}
                        </text>

                        {/* Entry Price Line */}
                        <line x1="100" y1={yEntry} x2="380" y2={yEntry} className={styles.entryLine} strokeWidth="2" />
                        <circle cx="100" cy={yEntry} r="4" className={styles.entryDot} />
                        <text x="390" y={yEntry + 4} className={styles.entryText} fontSize="12" fontWeight="700">
                            {t('riskManagement.tradeExecutionLevelsCard.entryLabel', 'ENTRY: {{price}}', { price: formatPrice(entryPrice) })}
                        </text>

                        {/* Stop Loss Line */}
                        <line x1="100" y1={ySl} x2="380" y2={ySl} stroke="#ef4444" strokeWidth="2.5" strokeDasharray="5 3" />
                        <circle cx="100" cy={ySl} r="4" fill="#ef4444" />
                        <text x="390" y={ySl + 4} fill="#ef4444" fontSize="12" fontWeight="700">
                            {t('riskManagement.tradeExecutionLevelsCard.slLabel', 'SL: {{price}} (-${{risk}})', { price: formatPrice(slPrice), risk: monetaryRisk })}
                        </text>
                    </svg>
                </div>

                {/* Sub-bar metrics */}
                <div className={styles.executionFooter}>
                    <div className={styles.footerItem}>
                        <span className={styles.fLabel}>{t('riskManagement.tradeExecutionLevelsCard.entryDeviation', 'Entry Deviation')}</span>
                        <span className={styles.fValue}>
                            {t('riskManagement.tradeExecutionLevelsCard.pipsValue', '{{value}} pips', { value: deviation })} <span className={styles.statusPill}>{entryStatus}</span>
                        </span>
                    </div>
                    <div className={styles.footerItem}>
                        <span className={styles.fLabel}>{t('riskManagement.tradeExecutionLevelsCard.safeSizing', '1.5x Safe Sizing')}</span>
                        <span className={styles.fValueHighlight}>
                            {suggestedLots} <span className={styles.unit}>{t('riskManagement.tradeExecutionLevelsCard.lots', 'Lots')}</span>
                        </span>
                    </div>
                    <div className={styles.footerItem}>
                        <span className={styles.fLabel}>{t('riskManagement.tradeExecutionLevelsCard.rewardRisk', 'Reward / Risk')}</span>
                        <span className={styles.fValue}>
                            +${potentialProfit} / -${monetaryRisk}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
