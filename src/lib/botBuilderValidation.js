import {
    OSCILLATORS,
    PRICE_INDICATORS,
    VALID_ENGINE_INDICATORS
} from './botBuilderConstants';

/**
 * Validates whether a single rule object strictly conforms to the backtest engine format.
 */
export function isStrictCanonicalEngineRule(r) {
    if (!r || typeof r !== 'object') return false;
    const ind1 = r.indicator1 || r.indicator_1;
    const ind2 = r.indicator2 || r.indicator_2;
    const op = String(r.operator || '').trim().toLowerCase();
    if (!ind1 || !ind2 || !op) return false;
    const n1 = String(ind1.name || '').toLowerCase().trim();
    const n2 = String(ind2.name || '').toLowerCase().trim();
    if (!VALID_ENGINE_INDICATORS.has(n1) && !n1.startsWith('talib_')) return false;
    if (!VALID_ENGINE_INDICATORS.has(n2) && !n2.startsWith('talib_')) return false;
    if (OSCILLATORS.has(n1) && PRICE_INDICATORS.has(n2)) return false;
    if (PRICE_INDICATORS.has(n1) && OSCILLATORS.has(n2)) return false;
    return true;
}

/**
 * Validates the strategy payload against backend requirements before dispatching.
 */
export function validateStrategyJson(payload) {
    const errors = [];

    if (!payload || typeof payload !== 'object') {
        return { isValid: false, errors: ['Strategy payload must be a valid JSON object'] };
    }

    if (!payload.strategy_name || typeof payload.strategy_name !== 'string' || !payload.strategy_name.trim()) {
        errors.push('Strategy name is required');
    } else if (payload.strategy_name.trim().length < 3) {
        errors.push('Strategy name must be at least 3 characters');
    } else if (payload.strategy_name.trim().length > 50) {
        errors.push('Strategy name cannot exceed 50 characters');
    }

    if (!payload.symbol || typeof payload.symbol !== 'string' || !payload.symbol.trim()) {
        errors.push('Trading pair / symbol is required');
    }

    if (!payload.timeframe || typeof payload.timeframe !== 'string' || !payload.timeframe.trim()) {
        errors.push('Timeframe is required');
    }

    const qty = Number(payload.quantity);
    if (isNaN(qty) || qty <= 0) {
        errors.push('Lot size (quantity) must be a numeric value greater than 0');
    } else if (qty > 100) {
        errors.push('Lot size cannot exceed 100 lots');
    }

    const cap = Number(payload.initial_capital);
    if (isNaN(cap) || cap <= 0) {
        errors.push('Initial capital must be a numeric value greater than $0');
    }

    const riskTrade = Number(payload.risk_per_trade);
    if (isNaN(riskTrade) || riskTrade <= 0 || riskTrade > 100) {
        errors.push('Risk per trade must be between 0.1% and 100%');
    }

    const maxLoss = Number(payload.max_daily_loss);
    if (isNaN(maxLoss) || maxLoss <= 0 || maxLoss > 100) {
        errors.push('Max daily loss must be between 0.5% and 100%');
    }

    const maxOpen = Number(payload.max_open_positions);
    if (isNaN(maxOpen) || maxOpen < 1 || maxOpen > 50) {
        errors.push('Max open positions must be between 1 and 50');
    }

    if (!Array.isArray(payload.entry_rules) || payload.entry_rules.length === 0) {
        errors.push('Please configure at least one entry rule');
    } else {
        payload.entry_rules.forEach((rule, idx) => {
            if (!rule.indicator_name) {
                errors.push(`Rule #${idx + 1}: Indicator name is missing`);
            }
            if (!rule.condition) {
                errors.push(`Rule #${idx + 1}: Condition is missing`);
            }
            if (rule.parameters && typeof rule.parameters === 'object') {
                for (const [pk, pv] of Object.entries(rule.parameters)) {
                    if (typeof pv === 'number' && isNaN(pv)) {
                        errors.push(`Rule #${idx + 1}: Parameter "${pk}" has an invalid NaN value`);
                    }
                }
            }
        });
    }

    const exitRules = payload.exit_rules || {};
    const sl = Number(exitRules.stoploss_pips ?? exitRules.stoploss);
    const tp = Number(exitRules.target_pips ?? exitRules.target);
    if (isNaN(sl) || sl <= 0) {
        errors.push('Stop Loss must be greater than 0 pips');
    }
    if (isNaN(tp) || tp <= 0) {
        errors.push('Take Profit must be greater than 0 pips');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
}

