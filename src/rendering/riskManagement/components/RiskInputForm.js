'use client';

import React, { useState, useEffect } from 'react';
import commonStyles from '../riskManagement.module.scss';
import styles from './riskInputForm.module.scss';

export default function RiskInputForm({
    instruments = [],
    byCategory = {},
    selectedSymbol,
    onSymbolChange,
    livePrice,
    initialCalculation,
    onAnalyze,
    loading,
}) {
    const [direction, setDirection] = useState('BUY');
    const [accountBalance, setAccountBalance] = useState(10000);
    const [riskPercent, setRiskPercent] = useState(1.0);
    const [entryPrice, setEntryPrice] = useState('');
    const [stopLossPips, setStopLossPips] = useState(50);
    const [takeProfitPips, setTakeProfitPips] = useState(110);

    // Sync entry price when live price becomes available and input is empty
    useEffect(() => {
        if (livePrice && !entryPrice) {
            setEntryPrice(String(livePrice));
        }
    }, [livePrice]);

    // Sync defaults from initial calculation if provided
    useEffect(() => {
        if (initialCalculation) {
            if (initialCalculation.stop_loss_pips && !stopLossPips) {
                setStopLossPips(initialCalculation.stop_loss_pips);
            }
            if (initialCalculation.take_profit_pips && !takeProfitPips) {
                setTakeProfitPips(initialCalculation.take_profit_pips);
            }
        }
    }, [initialCalculation]);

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
                    Trade Parameters
                </h3>
                <span className={styles.costBadge}>
                    <span>COST: 10 CREDITS</span>
                </span>
            </div>

            <form onSubmit={handleSubmit} className={styles.form}>
                {/* Symbol Selection */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Asset / Instrument</label>
                    <div className={styles.selectWrapper}>
                        <select
                            className={styles.selectInput}
                            value={selectedSymbol}
                            onChange={(e) => onSymbolChange(e.target.value)}
                        >
                            {Object.keys(byCategory).length > 0 ? (
                                Object.entries(byCategory).map(([catName, list]) => (
                                    <optgroup key={catName} label={catName}>
                                        {list.map((inst) => (
                                            <option key={inst.symbol} value={inst.symbol}>
                                                {inst.symbol} — {inst.display_name || inst.symbol}
                                            </option>
                                        ))}
                                    </optgroup>
                                ))
                            ) : (
                                instruments.map((inst) => (
                                    <option key={inst.symbol} value={inst.symbol}>
                                        {inst.symbol} ({inst.category || 'Asset'})
                                    </option>
                                ))
                            )}
                        </select>
                    </div>
                </div>

                {/* Direction Toggle */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Trade Direction</label>
                    <div className={styles.directionToggle}>
                        <button
                            type="button"
                            className={`${styles.dirBtn} ${styles.buyBtn} ${direction === 'BUY' ? styles.dirActiveBuy : ''}`}
                            onClick={() => setDirection('BUY')}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>
                            BUY / LONG
                        </button>
                        <button
                            type="button"
                            className={`${styles.dirBtn} ${styles.sellBtn} ${direction === 'SELL' ? styles.dirActiveSell : ''}`}
                            onClick={() => setDirection('SELL')}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9" /></svg>
                            SELL / SHORT
                        </button>
                    </div>
                </div>

                {/* Account Balance */}
                <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Account Balance ($ USD)</label>
                    <div className={styles.inputWithIcon}>
                        <span className={styles.inputPrefix}>$</span>
                        <input
                            type="number"
                            min="100"
                            step="100"
                            className={styles.textInput}
                            value={accountBalance}
                            onChange={(e) => setAccountBalance(e.target.value)}
                            required
                        />
                    </div>
                </div>

                {/* Risk Percentage */}
                <div className={styles.fieldGroup}>
                    <div className={styles.labelRow}>
                        <label className={styles.fieldLabel}>Risk Per Trade (%)</label>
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
                        <label className={styles.fieldLabel}>Entry Price</label>
                        {livePrice && (
                            <button
                                type="button"
                                className={styles.useLiveBtn}
                                onClick={handleUseLivePrice}
                            >
                                Live: ${Number(livePrice).toFixed(2)}
                            </button>
                        )}
                    </div>
                    <input
                        type="number"
                        step="any"
                        className={styles.textInput}
                        value={entryPrice}
                        placeholder={livePrice ? String(livePrice) : 'Enter entry level'}
                        onChange={(e) => setEntryPrice(e.target.value)}
                        required
                    />
                </div>

                {/* Stop Loss & Take Profit in Pips */}
                <div className={styles.twoColRow}>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Stop Loss (Pips)</label>
                        <input
                            type="number"
                            min="1"
                            step="1"
                            className={styles.textInput}
                            value={stopLossPips}
                            onChange={(e) => setStopLossPips(e.target.value)}
                            required
                        />
                    </div>
                    <div className={styles.fieldGroup}>
                        <label className={styles.fieldLabel}>Take Profit (Pips)</label>
                        <input
                            type="number"
                            min="1"
                            step="1"
                            className={styles.textInput}
                            value={takeProfitPips}
                            onChange={(e) => setTakeProfitPips(e.target.value)}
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
                            Analyzing Telemetry & AI Gates...
                        </>
                    ) : (
                        <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                            </svg>
                            Run AI Risk Audit (10 Credits)
                        </>
                    )}
                </button>
            </form>
        </div>
    );
}
