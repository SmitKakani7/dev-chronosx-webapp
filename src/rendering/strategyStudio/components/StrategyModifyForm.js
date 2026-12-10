'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StrategyRulesEditor from './StrategyRulesEditor';
import CustomSelect from './CustomSelect';
import { UploadFileIcon } from './StudioIcons';
import { useLanguage } from '@/context/LanguageContext';
import {
    DEFAULT_BOUNDED_OSCILLATORS,
    addOneYear,
    subtractOneYear,
    getDaysDiff,
    getTodayIso,
    minDateStr,
    maxDateStr,
    validateExitSafeguard,
    validateRuleOperands,
    collectStrategyTimeframes,
} from '../utils/strategyFormValidation';

export default function StrategyModifyForm({
    initialStrategy,
    metadata,
    indIndex = {},
    formErrors = [],
    busy = false,
    hideTitle = false,
    onSave,
    onCancel,
}) {
    const { t } = useLanguage();
    const [dateError, setDateError] = useState('');
    const [localErrors, setLocalErrors] = useState([]);
    const lastInitKeyRef = useRef(null);
    const [draft, setDraft] = useState(() => {
        const base = structuredClone(initialStrategy || {});
        if (!base.entry_conditions) {
            base.entry_conditions = {
                entry_start_time: '00:00',
                entry_end_time: '23:59',
                condition_type: 'all',
                rules: [],
            };
        }
        if (!base.exit_conditions) {
            base.exit_conditions = {
                target: null,
                target_type: 'points',
                stoploss: null,
                stoploss_type: 'points',
                atr_length: 14,
                trailing_stoploss: false,
                condition_type: 'any',
                rules: [],
            };
        }
        return base;
    });

    useEffect(() => {
        if (initialStrategy && Object.keys(initialStrategy).length > 0) {
            const nextKey = JSON.stringify(initialStrategy);
            if (lastInitKeyRef.current === nextKey) return;
            lastInitKeyRef.current = nextKey;
            const base = structuredClone(initialStrategy);
            if (!base.entry_conditions) {
                base.entry_conditions = {
                    entry_start_time: '00:00',
                    entry_end_time: '23:59',
                    condition_type: 'all',
                    rules: [],
                };
            }
            if (!base.exit_conditions) {
                base.exit_conditions = {
                    target: null,
                    target_type: 'points',
                    stoploss: null,
                    stoploss_type: 'points',
                    atr_length: 14,
                    trailing_stoploss: false,
                    condition_type: 'any',
                    rules: [],
                };
            }
            setDraft(base);
        }
    }, [initialStrategy]);

    // Resolve metadata - handle different API response shapes with complete fallbacks
    const rawMeta = metadata || {};
    const defaultPairs = [
        { symbol: 'XAUUSD', label: 'XAU/USD (Gold)' },
        { symbol: 'EURUSD', label: 'EUR/USD' },
        { symbol: 'GBPUSD', label: 'GBP/USD' },
        { symbol: 'GBPJPY', label: 'GBP/JPY' },
        { symbol: 'EURJPY', label: 'EUR/JPY' },
        { symbol: 'USDCAD', label: 'USD/CAD' },
    ];
    const defaultTfs = ['5min', '15min', '30min', '1hour', '4hour', '1day'];
    const defaultDirs = [
        { value: 0, label: t('strategyStudio.strategyModifyForm.longBuy', 'Long / Buy') },
        { value: 1, label: t('strategyStudio.strategyModifyForm.shortSell', 'Short / Sell') },
    ];
    const defaultExitTypes = [
        { value: 'points', label: t('strategyStudio.strategyModifyForm.unitPoints', 'Points (broker points)') },
        { value: 'pips', label: t('strategyStudio.strategyModifyForm.unitPips', 'Pips') },
        { value: 'percent', label: t('strategyStudio.strategyModifyForm.unitPercent', '% of entry price') },
        { value: 'atr', label: t('strategyStudio.strategyModifyForm.unitAtr', 'x ATR (multiple of ATR)') },
        { value: 'dollar', label: t('strategyStudio.strategyModifyForm.unitDollar', '$ per lot') },
    ];
    const defaultCondTypes = [
        { value: 'all', label: t('strategyStudio.strategyModifyForm.allRules', 'ALL rules must be true (AND)') },
        { value: 'any', label: t('strategyStudio.strategyModifyForm.anyRule', 'ANY rule can be true (OR)') },
    ];
    const defaultOps = [
        { value: 'crossover', label: t('strategyStudio.strategyModifyForm.opCrossAbove', 'crosses above') },
        { value: 'crossdown', label: t('strategyStudio.strategyModifyForm.opCrossBelow', 'crosses below') },
        { value: '>', label: t('strategyStudio.strategyModifyForm.opGt', 'is greater than (>)') },
        { value: '>=', label: t('strategyStudio.strategyModifyForm.opGte', 'is greater than or equal to (>=)') },
        { value: '<', label: t('strategyStudio.strategyModifyForm.opLt', 'is less than (<)') },
        { value: '<=', label: t('strategyStudio.strategyModifyForm.opLte', 'is less than or equal to (<=)') },
        { value: '==', label: t('strategyStudio.strategyModifyForm.opEq', 'equals (==)') },
    ];

    const rawLimits = rawMeta.limits || rawMeta.data?.limits || {};
    const todayStr = getTodayIso();
    const minFromDate = rawLimits.from_date_min || '2023-12-03';
    const maxToDate = rawLimits.to_date_max || todayStr;
    const maxRangeDays = rawLimits.max_date_range_days || 366;
    const minQty = rawLimits.quantity_min ?? 0.01;
    const maxQty = rawLimits.quantity_max ?? 100;
    const minCapital = rawLimits.initial_capital_min ?? 100;
    const minAtrLen = rawLimits.atr_length_min ?? 1;
    const maxAtrLen = rawLimits.atr_length_max ?? 1000;
    const boundedOscillators = rawLimits.bounded_oscillators || DEFAULT_BOUNDED_OSCILLATORS;

    const m = {
        pairs: (rawMeta.pairs?.length ? rawMeta.pairs : rawMeta.data?.pairs) || defaultPairs,
        timeframes: ((rawMeta.timeframes?.length ? rawMeta.timeframes : rawMeta.data?.timeframes) || defaultTfs)
            .filter((tf) => !['1min', '1m', 'm1'].includes(String(tf).toLowerCase())),
        directions: (rawMeta.directions?.length ? rawMeta.directions : rawMeta.data?.directions) || defaultDirs,
        exit_value_types: (rawMeta.exit_value_types?.length ? rawMeta.exit_value_types : rawMeta.data?.exit_value_types) || defaultExitTypes,
        condition_types: (rawMeta.condition_types?.length ? rawMeta.condition_types : rawMeta.data?.condition_types) || defaultCondTypes,
        operators: (rawMeta.operators?.length ? rawMeta.operators : rawMeta.data?.operators) || defaultOps,
        indicator_groups: rawMeta.indicator_groups || rawMeta.data?.indicator_groups || [],
    };

    const en = draft.entry_conditions;
    const ex = draft.exit_conditions;

    const pairOpts = (m.pairs || []).map((p) => ({ value: p.symbol, label: p.label || p.symbol }));
    const tfOpts = (m.timeframes || []).map((t) => ({ value: t, label: t }));

    // Extract current pair safely (string or array)
    const currentPair = Array.isArray(draft.stock_name)
        ? (draft.stock_name[0] || '')
        : (draft.stock_name || draft.symbol || draft.instrument || '');
    const hasPairInOpts = !currentPair || pairOpts.some((p) => p.value === currentPair);
    if (!hasPairInOpts) {
        pairOpts.unshift({ value: currentPair, label: currentPair });
    }

    const currentTf = draft.interval || draft.timeframe || '';
    const hasTfInOpts = !currentTf || tfOpts.some((t) => t.value === currentTf);
    if (!hasTfInOpts) {
        tfOpts.unshift({ value: currentTf, label: currentTf });
    }

    const directionOpts = [...(m.directions || [])];
    let currentDir = draft.entry_type;
    if (typeof currentDir === 'string') {
        const lower = currentDir.toLowerCase();
        if (lower === 'buy' || lower === 'long' || lower === '0') currentDir = 0;
        else if (lower === 'sell' || lower === 'short' || lower === '1') currentDir = 1;
    }
    const hasDirInOpts = currentDir == null || directionOpts.some((d) => String(d.value) === String(currentDir));
    if (!hasDirInOpts) {
        const dirLabel = currentDir === 0 ? t('strategyStudio.strategyModifyForm.longBuy', 'Long / Buy') : currentDir === 1 ? t('strategyStudio.strategyModifyForm.shortSell', 'Short / Sell') : t('strategyStudio.strategyModifyForm.directionN', 'Direction {{n}}', { n: currentDir });
        directionOpts.unshift({ value: currentDir, label: dirLabel });
    }

    const handleFieldChange = (key, val) => {
        setDraft((prev) => ({
            ...prev,
            [key]: val,
        }));
    };

    const sanitizeDecimalInput = (raw) => String(raw || '').replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');

    const handleFromDateChange = (newVal) => {
        let fromVal = newVal || null;
        if (fromVal && fromVal < minFromDate) fromVal = minFromDate;
        if (fromVal && fromVal > maxToDate) fromVal = maxToDate;
        let toVal = draft.to_date;
        if (fromVal && toVal) {
            const diff = getDaysDiff(fromVal, toVal);
            if (diff < 0 || diff > maxRangeDays) {
                toVal = minDateStr(addOneYear(fromVal), maxToDate);
            }
        }
        setDateError('');
        setDraft((prev) => ({
            ...prev,
            from_date: fromVal,
            to_date: toVal,
        }));
    };

    const handleToDateChange = (newVal) => {
        let toVal = newVal || null;
        if (toVal && toVal > maxToDate) toVal = maxToDate;
        if (toVal && toVal < minFromDate) toVal = minFromDate;
        let fromVal = draft.from_date;
        if (toVal && fromVal) {
            const diff = getDaysDiff(fromVal, toVal);
            if (diff < 0 || diff > maxRangeDays) {
                fromVal = maxDateStr(subtractOneYear(toVal), minFromDate);
            }
        }
        setDateError('');
        setDraft((prev) => ({
            ...prev,
            from_date: fromVal,
            to_date: toVal,
        }));
    };

    const handleEntryChange = (updatedEntry) => {
        setDraft((prev) => ({
            ...prev,
            entry_conditions: updatedEntry,
        }));
    };

    const handleExitChange = (updatedExit) => {
        setDraft((prev) => ({
            ...prev,
            exit_conditions: updatedExit,
        }));
    };

    const handleSubmit = async (e) => {
        e?.preventDefault?.();
        const errs = [];
        let firstDateErr = '';
        const pushDateErr = (msg) => {
            if (!firstDateErr) firstDateErr = msg;
            errs.push(msg);
        };
        if (draft.from_date && draft.from_date < minFromDate) {
            pushDateErr(t('strategyStudio.strategyModifyForm.fromDateEarlier', 'From Date cannot be earlier than {{min}} (DB data starts 2023-12-03 23:00:00).', { min: minFromDate }));
        }
        if (draft.to_date && draft.to_date > maxToDate) {
            pushDateErr(t('strategyStudio.strategyModifyForm.toDateLater', 'To Date cannot be later than current date ({{max}}).', { max: maxToDate }));
        }
        if (draft.from_date && draft.to_date) {
            const diff = getDaysDiff(draft.from_date, draft.to_date);
            if (diff <= 0) {
                pushDateErr(t('strategyStudio.strategyModifyForm.fromBeforeTo', 'From Date must be earlier than To Date.'));
            } else if (diff > maxRangeDays) {
                pushDateErr(t('strategyStudio.strategyModifyForm.rangeExceeds', 'Date range cannot exceed 1 year (max {{days}} days).', { days: maxRangeDays }));
            }
        }

        const rawQty = draft.quantity;
        const parsedQty = (rawQty === '' || rawQty === null || rawQty === undefined) ? minQty : Number(rawQty);
        if (!isFinite(parsedQty) || parsedQty < minQty || Math.round(parsedQty * 100) / 100 < minQty || parsedQty > maxQty) {
            errs.push(t('strategyStudio.strategyModifyForm.lotsRange', 'Lots (Quantity) must be between {{min}} and {{max}}.', { min: minQty, max: maxQty }));
        }

        const rawCap = draft.inital_capital;
        const parsedCap = (rawCap === '' || rawCap === null || rawCap === undefined) ? 10000 : Number(rawCap);
        if (!isFinite(parsedCap) || parsedCap < minCapital) {
            errs.push(t('strategyStudio.strategyModifyForm.capitalMin', 'Initial Capital ($) must be at least ${{min}}.', { min: minCapital }));
        }

        const targetCheck = validateExitSafeguard(
            draft.exit_conditions?.target,
            draft.exit_conditions?.target_type || 'points',
            t('strategyStudio.strategyModifyForm.takeProfitLabel', 'Take Profit'),
            false,
            rawLimits
        );
        if (targetCheck.error) errs.push(targetCheck.error);

        const slCheck = validateExitSafeguard(
            draft.exit_conditions?.stoploss,
            draft.exit_conditions?.stoploss_type || 'points',
            t('strategyStudio.strategyModifyForm.stopLossLabel', 'Stop Loss'),
            true,
            rawLimits
        );
        if (slCheck.error) errs.push(slCheck.error);

        const rawAtrLen = draft.exit_conditions?.atr_length;
        const parsedAtrLen = (rawAtrLen === '' || rawAtrLen === null || rawAtrLen === undefined) ? 14 : Number(rawAtrLen);
        if (!isFinite(parsedAtrLen) || Math.abs(parsedAtrLen - Math.round(parsedAtrLen)) > 1e-9 || parsedAtrLen < minAtrLen || parsedAtrLen > maxAtrLen) {
            errs.push(t('strategyStudio.strategyModifyForm.atrRange', 'ATR Length must be a whole number between {{min}} and {{max}}.', { min: minAtrLen, max: maxAtrLen }));
        }

        errs.push(...validateRuleOperands(draft.entry_conditions?.rules, t('strategyStudio.strategyModifyForm.entryPrefix', 'Entry'), indIndex, boundedOscillators, draft.entry_conditions?.timeframe, currentTf || '15min'));
        errs.push(...validateRuleOperands(draft.exit_conditions?.rules, t('strategyStudio.strategyModifyForm.exitPrefix', 'Exit'), indIndex, boundedOscillators, draft.exit_conditions?.timeframe, currentTf || '15min'));

        if (errs.length > 0) {
            setDateError(firstDateErr);
            setLocalErrors(errs);
            return;
        }

        setDateError('');
        setLocalErrors([]);
        const cleanedExit = {
            ...(draft.exit_conditions || {}),
            target: targetCheck.value,
            stoploss: slCheck.value,
            atr_length: Math.round(parsedAtrLen),
        };
        const cleanedDraft = {
            ...draft,
            exit_conditions: cleanedExit,
            inital_capital: parsedCap,
            quantity: Math.round(parsedQty * 100) / 100,
        };
        onSave(cleanedDraft);
    };

    return (
        <form className={styles.copilotCard} onSubmit={handleSubmit} noValidate>
            {!hideTitle && (
                <div className={styles.cardHeaderRow}>
                    <h2 className={styles.cardTitle}>{t('strategyStudio.strategyModifyForm.modifyStrategy', 'Modify Strategy')}</h2>
                </div>
            )}

            {/* General & Market Parameters */}
            <div className={styles.formGrid}>
                <div className={styles.formField} style={{ gridColumn: '1 / -1' }}>
                    <label>{t('strategyStudio.strategyModifyForm.strategyName', 'Strategy Name')}</label>
                    <input
                        type="text"
                        value={draft.strategy_name || ''}
                        onChange={(e) => handleFieldChange('strategy_name', e.target.value || null)}
                        placeholder={t('strategyStudio.strategyModifyForm.strategyNamePlaceholder', 'My Momentum Strategy')}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.pair', 'Pair')}</label>
                    <CustomSelect
                        value={currentPair}
                        onChange={(val) =>
                            handleFieldChange('stock_name', val ? [val] : null)
                        }
                        options={pairOpts}
                        placeholder={t('strategyStudio.strategyModifyForm.selectPair', 'Select pair')}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>
                        {t('strategyStudio.strategyModifyForm.baseTimeframe', 'Base Timeframe')}
                        {collectStrategyTimeframes(draft).length > 1 && (
                            <small style={{ color: '#18c98b', fontWeight: 500, marginLeft: '6px' }}>
                                {t('strategyStudio.strategyModifyForm.mtf', '(MTF: {{tfs}})', { tfs: collectStrategyTimeframes(draft).join(', ') })}
                            </small>
                        )}
                    </label>
                    <CustomSelect
                        value={currentTf}
                        onChange={(val) => handleFieldChange('interval', val || null)}
                        options={tfOpts}
                        placeholder={t('strategyStudio.strategyModifyForm.selectTimeframe', 'Select timeframe')}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.fromDate', 'From Date')}</label>
                    <input
                        type="date"
                        value={draft.from_date || ''}
                        min={maxDateStr(minFromDate, draft.to_date ? subtractOneYear(draft.to_date) : minFromDate)}
                        max={minDateStr(maxToDate, draft.to_date || maxToDate)}
                        onChange={(e) => handleFromDateChange(e.target.value)}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.toDate', 'To Date')}</label>
                    <input
                        type="date"
                        value={draft.to_date || ''}
                        min={maxDateStr(minFromDate, draft.from_date || minFromDate)}
                        max={minDateStr(maxToDate, draft.from_date ? addOneYear(draft.from_date) : maxToDate)}
                        onChange={(e) => handleToDateChange(e.target.value)}
                    />
                </div>

                {dateError && (
                    <div style={{ gridColumn: '1 / -1', color: '#ef4444', fontSize: '12px', fontWeight: 600, marginTop: '-4px' }}>
                        {dateError}
                    </div>
                )}

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.direction', 'Direction')}</label>
                    <CustomSelect
                        value={currentDir != null ? currentDir : ''}
                        onChange={(val) =>
                            handleFieldChange(
                                'entry_type',
                                val === '' ? null : parseInt(val, 10)
                            )
                        }
                        options={directionOpts}
                        placeholder={t('strategyStudio.strategyModifyForm.selectDirection', 'Select direction')}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.lotsQuantity', 'Lots (Quantity)')} <small style={{ color: '#94a3b8', fontWeight: 400 }}>{t('strategyStudio.strategyModifyForm.minMax', '(min {{min}}, max {{max}})', { min: minQty, max: maxQty })}</small></label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder={String(minQty)}
                        value={draft.quantity ?? ''}
                        onChange={(e) => {
                            const val = sanitizeDecimalInput(e.target.value);
                            handleFieldChange('quantity', val === '' ? '' : val);
                        }}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.initialCapital', 'Initial Capital ($)')} <small style={{ color: '#94a3b8', fontWeight: 400 }}>{t('strategyStudio.strategyModifyForm.minCapital', '(min ${{min}})', { min: minCapital })}</small></label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder="10000"
                        value={draft.inital_capital ?? ''}
                        onChange={(e) => {
                            const val = sanitizeDecimalInput(e.target.value);
                            handleFieldChange('inital_capital', val === '' ? '' : val);
                        }}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.closeAtDayEnd', 'Close At Day End')}</label>
                    <CustomSelect
                        value={draft.is_mis ? 'true' : 'false'}
                        onChange={(val) => handleFieldChange('is_mis', val === 'true')}
                        options={[
                            { value: 'false', label: t('strategyStudio.strategyModifyForm.no', 'No') },
                            { value: 'true', label: t('strategyStudio.strategyModifyForm.yes', 'Yes') },
                        ]}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.entryWindowStart', 'Entry Window Start')}</label>
                    <input
                        type="time"
                        value={en?.entry_start_time || '00:00'}
                        onChange={(e) =>
                            handleEntryChange({ ...en, entry_start_time: e.target.value })
                        }
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.entryWindowEnd', 'Entry Window End')}</label>
                    <input
                        type="time"
                        value={en?.entry_end_time || '23:59'}
                        onChange={(e) =>
                            handleEntryChange({ ...en, entry_end_time: e.target.value })
                        }
                    />
                </div>
            </div>

            {/* Entry Rules Section */}
            <StrategyRulesEditor
                title={t('strategyStudio.strategyModifyForm.entryRules', 'Entry Rules')}
                conditions={en}
                isExit={false}
                conditionTypes={m.condition_types}
                operators={m.operators}
                indicatorGroups={m.indicator_groups}
                indIndex={indIndex}
                timeframes={m.timeframes}
                baseTimeframe={currentTf || '15min'}
                onChange={handleEntryChange}
            />

            {/* Exit Section: TP / SL / ATR / Trailing */}
            <div className={styles.sectionSubheader} style={{ marginTop: '20px' }}>{t('strategyStudio.strategyModifyForm.exitSafeguards', 'Exit Safeguards — Take Profit & Stop Loss')}</div>
            <div className={styles.formGrid}>
                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.takeProfitBlank', 'Take Profit (blank = off)')}</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder={t('strategyStudio.strategyModifyForm.off', 'Off')}
                        value={ex?.target ?? ''}
                        onChange={(e) => {
                            const val = sanitizeDecimalInput(e.target.value);
                            handleExitChange({
                                ...ex,
                                target: val === '' ? null : val,
                            });
                        }}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.tpUnit', 'TP Unit')}</label>
                    <CustomSelect
                        value={ex?.target_type || 'points'}
                        onChange={(val) => handleExitChange({ ...ex, target_type: val })}
                        options={m.exit_value_types}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.stopLossBlank', 'Stop Loss (blank = off)')}</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder={t('strategyStudio.strategyModifyForm.off', 'Off')}
                        value={ex?.stoploss ?? ''}
                        onChange={(e) => {
                            const val = sanitizeDecimalInput(e.target.value);
                            handleExitChange({
                                ...ex,
                                stoploss: val === '' ? null : val,
                            });
                        }}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.slUnit', 'SL Unit')}</label>
                    <CustomSelect
                        value={ex?.stoploss_type || 'points'}
                        onChange={(val) => handleExitChange({ ...ex, stoploss_type: val })}
                        options={m.exit_value_types}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.atrLength', 'ATR Length')} <small style={{ color: '#94a3b8', fontWeight: 400 }}>({minAtrLen}..{maxAtrLen})</small></label>
                    <input
                        type="text"
                        inputMode="numeric"
                        placeholder="14"
                        value={ex?.atr_length ?? 14}
                        onChange={(e) => {
                            const val = e.target.value.replace(/[^0-9]/g, '');
                            handleExitChange({
                                ...ex,
                                atr_length: val === '' ? '' : val,
                            });
                        }}
                    />
                </div>

                <div className={styles.formField}>
                    <label>{t('strategyStudio.strategyModifyForm.trailingStop', 'Trailing Stop')}</label>
                    <CustomSelect
                        value={ex?.trailing_stoploss ? 'true' : 'false'}
                        onChange={(val) =>
                            handleExitChange({
                                ...ex,
                                trailing_stoploss: val === 'true',
                            })
                        }
                        options={[
                            { value: 'false', label: t('strategyStudio.strategyModifyForm.no', 'No') },
                            { value: 'true', label: t('strategyStudio.strategyModifyForm.yes', 'Yes') },
                        ]}
                        width="100%"
                    />
                </div>
            </div>

            {/* Exit Indicator Rules Section */}
            <StrategyRulesEditor
                title={t('strategyStudio.strategyModifyForm.indicatorExitRules', 'Indicator Exit Rules (Optional)')}
                conditions={ex}
                isExit={true}
                target={ex?.target}
                targetType={ex?.target_type}
                stoploss={ex?.stoploss}
                stoplossType={ex?.stoploss_type}
                conditionTypes={m.condition_types}
                operators={m.operators}
                indicatorGroups={m.indicator_groups}
                indIndex={indIndex}
                timeframes={m.timeframes}
                baseTimeframe={currentTf || '15min'}
                onChange={handleExitChange}
            />

            {/* Form Validation Errors */}
            {(localErrors.length > 0 || (formErrors && formErrors.length > 0)) && (
                <div className={styles.validationErrors}>
                    <strong>{t('strategyStudio.strategyModifyForm.pleaseFix', 'Please fix the following:')}</strong>
                    <ul>
                        {[...localErrors, ...(formErrors || [])].map((err, idx) => (
                            <li key={idx}>{err}</li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Actions */}
            <div className={styles.cardActions}>
                <button
                    type="submit"
                    className={styles.btnPrimaryAction}
                    disabled={busy}
                >
                    {busy ? (
                        <span>{t('strategyStudio.strategyModifyForm.saving', 'Saving…')}</span>
                    ) : (
                        <>
                            <UploadFileIcon size={14} color="#ffffff" />
                            <span>{t('strategyStudio.strategyModifyForm.saveStrategy', 'Save strategy')}</span>
                        </>
                    )}
                </button>
                <button
                    type="button"
                    className={styles.btnGhostAction}
                    onClick={onCancel}
                    disabled={busy}
                >
                    {t('strategyStudio.strategyModifyForm.cancel', 'Cancel')}
                </button>
            </div>
        </form>
    );
}
