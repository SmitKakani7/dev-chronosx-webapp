'use client';

import React, { useMemo } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { tr, formatNumber } from '@/lib/i18n';
import {
    CpuChipIcon,
    EditPencilIcon,
    RocketRunIcon,
    ShieldCheckIcon,
    ClockIntervalIcon,
    CoinsCapitalIcon,
    CalendarDateIcon,
    SparklesMiniIcon,
} from './StudioIcons';

import { collectStrategyTimeframes } from '../utils/strategyFormValidation';

function formatIndicator(ind, fallbackTf = null) {
    if (!ind) return '—';
    if (typeof ind === 'string' || typeof ind === 'number') return String(ind);
    if (ind.value !== undefined) return tr('strategyStudio.strategySpecCard.valueN', 'Value: {{v}}', { v: ind.value });
    const name = (ind.name || 'Indicator').toUpperCase();
    const tf = ind.timeframe && ind.timeframe !== fallbackTf ? ind.timeframe : '';
    if (ind.parameters && Object.keys(ind.parameters).length > 0) {
        const paramStr = Object.entries(ind.parameters)
            .map(([k, v]) => `${k}: ${v}`)
            .join(', ');
        return { name, paramStr, tf };
    }
    return { name, paramStr: '', tf };
}

function formatOperator(op) {
    if (!op) return tr('strategyStudio.strategySpecCard.matches', 'MATCHES');
    const clean = String(op).toLowerCase().trim();
    const map = {
        crossover: tr('strategyStudio.strategySpecCard.opCrossAbove', 'Crosses Above'),
        crossunder: tr('strategyStudio.strategySpecCard.opCrossBelow', 'Crosses Below'),
        '>': tr('strategyStudio.strategySpecCard.opGt', 'Greater Than (>)'),
        '<': tr('strategyStudio.strategySpecCard.opLt', 'Less Than (<)'),
        '>=': tr('strategyStudio.strategySpecCard.opGte', 'Greater / Equal (>=)'),
        '<=': tr('strategyStudio.strategySpecCard.opLte', 'Less / Equal (<=)'),
        '==': tr('strategyStudio.strategySpecCard.opEq', 'Equals (==)'),
        '!=': tr('strategyStudio.strategySpecCard.opNeq', 'Not Equal (!=)'),
    };
    return map[clean] || op.toUpperCase();
}

