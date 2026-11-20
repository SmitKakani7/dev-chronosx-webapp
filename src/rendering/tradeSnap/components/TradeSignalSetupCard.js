'use client';
import React, { useState } from 'react';
import styles from '../aiSnapDashboard.module.scss';
import { TrendingUpIcon, TrendingDownIcon, CheckCircle2Icon, CopyIcon, InfoIcon } from '@/icons/aiSnapIcons';
import { toast } from '@/components/toast';
import StreamingText from '@/components/streamingText';
import { getTradeSnapText } from '../utils/tradeSnapTranslations';

function safeVal(val, defaultFallback = '—') {
    if (val === null || val === undefined) return defaultFallback;
    if (typeof val === 'object') {
        if (val.price !== undefined && val.price !== null) {
            const p = String(val.price).trim();
            if (p === '' || p.toLowerCase() === 'null' || p.toLowerCase() === 'undefined' || p === 'None' || p === '—') return defaultFallback;
            return p;
        }
        if (val.value !== undefined && val.value !== null) {
            const v = String(val.value).trim();
            if (v === '' || v.toLowerCase() === 'null' || v.toLowerCase() === 'undefined' || v === 'None' || v === '—') return defaultFallback;
            return v;
        }
        if (val.label !== undefined && val.label !== null) return String(val.label);
        if (val.message !== undefined && val.message !== null) return String(val.message);
        const validValues = Object.values(val).filter(v => v !== null && v !== undefined && String(v).toLowerCase() !== 'null' && String(v).toLowerCase() !== 'undefined' && String(v) !== 'None' && String(v) !== '—');
        if (validValues.length === 0) return defaultFallback;
        return validValues.map(v => (typeof v === 'object' ? safeVal(v, defaultFallback) : v)).join(' ');
    }
    const str = String(val).trim();
    if (str === '' || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined' || str === 'None' || str === '—') return defaultFallback;
    return str;
}

export default function TradeSignalSetupCard({ tradeDecision, activeLang = 'en' }) {
    const [copiedKey, setCopiedKey] = useState(null);

    const action = safeVal(tradeDecision?.action || 'NO_TRADE', 'NO_TRADE').toUpperCase();
    const isBuy = action.includes('BUY');
    const isSell = action.includes('SELL');
    const isNoTrade = !isBuy && !isSell;
    const noTradeLabel = getTradeSnapText('No Trade', activeLang);

    const rawEntry = tradeDecision?.entry_zone?.entry_price ?? tradeDecision?.entry ?? null;
    const entryPrice = isNoTrade ? noTradeLabel : safeVal(rawEntry, noTradeLabel);
    const executionType = safeVal(tradeDecision?.entry_zone?.execution_type || (isNoTrade ? 'WAIT / HOLD ⏸️ — Awaiting Directional Confirmation' : 'Market Order / Retracement'), 'WAIT / HOLD ⏸️ — Awaiting Directional Confirmation');

    const stopLossPrice = isNoTrade ? noTradeLabel : safeVal(tradeDecision?.stop_loss?.price ?? tradeDecision?.stop_loss, noTradeLabel);
    const invalidationReason = isNoTrade
        ? 'No active stop loss — market is consolidating / awaiting breakout confirmation'
        : safeVal(tradeDecision?.stop_loss?.invalidation_reason || tradeDecision?.stop_loss?.reason || 'Invalidation below key pivot level', 'Invalidation below key pivot level');

    const rawTargets = (!isNoTrade && (tradeDecision?.take_profit_targets || tradeDecision?.targets)) || {};
    let tp1 = noTradeLabel;
    let tp2 = noTradeLabel;
    let tp3 = noTradeLabel;

    if (!isNoTrade) {
        if (Array.isArray(rawTargets)) {
            if (rawTargets[0]) tp1 = safeVal(rawTargets[0], '—');
            if (rawTargets[1]) tp2 = safeVal(rawTargets[1], '—');
            if (rawTargets[2]) tp3 = safeVal(rawTargets[2], '—');
        } else if (typeof rawTargets === 'object') {
            tp1 = safeVal(rawTargets.tp1 || rawTargets.target1 || rawTargets.TP1 || Object.values(rawTargets)[0], '—');
            tp2 = safeVal(rawTargets.tp2 || rawTargets.target2 || rawTargets.TP2 || Object.values(rawTargets)[1], '—');
            tp3 = safeVal(rawTargets.tp3 || rawTargets.target3 || rawTargets.TP3 || Object.values(rawTargets)[2], '—');
        }
    }

    const rrRatio = isNoTrade ? noTradeLabel : safeVal(tradeDecision?.risk_reward_ratio || tradeDecision?.risk_reward, '—');
    const rationale = safeVal(tradeDecision?.rationale || (isNoTrade ? 'Market is in consolidation / neutral zone. Awaiting directional breakout confirmation before setting trade levels.' : 'High probability setup aligned with higher timeframe structural momentum.'), 'High probability setup aligned with higher timeframe structural momentum.');

    const handleCopy = (text, key) => {
        if (!text || text === '—' || text.toLowerCase() === 'no trade' || text.toLowerCase() === 'null') return;
        navigator.clipboard.writeText(text);
        setCopiedKey(key);
        toast.success(`Copied ${key}: ${text}`);
        setTimeout(() => setCopiedKey(null), 2000);
    };

    return (
        <div className={styles.tradeSetupCard}>
            <div className={styles.tradeSetupHeader}>
                <div className={styles.actionBadgeWrap}>
                    <div className={`${styles.actionMainBadge} ${isBuy ? styles.actionBuy : isSell ? styles.actionSell : styles.actionNeutral}`}>
                        {isBuy ? <TrendingUpIcon size={18} /> : isSell ? <TrendingDownIcon size={18} /> : null}
                        <span>{getTradeSnapText(action.includes('SIGNAL') ? action : `${action} SIGNAL`, activeLang)}</span>
                    </div>
                </div>

                <div className={styles.rrBadge}>
                    <span className={styles.rrLabel}>{getTradeSnapText('RISK : REWARD', activeLang)}</span>
                    <strong className={styles.rrValue}>{rrRatio}</strong>
                </div>
            </div>

            {/* Main Metrics Grid */}
            <div className={styles.setupGrid}>
                {/* Entry Zone Box */}
                <div className={styles.setupBox}>
                    <div className={styles.boxTitleRow}>
                        <span>{getTradeSnapText('ENTRY ZONE', activeLang)}</span>
                        <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => handleCopy(entryPrice, 'Entry')}
                            title="Copy Entry Price"
                        >
                            <CopyIcon size={14} />
                            {copiedKey === 'Entry' && <span className={styles.copiedPopup}>Copied</span>}
                        </button>
                    </div>
                    <div className={styles.boxPrimaryValue}>{entryPrice}</div>
                    <div className={styles.boxSubInfo}>{getTradeSnapText(executionType, activeLang)}</div>
                </div>

                {/* Stop Loss (SL) Box */}
                <div className={`${styles.setupBox} ${styles.slBox}`}>
                    <div className={styles.boxTitleRow}>
                        <span className={styles.slTextTitle}>{getTradeSnapText('STOP LOSS (SL)', activeLang)}</span>
                        <button
                            type="button"
                            className={styles.copyBtn}
                            onClick={() => handleCopy(stopLossPrice, 'Stop Loss')}
                            title="Copy Stop Loss"
                        >
                            <CopyIcon size={14} />
                            {copiedKey === 'Stop Loss' && <span className={styles.copiedPopup}>Copied</span>}
                        </button>
                    </div>
                    <div className={styles.slPrimaryValue}>{stopLossPrice}</div>
                    <div className={styles.slReasonInfo}>
                        <InfoIcon size={12} /> {getTradeSnapText(invalidationReason, activeLang)}
                    </div>
                </div>
            </div>

            {/* Take Profit (TP) Targets Grid */}
            <div className={styles.tpSection}>
                <div className={styles.tpSectionHeader}>
                    <span>{getTradeSnapText('TAKE PROFIT TARGETS', activeLang)}</span>
                    <span className={styles.tpHintBadge}>{getTradeSnapText(isNoTrade ? 'No Active Targets (Awaiting Setup)' : 'Multiple Targets Setup', activeLang)}</span>
                </div>

                <div className={styles.tpGrid}>
                    <div className={styles.tpPillCard}>
                        <div className={styles.tpPillTop}>
                            <span>{getTradeSnapText('TP 1 (Conservative)', activeLang)}</span>
                            <CheckCircle2Icon size={14} className={styles.tpIcon} />
                        </div>
                        <div className={styles.tpPillVal}>{tp1}</div>
                    </div>

                    <div className={styles.tpPillCard}>
                        <div className={styles.tpPillTop}>
                            <span>{getTradeSnapText('TP 2 (Target)', activeLang)}</span>
                            <CheckCircle2Icon size={14} className={styles.tpIcon} />
                        </div>
                        <div className={styles.tpPillVal}>{tp2}</div>
                    </div>

                    <div className={styles.tpPillCard}>
                        <div className={styles.tpPillTop}>
                            <span>{getTradeSnapText('TP 3 (Extended)', activeLang)}</span>
                            <CheckCircle2Icon size={14} className={styles.tpIcon} />
                        </div>
                        <div className={styles.tpPillVal}>{tp3}</div>
                    </div>
                </div>
            </div>

            {/* Trade Rationale Box */}
            <div className={styles.rationaleBox}>
                <div className={styles.rationaleTitle}>{getTradeSnapText('TRADE RATIONALE & INSIGHTS', activeLang)}</div>
                <p className={styles.rationaleText}>
                    <StreamingText text={getTradeSnapText(rationale, activeLang)} speed={16} />
                </p>
            </div>
        </div>
    );
}
