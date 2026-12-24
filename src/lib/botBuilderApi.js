import { tryRefreshToken } from '@/lib/api';
import { getStoredUserId } from '@/lib/authSession';
import { resolveBacktestApiBase } from '@/lib/backtestApiBase';
import {
    formatBotStrategyPayload,
    validateStrategyJson
} from './botBuilderTransformers';

// Re-export all normalizers, helpers, and schemas for complete backward compatibility
export * from './botBuilderTransformers';

/**
 * Resolves the Bot Builder API base URL dynamically from environment variables.
 * Priority:
 * 1. process.env.NEXT_PUBLIC_BACKEND_URL (e.g. http://192.168.0.153:8000)
 * 2. process.env.NEXT_PUBLIC_API_URL
 * 3. Fallback: http://192.168.0.153:8000/api/v1
 */
export const getBotBuilderApiBase = () => {
    const raw = (process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://192.168.0.153:8000').replace(/\/+$/, '');
    if (!raw) return '/api/v1';
    return raw.endsWith('/api/v1') ? raw : `${raw}/api/v1`;
};

/**
 * Resolves the Backend Root URL without trailing slash.
 */
export const getBackendRootUrl = () => {
    return (process.env.NEXT_PUBLIC_BACKEND_URL || 'http://192.168.0.153:8000').replace(/\/+$/, '');
};

/**
 * Construct authorization and content headers
 */
export function getAuthHeaders() {
    const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'ngrok-skip-browser-warning': 'true',
    };
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }
    return headers;
}

/**
 * Bot Builder Strategy API Client
 */
export const botBuilderApi = {
    /**
     * Create/Save Strategy via POST /api/v1/bot-builder/strategies
     */
    createStrategy: async (formData) => {
        const userId = typeof window !== 'undefined' ? getStoredUserId() : null;
        const payload = formatBotStrategyPayload(formData, userId);

        // Pre-submission client-side validation
        const validation = validateStrategyJson(payload);
        if (!validation.isValid) {
            return {
                success: false,
                error: validation.errors[0] || 'Validation error',
                validationErrors: validation.errors,
                payload
            };
        }

        const apiBase = getBotBuilderApiBase();
        const primaryUrl = `${apiBase}/bot-builder/strategies`;
        const headers = getAuthHeaders();

        try {
            let res = await fetch(primaryUrl, {
                method: 'POST',
                headers,
                body: JSON.stringify(payload)
            });

            // Handle 401 Unauthorized via token refresh
            if (res.status === 401) {
                const refreshed = await tryRefreshToken();
                if (refreshed) {
                    res = await fetch(primaryUrl, {
                        method: 'POST',
                        headers: {
                            ...headers,
                            Authorization: `Bearer ${refreshed}`
                        },
                        body: JSON.stringify(payload)
                    });
                }
            }

            if (res.ok) {
                const json = await res.json();
                const stratData = json?.data || json;
                const strategyId = stratData?.strategy_id || stratData?.id;
                return {
                    success: true,
                    strategyId: strategyId,
                    strategy_id: strategyId,
                    data: stratData,
                    raw: json,
                    payload
                };
            }

            // Extract rich backend error details
            const errData = await res.json().catch(() => null);
            let errMsg = `Request failed with status ${res.status}`;
            if (errData) {
                if (typeof errData.detail === 'string') {
                    errMsg = errData.detail;
                } else if (errData.detail && typeof errData.detail.message === 'string') {
                    errMsg = errData.detail.message;
                } else if (errData.message) {
                    errMsg = errData.message;
                } else if (errData.error) {
                    errMsg = typeof errData.error === 'string' ? errData.error : JSON.stringify(errData.error);
                }
            }
            return { success: false, error: errMsg, status: res.status, payload };
        } catch (err) {
            console.warn('[botBuilderApi] Backend strategy request failed:', err.message);
            return { success: false, error: err.message || 'Network connection failed', payload };
        }
    },

    /**
     * Executes direct backtest simulation on the saved strategy
     * Endpoint: POST /api/v1/backtest/run-by-id (or /api/v1/backtest/interactive-run)
     */
    runBacktest: async (strategyIdOrPayload, { isAiBot = false } = {}) => {
        const apiBase = resolveBacktestApiBase(getBackendRootUrl());
        const headers = getAuthHeaders();

        const isAi = Boolean(
            (typeof strategyIdOrPayload === 'object' && (strategyIdOrPayload?.is_aibot ?? strategyIdOrPayload?.isAiBot)) ??
            isAiBot
        );

        let requestBody = {};
        let endpoint = `${apiBase}/run-by-id`;

        if (typeof strategyIdOrPayload === 'string') {
            requestBody = { strategy_id: strategyIdOrPayload, is_aibot: isAi };
        } else if (strategyIdOrPayload && strategyIdOrPayload.strategy_id) {
            requestBody = { ...strategyIdOrPayload, is_aibot: isAi };
        } else if (strategyIdOrPayload && typeof strategyIdOrPayload === 'object') {
            endpoint = `${apiBase}/interactive-run`;
            requestBody = { strategy_json: strategyIdOrPayload, is_aibot: isAi };
        }

        try {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers,
                body: JSON.stringify(requestBody)
            });

            if (res.ok) {
                const json = await res.json();
                return {
                    success: true,
                    data: json?.data || json,
                    winRate: Number(json?.win_rate ?? json?.win_rate_percentage ?? 0),
                    trades: Number(json?.trades ?? json?.total_trades ?? 0),
                    pnl: Number(json?.pnl ?? json?.net_profit ?? 0),
                    profitFactor: Number(json?.profit_factor ?? 0),
                    maxDrawdown: Number(json?.max_drawdown ?? 0),
                    stats: json?.stats || {},
                    raw: json
                };
            }

            const errData = await res.json().catch(() => null);
            const errMsg = errData?.message || errData?.detail || `Backtest failed with status ${res.status}`;
            return { success: false, error: errMsg };
        } catch (err) {
            console.warn('[botBuilderApi] Backtest run failed:', err.message);
            return { success: false, error: err.message || 'Failed to connect to backtest engine' };
        }
    },

    /**
     * Fetch user strategies via GET /api/v1/bot-builder/strategies
     */
    getStrategies: async (userId) => {
        const uid = userId || (typeof window !== 'undefined' ? getStoredUserId() : '');
        const apiBase = getBotBuilderApiBase();
        const url = uid ? `${apiBase}/bot-builder/strategies?user_id=${encodeURIComponent(uid)}` : `${apiBase}/bot-builder/strategies`;
        try {
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const json = await res.json();
                return { success: true, data: json?.data || json?.strategies || json };
            }
        } catch (err) {
            console.warn('[botBuilderApi] Get strategies failed:', err.message);
        }
        return { success: false, data: [] };
    }
};
