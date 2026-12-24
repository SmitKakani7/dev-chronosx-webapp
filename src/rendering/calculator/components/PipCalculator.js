'use client';

import React, { useState, useMemo } from 'react';
import styles from '../calculator.module.scss';
import { PAIRS_CONFIG, CURRENCIES, RATES_TO_USD } from '../config';
import CustomDropdown from './CustomDropdown';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

export default function PipCalculator({ onCopy, copied }) {
    const { t } = useLanguage();
    const [pipPair, setPipPair] = useState('XAU/USD');
    const [pipAmount, setPipAmount] = useState('10');
    const [pipLots, setPipLots] = useState('1.0');
    const [pipCurrency, setPipCurrency] = useState('USD');
    const [customPipSize, setCustomPipSize] = useState('');
    const [appliedPip, setAppliedPip] = useState({
        pair: 'XAU/USD',
        amount: '10',
        lots: '1.0',
        currency: 'USD',
        customPipSize: '',
    });

    const pairOptions = Object.keys(PAIRS_CONFIG);

    const handleCalculate = () => {
        setAppliedPip({
            pair: pipPair,
            amount: pipAmount,
            lots: pipLots,
            currency: pipCurrency,
            customPipSize,
        });
    };

    const pipResult = useMemo(() => {
        const pairData = PAIRS_CONFIG[appliedPip.pair] || PAIRS_CONFIG['EUR/USD'];
        const lots = parseFloat(appliedPip.lots) || 0;
        const pips = parseFloat(appliedPip.amount) || 0;
        const pipSize = appliedPip.customPipSize ? parseFloat(appliedPip.customPipSize) : pairData.pipSize;
        const contractSize = pairData.contractSize;
        const quoteCurrency = pairData.quote || 'USD';

        // 1. Raw pip value in quote currency
        const rawOnePipInQuote = lots * contractSize * pipSize;

        // 2. Convert from quote currency to selected account base currency
        const quoteToUsd = RATES_TO_USD[quoteCurrency] ?? 1.0;
        const accToUsd = RATES_TO_USD[appliedPip.currency] ?? 1.0;
        const conversionFactor = quoteToUsd / accToUsd;

        const onePipVal = rawOnePipInQuote * conversionFactor;
        const totalVal = onePipVal * pips;

        return {
            total: totalVal,
            onePip: onePipVal,
            units: lots * contractSize,
            pipSize,
            quoteCurrency,
        };
    }, [appliedPip]);

    return (
        <div className={styles.calculatorCardGrid}>
            <div className={styles.formCard}>
                <div className={styles.cardHeader}>
                    <h2>{t('calculator.pipValueParams', 'Pip Value Parameters')}</h2>
                    <span>{t('calculator.realTimeFormula', 'REAL-TIME FORMULA')}</span>
                </div>

                <div className={styles.inputsGrid}>
                    <div className={styles.inputGroup}>
                        <label>{t('calculator.instrumentPair', 'Instrument / Currency Pair')}</label>
                        <CustomDropdown
                            options={pairOptions}
                            value={pipPair}
                            onChange={(val) => {
                                setPipPair(val);
                                setCustomPipSize('');
                            }}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.accountBaseCurrency', 'Account Base Currency')}</label>
                        <CustomDropdown
                            options={CURRENCIES}
                            value={pipCurrency}
                            onChange={setPipCurrency}
                        />
                    </div>

                    <div className={styles.inputGroup}>
                        <label>
                            {t('calculator.tradeSizeLots', 'Trade Size (Lots)')}
                            <span className={styles.hint}>{t('calculator.pipCalculator.lotUnits', '{{lots}} Lot = {{units}} units', { lots: pipLots, units: formatNumber(parseFloat(pipLots || 0) * (PAIRS_CONFIG[pipPair]?.contractSize || 100000)) })}</span>
                        </label>
                        <input
                            type="number"
                            step="0.01"
                            min="0.01"
                            value={pipLots}
                            onChange={(e) => setPipLots(e.target.value)}
                            placeholder={t('calculator.pipCalculator.placeholderLots', 'e.g. 1.0')}
                        />
                        <div className={styles.quickChips}>
                            {['0.01', '0.10', '0.50', '1.0', '5.0'].map((l) => (
                                <button
                                    key={l}
                                    type="button"
                                    className={`${styles.chipBtn} ${pipLots === l ? styles.activeChip : ''}`}
                                    onClick={() => setPipLots(l)}
                                >
                                    {t('calculator.pipCalculator.chipLot', '{{n}} Lot', { n: l })}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label>{t('calculator.numberOfPips', 'Number of Pips')}</label>
                        <input
                            type="number"
                            step="1"
                            min="1"
                            value={pipAmount}
                            onChange={(e) => setPipAmount(e.target.value)}
                            placeholder={t('calculator.pipCalculator.placeholderPips', 'e.g. 10')}
                        />
                        <div className={styles.quickChips}>
                            {['10', '20', '50', '100'].map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    className={`${styles.chipBtn} ${pipAmount === p ? styles.activeChip : ''}`}
                                    onClick={() => setPipAmount(p)}
                                >
                                    {t('calculator.pipCalculator.chipPips', '{{n}} Pips', { n: p })}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                        <label>
                            {t('calculator.pipSizeStandard', 'Pip Size Standard')}
                            <span className={styles.hint}>{t('calculator.pipCalculator.autoDetected', 'Auto-detected: {{size}}', { size: PAIRS_CONFIG[pipPair]?.pipSize })}</span>
                        </label>
                        <input
                            type="number"
                            step="0.0001"
                            value={customPipSize || PAIRS_CONFIG[pipPair]?.pipSize || '0.0001'}
                            onChange={(e) => setCustomPipSize(e.target.value)}
                            placeholder={t('calculator.pipCalculator.placeholderPipSize', 'e.g. 0.0001')}
                        />
                    </div>
                </div>

                <div className={styles.actionBtnRow}>
                    <button type="button" className={styles.calculateBtn} onClick={handleCalculate}>
                        <span>{t('calculator.calcPipValue', 'Calculate Pip Value')}</span>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
                    </button>
                </div>
            </div>

            <div className={styles.resultsCard}>
                <div>
                    <div className={styles.resultHeader}>
                        <h3>{t('calculator.totalPipValue', 'Total Pip Value')}</h3>
                        <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => onCopy(`${appliedPip.currency} ${pipResult.total.toFixed(2)}`)}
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
                        <div className={styles.resultLabel}>{t('calculator.pipCalculator.totalForPips', 'Total Pip Value ({{n}} Pips)', { n: appliedPip.amount })}</div>
                        <div className={styles.resultValue}>
                            {appliedPip.currency} {formatNumber(pipResult.total, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className={styles.resultSubtext}>
                            {t('calculator.pipCalculator.onePip', '1 Pip = {{currency}} {{value}}', { currency: appliedPip.currency, value: pipResult.onePip.toFixed(2) })}
                        </div>
                    </div>

                    <div className={styles.breakdownList}>
                        <div className={styles.breakdownItem}>
                            <span>{t('calculator.positionVolume', 'Position Volume')}</span>
                            <span>{t('calculator.pipCalculator.unitsCount', '{{n}} Units', { n: formatNumber(pipResult.units) })}</span>
                        </div>
                        <div className={styles.breakdownItem}>
                            <span>{t('calculator.singlePipValue', 'Single Pip Value')}</span>
                            <span>{appliedPip.currency} {pipResult.onePip.toFixed(2)}</span>
                        </div>
                        <div className={styles.breakdownItem}>
                            <span>{t('calculator.decimalIncrement', 'Decimal Increment')}</span>
                            <span>{pipResult.pipSize}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
