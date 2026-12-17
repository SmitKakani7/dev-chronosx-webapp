/**
 * Strategy Advisor & Backtest API Client
 */
import { generateSimulatedBacktest } from './backtestEngine';
import { getStoredUserId } from '@/lib/authSession';
import { BACKTEST_API_PATH, resolveBacktestApiBase } from '@/lib/backtestApiBase';

/**
 * Helper to construct headers with Bearer token if present
 */
const getAuthHeaders = () => {
    const headers = {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "true"
    };
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }
    }
    return headers;
};

export const getApiBase = resolveBacktestApiBase;

export const strategyStudioApi = {
    /**
     * Chat with AI Strategy Advisor
     */
    chatWithAdvisor: async ({ sessionId, message, answers, userId }) => {
        try {
            const apiBase = getApiBase();
            const currentUserId = userId || getStoredUserId() || undefined;
            const payload = {
                message: (message || '').trim()
            };
            if (sessionId) {
                payload.session_id = sessionId;
            }
            if (currentUserId) {
                payload.user_id = currentUserId;
            }
            if (answers && Array.isArray(answers) && answers.length > 0) {
                payload.answers = answers;
            }
            const res = await fetch(`${apiBase}/wizard/chat`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(payload)
            });

            const json = await res.json().catch(() => null);
            if (res.ok && json) {
                return json;
            }

            const errorDetail = json?.detail || json?.message || json?.error || (res.status === 422 ? 'Unable to process input format. Please refine your query or try again.' : 'The Strategy Advisor service is currently unavailable. Please try again later.');
            return {
                status: "error",
                isError: true,
                message: typeof errorDetail === 'string' ? errorDetail : 'The Strategy Advisor service is currently unavailable. Please try again later.'
            };
        } catch (err) {
            console.warn("Backend /wizard/chat unreachable:", err.message);
            return {
                status: "error",
                isError: true,
                message: "Unable to connect to the AI Strategy Advisor service. Please check your connection and try again shortly."
            };
        }
    },

    /**
     * Fetch list of chat sessions for user
     * GET /api/v1/backtest/wizard/chat-sessions/{user_id}?limit=30
     */
    getChatSessions: async (userId, limit = 30) => {
        try {
            const apiBase = getApiBase();
            const currentUserId = userId || getStoredUserId();
            if (!currentUserId) return { status: "success", data: [] };
            const res = await fetch(`${apiBase}/wizard/chat-sessions/${currentUserId}?limit=${limit}`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const json = await res.json();
                return json;
            }
        } catch (err) {
            console.warn("Backend /wizard/chat-sessions unreachable:", err.message);
        }
        return { status: "success", data: [] };
    },

    /**
     * Get specific session messages
     * GET /api/v1/backtest/wizard/chat-sessions/{user_id}?session_id={session_id}
     */
    getSessionMessages: async (userId, sessionId) => {
        try {
            const apiBase = getApiBase();
            const currentUserId = userId || getStoredUserId();
            if (!currentUserId || !sessionId) return { status: "error", data: null };
            const res = await fetch(`${apiBase}/wizard/chat-sessions/${currentUserId}?session_id=${sessionId}`, {
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const json = await res.json();
                return json;
            }
        } catch (err) {
            console.warn("Backend /wizard/chat-sessions with session_id unreachable:", err.message);
        }
        return { status: "error", data: null };
    },

    /**
     * Delete a chat session
     * DELETE /api/v1/backtest/wizard/chat-sessions/{user_id}/{session_id}
     */
    deleteChatSession: async (userId, sessionId) => {
        try {
            const apiBase = getApiBase();
            const currentUserId = userId || getStoredUserId();
            if (!currentUserId || !sessionId) return { status: "error" };
            const res = await fetch(`${apiBase}/wizard/chat-sessions/${currentUserId}/${sessionId}`, {
                method: "DELETE",
                headers: getAuthHeaders()
            });
            if (res.ok) {
                const json = await res.json();
                return json;
            }
        } catch (err) {
            console.warn("Backend delete chat session unreachable:", err.message);
        }
        return { status: "error" };
    },

    /**
     * Generate Strategy JSON from AI Draft via /api/v1/backtest/wizard/generate
     */
    generateStrategy: async ({ sessionId, draft, strategyName, userId }) => {
        const stratName = strategyName || draft?.strategy_name || draft?.name || "AI Strategy";
        const finalDraft = {
            ...(draft || {}),
            strategy_name: stratName,
            name: stratName
        };
        const payload = {
            session_id: sessionId,
            strategy_name: stratName,
            draft: finalDraft,
            ...(userId ? { user_id: userId } : {})
        };
        try {
            const apiBase = getApiBase();
            const candidateUrls = [
                `${apiBase}/wizard/generate`,
                `${BACKTEST_API_PATH}/wizard/generate`
            ];

            for (const url of candidateUrls) {
                try {
                    const res = await fetch(url, {
                        method: "POST",
                        headers: getAuthHeaders(),
                        body: JSON.stringify(payload)
                    });
                    if (res.ok) {
                        const json = await res.json();
                        if ((json.status === "success" || json.success === true) && (json.strategies?.length > 0 || json.data || json.strategy)) {
                            const firstStrat = json.strategies?.[0] || json.data?.strategy || (Array.isArray(json.data) ? json.data[0] : json.data) || json.strategy;
                            return {
                                status: "success",
                                success: true,
                                strategy: firstStrat,
                                strategies: json.strategies || (firstStrat ? [firstStrat] : []),
                                data: json.data || { strategy: firstStrat }
                            };
                        }
                        if (json && (json.stock_name || json.strategy_name || json.entry_conditions)) {
                            return {
                                status: "success",
                                success: true,
                                strategy: json,
                                strategies: [json],
                                data: json
                            };
                        }
                    } else {
                        const errText = await res.text().catch(() => '');
                        console.warn(`[strategyApi] ${url} returned HTTP ${res.status}:`, errText);
                    }
                } catch (_) {}
            }
        } catch (err) {
            console.warn("Backend /api/v1/backtest/wizard/generate unreachable, using local specification builder:", err.message);
        }

        const sym = draft?.instrument || "XAUUSD";
        const timeframe = draft?.timeframe || "15min";
        const tp = draft?.target_pips || 30;
        const sl = draft?.stoploss_pips || 15;
        const pattern = draft?.entry_pattern || "Breakout Strategy";

        const generated = {
            stock_name: [sym],
            strategy_name: stratName,
            from_date: "2024-01-01",
            to_date: "2024-03-01",
            interval: timeframe,
            is_mis: true,
            entry_type: 0,
            quantity: 1,
            inital_capital: 10000,
            category: "Algorithmic AI",
            entry_pattern: pattern,
            entry_conditions: {
                entry_start_time: "00:00",
                entry_end_time: "23:45",
                condition_type: "all",
                rules: [
                    {
                        indicator1: { name: "close", parameters: {} },
                        operator: "crossover",
                        indicator2: { name: "donchian_upper", parameters: { length: 20, offset: 0 } }
                    }
                ]
            },
            exit_conditions: {
                target: tp,
                target_type: "points",
                stoploss: sl,
                stoploss_type: "points",
                condition_type: "all",
                rules: []
            }
        };

        return {
            status: "success",
            success: true,
            strategy: generated,
            strategies: [generated],
            data: { strategy: generated }
        };
    },

    /**
     * Alias for generateStrategy
     */
    generateStrategyFromDraft: async function (params) {
        return this.generateStrategy(params);
    },

    /**
     * Run Backtest Execution
     * Calls POST /api/v1/backtest/interactive-run
     */
    runBacktest: async (payload) => {
        try {
            const apiBase = getApiBase();
            const stratId = payload?.strategy_id || payload?.strategyId;
            const currentUserId = payload?.user_id || getStoredUserId() || undefined;
            const strat = payload?.strategy_json || payload?.strategy || payload;
            const isAi = Boolean(payload?.is_aibot ?? payload?.isAiBot ?? false);
            const interactivePayload = {
                session_id: payload?.session_id || payload?.sessionId || '',
                ...(stratId ? { strategy_id: stratId } : {}),
                strategy: strat,
                strategy_json: strat,
                include_plot: payload?.include_plot ?? true,
                is_aibot: isAi,
                ...(isAi && !payload?.creation_type ? { creation_type: 'ai' } : {}),
                ...(currentUserId ? { user_id: currentUserId } : {}),
                ...payload,
            };

            const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;

            const res = await fetch(`${apiBase}/interactive-run`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify(interactivePayload),
                signal: controller?.signal
            }).finally(() => {
                if (timeoutId) clearTimeout(timeoutId);
            });
            if (res.ok) {
                const json = await res.json();
                if ((json.success || json.status === 'success' || json.message) && (json.data || json.stats || json.total_trades !== undefined)) {
                    const dataItem = Array.isArray(json.data) ? json.data[0] : (json.data || json);
                    return {
                        status: "success",
                        success: true,
                        data: dataItem,
                        raw: json
                    };
                }
                return {
                    status: "success",
                    success: true,
                    data: json.data || json,
                    raw: json
                };
            } else {
                const errText = await res.text().catch(() => '');
                const cleanErr = errText.includes('<html') ? 'Engine offline or returned non-JSON response.' : errText;
                console.warn(`[strategyApi] /api/v1/backtest/interactive-run returned HTTP ${res.status}:`, cleanErr);
                return {
                    status: "error",
                    success: false,
                    error: `Engine returned status ${res.status}: ${cleanErr || 'Backtest execution failed'}`,
                    data: null
                };
            }
        } catch (err) {
            const isTimeout = err?.name === 'AbortError' || err?.message?.includes('aborted');
            const errMsg = isTimeout ? 'Request timed out after 15s.' : err.message;
            console.error("Backend backtest server unreachable:", errMsg);
            return {
                status: "error",
                success: false,
                error: isTimeout ? 'Backtest engine request timed out.' : `Backend unreachable: ${err.message}`,
                data: null
            };
        }

        return {
            status: "error",
            success: false,
            error: "No output received from backtest engine.",
            data: null
        };
    },

    /**
     * Run Backtest Execution by Strategy ID
     * POST /api/v1/backtest/interactive-run with { strategy_id }
     */
    runBacktestById: async ({ strategy_id, strategyId, userId, is_aibot = false, isAiBot = false, ...extra } = {}) => {
        try {
            const apiBase = getApiBase();
            const effectiveStratId = strategy_id || strategyId;
            const isAi = Boolean(is_aibot || isAiBot || extra?.is_aibot || false);
            const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;

            const res = await fetch(`${apiBase}/interactive-run`, {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    strategy_id: effectiveStratId,
                    include_plot: true,
                    is_aibot: isAi,
                    ...(userId ? { user_id: userId } : {}),
                    ...extra
                }),
                signal: controller?.signal
            }).finally(() => {
                if (timeoutId) clearTimeout(timeoutId);
            });
            if (res.ok) {
                const json = await res.json();
                const dataItem = Array.isArray(json.data) ? json.data[0] : (json.data || json);
                return {
                    status: "success",
                    success: true,
                    data: dataItem || json,
                    strategy: json.strategy || json.strategy_info || json.raw_strategy || null,
                    raw: json
                };
            } else {
                const errText = await res.text().catch(() => '');
                const cleanErr = errText.includes('<html') ? 'Engine offline or returned non-JSON response.' : errText;
                console.warn(`[strategyApi] /api/v1/backtest/interactive-run returned HTTP ${res.status}:`, cleanErr);
                return {
                    status: "error",
                    success: false,
                    error: `Engine returned status ${res.status}: ${cleanErr || 'Backtest execution failed'}`,
                    data: null
                };
            }
        } catch (err) {
            const isTimeout = err?.name === 'AbortError' || err?.message?.includes('aborted');
            const errMsg = isTimeout ? 'Request timed out after 15s.' : err.message;
            console.error("Backend backtest server unreachable for interactive-run:", errMsg);
            return {
                status: "error",
                success: false,
                error: isTimeout ? 'Backtest engine request timed out.' : `Backend unreachable: ${err.message}`,
                data: null
            };
        }
    },
};