export default function StrategySpecCard({
    strategy = {},
    summary = null,
    onOpenModifyForm,
    onRunBacktest,
    busy = false,
    isFormOpen = false,
    isLatest = true,
}) {
    const { t, isRTL = false } = useLanguage();
    const title = strategy?.strategy_name || summary?.title || t('strategyStudio.configuredStrategy', 'Configured Strategy');
    const symbol = (Array.isArray(strategy?.stock_name) ? strategy.stock_name[0] : strategy?.stock_name) || summary?.market?.pair || 'XAUUSD';
    const timeframe = strategy?.interval || strategy?.timeframe || summary?.market?.timeframe || '15min';
    const allUsedTfs = useMemo(() => collectStrategyTimeframes(strategy), [strategy]);
    const isMultiTf = allUsedTfs.length > 1;
    const capital = strategy?.inital_capital || strategy?.capital || 10000;
    const quantity = strategy?.quantity || 0.01;
    const sizingMode = strategy?.sizing_mode || 'lots';
    const isMis = Boolean(strategy?.is_mis);
    const dataProvider = strategy?.data_provider || 'DB';

    const fromDate = strategy?.from_date || '2026-04-25';
    const toDate = strategy?.to_date || '2026-10-21';

    const entryConditions = strategy?.entry_conditions || {};
    const rules = Array.isArray(entryConditions.rules) ? entryConditions.rules : [];
    const conditionType = entryConditions.condition_type || 'all';
    const windowStart = entryConditions.entry_start_time || '00:00';
    const windowEnd = entryConditions.entry_end_time || '23:59';

    const exitConditions = strategy?.exit_conditions || {};
    const stoploss = exitConditions.stoploss ?? (summary?.risk?.stop_loss || 20);
    const stoplossType = exitConditions.stoploss_type || 'points';
    const target = exitConditions.target ?? (summary?.risk?.take_profit || 40);
    const targetType = exitConditions.target_type || 'points';
    const trailingSl = Boolean(exitConditions.trailing_stoploss);

    // Direction label
    const directionLabel = useMemo(() => {
        if (strategy?.entry_type === 0) return t('strategyStudio.longOnly', 'Long Only');
        if (strategy?.entry_type === 1) return t('strategyStudio.shortOnly', 'Short Only');
        return t('strategyStudio.longAndShort', 'Long & Short');
    }, [strategy?.entry_type, t]);

    return (
        <div className={styles.strategySpecCard} dir={isRTL ? 'rtl' : undefined}>
            {/* Header: Title, Metadata, and Primary Action Buttons */}
            <div className={styles.strategySpecHeader}>
                <div className={styles.strategySpecHeaderLeft}>
                    <div className={styles.strategySpecIcon}>
                        <CpuChipIcon size={20} color="#00B7FF" />
                    </div>
                    <div className={styles.strategySpecTitleWrap}>
                        <div className={styles.strategySpecTitle}>{title}</div>
                        <div className={styles.strategySpecMeta}>
                            <span>{symbol}</span>
                            <span>•</span>
                            <span>{isMultiTf ? t('strategyStudio.strategySpecCard.mtf', 'MTF ({{tfs}})', { tfs: allUsedTfs.join(' / ') }) : timeframe}</span>
                            <span>•</span>
                            <span className={styles.strategySpecReadyBadge}>
                                <span className={styles.strategySpecPulseDot} />
                                {isLatest
                                    ? t('strategyStudio.readyToRun', 'Ready to Run')
                                    : t('strategyStudio.previousVersion', 'Previous Version')}
                            </span>
                        </div>
                    </div>
                </div>

                {isLatest && (
                    <div className={styles.strategySpecActions}>
                        <button
                            type="button"
                            className={styles.btnGhostAction}
                            style={{ padding: '7px 14px', fontSize: '12.5px' }}
                            onClick={() => onOpenModifyForm?.()}
                            title={t('strategyStudio.modifyStrategyTitle', 'Open strategy modification side-by-side with chat')}
                        >
                            <EditPencilIcon size={14} color="currentColor" />
                            <span>{isFormOpen ? t('strategyStudio.modifyStrategyActive', 'Modify Strategy (Active)') : t('strategyStudio.modifyStrategy', 'Modify Strategy')}</span>
                        </button>

                        <button
                            type="button"
                            className={styles.btnPrimaryAction}
                            style={{ padding: '7px 16px', fontSize: '12.5px' }}
                            onClick={() => onRunBacktest?.()}
                            disabled={busy}
                        >
                            <RocketRunIcon size={14} color="currentColor" />
                            <span>{t('strategyStudio.runBacktest', 'Run Backtest')}</span>
                        </button>
                    </div>
                )}
            </div>

            {/* 4-Column Key Metrics / Parameters Grid */}
            <div className={styles.specOverviewGrid}>
                {/* 1. Target Market */}
                <div className={styles.specMetricCard}>
                    <div className={styles.specMetricTop}>
                        <span className={styles.specMetricLabel}>{t('strategyStudio.targetMarket', 'Target Market')}</span>
                        <CpuChipIcon size={13} color="#00B7FF" />
                    </div>
                    <div className={styles.specMetricValue}>{symbol}</div>
                    <div className={styles.specMetricSub}>
                        <span>{dataProvider} {t('strategyStudio.feed', 'Feed')}</span>
                        <span>•</span>
                        <span>{isMis ? t('strategyStudio.intradayMis', 'Intraday (MIS)') : t('strategyStudio.positional', 'Positional')}</span>
                    </div>
                </div>

                {/* 2. Timeframe & Interval */}
                <div className={styles.specMetricCard}>
                    <div className={styles.specMetricTop}>
                        <span className={styles.specMetricLabel}>{t('strategyStudio.timeframeLabel', 'Timeframe')}</span>
                        <ClockIntervalIcon size={13} color="#00B7FF" />
                    </div>
                    <div className={styles.specMetricValue}>
                        {isMultiTf ? allUsedTfs.join(' + ') : timeframe}
                    </div>
                    <div className={styles.specMetricSub}>
                        {isMultiTf && <span style={{ color: '#00B7FF', fontWeight: 600 }}>{t('strategyStudio.strategySpecCard.multiTf', 'Multi-TF •')} </span>}
                        <span>{t('strategyStudio.window', 'Window')}: {windowStart}–{windowEnd}</span>
                    </div>
                </div>

                {/* 3. Capital & Lot Size */}
                <div className={styles.specMetricCard}>
                    <div className={styles.specMetricTop}>
                        <span className={styles.specMetricLabel}>{t('strategyStudio.capitalAndSizing', 'Capital & Sizing')}</span>
                        <CoinsCapitalIcon size={13} color="#00B7FF" />
                    </div>
                    <div className={styles.specMetricValue}>
                        ${formatNumber(Number(capital))}
                    </div>
                    <div className={styles.specMetricSub}>
                        <span>{quantity} {sizingMode}</span>
                        <span>•</span>
                        <span>{directionLabel}</span>
                    </div>
                </div>

                {/* 4. Backtest Period */}
                <div className={styles.specMetricCard}>
                    <div className={styles.specMetricTop}>
                        <span className={styles.specMetricLabel}>{t('strategyStudio.dateWindow', 'Date Window')}</span>
                        <CalendarDateIcon size={13} color="#00B7FF" />
                    </div>
                    <div className={styles.specMetricValue} style={{ fontSize: '13px' }}>
                        {fromDate}
                    </div>
                    <div className={styles.specMetricSub}>
                        <span>{t('strategyStudio.until', 'Until')} {toDate}</span>
                    </div>
                </div>
            </div>

            {/* Section: Entry Trigger Conditions & Rules Flow */}
            <div className={styles.specSectionBlock}>
                <div className={styles.specSectionHeader}>
                    <div className={styles.specSectionTitleWrap}>
                        <SparklesMiniIcon size={14} color="#00B7FF" />
                        <span className={styles.specSectionTitle}>{t('strategyStudio.entryConditionsTitle', 'Entry Conditions & Triggers')}</span>
                    </div>
                    <span className={styles.specLogicBadge}>
                        {t('strategyStudio.logic', 'Logic')}: {conditionType === 'all' ? t('strategyStudio.matchAll', 'Match ALL Conditions (AND)') : t('strategyStudio.matchAny', 'Match ANY Condition (OR)')}
                    </span>
                </div>

                <div className={styles.specRulesList}>
                    {rules.length > 0 ? (
                        rules.map((r, i) => {
                            const ruleTf = r.timeframe || entryConditions.timeframe || timeframe;
                            const ind1 = formatIndicator(r.indicator1, ruleTf);
                            const ind2 = formatIndicator(r.indicator2, ruleTf);
                            const opText = formatOperator(r.operator);

                            return (
                                <div key={i} className={styles.specRuleFlowCard}>
                                    <div className={styles.specRuleFlowLeft}>
                                        {ruleTf && (
                                            <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', background: 'rgba(0, 183, 255,0.14)', color: '#00B7FF' }}>
                                                {ruleTf}
                                            </span>
                                        )}
                                        {/* Left Indicator */}
                                        <div className={styles.specIndicatorPill}>
                                            {typeof ind1 === 'object' && ind1.tf && (
                                                <span style={{ fontSize: '10px', color: '#00B7FF', fontWeight: 700 }}>[{ind1.tf}]</span>
                                            )}
                                            <span>{typeof ind1 === 'string' ? ind1 : ind1.name}</span>
                                            {typeof ind1 === 'object' && ind1.paramStr && (
                                                <span className={styles.paramSub}>({ind1.paramStr})</span>
                                            )}
                                        </div>

                                        {/* Operator Badge */}
                                        <div className={styles.specOperatorBadge}>
                                            <span>{opText}</span>
                                        </div>

                                        {/* Right Indicator / Value */}
                                        <div className={styles.specIndicatorPill}>
                                            {typeof ind2 === 'object' && ind2.tf && (
                                                <span style={{ fontSize: '10px', color: '#00B7FF', fontWeight: 700 }}>[{ind2.tf}]</span>
                                            )}
                                            <span>{typeof ind2 === 'string' ? ind2 : ind2.name}</span>
                                            {typeof ind2 === 'object' && ind2.paramStr && (
                                                <span className={styles.paramSub}>({ind2.paramStr})</span>
                                            )}
                                        </div>
                                    </div>

                                    {isLatest && (
                                        <button
                                            type="button"
                                            className={styles.specRuleEditBtn}
                                            onClick={() => onOpenModifyForm?.()}
                                            title={t('strategyStudio.strategySpecCard.editRuleTitle', 'Edit rule parameters in form')}
                                        >
                                            <EditPencilIcon size={11} color="currentColor" />
                                            <span>{t('strategyStudio.strategySpecCard.edit', 'Edit')}</span>
                                        </button>
                                    )}
                                </div>
                            );
                        })
                    ) : (
                        <div style={{ padding: '12px', fontSize: '12px', color: '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                            <span>{t('strategyStudio.strategySpecCard.momentumTrigger', 'Momentum trigger configured from prompt exploration.')}</span>
                            {isLatest && (
                                <button
                                    type="button"
                                    className={styles.specRuleEditBtn}
                                    onClick={() => onOpenModifyForm?.()}
                                >
                                    {t('strategyStudio.strategySpecCard.addRule', '+ Add Rule')}
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Section: Risk & Exit Safeguards (Stop Loss & Take Profit) */}
            <div className={styles.specRiskGrid}>
                {/* Stop Loss Card */}
                <div className={`${styles.specRiskCard} ${styles.riskSlCard}`}>
                    <div className={styles.specRiskHeader}>
                        <div className={styles.specRiskTitle}>
                            <ShieldCheckIcon size={14} color="#f59e0b" />
                            <span>{t('strategyStudio.strategySpecCard.stopLossProtection', 'Stop Loss Protection')}</span>
                        </div>
                        <span style={{ fontSize: '10.5px', color: '#f59e0b', fontWeight: 700, textTransform: 'uppercase' }}>
                            {t('strategyStudio.strategySpecCard.riskLimit', 'Risk Limit')}
                        </span>
                    </div>
                    <div className={styles.specRiskValue}>
                        {stoploss} {stoplossType}
                    </div>
                    <div className={styles.specRiskDesc}>
                        {trailingSl ? t('strategyStudio.strategySpecCard.trailingActive', 'Dynamic trailing stop loss active') : t('strategyStudio.strategySpecCard.fixedStop', 'Fixed stop loss protection per trade')}
                    </div>
                </div>

                {/* Take Profit Target Card */}
                <div className={`${styles.specRiskCard} ${styles.riskTpCard}`}>
                    <div className={styles.specRiskHeader}>
                        <div className={styles.specRiskTitle}>
                            <RocketRunIcon size={14} color="#00B7FF" />
                            <span>{t('strategyStudio.strategySpecCard.takeProfitTarget', 'Take Profit Target')}</span>
                        </div>
                        <span style={{ fontSize: '10.5px', color: '#00B7FF', fontWeight: 700, textTransform: 'uppercase' }}>
                            {t('strategyStudio.strategySpecCard.targetExit', 'Target Exit')}
                        </span>
                    </div>
                    <div className={styles.specRiskValue}>
                        {target} {targetType}
                    </div>
                    <div className={styles.specRiskDesc}>
                        {stoploss && target && !isNaN(Number(target)) && !isNaN(Number(stoploss)) && Number(stoploss) > 0 ? (
                            <span>{t('strategyStudio.strategySpecCard.rewardToRisk', 'Expected Reward-to-Risk: 1 : {{r}} R:R', { r: (Number(target) / Number(stoploss)).toFixed(1) })}</span>
                        ) : (
                            <span>{t('strategyStudio.strategySpecCard.autoTp', 'Automated take-profit objective')}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Bottom Utility Status Bar */}
            <div className={styles.specBottomActions}>
                <span style={{ fontSize: '11.5px', color: isLatest ? '#00B7FF' : '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <SparklesMiniIcon size={13} color={isLatest ? '#00B7FF' : '#94a3b8'} />
                    <span>
                        {isLatest
                            ? t('strategyStudio.strategySpecCard.readyForBacktest', 'Strategy ready for backtesting simulation')
                            : t('strategyStudio.strategySpecCard.historicalSnapshot', 'Historical strategy snapshot from earlier turn')}
                    </span>
                </span>

                {isLatest && (
                    <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                        {t('strategyStudio.strategySpecCard.clickRun', 'Click "Run Backtest" to simulate performance')}
                    </span>
                )}
            </div>
        </div>
    );
}
