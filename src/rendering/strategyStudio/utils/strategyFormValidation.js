/**
 * Validation & date helpers extracted from StrategyModifyForm.js
 * to keep components modular and under the 810-line limit.
 */

export const DEFAULT_BOUNDED_OSCILLATORS = {
    rsi: [0, 100], stoch: [0, 100], stoch_d: [0, 100], mfi: [0, 100], adx: [0, 100],
    willr: [-100, 0], cmo: [-100, 100], bop: [-1, 1], ebsw: [-1, 1],
};

export function addOneYear(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!y || !m || !d) return '';
    const targetDay = (m === 2 && d === 29) ? 28 : d;
    return `${y + 1}-${String(m).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

export function subtractOneYear(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const d = parseInt(parts[2], 10);
    if (!y || !m || !d) return '';
    const targetDay = (m === 2 && d === 29) ? 28 : d;
    return `${y - 1}-${String(m).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`;
}

export function getDaysDiff(fromStr, toStr) {
    if (!fromStr || !toStr) return 0;
    const [y1, m1, d1] = fromStr.split('-').map(Number);
    const [y2, m2, d2] = toStr.split('-').map(Number);
    if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
    return (Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / (1000 * 60 * 60 * 24);
}

export function getTodayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export function minDateStr(a, b) {
    if (!a) return b || undefined;
    if (!b) return a || undefined;
    return a <= b ? a : b;
}

export function maxDateStr(a, b) {
    if (!a) return b || undefined;
    if (!b) return a || undefined;
    return a >= b ? a : b;
}

export function validateExitSafeguard(rawVal, unit, label, isStoploss, limits) {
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

export function validateRuleOperands(rules, sectionLabel, indIndex, boundedMap, groupTf = null, baseTf = '15min') {
    const errs = [];
    (rules || []).forEach((rule, idx) => {
        const prefix = `${sectionLabel} Rule ${idx + 1}`;
        const ops = [rule?.indicator1, rule?.indicator2];
        const ruleTf = rule?.timeframe || groupTf || baseTf;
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
                const leftTf = left?.timeframe || ruleTf;
                const rightTf = right?.timeframe || ruleTf;
                if (
                    left && right &&
                    left.name === right.name &&
                    JSON.stringify(left.parameters || {}) === JSON.stringify(right.parameters || {}) &&
                    leftTf === rightTf
                ) {
                    errs.push(`${prefix}: comparing identical indicator on the same timeframe (${leftTf}) can never trigger.`);
                }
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

export function collectStrategyTimeframes(strategy) {
    if (!strategy || typeof strategy !== 'object') return [];
    const seen = [];
    const pushTf = (tf) => {
        if (tf && !seen.includes(tf)) seen.push(tf);
    };
    pushTf(strategy.interval || strategy.timeframe);
    for (const block of [strategy.entry_conditions, strategy.exit_conditions]) {
        if (!block || typeof block !== 'object') continue;
        pushTf(block.timeframe || block.interval);
        for (const r of block.rules || []) {
            if (!r || typeof r !== 'object') continue;
            pushTf(r.timeframe || r.interval);
            pushTf(r.indicator1?.timeframe);
            pushTf(r.indicator2?.timeframe);
        }
    }
    return seen;
}
