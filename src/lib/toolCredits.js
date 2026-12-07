import { supabase } from '@/lib/supabaseClient';

/**
 * Default per-hit credit costs per tool route.
 * Overridden dynamically by matching keys in Supabase `system_settings`.
 */
const ROUTE_CREDIT_CONFIG = [
    {
        routes: ['/chart-scanner', '/ai-chart-scanner'],
        settingKey: 'analysis_credits',
    },
    {
        routes: ['/risk-management'],
        settingKey: 'risk_managment_credit',
    },
    {
        routes: ['/market-assistant', '/ai-market-assistant'],
        settingKey: 'chat_credits',
    },
    {
        routes: ['/ai-bot-builder', '/bot-builder', '/strategy-studio', '/ai-strategy-studio'],
        settingKey: 'bot_builder_strategy_credits',
    },
    {
        routes: ['/manual-bot-builder', '/custom-bot-builder', '/ai-trading-bot-builder'],
        settingKey: 'bot_builder_strategy_credits',
    },
    {
        routes: ['/backtest', '/backtesting'],
        settingKey: 'backtest_credits',
    },
];

let cachedSettingsMap = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

function normalizePath(pathname) {
    if (!pathname) return '/';
    const clean = pathname.split('?')[0].replace(/\/$/, '') || '/';
    return clean.replace(/^\/(en|ar|ary|es|ru|zh|vi|id|fil|arabic|spanish|russian|chinese|vietnamese|indonesian|filipino|darija)(?=\/|$)/i, '') || '/';
}

export function getToolCreditConfig(pathname) {
    const clean = normalizePath(pathname);
    return (
        ROUTE_CREDIT_CONFIG.find((item) =>
            item.routes.some((r) => clean === r || clean.startsWith(`${r}/`))
        ) || null
    );
}

export async function fetchToolCreditSettings(force = false) {
    const now = Date.now();
    if (!force && cachedSettingsMap && now - cacheTimestamp < CACHE_TTL_MS) {
        return cachedSettingsMap;
    }

    const keys = [
        ...ROUTE_CREDIT_CONFIG.map((c) => c.settingKey),
        'mql_download_credits',
        'mql5_download_credits',
        'download_mql_credits',
    ];
    const map = new Map();

    try {
        if (supabase) {
            const { data, error } = await supabase
                .from('system_settings')
                .select('key, value')
                .in('key', keys);

            if (!error && Array.isArray(data)) {
                data.forEach((row) => {
                    const num = Number(row.value);
                    if (!Number.isNaN(num) && num >= 0) {
                        map.set(row.key, num);
                    }
                });
            }
        }
    } catch (_) {
        // Fallback to defaults silently
    }

    cachedSettingsMap = map;
    cacheTimestamp = now;
    return map;
}

export async function getToolCreditCost(pathname) {
    const config = getToolCreditConfig(pathname);
    if (!config) return null;

    const settingsMap = await fetchToolCreditSettings();
    if (settingsMap.has(config.settingKey)) {
        return settingsMap.get(config.settingKey);
    }
    return null;
}

export async function getMqlDownloadCredits(force = false) {
    const settingsMap = await fetchToolCreditSettings(force);
    for (const key of ['mql_download_credits', 'mql5_download_credits', 'download_mql_credits']) {
        if (settingsMap.has(key)) {
            return settingsMap.get(key);
        }
    }
    return null;
}
