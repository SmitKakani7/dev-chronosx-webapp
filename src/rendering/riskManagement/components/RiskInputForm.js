'use client';

import React, { useState, useEffect, useRef } from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './riskInputForm.module.scss';
import InstrumentSelectDropdown from './InstrumentSelectDropdown';
import HistoryButton from '@/components/historyButton';
import { getToolCreditCost } from '@/lib/toolCredits';
import { useLanguage } from '@/context/LanguageContext';

export default function RiskInputForm({
    instruments = [],
    byCategory = {},
    selectedSymbol,
    onSymbolChange,
    livePrice,
    initialCalculation,
    onAnalyze,
    loading,
    onToggleHistory,
    onValuesChange,
}) {
    const { t } = useLanguage();
    const [creditCost, setCreditCost] = useState(null);

    useEffect(() => {
        let active = true;
        getToolCreditCost('/risk-management').then((cost) => {
            if (active) setCreditCost(cost);
        });
        return () => { active = false; };
    }, []);
    const [direction, setDirection] = useState('BUY');
    const [accountBalance, setAccountBalance] = useState(10000);
    const [riskPercent, setRiskPercent] = useState(1.0);
    const [entryPrice, setEntryPrice] = useState('');
    const [stopLossPips, setStopLossPips] = useState(50);
    const [takeProfitPips, setTakeProfitPips] = useState(110);

    const prevSymbolRef = useRef(selectedSymbol);
    const hasInitializedRef = useRef(false);

    // Notify parent of values for live calculation
    useEffect(() => {
        if (onValuesChange) {
            onValuesChange({
                direction,
                accountBalance: accountBalance !== '' ? Number(accountBalance) : 0,
                riskPercent: Number(riskPercent) || 0,
                entryPrice: entryPrice !== '' ? Number(entryPrice) : (Number(livePrice) || 0),
                stopLossPips: stopLossPips !== '' ? Number(stopLossPips) : 0,
                takeProfitPips: takeProfitPips !== '' ? Number(takeProfitPips) : 0,
            });
        }
    }, [direction, accountBalance, riskPercent, entryPrice, stopLossPips, takeProfitPips, livePrice]);

    // Prevent negative and exponent characters in number fields
    const blockInvalidKeys = (e, allowDecimal = false) => {
        if (['-', '+', 'e', 'E'].includes(e.key)) {
            e.preventDefault();
        }
        if (!allowDecimal && e.key === '.') {
            e.preventDefault();
        }
    };

    const handleBalanceChange = (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 10);
        setAccountBalance(val);
    };

    const handleEntryPriceChange = (e) => {
        let val = e.target.value.replace(/[^0-9.]/g, '');
        const parts = val.split('.');
        if (parts.length > 2) val = parts[0] + '.' + parts.slice(1).join('');
        val = val.slice(0, 14);
        setEntryPrice(val);
    };

    const handleStopLossChange = (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
        setStopLossPips(val);
    };

    const handleTakeProfitChange = (e) => {
        const val = e.target.value.replace(/[^0-9]/g, '').slice(0, 5);
        setTakeProfitPips(val);
    };

    // Sync defaults from initial calculation or livePrice when symbol changes or on initial mount only
    useEffect(() => {
        const symbolChanged = prevSymbolRef.current !== selectedSymbol;
        if (symbolChanged) {
            prevSymbolRef.current = selectedSymbol;
            hasInitializedRef.current = false;
        }

        if (initialCalculation && (!hasInitializedRef.current || symbolChanged)) {
            hasInitializedRef.current = true;
            if (initialCalculation.stop_loss_pips) {
                setStopLossPips(String(initialCalculation.stop_loss_pips));
            }
            if (initialCalculation.take_profit_pips) {
                setTakeProfitPips(String(initialCalculation.take_profit_pips));
            }
            if (initialCalculation.live_price || livePrice) {
                setEntryPrice(String(initialCalculation.live_price || livePrice));
            }
        } else if (livePrice && !entryPrice && !hasInitializedRef.current) {
            hasInitializedRef.current = true;
            setEntryPrice(String(livePrice));
        }
    }, [initialCalculation, livePrice, selectedSymbol]);

    const handleUseLivePrice = () => {
        if (livePrice) {
            setEntryPrice(String(livePrice));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (loading) return;

        const payload = {
            symbol: selectedSymbol || 'XAUUSD',
            account_balance: Number(accountBalance) || 10000,
            entry_price: Number(entryPrice) || (livePrice ? Number(livePrice) : 2700),
            stop_loss_pips: Number(stopLossPips) || 50,
            risk_percent: Number(riskPercent) || 1.0,
            take_profit_pips: Number(takeProfitPips) || 110,
            direction,
        };

        onAnalyze(payload);
    };

    const riskPresets = [0.5, 1.0, 1.5, 2.0, 3.0];

    return (
        <div className={`${commonStyles.card} ${styles.formCard}`}>
            <div className={commonStyles.cardHeader}>
                <h3>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    {t('riskManagement.riskInputForm.title', 'Trade Parameters')}
                </h3>
                <div className={styles.headerRightActions}>
                    {onToggleHistory && (
                        <HistoryButton
                            text={t('riskManagement.riskInputForm.history', 'History')}
                            onClick={onToggleHistory}
                        />
                    )}
                </div>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
                {/* Symbol Selection */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.assetInstrument', 'Asset / Instrument')}</label>
                    <InstrumentSelectDropdown
                        selectedSymbol={selectedSymbol}
                        onSelectSymbol={onSymbolChange}
                        byCategory={byCategory}
                        instruments={instruments}
                    />
                </div>

                {/* Direction Toggle */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.tradeDirection', 'Trade Direction')}</label>
                    <div className={styles.directionToggle}>
                        <button
                            type="button"
                            className={`${styles.dirBtn} ${styles.buyBtn} ${direction === 'BUY' ? styles.dirActiveBuy : ''}`}
                            onClick={() => setDirection('BUY')}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                            {t('riskManagement.riskInputForm.buyLong', 'BUY / LONG')}
                        </button>
                        <button
                            type="button"
                            className={`${styles.dirBtn} ${styles.sellBtn} ${direction === 'SELL' ? styles.dirActiveSell : ''}`}
                            onClick={() => setDirection('SELL')}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                            {t('riskManagement.riskInputForm.sellShort', 'SELL / SHORT')}
                        </button>
                    </div>
                </div>

                {/* Account Balance */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.accountBalance', 'Account Balance ($ USD)')}</label>
                    <div className={styles.inputWithIcon}>
                        <span className={styles.inputPrefix}>$</span>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={10}
                            className={styles.textInput}
                            value={accountBalance}
                            placeholder="10000"
                            onKeyDown={(e) => blockInvalidKeys(e, false)}
                            onChange={handleBalanceChange}
                            required
                        />
                    </div>
                </div>

                {/* Risk Percentage */}
                <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                        <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.riskPerTrade', 'Risk Per Trade (%)')}</label>
                        <span className={styles.riskBadge}>{riskPercent}%</span>
                    </div>
                    <div className={styles.presetsRow}>
                        {riskPresets.map((val) => (
                            <button
                                key={val}
                                type="button"
                                className={`${styles.presetBtn} ${Number(riskPercent) === val ? styles.presetActive : ''}`}
                                onClick={() => setRiskPercent(val)}
                            >
                                {val}%
                            </button>
                        ))}
                    </div>
                    <input
                        type="range"
                        min="0.25"
                        max="5.0"
                        step="0.25"
                        className={styles.slider}
                        style={{
                            '--slider-pct': `${((Number(riskPercent) - 0.25) / (5.0 - 0.25)) * 100}%`,
                        }}
                        value={riskPercent}
                        onChange={(e) => setRiskPercent(Number(e.target.value))}
                    />
                </div>

                {/* Entry Price */}
                <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                        <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.entryPrice', 'Entry Price')}</label>
                        {livePrice && (
                            <button
                                type="button"
                                className={styles.useLiveBtn}
                                onClick={handleUseLivePrice}
                            >
                                {t('riskManagement.riskInputForm.live', 'Live: ${{price}}', { price: Number(livePrice).toFixed(2) })}
                            </button>
                        )}
                    </div>
                    <input
                        type="text"
                        inputMode="decimal"
                        maxLength={14}
                        className={styles.textInput}
                        value={entryPrice}
                        placeholder={livePrice ? String(livePrice) : t('riskManagement.riskInputForm.entryPlaceholder', 'Enter entry level')}
                        onKeyDown={(e) => blockInvalidKeys(e, true)}
                        onChange={handleEntryPriceChange}
                        required
                    />
                </div>

                {/* Stop Loss & Take Profit in Pips */}
                <div className={styles.twoColRow}>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.stopLossPips', 'Stop Loss (Pips)')}</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            className={styles.textInput}
                            value={stopLossPips}
                            placeholder="50"
                            onKeyDown={(e) => blockInvalidKeys(e, false)}
                            onChange={handleStopLossChange}
                            required
                        />
                    </div>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>{t('riskManagement.riskInputForm.takeProfitPips', 'Take Profit (Pips)')}</label>
                        <input
                            type="text"
                            inputMode="numeric"
                            maxLength={5}
                            className={styles.textInput}
                            value={takeProfitPips}
                            placeholder="110"
                            onKeyDown={(e) => blockInvalidKeys(e, false)}
                            onChange={handleTakeProfitChange}
                            required
                        />
                    </div>
                </div>

                {/* Submit Button */}
                <button
                    type="submit"
                    className={styles.submitBtn}
                    disabled={loading}
                >
                    {loading ? (
                        <>
                            <span className={styles.btnSpinner} />
                            {t('riskManagement.riskInputForm.analyzing', 'Analyzing Telemetry & AI Gates...')}
                        </>
                    ) : (
                        <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                            </svg>
                            {creditCost > 0
                                ? t('riskManagement.riskInputForm.runAuditWithCredits', 'Run AI Risk Audit ({{cost}} Credits)', { cost: creditCost })
                                : t('riskManagement.riskInputForm.runAudit', 'Run AI Risk Audit')}
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}
