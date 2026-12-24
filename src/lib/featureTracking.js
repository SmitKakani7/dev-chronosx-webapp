'use client';

import { apiRequest, getAuthHeaders } from '@/lib/api';

export const FEATURE_ROUTE_MAP = {
    // Primary app routes
    '/market-assistant': 'ai_market_assistant',
    '/chart-scanner': 'ai_chart_scanner',
    '/signal-terminal': 'ai_trading_signal',
    '/bot-builder': 'ai_trading_bot',
    '/my-bots': 'ai_trading_bot',
    '/manual-bot-builder': 'ai_trading_bot',
    '/backtesting': 'backtesting',
    '/backtest': 'backtesting',
    '/trade-audit': 'ai_past_trade_analyzer',
    '/plans': 'subscription_plan',
    '/subscription-plans': 'subscription_plan',
    '/dashboard/affiliate': 'affiliate_program',
    '/affiliate': 'affiliate_program',
    // Dashboard alias routes
    '/dashboard/copilot': 'ai_market_assistant',
    '/dashboard/chart-analysis': 'ai_chart_scanner',
    '/dashboard/scanner': 'ai_trading_signal',
    '/dashboard/bot': 'ai_trading_bot',
    '/dashboard/backtesting': 'backtesting',
    '/dashboard/trade-analysis': 'ai_past_trade_analyzer',
    '/dashboard/plans': 'subscription_plan',
};

export function resolveFeatureFromPath(pathname) {
    if (!pathname) return null;
    let clean = pathname.split('?')[0].replace(/\/+$/, '') || '/';
    // Strip leading locale prefix (e.g., /en/bot-builder -> /bot-builder)
    clean = clean.replace(/^\/(en|es|ar|ary|fil|id|ru|vi|zh|ma|ph)(?=\/|$)/, '') || '/';
    if (FEATURE_ROUTE_MAP[clean]) return FEATURE_ROUTE_MAP[clean];

    for (const [prefix, feature] of Object.entries(FEATURE_ROUTE_MAP)) {
        if (clean.startsWith(`${prefix}/`)) {
            return feature;
        }
    }
    return null;
}

export async function trackFeatureVisit(featureName, action = 'visit') {
    if (!featureName || typeof window === 'undefined') return;
    try {
        const headers = getAuthHeaders();
        if (!headers?.Authorization) return;

        if (action === 'use') {
            const usedKey = `cx_used_feature_${featureName}`;
            if (sessionStorage.getItem(usedKey) === '1') return;
            sessionStorage.setItem(usedKey, '1');
        }

        await apiRequest('/user/features/visit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...headers,
            },
            body: JSON.stringify({
                feature_name: featureName,
                action,
            }),
            keepalive: true,
        });
    } catch {
        // Silent fail: tracking must never block or throw in UI
    }
}
