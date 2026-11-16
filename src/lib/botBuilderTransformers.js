import { INDICATOR_DEFINITIONS } from '@/rendering/customBotBuilder/constants';
import { getBackendRootUrl } from '@/lib/botBuilderApi';
import { normalizeSymbol, normalizeTimeframe } from './botBuilderConstants';
import { isStrictCanonicalEngineRule } from './botBuilderValidation';

export * from './botBuilderConstants';
export * from './botBuilderValidation';

/**
 * Converts high-level UI indicator conditions to the canonical engine rules
 * format (indicator1, operator, indicator2) expected by the Backtest Engine.
 */
export function buildCanonicalEngineRules(entryRules) {
    const canonical = [];

    for (const r of entryRules || []) {
        if (isStrictCanonicalEngineRule(r)) {
            canonical.push(r);
            continue;
        }

        let indName = '';
        let cond = '';
        let params = {};

        if (typeof r === 'string') {
            cond = r.toLowerCase();
            if (cond.includes('ema') || cond.includes('golden') || cond.includes('death')) indName = 'ema';
            else if (cond.includes('rsi') || cond.includes('oversold') || cond.includes('overbought') || cond.includes('divergence')) indName = 'rsi';
            else if (cond.includes('macd')) indName = 'macd';
            else if (cond.includes('band') || cond.includes('bollinger') || cond.includes('lower') || cond.includes('upper') || cond.includes('squeeze')) indName = 'bollinger';
            else if (cond.includes('supertrend')) indName = 'supertrend';
            else if (cond.includes('stoch')) indName = 'stoch';
            else if (cond.includes('atr')) indName = 'atr';
            else indName = 'ema';
        } else if (r && typeof r === 'object') {
            indName = String(r.indicator_name || r.name || r.indicatorKey || r.indicator_id || r.indicator1?.name || '').toLowerCase();
            cond = String(r.condition || r.ui_condition || r.rule || r.text || '').toLowerCase();
            params = r.parameters || r.params || r.indicator1?.parameters || {};

            const combined = (indName + ' ' + cond).toLowerCase();
            if (combined.includes('golden') || combined.includes('death') || combined.includes('moving average') || combined.includes('ema')) {
                indName = 'ema';
            } else if (combined.includes('rsi') || combined.includes('relative strength') || combined.includes('oversold') || combined.includes('overbought') || combined.includes('divergence')) {
                indName = 'rsi';
            } else if (combined.includes('macd')) {
                indName = 'macd';
            } else if (combined.includes('bollinger') || combined.includes('lower band') || combined.includes('upper band') || combined.includes('squeeze') || combined.includes('middle sma')) {
                indName = 'bollinger';
            } else if (combined.includes('supertrend')) {
                indName = 'supertrend';
            } else if (combined.includes('stoch')) {
                indName = 'stoch';
            } else if (combined.includes('atr')) {
                indName = 'atr';
            }
        }

        if (indName.includes('ema') || indName.includes('moving average')) {
            const fast = Number(params.fastPeriod || params.fast_period || params.fastEma || params.fast || 9);
            const slow = Number(params.slowPeriod || params.slow_period || params.slowEma || params.slow || 21);
            if (cond.includes('price')) {
                const isAbove = cond.includes('above') || cond.includes('>');
                canonical.push({
                    indicator1: { name: 'close', parameters: {} },
                    operator: isAbove ? 'greater_than' : 'less_than',
                    indicator2: { name: 'ema', parameters: { length: fast, offset: 0 } }
                });
            } else {
                const isBearish = cond.includes('death') || cond.includes('bearish') || cond.includes('below') || cond.includes('<') || cond.includes('crossdown');
                canonical.push({
                    indicator1: { name: 'ema', parameters: { length: fast, offset: 0 } },
                    operator: isBearish ? 'crossdown' : 'crossover',
                    indicator2: { name: 'ema', parameters: { length: slow, offset: 0 } }
                });
            }
        } else if (indName.includes('rsi') || indName.includes('relative strength')) {
            const length = Number(params.period || params.length || 14);
            const oversold = Number(params.oversold || 30);
            const overbought = Number(params.overbought || 70);
            if (cond.includes('overbought') || cond.includes('bearish')) {
                canonical.push({
                    indicator1: { name: 'rsi', parameters: { length } },
                    operator: 'crossdown',
                    indicator2: { name: 'constant', parameters: { value: overbought } }
                });
            } else if (cond.includes('50')) {
                const isAbove = cond.includes('greater') || cond.includes('above') || cond.includes('uptrend');
                canonical.push({
                    indicator1: { name: 'rsi', parameters: { length } },
                    operator: isAbove ? 'greater_than' : 'less_than',
                    indicator2: { name: 'constant', parameters: { value: 50.0 } }
                });
            } else {
                canonical.push({
                    indicator1: { name: 'rsi', parameters: { length } },
                    operator: 'crossover',
                    indicator2: { name: 'constant', parameters: { value: oversold } }
                });
            }
        } else if (indName.includes('macd')) {
            const fast = Number(params.fastEma || params.fast_ema || 12);
            const slow = Number(params.slowEma || params.slow_ema || 26);
            const sig = Number(params.signalPeriod || params.signal_period || 9);
            if (cond.includes('zero') || cond.includes('positive') || cond.includes('negative')) {
                const isBearish = cond.includes('negative') || cond.includes('below') || cond.includes('<');
                canonical.push({
                    indicator1: { name: 'macd', parameters: { fast, slow, signal: sig } },
                    operator: isBearish ? 'crossdown' : 'crossover',
                    indicator2: { name: 'constant', parameters: { value: 0.0 } }
                });
            } else {
                const isBearish = cond.includes('below') || cond.includes('bearish') || cond.includes('crossdown');
                canonical.push({
                    indicator1: { name: 'macd', parameters: { fast, slow, signal: sig } },
                    operator: isBearish ? 'crossdown' : 'crossover',
                    indicator2: { name: 'macd_signal', parameters: { fast, slow, signal: sig } }
                });
            }
        } else if (indName.includes('bollinger') || indName.includes('bb')) {
            const length = Number(params.period || params.length || 20);
            const std = Number(params.stdDev || params.std_dev || 2.0);
            if (cond.includes('upper') || cond.includes('overbought')) {
                canonical.push({
                    indicator1: { name: 'close', parameters: {} },
                    operator: 'greater_than',
                    indicator2: { name: 'bbands_upper', parameters: { length, std } }
                });
            } else if (cond.includes('middle') || cond.includes('sma')) {
                canonical.push({
                    indicator1: { name: 'close', parameters: {} },
                    operator: 'crossover',
                    indicator2: { name: 'sma', parameters: { length } }
                });
            } else {
                canonical.push({
                    indicator1: { name: 'close', parameters: {} },
                    operator: 'less_than',
                    indicator2: { name: 'bbands_lower', parameters: { length, std } }
                });
            }
        } else if (indName.includes('supertrend')) {
            const length = Number(params.atrPeriod || params.atr_period || params.length || params.period || 10);
            const multiplier = Number(params.multiplier || 3.0);
            const isBearish = cond.includes('red') || cond.includes('bearish') || cond.includes('below');
            canonical.push({
                indicator1: { name: 'close', parameters: {} },
                operator: isBearish ? 'less_than' : 'greater_than',
                indicator2: { name: 'supertrend', parameters: { length, multiplier } }
            });
        } else if (indName.includes('stoch')) {
            const k = Number(params.kPeriod || params.k_period || params.k || 14);
            const d = Number(params.dPeriod || params.d_period || params.d || 3);
            const smooth = Number(params.slowing || params.smooth_k || params.smooth || 3);
            if (cond.includes('80') || cond.includes('overbought')) {
                canonical.push({
                    indicator1: { name: 'stoch', parameters: { k, d, smooth_k: smooth } },
                    operator: 'greater_than',
                    indicator2: { name: 'constant', parameters: { value: 80.0 } }
                });
            } else if (cond.includes('20') || cond.includes('oversold')) {
                canonical.push({
                    indicator1: { name: 'stoch', parameters: { k, d, smooth_k: smooth } },
                    operator: 'less_than',
                    indicator2: { name: 'constant', parameters: { value: 20.0 } }
                });
            } else {
                const isBearish = cond.includes('below') || cond.includes('bearish');
                canonical.push({
                    indicator1: { name: 'stoch', parameters: { k, d, smooth_k: smooth } },
                    operator: isBearish ? 'crossdown' : 'crossover',
                    indicator2: { name: 'stoch_d', parameters: { k, d, smooth_k: smooth } }
                });
            }
        } else if (indName.includes('atr')) {
            const length = Number(params.period || params.length || 14);
            const multiplier = Number(params.multiplier || 1.5);
            canonical.push({
                indicator1: { name: 'atr', parameters: { length } },
                operator: 'greater_than',
                indicator2: { name: 'constant', parameters: { value: multiplier } }
            });
        } else {
            canonical.push({
                indicator1: { name: 'ema', parameters: { length: 9, offset: 0 } },
                operator: 'crossover',
                indicator2: { name: 'ema', parameters: { length: 21, offset: 0 } }
            });
        }
    }

    if (canonical.length === 0) {
        canonical.push({
            indicator1: { name: 'ema', parameters: { length: 9, offset: 0 } },
            operator: 'crossover',
            indicator2: { name: 'ema', parameters: { length: 21, offset: 0 } }
        });
    }

    return canonical;
}

