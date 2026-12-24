'use client';

import React, { useState, useEffect } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import CustomSelect from './CustomSelect';
import { useLanguage } from '@/context/LanguageContext';

// Fallback parameter specs for common indicators when metadata index is loading
const FALLBACK_SPECS = {
    close: { params: [], hint: 'Bar close price' },
    open: { params: [], hint: 'Bar open price' },
    high: { params: [], hint: 'Bar high price' },
    low: { params: [], hint: 'Bar low price' },
    volume: { params: [], hint: 'Bar volume' },
    constant: {
        params: [{ name: 'value', label: 'value', type: 'float', default: 50, min: -1000000, max: 1000000 }],
        hint: 'a fixed level such as 30, 70, 0 or 100',
    },
    number: {
        params: [{ name: 'value', label: 'value', type: 'float', default: 0, min: -1000000, max: 1000000 }],
        hint: 'Constant number value',
    },
    sma: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'Simple Moving Average',
    },
    ema: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'Exponential Moving Average',
    },
    wma: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'Weighted Moving Average',
    },
    dema: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'Double Exponential Moving Average',
    },
    rsi: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'range 0..100',
    },
    atr: {
        params: [{ name: 'length', label: 'length', type: 'int', default: 14, min: 1, max: 1000 }],
        hint: 'Average True Range',
    },
    macd: {
        params: [
            { name: 'fast', label: 'fast', type: 'int', default: 12, min: 1, max: 1000 },
            { name: 'slow', label: 'slow', type: 'int', default: 26, min: 1, max: 1000 },
            { name: 'signal', label: 'signal', type: 'int', default: 9, min: 1, max: 1000 },
        ],
        hint: 'MACD line',
    },
    bbands: {
        params: [
            { name: 'length', label: 'length', type: 'int', default: 20, min: 1, max: 1000 },
            { name: 'std', label: 'std', type: 'float', default: 2, min: 0.1, max: 10 },
        ],
        hint: 'Bollinger Bands',
    },
    stoch: {
        params: [
            { name: 'k', label: 'k', type: 'int', default: 14, min: 1, max: 1000 },
            { name: 'd', label: 'd', type: 'int', default: 3, min: 1, max: 1000 },
            { name: 'smooth_k', label: 'smooth k', type: 'int', default: 3, min: 1, max: 1000 },
        ],
        hint: 'Stochastic Oscillator',
    },
};

function buildDefaultIndicatorGroups(t) {
    return [
        {
            group: t('strategyStudio.strategyOperandEditor.group_price', 'Price'),
            indicators: [
                { name: 'close', label: t('strategyStudio.strategyOperandEditor.ind_close', 'Close Price') },
                { name: 'open', label: t('strategyStudio.strategyOperandEditor.ind_open', 'Open Price') },
                { name: 'high', label: t('strategyStudio.strategyOperandEditor.ind_high', 'High Price') },
                { name: 'low', label: t('strategyStudio.strategyOperandEditor.ind_low', 'Low Price') },
                { name: 'volume', label: t('strategyStudio.strategyOperandEditor.ind_volume', 'Volume') },
                { name: 'number', label: t('strategyStudio.strategyOperandEditor.ind_number', 'Constant Number') },
            ],
        },
        {
            group: t('strategyStudio.strategyOperandEditor.group_trend', 'Moving Averages & Trend'),
            indicators: [
                { name: 'sma', label: t('strategyStudio.strategyOperandEditor.ind_sma', 'SMA (Simple Moving Average)') },
                { name: 'ema', label: t('strategyStudio.strategyOperandEditor.ind_ema', 'EMA (Exponential Moving Average)') },
                { name: 'wma', label: t('strategyStudio.strategyOperandEditor.ind_wma', 'WMA (Weighted Moving Average)') },
                { name: 'dema', label: t('strategyStudio.strategyOperandEditor.ind_dema', 'DEMA (Double Exponential Moving Average)') },
                { name: 'macd', label: t('strategyStudio.strategyOperandEditor.ind_macd', 'MACD') },
            ],
        },
        {
            group: t('strategyStudio.strategyOperandEditor.group_momentum', 'Momentum & Oscillators'),
            indicators: [
                { name: 'rsi', label: t('strategyStudio.strategyOperandEditor.ind_rsi', 'RSI (Relative Strength Index)') },
                { name: 'stoch', label: t('strategyStudio.strategyOperandEditor.ind_stoch', 'Stochastic Oscillator') },
            ],
        },
        {
            group: t('strategyStudio.strategyOperandEditor.group_volatility', 'Volatility & Bands'),
            indicators: [
                { name: 'atr', label: t('strategyStudio.strategyOperandEditor.ind_atr', 'ATR (Average True Range)') },
                { name: 'bbands', label: t('strategyStudio.strategyOperandEditor.ind_bbands', 'Bollinger Bands') },
            ],
        },
    ];
}

