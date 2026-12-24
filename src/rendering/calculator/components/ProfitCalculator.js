'use client';

import React, { useState, useMemo } from 'react';
import styles from '../calculator.module.scss';
import { PAIRS_CONFIG, CURRENCIES, RATES_TO_USD } from '../config';
import CustomDropdown from './CustomDropdown';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

export default function ProfitCalculator({ onCopy, copied }) {
    const { t } = useLanguage();
    const defaultPairData = PAIRS_CONFIG['XAU/USD'] || {};
    const defaultP = defaultPairData.defaultPrice || 4308.18;
    const initialOpen = String(defaultP);
    const initialClose = String((defaultP * 1.005).toFixed(2));
    const initialSl = String((defaultP * 0.997).toFixed(2));
    const [profitPair, setProfitPair] = useState('XAU/USD');
    const [profitOrderType, setProfitOrderType] = useState('buy'); // 'buy' | 'sell'
    const [profitLots, setProfitLots] = useState('1.0');
    const [profitOpenPrice, setProfitOpenPrice] = useState(initialOpen);
    const [profitClosePrice, setProfitClosePrice] = useState(initialClose);
    const [profitStopLoss, setProfitStopLoss] = useState(initialSl);
    const [profitCurrency, setProfitCurrency] = useState('USD');
    const [appliedProfit, setAppliedProfit] = useState({
        pair: 'XAU/USD',
        orderType: 'buy',
        lots: '1.0',
        openPrice: initialOpen,
        closePrice: initialClose,
        stopLoss: initialSl,
        currency: 'USD',
    });

    const pairOptions = Object.keys(PAIRS_CONFIG);

    const handleCalculate = () => {
        setAppliedProfit({
            pair: profitPair,
            orderType: profitOrderType,
            lots: profitLots,
            openPrice: profitOpenPrice,
            closePrice: profitClosePrice,
            stopLoss: profitStopLoss,
            currency: profitCurrency,
        });
    };

    const profitResult = useMemo(() => {
        const pairData = PAIRS_CONFIG[appliedProfit.pair] || PAIRS_CONFIG['EUR/USD'];
        const lots = parseFloat(appliedProfit.lots) || 0;
        const open = parseFloat(appliedProfit.openPrice) || 0;
        const close = parseFloat(appliedProfit.closePrice) || 0;
        const sl = parseFloat(appliedProfit.stopLoss) || 0;
        const contractSize = pairData.contractSize;
        const pipSize = pairData.pipSize;
        const quoteCurrency = pairData.quote || 'USD';

        const diff = appliedProfit.orderType === 'buy' ? close - open : open - close;
        const pips = pipSize > 0 ? diff / pipSize : 0;
        const rawProfitInQuote = diff * lots * contractSize;

        // Convert quote currency to selected account currency
        const quoteToUsd = RATES_TO_USD[quoteCurrency] ?? 1.0;
        const accToUsd = RATES_TO_USD[appliedProfit.currency] ?? 1.0;
        const conversionFactor = quoteToUsd / accToUsd;

        const profit = rawProfitInQuote * conversionFactor;

        const riskDiff = appliedProfit.orderType === 'buy' ? open - sl : sl - open;
        const rawRiskInQuote = riskDiff > 0 ? riskDiff * lots * contractSize : 0;
        const riskAmount = rawRiskInQuote * conversionFactor;
        const riskRewardRatio = riskAmount > 0 && profit > 0 ? (profit / riskAmount).toFixed(2) : null;

        return {
            profit,
            pips,
            riskAmount,
            riskRewardRatio,
            isProfit: profit >= 0,
        };
    }, [appliedProfit]);

    return (
        <div className={styles.calculatorCardGrid}>
            <div className={styles.formCard}>
                <div className={styles.cardHeader}>
                    <h2>{t('calculator.tradeOutcomeParams', 'Trade Outcome & Risk Parameters')}</h2>
                    <span>{t('calculator.pnlAnalysis', 'P&L ANALYSIS')}</span>
                </div>

                <div className={styles.inputsGrid}>
                    <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                        <label>{t('calculator.orderDirection', 'Order Direction')}</label>
                        <div className={styles.toggleSwitchRow}>
                            <button
                                type="button"
                                className={`${styles.switchBtn} ${profitOrderType === 'buy' ? styles.buyActive : ''}`}
                                onClick={() => setProfitOrderType('buy')}
                            >
                                ▲ {t('calculator.buyLong', 'BUY (Long Position)')}
                            </button>
                            <button
                                type="button"
                                className={`${styles.switchBtn} ${profitOrderType === 'sell' ? styles.sellActive : ''}`}
                                onClick={() => setProfitOrderType('sell')}
                            >
                                ▼ {t('calculator.sellShort', 'SELL (Short Position)')}
                            </button>
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.instrument', 'Instrument')}</label>
                        <CustomDropdown
                            options={pairOptions}
                            value={profitPair}
                            onChange={(val) => {
                                setProfitPair(val);
                                const pairData = PAIRS_CONFIG[val] || PAIRS_CONFIG['EUR/USD'];
                                const p = pairData?.defaultPrice || 1.08450;
                                const decimals = (pairData?.type === 'crypto' || pairData?.type === 'metal' || pairData?.type === 'jpy') ? 2 : 5;
                                setProfitOpenPrice(String(p));
                                setProfitClosePrice(String(profitOrderType === 'buy' ? (p * 1.005).toFixed(decimals) : (p * 0.995).toFixed(decimals)));
                                setProfitStopLoss(String(profitOrderType === 'buy' ? (p * 0.997).toFixed(decimals) : (p * 1.003).toFixed(decimals)));
                            }}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.accountBaseCurrency', 'Account Base Currency')}</label>
                        <CustomDropdown
                            options={CURRENCIES}
                            value={profitCurrency}
                            onChange={setProfitCurrency}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.tradeSizeLots', 'Trade Size (Lots)')}</label>
                        <input
                            type="number"
                            step="0.01"
                            value={profitLots}
                            onChange={(e) => setProfitLots(e.target.value)}
                            placeholder={t('calculator.profitCalculator.placeholderLots', 'e.g. 1.0')}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.entryOpenPrice', 'Entry / Open Price')}</label>
                        <input
                            type="number"
                            step="0.0001"
                            value={profitOpenPrice}
                            onChange={(e) => setProfitOpenPrice(e.target.value)}
                            placeholder={t('calculator.profitCalculator.placeholderOpen', 'e.g. 1.0850')}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.takeProfitExitPrice', 'Take Profit / Exit Price')}</label>
                        <input
                            type="number"
                            step="0.0001"
                            value={profitClosePrice}
                            onChange={(e) => setProfitClosePrice(e.target.value)}
                            placeholder={t('calculator.profitCalculator.placeholderClose', 'e.g. 1.0900')}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>
                            {t('calculator.stopLossPrice', 'Stop Loss Price (Optional for R:R)')}
                            <span className={styles.hint}>{t('calculator.calcRrr', 'Calculates Risk to Reward Ratio')}</span>
                        </label>
                        <input
                            type="number"
                            step="0.0001"
                            value={profitStopLoss}
                            onChange={(e) => setProfitStopLoss(e.target.value)}
                            placeholder={t('calculator.profitCalculator.placeholderSl', 'e.g. 1.0820')}
                        />
                    </div>
                </div>

                <div className={styles.actionBtnRow}>
                    <button type="button" className={styles.calculateBtn} onClick={handleCalculate}>
                        <span>{t('calculator.calcProfitLoss', 'Calculate Profit & Loss')}</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                    </button>
                </div>
            </div>

            <div className={styles.resultsCard}>
                <div>
                    <div className={styles.resultHeader}>
                        <h3>{t('calculator.netProfitLoss', 'Net Profit / Loss')}</h3>
                        <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => onCopy(`${appliedProfit.currency} ${profitResult.profit.toFixed(2)}`)}
                        >
                            {copied ? (
                                <>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                                    <span>{t('calculator.copied', 'Copied')}</span>
                                </>
                            ) : (
                                <>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
                                    <span>{t('calculator.copy', 'Copy')}</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className={styles.primaryResultBlock}>
                        <div className={styles.resultLabel}>{t('calculator.expectedNetReturn', 'Expected Net Return')}</div>
                        <div className={`${styles.resultValue} ${profitResult.isProfit ? styles.positive : styles.negative}`}>
                            {profitResult.isProfit ? '+' : ''}{appliedProfit.currency} {formatNumber(profitResult.profit, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className={styles.resultSubtext}>
                            {profitResult.isProfit ? t('calculator.profitCalculator.gainPips', 'Gain: {{pips}} Pips', { pips: `${profitResult.pips >= 0 ? '+' : ''}${profitResult.pips.toFixed(1)}` }) : t('calculator.profitCalculator.lossPips', 'Loss: {{pips}} Pips', { pips: `${profitResult.pips >= 0 ? '+' : ''}${profitResult.pips.toFixed(1)}` })}
                        </div>
                    </div>

                    <div className={styles.breakdownList}>
                        <div className={styles.breakdownItem}>
                            <span>{t('calculator.pipsMoved', 'Pips Moved')}</span>
                            <span>{t('calculator.profitCalculator.pipsValue', '{{pips}} Pips', { pips: `${profitResult.pips >= 0 ? '+' : ''}${profitResult.pips.toFixed(1)}` })}</span>
                        </div>
                        {profitResult.riskRewardRatio && (
                            <div className={styles.breakdownItem}>
                                <span>{t('calculator.riskRewardRatio', 'Risk / Reward Ratio')}</span>
                                <span style={{ color: '#00B7FF' }}>1 : {profitResult.riskRewardRatio}</span>
                            </div>
                        )}
                        {profitResult.riskAmount > 0 && (
                            <div className={styles.breakdownItem}>
                                <span>{t('calculator.maxCapitalAtRisk', 'Max Capital at Risk')}</span>
                                <span style={{ color: '#FF7070' }}>{appliedProfit.currency} {profitResult.riskAmount.toFixed(2)}</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