/**
 * Formats high-level UI indicator condition labels into backend engine parseable rule strings.
 */
export function formatEngineRuleString(indicatorKey, conditionLabel, params = {}) {
    const ind = String(indicatorKey || '').toLowerCase();
    const cond = String(conditionLabel || '').toLowerCase();

    if (ind.includes('ema') || ind.includes('moving average')) {
        const fast = Number(params.fastPeriod || params.fast_period || params.fastEma || params.fast || 9);
        const slow = Number(params.slowPeriod || params.slow_period || params.slowEma || params.slow || 21);
        if (cond.includes('price above') || cond.includes('price >')) {
            return `close > EMA(${fast})`;
        }
        if (cond.includes('price below') || cond.includes('price <')) {
            return `close < EMA(${fast})`;
        }
        if (cond.includes('death') || cond.includes('bearish') || cond.includes('below') || cond.includes('<') || cond.includes('crossdown')) {
            return `EMA(${fast}) crosses below EMA(${slow})`;
        }
        return `EMA(${fast}) crosses above EMA(${slow})`;
    }

    if (ind.includes('rsi') || ind.includes('relative strength')) {
        const period = Number(params.period || params.length || 14);
        const oversold = Number(params.oversold || 30);
        const overbought = Number(params.overbought || 70);
        if (cond.includes('overbought') || cond.includes('bearish')) {
            return `RSI(${period}) crosses below ${overbought}`;
        }
        if (cond.includes('50')) {
            return (cond.includes('greater') || cond.includes('above') || cond.includes('uptrend') || cond.includes('>'))
                ? `RSI(${period}) > 50`
                : `RSI(${period}) < 50`;
        }
        return `RSI(${period}) crosses above ${oversold}`;
    }

    if (ind.includes('macd')) {
        if (cond.includes('zero') || cond.includes('positive') || cond.includes('negative')) {
            return (cond.includes('negative') || cond.includes('below') || cond.includes('<'))
                ? `macd crossdown 0`
                : `macd crossover 0`;
        }
        return (cond.includes('below') || cond.includes('bearish') || cond.includes('crossdown'))
            ? `macd crossdown macd_signal`
            : `macd crossover macd_signal`;
    }

    if (ind.includes('bollinger') || ind.includes('bb')) {
        const period = Number(params.period || params.length || 20);
        if (cond.includes('middle') || cond.includes('sma')) {
            return `close crossover SMA(${period})`;
        }
        if (cond.includes('upper') || cond.includes('overbought')) {
            return `close > bbands_upper`;
        }
        return `close < bbands_lower`;
    }

    if (ind.includes('supertrend')) {
        return (cond.includes('red') || cond.includes('bearish') || cond.includes('below'))
            ? `close < supertrend`
            : `close > supertrend`;
    }

    if (ind.includes('stoch')) {
        if (cond.includes('80') || cond.includes('overbought')) {
            return `stoch > 80`;
        }
        if (cond.includes('20') || cond.includes('oversold')) {
            return `stoch < 20`;
        }
        return (cond.includes('below') || cond.includes('bearish') || cond.includes('crossdown'))
            ? `stoch crossdown stoch_d`
            : `stoch crossover stoch_d`;
    }

    if (ind.includes('atr')) {
        const period = Number(params.period || params.length || 14);
        const multiplier = Number(params.multiplier || 1.5);
        return `ATR(${period}) > ${multiplier}`;
    }

    return `EMA(9) crosses above EMA(21)`;
}

