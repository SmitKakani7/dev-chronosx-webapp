'use client';

import React, { useState, useEffect, useRef } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StrategyRulesEditor from './StrategyRulesEditor';
import CustomSelect from './CustomSelect';
import { UploadFileIcon } from './StudioIcons';

// Date helpers to enforce max 1-year range
function addOneYear(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!y || !m || !d) return '';
    const targetDay = (m === 2 && d === 29) ? 28 : d;
    const nextYear = y + 1;
    return `${nextYear}-${String(m).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

function subtractOneYear(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!y || !m || !d) return '';
    const targetDay = (m === 2 && d === 29) ? 28 : d;
    const prevYear = y - 1;
    return `${prevYear}-${String(m).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

function getDaysDiff(fromStr, toStr) {
    if (!fromStr || !toStr) return 0;
    const [y1, m1, d1] = fromStr.split('-').map(Number);
    const [y2, m2, d2] = toStr.split('-').map(Number);
    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
    const from = Date.UTC(y1, m1 - 1, d1);
    const to = Date.UTC(y2, m2 - 1, d2);
    return (to - from) / (1000 * 60 * 60 * 24);
}

const DEFAULT_BOUNDED_OSCILLATORS = {
    rsi: [0, 100], stoch: [0, 100], stoch_d: [0, 100], mfi: [0, 100], adx: [0, 100],
    willr: [-100, 0], cmo: [-100, 100], bop: [-1, 1], ebsw: [-1, 1],
};

function getTodayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function minDateStr(a, b) {
    if (!a) return b || undefined;
    if (!b) return a || undefined;
    return a <= b ? a : b;
}

function maxDateStr(a, b) {
    if (!a) return b || undefined;
    if (!b) return a || undefined;
    return a >= b ? a : b;
}

function validateExitSafeguard(rawVal, unit, label, isStoploss, limits) {
    if (rawVal === '' || rawVal === null || rawVal === undefined) return { value: null };
    const n = Number(rawVal);
    if (!isFinite(n) || n <= 0) {
        return { error: `${label} must be greater than 0 (or leave blank to turn off).` };
    }
    const minVal = unit === 'atr' ? (limits.exit_atr_min ?? 0.1) : (limits.exit_value_min ?? 0.01);
    const maxMap = isStoploss
        ? (limits.exit_stoploss_max_by_type || { points: 100000, pips: 100000, dollar: 100000, percent: 100, atr: 100 })
        : (limits.exit_target_max_by_type || { points: 100000, pips: 100000, dollar: 100000, percent: 1000, atr: 100 });
    const maxVal = maxMap[unit] ?? 100000;
    if (n < minVal || n > maxVal) {
        return { error: `${label} for unit '${unit}' must be between ${minVal} and ${maxVal}.` };
    }
    return { value: n };
}

function validateRuleOperands(rules, sectionLabel, indIndex, boundedMap) {
    const errs = [];
    (rules || []).forEach((rule, idx) => {
        const prefix = `${sectionLabel} Rule ${idx + 1}`;
        const ops = [rule?.indicator1, rule?.indicator2];
        ops.forEach((op, opIdx) => {
            if (!op) return;
            const spec = indIndex[op.name];
            const params = op.parameters || {};
            (spec?.params || []).forEach((p) => {
                if (p.type === 'select') return;
                const val = params[p.name] ?? p.default;
                const num = Number(val);
                if (val === '' || val === null || val === undefined || !isFinite(num)) {
                    errs.push(`${prefix}: ${op.name}.${p.name} must be a valid number.`);
                    return;
                }
                if (p.type === 'int' && Math.abs(num - Math.round(num)) > 1e-9) {
                    errs.push(`${prefix}: ${op.name}.${p.name} must be a whole number.`);
                }
                if (p.min !== undefined && num < p.min) {
                    errs.push(`${prefix}: ${op.name}.${p.name} must be >= ${p.min}.`);
                }
                if (p.max !== undefined && num > p.max) {
                    errs.push(`${prefix}: ${op.name}.${p.name} must be <= ${p.max}.`);
                }
            });
            if (op.name === 'constant' && spec?.params?.length === 0) {
                const cNum = Number(params.value);
                if (!isFinite(cNum) || cNum < -1000000 || cNum > 1000000) {
                    errs.push(`${prefix}: fixed value must be between -1000000 and 1000000.`);
                }
            }
            if (opIdx === 1) {
                const [left, right] = ops;
                const osc = left?.name === 'constant' ? right : (right?.name === 'constant' ? left : null);
                const cst = left?.name === 'constant' ? left : (right?.name === 'constant' ? right : null);
                const bounds = osc && boundedMap[osc.name];
                if (bounds && cst) {
                    const cVal = Number(cst.parameters?.value);
                    if (isFinite(cVal) && (cVal < bounds[0] || cVal > bounds[1])) {
                        errs.push(`${prefix}: fixed value ${cVal} is outside ${osc.name} range (${bounds[0]}..${bounds[1]}).`);
                    }
                }
            }
        });
    });
    return errs;
}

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
        { value: 0, label: 'Long / Buy' },
        { value: 1, label: 'Short / Sell' },
    ];
    const defaultExitTypes = [
        { value: 'points', label: 'Points (broker points)' },
        { value: 'pips', label: 'Pips' },
        { value: 'percent', label: '% of entry price' },
        { value: 'atr', label: 'x ATR (multiple of ATR)' },
        { value: 'dollar', label: '$ per lot' },
    ];
    const defaultCondTypes = [
        { value: 'all', label: 'ALL rules must be true (AND)' },
        { value: 'any', label: 'ANY rule can be true (OR)' },
    ];
    const defaultOps = [
        { value: 'crossover', label: 'crosses above' },
        { value: 'crossdown', label: 'crosses below' },
        { value: '>', label: 'is greater than (>)' },
        { value: '>=', label: 'is greater than or equal to (>=)' },
        { value: '<', label: 'is less than (<)' },
        { value: '<=', label: 'is less than or equal to (<=)' },
        { value: '==', label: 'equals (==)' },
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
        const dirLabel = currentDir === 0 ? 'Long / Buy' : currentDir === 1 ? 'Short / Sell' : `Direction ${currentDir}`;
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
        if (draft.from_date && draft.from_date < minFromDate) {
            errs.push(`From Date cannot be earlier than ${minFromDate} (DB data starts 2023-12-03 23:00:00).`);
        }
        if (draft.to_date && draft.to_date > maxToDate) {
            errs.push(`To Date cannot be later than current date (${maxToDate}).`);
        }
        if (draft.from_date && draft.to_date) {
            const diff = getDaysDiff(draft.from_date, draft.to_date);
            if (diff <= 0) {
                errs.push('From Date must be earlier than To Date.');
            } else if (diff > maxRangeDays) {
                errs.push(`Date range cannot exceed 1 year (max ${maxRangeDays} days).`);
            }
        }

        const rawQty = draft.quantity;
        const parsedQty = (rawQty === '' || rawQty === null || rawQty === undefined) ? minQty : Number(rawQty);
        if (!isFinite(parsedQty) || parsedQty < minQty || Math.round(parsedQty * 100) / 100 < minQty || parsedQty > maxQty) {
            errs.push(`Lots (Quantity) must be between ${minQty} and ${maxQty}.`);
        }

        const rawCap = draft.inital_capital;
        const parsedCap = (rawCap === '' || rawCap === null || rawCap === undefined) ? 10000 : Number(rawCap);
        if (!isFinite(parsedCap) || parsedCap < minCapital) {
            errs.push(`Initial Capital ($) must be at least $${minCapital}.`);
        }

        const targetCheck = validateExitSafeguard(
            draft.exit_conditions?.target,
            draft.exit_conditions?.target_type || 'points',
            'Take Profit',
            false,
            rawLimits
        );
        if (targetCheck.error) errs.push(targetCheck.error);

        const slCheck = validateExitSafeguard(
            draft.exit_conditions?.stoploss,
            draft.exit_conditions?.stoploss_type || 'points',
            'Stop Loss',
            true,
            rawLimits
        );
        if (slCheck.error) errs.push(slCheck.error);

        const rawAtrLen = draft.exit_conditions?.atr_length;
        const parsedAtrLen = (rawAtrLen === '' || rawAtrLen === null || rawAtrLen === undefined) ? 14 : Number(rawAtrLen);
        if (!isFinite(parsedAtrLen) || Math.abs(parsedAtrLen - Math.round(parsedAtrLen)) > 1e-9 || parsedAtrLen < minAtrLen || parsedAtrLen > maxAtrLen) {
            errs.push(`ATR Length must be a whole number between ${minAtrLen} and ${maxAtrLen}.`);
        }

        errs.push(...validateRuleOperands(draft.entry_conditions?.rules, 'Entry', indIndex, boundedOscillators));
        errs.push(...validateRuleOperands(draft.exit_conditions?.rules, 'Exit', indIndex, boundedOscillators));

        if (errs.length > 0) {
            setDateError(errs.find((msg) => msg.includes('Date')) || '');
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
                    <h2 className={styles.cardTitle}>Modify Strategy</h2>
                </div>
            )}

            {/* General & Market Parameters */}
            <div className={styles.formGrid}>
                <div className={styles.formField} style={{ gridColumn: '1 / -1' }}>
                    <label>Strategy Name</label>
                    <input
                        type="text"
                        value={draft.strategy_name || ''}
                        onChange={(e) => handleFieldChange('strategy_name', e.target.value || null)}
                        placeholder="My Momentum Strategy"
                    />
                </div>

                <div className={styles.formField}>
                    <label>Pair</label>
                    <CustomSelect
                        value={currentPair}
                        onChange={(val) =>
                            handleFieldChange('stock_name', val ? [val] : null)
                        }
                        options={pairOpts}
                        placeholder="Select pair"
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>Timeframe</label>
                    <CustomSelect
                        value={currentTf}
                        onChange={(val) => handleFieldChange('interval', val || null)}
                        options={tfOpts}
                        placeholder="Select timeframe"
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>From Date</label>
                    <input
                        type="date"
                        value={draft.from_date || ''}
                        min={maxDateStr(minFromDate, draft.to_date ? subtractOneYear(draft.to_date) : minFromDate)}
                        max={minDateStr(maxToDate, draft.to_date || maxToDate)}
                        onChange={(e) => handleFromDateChange(e.target.value)}
                    />
                </div>

                <div className={styles.formField}>
                    <label>To Date</label>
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
                    <label>Direction</label>
                    <CustomSelect
                        value={currentDir != null ? currentDir : ''}
                        onChange={(val) =>
                            handleFieldChange(
                                'entry_type',
                                val === '' ? null : parseInt(val, 10)
                            )
                        }
                        options={directionOpts}
                        placeholder="Select direction"
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>Lots (Quantity) <small style={{ color: '#94a3b8', fontWeight: 400 }}>(min {minQty}, max {maxQty})</small></label>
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
                    <label>Initial Capital ($) <small style={{ color: '#94a3b8', fontWeight: 400 }}>(min ${minCapital})</small></label>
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
                    <label>Close At Day End</label>
                    <CustomSelect
                        value={draft.is_mis ? 'true' : 'false'}
                        onChange={(val) => handleFieldChange('is_mis', val === 'true')}
                        options={[
                            { value: 'false', label: 'No' },
                            { value: 'true', label: 'Yes' },
                        ]}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>Entry Window Start</label>
                    <input
                        type="time"
                        value={en?.entry_start_time || '00:00'}
                        onChange={(e) =>
                            handleEntryChange({ ...en, entry_start_time: e.target.value })
                        }
                    />
                </div>

                <div className={styles.formField}>
                    <label>Entry Window End</label>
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
                title="Entry Rules"
                conditions={en}
                isExit={false}
                conditionTypes={m.condition_types}
                operators={m.operators}
                indicatorGroups={m.indicator_groups}
                indIndex={indIndex}
                onChange={handleEntryChange}
            />

            {/* Exit Section: TP / SL / ATR / Trailing */}
            <div className={styles.sectionSubheader} style={{ marginTop: '20px' }}>Exit Safeguards — Take Profit & Stop Loss</div>
            <div className={styles.formGrid}>
                <div className={styles.formField}>
                    <label>Take Profit (blank = off)</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Off"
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
                    <label>TP Unit</label>
                    <CustomSelect
                        value={ex?.target_type || 'points'}
                        onChange={(val) => handleExitChange({ ...ex, target_type: val })}
                        options={m.exit_value_types}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>Stop Loss (blank = off)</label>
                    <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Off"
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
                    <label>SL Unit</label>
                    <CustomSelect
                        value={ex?.stoploss_type || 'points'}
                        onChange={(val) => handleExitChange({ ...ex, stoploss_type: val })}
                        options={m.exit_value_types}
                        width="100%"
                    />
                </div>

                <div className={styles.formField}>
                    <label>ATR Length <small style={{ color: '#94a3b8', fontWeight: 400 }}>({minAtrLen}..{maxAtrLen})</small></label>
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
                    <label>Trailing Stop</label>
                    <CustomSelect
                        value={ex?.trailing_stoploss ? 'true' : 'false'}
                        onChange={(val) =>
                            handleExitChange({
                                ...ex,
                                trailing_stoploss: val === 'true',
                            })
                        }
                        options={[
                            { value: 'false', label: 'No' },
                            { value: 'true', label: 'Yes' },
                        ]}
                        width="100%"
                    />
                </div>
            </div>

            {/* Exit Indicator Rules Section */}
            <StrategyRulesEditor
                title="Indicator Exit Rules (Optional)"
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
                onChange={handleExitChange}
            />

            {/* Form Validation Errors */}
            {(localErrors.length > 0 || (formErrors && formErrors.length > 0)) && (
                <div className={styles.validationErrors}>
                    <strong>Please fix the following:</strong>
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
                        <span>Saving…</span>
                    ) : (
                        <>
                            <UploadFileIcon size={14} color="#ffffff" />
                            <span>Save strategy</span>
                        </>
                    )}
                </button>
                <button
                    type="button"
                    className={styles.btnGhostAction}
                    onClick={onCancel}
                    disabled={busy}
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}