/**
 * Resolves the Interactive Strategy Copilot base URL.
 * Priority:
 * 1. localStorage 'copilot_api' (if customized via UI)
 * 2. process.env.NEXT_PUBLIC_BACKTEST_API_URL or process.env.NEXT_PUBLIC_BACKEND_URL
 */
export const getInteractiveApiBase = () => {
    const custom = typeof window !== 'undefined' ? localStorage.getItem('copilot_api')?.trim() : '';
    return resolveBacktestApiBase(custom || process.env.NEXT_PUBLIC_BACKTEST_API_URL || process.env.NEXT_PUBLIC_BACKEND_URL || '');
};

/**
 * Interactive Strategy Copilot API Client
 * (Endpoints: /interactive-metadata, /interactive-chat, /interactive-modify, /interactive-run)
 */
export const interactiveCopilotApi = {
    getMetadata: async () => {
        try {
            const base = getInteractiveApiBase();
            const res = await fetch(`${base}/interactive-metadata`, {
                headers: getAuthHeaders(),
            });
            const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
            return { ok: res.ok, status: res.status, body };
        } catch (err) {
            return { ok: false, status: 0, body: { success: false, error: err.message || 'Failed to fetch' } };
        }
    },

    chat: async (payload) => {
        try {
            const base = getInteractiveApiBase();
            const res = await fetch(`${base}/interactive-chat`, {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify(payload),
            });
            const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
            return { ok: res.ok, status: res.status, body };
        } catch (err) {
            return {
                ok: false,
                status: 0,
                body: { success: false, error: err.message || 'Failed to fetch' },
            };
        }
    },

    modify: async ({ sessionId, strategy }) => {
        const base = getInteractiveApiBase();
        const res = await fetch(`${base}/interactive-modify`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ session_id: sessionId, strategy }),
        });
        const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
        return { ok: res.ok, status: res.status, body };
    },

    run: async ({ sessionId, includePlot = true, strategy, strategy_json, strategyJson, strategy_id, strategyId, userId, is_aibot = false, isAiBot = false, ...extra } = {}) => {
        const base = getInteractiveApiBase();
        const currentUserId = userId || getStoredUserId() || '';
        const strat = strategy_json || strategyJson || strategy || {};
        const effectiveStratId = strategy_id || strategyId || strat?.strategy_id || strat?.id || extra?.strategy_id;
        const isAi = Boolean(is_aibot || isAiBot || extra?.is_aibot || false);
        const payload = {
            session_id: sessionId || '',
            ...(effectiveStratId ? { strategy_id: effectiveStratId } : {}),
            strategy: strategy || strat,
            strategy_json: strat,
            include_plot: includePlot ?? true,
            is_aibot: isAi,
            ...(isAi && !extra?.creation_type ? { creation_type: 'ai' } : {}),
            user_id: currentUserId,
            ...extra,
        };
        const res = await fetch(`${base}/interactive-run`, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
        });
        const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
        return { ok: res.ok, status: res.status, body };
    },

    getSessions: async ({ userId, page = 1, limit = 30 } = {}) => {
        try {
            const base = getInteractiveApiBase();
            const uid = userId || getStoredUserId() || '';
            const queryParams = new URLSearchParams();
            if (uid) queryParams.set('user_id', uid);
            if (page) queryParams.set('page', String(page));
            if (limit) queryParams.set('limit', String(limit));

            const queryString = queryParams.toString() ? `?${queryParams.toString()}` : '';
            const res = await fetch(`${base}/interactive-sessions${queryString}`, {
                headers: getAuthHeaders(),
            });
            const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
            return { ok: res.ok, status: res.status, body };
        } catch (err) {
            return { ok: false, status: 0, body: { success: false, error: err.message || 'Failed to fetch' } };
        }
    },

    getSessionState: async (sessionId) => {
        try {
            const base = getInteractiveApiBase();
            const res = await fetch(`${base}/interactive-sessions?session_id=${encodeURIComponent(sessionId)}`, {
                headers: getAuthHeaders(),
            });
            const body = await res.json().catch(() => ({ success: false, error: `HTTP ${res.status}` }));
            return { ok: res.ok, status: res.status, body };
        } catch (err) {
            return { ok: false, status: 0, body: { success: false, error: err.message || 'Failed to fetch' } };
        }
    },

    /**
     * Delete an interactive chat session
     * DELETE /api/v1/backtest/interactive-sessions/<session_id>
     */
    deleteSession: async (sessionId) => {
        if (!sessionId) {
            return { ok: false, status: 400, body: { success: false, error: 'Session ID is required' } };
        }
        try {
            const base = getInteractiveApiBase();
            const res = await fetch(`${base}/interactive-sessions/${encodeURIComponent(sessionId)}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
            });
            const body = await res.json().catch(() => ({
                success: res.ok,
                error: res.ok ? undefined : `HTTP ${res.status}`,
            }));
            const succeeded = res.ok && body?.success !== false;
            return { ok: succeeded, status: res.status, body };
        } catch (err) {
            return { ok: false, status: 0, body: { success: false, error: err.message || 'Failed to delete session' } };
        }
    },
};

export { categorizeChatError } from '@/components/interactiveError';

export async function downloadMql({ sessionId, strategyId, strategy, isHistorical = false }) {
    const sanitizedStrategy = strategy
        ? {
              ...strategy,
              strategy_name:
                  strategy.strategy_name ||
                  strategy.name ||
                  (Array.isArray(strategy.stock_name) && strategy.stock_name[0]
                      ? `${strategy.stock_name[0]} Strategy`
                      : 'Lunar Wolf Strategy'),
          }
        : null;

    const res = await fetch(`${getApiBase()}/download-mql`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
            session_id: sessionId || null,
            strategy_id: strategyId || null,
            strategy: sanitizedStrategy,
            is_historical: Boolean(isHistorical),
            format: 'json',
        }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        const detailMsg = typeof data.detail === 'string' ? data.detail : data.detail?.message;
        const err = new Error(data.message || detailMsg || 'Failed to download MQL5 code');
        err.status = res.status;
        err.code = data.error || data.detail?.error || data.detail?.error_code;
        err.requiredCredits = data.required_credits;
        err.availableCredits = data.available_credits;
        throw err;
    }
    return data;
}

export function triggerMq5FileDownload(mqlCode, filename = 'Strategy_EA.mq5') {
    const blob = new Blob([mqlCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.mq5') ? filename : `${filename}.mq5`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}