/**
 * Normalizes entry conditions from any strategy object, converting UI-level rules into canonical backtest engine rules
 */
export function resolveCanonicalEntryConditions(strategyOrConfig) {
    if (!strategyOrConfig) return null;

    const raw = typeof strategyOrConfig === 'object' ? strategyOrConfig : null;
    if (!raw) return null;

    const entryConds = raw.entry_conditions || raw.config?.entry_conditions || raw.strategy_json?.entry_conditions;
    const rawRules = entryConds?.rules || raw.entry_rules || raw.config?.entry_rules || raw.ui_entry_rules || raw.config?.ui_entry_rules || raw.entryConditions || raw.rules;

    if (!Array.isArray(rawRules) || rawRules.length === 0) {
        return null;
    }

    const isAlreadyCanonical = rawRules.every(r => isStrictCanonicalEngineRule(r));
    if (isAlreadyCanonical) {
        return {
            condition_type: (entryConds?.condition_type || 'all').toLowerCase(),
            entry_start_time: entryConds?.entry_start_time || '00:00',
            entry_end_time: entryConds?.entry_end_time || '23:55',
            rules: rawRules
        };
    }

    const canonicalRules = buildCanonicalEngineRules(rawRules);
    return {
        condition_type: (entryConds?.condition_type || 'all').toLowerCase(),
        entry_start_time: entryConds?.entry_start_time || '00:00',
        entry_end_time: entryConds?.entry_end_time || '23:55',
        rules: canonicalRules
    };
}