export function getDefaultParamsForIndicator(indicatorSpec) {
    const params = {};
    if (!indicatorSpec?.params) return params;
    indicatorSpec.params.forEach((p) => {
        params[p.name] = p.default;
    });
    return params;
}

export default function StrategyOperandEditor({
    operand,
    indicatorGroups = [],
    indIndex = {},
    timeframes = [],
    defaultTimeframe = '15min',
    onChange,
}) {
    const { t } = useLanguage();
    const hintMap = {
        'Bar close price': t('strategyStudio.strategyOperandEditor.hint_0', 'Bar close price'),
        'Bar open price': t('strategyStudio.strategyOperandEditor.hint_1', 'Bar open price'),
        'Bar high price': t('strategyStudio.strategyOperandEditor.hint_2', 'Bar high price'),
        'Bar low price': t('strategyStudio.strategyOperandEditor.hint_3', 'Bar low price'),
        'Bar volume': t('strategyStudio.strategyOperandEditor.hint_4', 'Bar volume'),
        'a fixed level such as 30, 70, 0 or 100': t('strategyStudio.strategyOperandEditor.hint_5', 'a fixed level such as 30, 70, 0 or 100'),
        'Constant number value': t('strategyStudio.strategyOperandEditor.hint_6', 'Constant number value'),
        'Simple Moving Average': t('strategyStudio.strategyOperandEditor.hint_7', 'Simple Moving Average'),
        'Exponential Moving Average': t('strategyStudio.strategyOperandEditor.hint_8', 'Exponential Moving Average'),
        'Weighted Moving Average': t('strategyStudio.strategyOperandEditor.hint_9', 'Weighted Moving Average'),
        'Double Exponential Moving Average': t('strategyStudio.strategyOperandEditor.hint_10', 'Double Exponential Moving Average'),
        'range 0..100': t('strategyStudio.strategyOperandEditor.hint_11', 'range 0..100'),
        'Average True Range': t('strategyStudio.strategyOperandEditor.hint_12', 'Average True Range'),
        'MACD line': t('strategyStudio.strategyOperandEditor.hint_13', 'MACD line'),
        'Bollinger Bands': t('strategyStudio.strategyOperandEditor.hint_14', 'Bollinger Bands'),
        'Stochastic Oscillator': t('strategyStudio.strategyOperandEditor.hint_15', 'Stochastic Oscillator'),
    };
    const [rawInputs, setRawInputs] = useState({});
    const currentName = operand?.name || 'close';

    useEffect(() => {
        setRawInputs({});
    }, [currentName]);

    if (!operand) return null;

    const spec = indIndex[currentName] || FALLBACK_SPECS[currentName] || { params: [], hint: '' };
    const currentParams = operand.parameters || {};

    // Build effective groups (from metadata or default catalog)
    let effectiveGroups = indicatorGroups && indicatorGroups.length > 0
        ? indicatorGroups
        : buildDefaultIndicatorGroups(t);

    // Ensure the current indicator is present in the options
    const allKnownNames = effectiveGroups.flatMap((g) => (g.indicators || []).map((i) => i.name));
    if (!allKnownNames.includes(currentName)) {
        effectiveGroups = [
            {
                group: t('strategyStudio.strategyOperandEditor.currentSelection', 'Current Selection'),
                indicators: [{ name: currentName, label: currentName.toUpperCase() }],
            },
            ...effectiveGroups,
        ];
    }

    const handleParamChange = (pSpec, rawValue) => {
        const { name: pName, type: pType, default: pDefault } = pSpec;
        if (pType === 'select') {
            const val = /^-?\d+$/.test(rawValue) ? parseInt(rawValue, 10) : rawValue;
            onChange({
                ...operand,
                parameters: {
                    ...currentParams,
                    [pName]: val,
                },
            });
            return;
        }

        setRawInputs((prev) => ({ ...prev, [pName]: rawValue }));
        if (rawValue === '' || rawValue === '-' || rawValue.endsWith('.')) {
            return;
        }

        const parsed = pType === 'int' ? parseInt(rawValue, 10) : parseFloat(rawValue);
        if (isNaN(parsed) || !isFinite(parsed)) return;

        onChange({
            ...operand,
            parameters: {
                ...currentParams,
                [pName]: parsed,
            },
        });
    };

    const handleParamBlur = (pSpec) => {
        const { name: pName, type: pType, default: pDefault, min, max } = pSpec;
        const raw = rawInputs[pName];
        setRawInputs((prev) => {
            const next = { ...prev };
            delete next[pName];
            return next;
        });

        let val = raw !== undefined ? (pType === 'int' ? parseInt(raw, 10) : parseFloat(raw)) : currentParams[pName];
        if (val === undefined || val === null || isNaN(val) || !isFinite(val)) {
            val = pDefault ?? 0;
        }
        if (pType === 'int') val = Math.round(val);
        if (min !== undefined && val < min) val = min;
        if (max !== undefined && val > max) val = max;

        onChange({
            ...operand,
            parameters: {
                ...currentParams,
                [pName]: val,
            },
        });
    };

    // Combine spec params + any extra custom keys in currentParams
    const specParamNames = (spec.params || []).map((p) => p.name);
    const extraParamKeys = Object.keys(currentParams).filter((k) => !specParamNames.includes(k));

    const isConstant = ['constant', 'number', 'val', 'value'].includes(currentName);
    const effectiveTf = operand.timeframe || defaultTimeframe || '15min';
    const baseTfList = timeframes?.length > 0
        ? timeframes
        : ['5min', '15min', '30min', '1hour', '4hour', '1day'];
    const tfOptions = baseTfList.map((tf) => ({ value: tf, label: tf }));
    if (effectiveTf && !baseTfList.includes(effectiveTf)) {
        tfOptions.unshift({ value: effectiveTf, label: effectiveTf });
    }

    return (
        <div className={styles.operandWrap}>
            {/* Grouped Indicator Select + Timeframe */}
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '8px' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <CustomSelect
                        value={currentName}
                        onChange={(val) => {
                            const nextSpec = indIndex[val] || FALLBACK_SPECS[val];
                            const nextParams = getDefaultParamsForIndicator(nextSpec);
                            const nextOp = {
                                ...operand,
                                name: val,
                                parameters: nextParams,
                            };
                            if (['constant', 'number', 'val', 'value'].includes(val)) {
                                delete nextOp.timeframe;
                            }
                            onChange(nextOp);
                        }}
                        groups={effectiveGroups}
                        searchable={true}
                        width="100%"
                    />
                </div>
                {!isConstant && (
                    <div style={{ width: '110px', flexShrink: 0 }} title={t('strategyStudio.strategyOperandEditor.indicatorTimeframe', 'Indicator timeframe')}>
                        <CustomSelect
                            value={effectiveTf}
                            onChange={(val) => {
                                const nextOp = { ...operand };
                                if (val && val !== defaultTimeframe) nextOp.timeframe = val;
                                else delete nextOp.timeframe;
                                onChange(nextOp);
                            }}
                            options={tfOptions}
                            align="right"
                            width="100%"
                        />
                    </div>
                )}
            </div>

            {/* Dynamic Params Based on Indicator Spec */}
            {((spec.params && spec.params.length > 0) || extraParamKeys.length > 0) && (
                <div className={styles.paramsRow}>
                    {spec.params?.map((p) => {
                        const val = currentParams[p.name] ?? p.default;
                        if (p.type === 'select') {
                            const options = (p.options || []).map((o) =>
                                typeof o === 'object' ? o : { value: o, label: String(o) }
                            );
                            return (
                                <label key={p.name}>
                                    <span>{p.label || p.name}</span>
                                    <CustomSelect
                                        value={val ?? ''}
                                        onChange={(selectedVal) =>
                                            handleParamChange(p, selectedVal)
                                        }
                                        options={options}
                                        width="120px"
                                    />
                                </label>
                            );
                        }

                        const step = p.type === 'int' ? '1' : 'any';
                        const displayVal = rawInputs[p.name] !== undefined ? rawInputs[p.name] : (val ?? '');
                        const numVal = Number(displayVal);
                        const hasRange = p.min !== undefined || p.max !== undefined;
                        const rangeLabel = hasRange
                            ? ` (${p.min ?? ''}..${p.max ?? ''})`
                            : '';
                        const outOfRange = displayVal !== '' && !isNaN(numVal) && (
                            (p.min !== undefined && numVal < p.min) ||
                            (p.max !== undefined && numVal > p.max)
                        );
                        return (
                            <label key={p.name}>
                                <span>
                                    {p.label || p.name}
                                    {rangeLabel && (
                                        <small style={{ color: outOfRange ? '#ef4444' : '#94a3b8', fontWeight: 400 }}>
                                            {rangeLabel}
                                        </small>
                                    )}
                                </span>
                                <input
                                    type="number"
                                    step={step}
                                    min={p.min}
                                    max={p.max}
                                    value={displayVal}
                                    style={outOfRange ? { borderColor: '#ef4444' } : undefined}
                                    onChange={(e) => handleParamChange(p, e.target.value)}
                                    onBlur={() => handleParamBlur(p)}
                                />
                            </label>
                        );
                    })}

                    {/* Any extra custom parameters from strategy */}
                    {extraParamKeys.map((k) => (
                        <label key={k}>
                            <span>{k}</span>
                            <input
                                type={typeof currentParams[k] === 'number' ? 'number' : 'text'}
                                step="any"
                                value={currentParams[k] ?? ''}
                                onChange={(e) => {
                                    const raw = e.target.value;
                                    const isNum = typeof currentParams[k] === 'number' || !isNaN(Number(raw));
                                    handleParamChange({ name: k, type: isNum ? 'float' : 'string', default: 0 }, raw);
                                }}
                            />
                        </label>
                    ))}
                </div>
            )}

            {spec.hint ? <div className={styles.fieldHint}>{hintMap[spec.hint] || spec.hint}</div> : null}
        </div>
    );
}
