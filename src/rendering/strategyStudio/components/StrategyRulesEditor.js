'use client';

import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import StrategyOperandEditor, { getDefaultParamsForIndicator } from './StrategyOperandEditor';
import CustomSelect from './CustomSelect';
import { useLanguage } from '@/context/LanguageContext';

export default function StrategyRulesEditor({
    title,
    conditions,
    isExit = false,
    target,
    targetType,
    stoploss,
    stoplossType,
    conditionTypes = [],
    operators = [],
    indicatorGroups = [],
    indIndex = {},
    timeframes = [],
    baseTimeframe = '15min',
    onChange,
}) {
    const { t } = useLanguage();
    const cond = conditions || { condition_type: isExit ? 'any' : 'all', rules: [] };
    const rules = cond.rules || [];
    const defaultTf = cond.timeframe || baseTimeframe || '15min';
    const baseTfList = timeframes?.length > 0
        ? timeframes
        : ['5min', '15min', '30min', '1hour', '4hour', '1day'];

    // Ensure condition_type options always include the current value
    const condTypeOpts = [...conditionTypes];
    const currentCondType = cond.condition_type || (isExit ? 'any' : 'all');
    if (condTypeOpts.length === 0) {
        condTypeOpts.push({ value: 'all', label: t('strategyStudio.strategyRulesEditor.allConditions', 'All conditions must match (AND)') });
        condTypeOpts.push({ value: 'any', label: t('strategyStudio.strategyRulesEditor.anyCondition', 'Any condition matches (OR)') });
    } else if (!condTypeOpts.some((ct) => ct.value === currentCondType)) {
        condTypeOpts.unshift({ value: currentCondType, label: currentCondType });
    }

    // Ensure operator options always include current rule operators
    const operatorOpts = [...operators];
    if (operatorOpts.length === 0) {
        const defaultOps = [
            { value: 'crossover', label: t('strategyStudio.strategyRulesEditor.opCrossAbove', 'crosses above') },
            { value: 'crossdown', label: t('strategyStudio.strategyRulesEditor.opCrossBelow', 'crosses below') },
            { value: '>', label: t('strategyStudio.strategyRulesEditor.opGt', 'is greater than (>)') },
            { value: '>=', label: t('strategyStudio.strategyRulesEditor.opGte', 'is greater than or equal to (>=)') },
            { value: '<', label: t('strategyStudio.strategyRulesEditor.opLt', 'is less than (<)') },
            { value: '<=', label: t('strategyStudio.strategyRulesEditor.opLte', 'is less than or equal to (<=)') },
            { value: '==', label: t('strategyStudio.strategyRulesEditor.opEq', 'equals (==)') },
        ];
        operatorOpts.push(...defaultOps);
    }

    rules.forEach((r) => {
        if (r.operator && !operatorOpts.some((o) => o.value === r.operator)) {
            operatorOpts.push({ value: r.operator, label: r.operator });
        }
    });

    const handleUpdateRule = (index, updatedRule) => {
        const nextRules = [...rules];
        nextRules[index] = updatedRule;
        onChange({
            ...cond,
            rules: nextRules,
        });
    };

    const handleRemoveRule = (index) => {
        const nextRules = rules.filter((_, i) => i !== index);
        onChange({
            ...cond,
            rules: nextRules,
        });
    };

    const handleAddRule = () => {
        const smaSpec = indIndex['sma'];
        const defaultSmaParams = getDefaultParamsForIndicator(smaSpec);
        const newRule = {
            indicator1: { name: 'close', parameters: {} },
            operator: '>',
            indicator2: { name: 'sma', parameters: defaultSmaParams },
        };
        onChange({
            ...cond,
            rules: [...rules, newRule],
        });
    };

    // Resolve exit targets from props or cond
    const effectiveTarget = target !== undefined ? target : cond.target;
    const effectiveTargetType = targetType || cond.target_type || 'points';
    const effectiveStoploss = stoploss !== undefined ? stoploss : cond.stoploss;
    const effectiveStoplossType = stoplossType || cond.stoploss_type || 'points';

    return (
        <div style={{ marginTop: '16px' }}>
            <div className={styles.sectionSubheader}>{title}</div>

            {/* If this is Exit Rules, display the active Exit Conditions summary */}
            {isExit && (
                <div
                    style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        backgroundColor: 'rgba(24, 201, 139, 0.08)',
                        border: '1px solid rgba(24, 201, 139, 0.25)',
                        marginBottom: '14px',
                        fontSize: '12.5px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                    }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontWeight: 600, color: '#18c98b' }}>{t('strategyStudio.strategyRulesEditor.activeExit', 'Active Exit Conditions:')}</span>
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>{t('strategyStudio.strategyRulesEditor.configuredAbove', 'Configured via Targets above')}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', color: '#f1f5f9' }}>
                        <div>
                            <span style={{ color: '#94a3b8' }}>{t('strategyStudio.strategyRulesEditor.takeProfit', 'Take Profit:')} </span>
                            <strong style={{ color: effectiveTarget != null ? '#18c98b' : '#94a3b8' }}>
                                {effectiveTarget != null ? `${effectiveTarget} ${effectiveTargetType}` : t('strategyStudio.strategyRulesEditor.off', 'Off')}
                            </strong>
                        </div>
                        <div>
                            <span style={{ color: '#94a3b8' }}>{t('strategyStudio.strategyRulesEditor.stopLoss', 'Stop Loss:')} </span>
                            <strong style={{ color: effectiveStoploss != null ? '#f59e0b' : '#94a3b8' }}>
                                {effectiveStoploss != null ? `${effectiveStoploss} ${effectiveStoplossType}` : t('strategyStudio.strategyRulesEditor.off', 'Off')}
                            </strong>
                        </div>
                    </div>
                    {rules.length === 0 && (
                        <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '2px' }}>
                            {t('strategyStudio.strategyRulesEditor.exitHint', 'Trades will exit when Take Profit or Stop Loss is reached. You can also add indicator exit rules below to close trades early on technical signals (e.g. reverse crossover).')}
                        </div>
                    )}
                </div>
            )}

            {/* Combine Rules Logic Selector - only show when there are 2 or more rules */}
            {rules.length > 1 && (
                <div className={styles.formField} style={{ marginBottom: '10px' }}>
                    <label>{t('strategyStudio.strategyRulesEditor.combineRules', 'Combine rules')}</label>
                    <CustomSelect
                        value={currentCondType}
                        onChange={(val) =>
                            onChange({
                                ...cond,
                                condition_type: val,
                            })
                        }
                        options={condTypeOpts}
                        width="100%"
                    />
                </div>
            )}

            {/* List of Rules */}
            {rules.map((rule, idx) => {
                const ruleEffectiveTf = rule.timeframe || defaultTf;

                return (
                <div key={idx} className={styles.ruleEditBox}>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '8px',
                            marginBottom: '8px',
                        }}
                    >
                        <strong className={styles.ruleTitle}>
                            {t('strategyStudio.strategyRulesEditor.ruleN', 'Rule {{n}}', { n: idx + 1 })}
                        </strong>
                        <button
                            type="button"
                            className={styles.btnDangerAction}
                            onClick={() => handleRemoveRule(idx)}
                        >
                            {t('strategyStudio.strategyRulesEditor.remove', 'Remove')}
                        </button>
                    </div>

                    {/* Indicator 1 Operand */}
                    <StrategyOperandEditor
                        operand={rule.indicator1}
                        indicatorGroups={indicatorGroups}
                        indIndex={indIndex}
                        timeframes={baseTfList}
                        defaultTimeframe={ruleEffectiveTf}
                        onChange={(nextInd1) =>
                            handleUpdateRule(idx, { ...rule, indicator1: nextInd1 })
                        }
                    />

                    {/* Operator Select */}
                    <div className={styles.formField} style={{ margin: '8px 0' }}>
                        <label style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                            {t('strategyStudio.strategyRulesEditor.operator', 'Operator')}
                        </label>
                        <CustomSelect
                            value={rule.operator || '>'}
                            onChange={(val) =>
                                handleUpdateRule(idx, { ...rule, operator: val })
                            }
                            options={operatorOpts}
                            width="100%"
                        />
                    </div>

                    {/* Indicator 2 Operand */}
                    <StrategyOperandEditor
                        operand={rule.indicator2}
                        indicatorGroups={indicatorGroups}
                        indIndex={indIndex}
                        timeframes={baseTfList}
                        defaultTimeframe={ruleEffectiveTf}
                        onChange={(nextInd2) =>
                            handleUpdateRule(idx, { ...rule, indicator2: nextInd2 })
                        }
                    />
                </div>
                );
            })}

            {/* Empty state for rules */}
            {rules.length === 0 && !isExit && (
                <div style={{ fontSize: '12px', color: '#94a3b8', margin: '6px 0 10px 0' }}>
                    {t('strategyStudio.strategyRulesEditor.noEntryRules', 'No entry rules added. Click below to add an entry condition rule.')}
                </div>
            )}

            {/* Add Rule Button */}
            <button
                type="button"
                className={styles.btnGhostAction}
                style={{ marginTop: '6px', fontSize: '12px', padding: '6px 12px' }}
                onClick={handleAddRule}
            >
                {isExit ? t('strategyStudio.strategyRulesEditor.addExitRule', '+ Add indicator exit rule') : t('strategyStudio.strategyRulesEditor.addEntryRule', '+ Add entry rule')}
            </button>
        </div>
    );
}