/**
 * Automatically sanitizes and syncs a user strategy in the database via PUT /backtest/v1/user-strategies/{strategyId}
 */
export async function sanitizeAndSyncUserStrategy(strategyId, rawStrategy) {
    if (!strategyId) return null;
    try {
        let targetStrategy = rawStrategy;
        let canonicalConds = resolveCanonicalEntryConditions(targetStrategy);

        if (!canonicalConds && typeof window !== 'undefined') {
            try {
                const apiBase = getBackendRootUrl();
                const headers = { 'Accept': 'application/json' };
                const token = localStorage.getItem('access_token');
                if (token) headers['Authorization'] = `Bearer ${token}`;

                const getRes = await fetch(`${apiBase}/backtest/v1/user-strategies/${encodeURIComponent(strategyId)}`, {
                    method: 'GET',
                    headers
                });
                if (getRes.ok) {
                    const json = await getRes.json();
                    if (json && json.data) {
                        targetStrategy = json.data;
                        canonicalConds = resolveCanonicalEntryConditions(targetStrategy);
                    }
                }
            } catch (fetchErr) {
                console.warn('Could not fetch strategy for sanitization:', fetchErr);
            }
        }

        if (!canonicalConds || !canonicalConds.rules || canonicalConds.rules.length === 0) {
            canonicalConds = {
                condition_type: 'all',
                entry_start_time: '00:00',
                entry_end_time: '23:55',
                rules: [
                    {
                        indicator1: { name: 'ema', parameters: { length: 9, offset: 0 } },
                        operator: 'crossover',
                        indicator2: { name: 'ema', parameters: { length: 21, offset: 0 } }
                    }
                ]
            };
        }

        const apiBase = getBackendRootUrl();
        const headers = {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        };
        if (typeof window !== 'undefined') {
            const token = localStorage.getItem('access_token');
            if (token) headers['Authorization'] = `Bearer ${token}`;
        }

        const existingConfig = (targetStrategy && typeof targetStrategy === 'object') ? (targetStrategy.config || targetStrategy) : {};
        const updatedConfig = {
            ...existingConfig,
            entry_conditions: canonicalConds
        };

        await fetch(`${apiBase}/backtest/v1/user-strategies/${encodeURIComponent(strategyId)}`, {
            method: 'PUT',
            headers,
            body: JSON.stringify({
                config: updatedConfig
            })
        });

        return canonicalConds;
    } catch (err) {
        console.warn('Could not auto-sync sanitized strategy rules:', err);
    }
    return null;
}

/**
 * Formats custom bot form state into standard backend strategy JSON matching BotStrategyCreate schema
 */
export function formatBotStrategyPayload(formData, userId) {
    const rawPair = formData.tradingPair || 'EUR/USD';
    const cleanSymbol = normalizeSymbol(rawPair);
    const normTimeframe = normalizeTimeframe(formData.timeframe);

    const slPips = Math.max(0.1, Number(formData.stopLossPips) || 25);
    const tpPips = Math.max(0.1, Number(formData.takeProfitPips) || 50);
    const lotSize = Math.max(0.01, Number(formData.lotSize) || 0.1);
    const initialCapital = Math.max(100, Number(formData.initialCapital) || 10000.0);
    const maxOpen = Math.max(1, Number(formData.maxOpenPositions) || 3);
    const riskPerTrade = Math.max(0.1, Number(formData.riskPerTrade) || 2.0);
    const maxDailyLoss = Math.max(0.5, Number(formData.maxDailyLoss) || 5.0);
    const direction = formData.direction || 'both';

    const trailingSlSetting = formData.trailingStop
        ? `Enabled (${Number(formData.trailingDistance) || 15} pips)`
        : 'Disabled';

    const entryRules = (formData.entryConditions || []).map((cond, idx) => {
        const def = INDICATOR_DEFINITIONS[cond.indicatorKey] || {};
        const indName = def.name || cond.indicatorKey || 'EMA Crossover';

        const sanitizedParams = {};
        if (cond.params && typeof cond.params === 'object') {
            for (const [pk, pv] of Object.entries(cond.params)) {
                const num = Number(pv);
                sanitizedParams[pk] = !isNaN(num) && pv !== '' && pv !== null ? num : pv;
            }
        }

        const engineConditionString = formatEngineRuleString(cond.indicatorKey, cond.condition, sanitizedParams);

        return {
            indicator_id: cond.id || def.id || cond.indicatorKey || `ind_${idx + 1}`,
            indicator_name: indName,
            condition: engineConditionString,
            ui_condition: cond.condition || 'Signal Trigger',
            parameters: sanitizedParams
        };
    });

    const exitRules = {
        stoploss_pips: slPips,
        target_pips: tpPips,
        stoploss: slPips,
        target: tpPips,
        trailing_sl: trailingSlSetting,
        trailing_stop: Boolean(formData.trailingStop),
        trailing_distance: formData.trailingStop ? (Number(formData.trailingDistance) || 0) : 0,
        trailing_step: formData.trailingStop ? (Number(formData.trailingStep) || 0) : 0,
        max_daily_loss: maxDailyLoss
    };

    const canonicalRules = buildCanonicalEngineRules(entryRules);

    const config = {
        symbol: cleanSymbol,
        timeframe: normTimeframe,
        direction: direction,
        lots: lotSize,
        quantity: lotSize,
        sizing_mode: 'lots',
        initial_capital: initialCapital,
        is_mis: true,
        session: 'All Day',
        risk_per_trade: riskPerTrade,
        max_open_positions: maxOpen,
        max_daily_loss: maxDailyLoss,
        stoploss: slPips,
        target: tpPips,
        risk_reward: `1:${(tpPips / Math.max(slPips, 1.0)).toFixed(1)}`,
        trailing_sl: trailingSlSetting,
        trigger_mode: (formData.triggerMode || 'ALL').toLowerCase(),
        entry_rules: entryRules,
        ui_entry_rules: entryRules,
        entry_conditions: {
            rules: canonicalRules,
            condition_type: (formData.triggerMode || 'ALL').toLowerCase(),
            entry_start_time: '00:00',
            entry_end_time: '23:55'
        },
        exit_conditions: {
            rules: [],
            target: tpPips,
            stoploss: slPips,
            target_type: 'points',
            stoploss_type: 'points',
            condition_type: 'all'
        }
    };

    entryRules.forEach(rule => {
        if (rule.parameters) {
            for (const [k, v] of Object.entries(rule.parameters)) {
                if (!(k in config)) {
                    config[k] = v;
                }
            }
        }
    });

    const now = new Date();
    const toDate = now.toISOString().slice(0, 10);
    const fromDateObj = new Date();
    fromDateObj.setDate(now.getDate() - 90);
    const fromDate = fromDateObj.toISOString().slice(0, 10);

    const strategyJson = {
        stock_name: [cleanSymbol],
        interval: normTimeframe,
        from_date: fromDate,
        to_date: toDate,
        entry_type: direction.toLowerCase().includes('short') || direction.toLowerCase().includes('sell') ? 1 : 0,
        inital_capital: initialCapital,
        quantity: lotSize,
        sizing_mode: 'lots',
        data_provider: 'DB',
        is_mis: true,
        entry_conditions: {
            rules: canonicalRules,
            condition_type: (formData.triggerMode || 'ALL').toLowerCase(),
            entry_start_time: '00:00',
            entry_end_time: '23:55'
        },
        exit_conditions: {
            rules: [],
            target: tpPips,
            stoploss: slPips,
            target_type: 'points',
            stoploss_type: 'points',
            condition_type: 'all'
        }
    };

    return {
        user_id: userId || undefined,
        strategy_name: (formData.botName || 'Custom Algo Bot').trim(),
        description: formData.description ? formData.description.trim() : `Custom algorithmic bot for ${cleanSymbol} (${normTimeframe})`,
        symbol: cleanSymbol,
        timeframe: normTimeframe,
        direction: direction,
        creation_type: 'custom',
        quantity: lotSize,
        initial_capital: initialCapital,
        session: 'All Day',
        risk_per_trade: riskPerTrade,
        max_open_positions: maxOpen,
        max_daily_loss: maxDailyLoss,
        entry_rules: entryRules,
        exit_rules: exitRules,
        config: config,
        strategy_json: strategyJson,
        from_date: fromDate,
        to_date: toDate
    };
}
