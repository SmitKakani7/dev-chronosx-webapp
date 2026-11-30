import {
    clearAuthAndRedirect,
    tryRefreshToken,
    getActiveRefreshPromise,
    request,
    getAuthHeaders,
} from '@/lib/apiClient';
import { getOrCreateDeviceId } from '@/lib/deviceId';
import { getUtmParameters } from '@/lib/utm';

export { clearAuthAndRedirect, tryRefreshToken, getActiveRefreshPromise };

const DEFAULT_ROLE_ID = '44b71348-74d5-42ef-831a-be7c2da4882e';

/** Safely read stored or URL UTM parameters without failing auth requests. */
function safeGetUtmParameters() {
    try {
        return getUtmParameters();
    } catch (_) {
        return {};
    }
}

/** Build device ID headers and optional body field for auth endpoints. */
function buildDeviceContext() {
    const deviceId = getOrCreateDeviceId();
    return {
        headers: deviceId ? { 'X-Device-Id': deviceId } : {},
        devicePayload: deviceId ? { device_id: deviceId } : {},
    };
}

const CLIENT_GEO_CACHE_KEY = 'client_geo_context';

async function fetchJsonWithTimeout(url, timeoutMs = 1500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) return null;
        return await res.json();
    } catch (_) {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Best-effort, free client IP & country lookup (no API key required).
 * Caches in sessionStorage so login adds 0ms when prefetched.
 */
export async function getClientGeoContext() {
    if (typeof window === 'undefined') return {};
    try {
        const cached = sessionStorage.getItem(CLIENT_GEO_CACHE_KEY);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed?.client_ip || parsed?.country_code) return parsed;
        }
    } catch (_) { /* ignore storage errors */ }

    let geo = {};
    const countryRes = await fetchJsonWithTimeout('https://api.country.is/', 1500);
    if (countryRes?.ip || countryRes?.country) {
        geo = {
            ...(countryRes.ip ? { client_ip: String(countryRes.ip).trim() } : {}),
            ...(countryRes.country ? { country_code: String(countryRes.country).trim().toUpperCase() } : {}),
        };
    } else {
        const ipifyRes = await fetchJsonWithTimeout('https://api.ipify.org?format=json', 1200);
        if (ipifyRes?.ip) {
            geo = { client_ip: String(ipifyRes.ip).trim() };
        }
    }

    if (geo.client_ip || geo.country_code) {
        try {
            sessionStorage.setItem(CLIENT_GEO_CACHE_KEY, JSON.stringify(geo));
        } catch (_) { /* ignore storage errors */ }
    }
    return geo;
}

export const authApi = {
    signup: (body) => {
        const utm = safeGetUtmParameters();
        const { headers, devicePayload } = buildDeviceContext();
        return request('/auth/signup', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                ...utm,
                ...body,
                role_id: DEFAULT_ROLE_ID,
                ...devicePayload,
            }),
        });
    },

    verifyEmail: (token) =>
        request(`/auth/verify-email?token=${encodeURIComponent(token)}`),

    verifyOtp: (email, otp) => {
        const utm = safeGetUtmParameters();
        return request('/auth/verify-otp', {
            method: 'POST',
            body: JSON.stringify({
                email: (email || '').trim().toLowerCase(),
                otp: String(otp || '').trim(),
                ...utm,
            }),
        });
    },

    resendOtp: (email) =>
        request('/auth/resend-otp', {
            method: 'POST',
            body: JSON.stringify({
                email: (email || '').trim().toLowerCase()
            }),
        }),

    login: (email, password) => {
        const utm = safeGetUtmParameters();
        return request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({
                email,
                password,
                isAdmin: false,
                ...utm,
            }),
        });
    },

    refreshToken: (refresh_token) =>
        request('/auth/refresh-token', {
            method: 'POST',
            body: JSON.stringify({ refresh_token }),
        }),

    forgotPassword: (email) =>
        request('/auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email }),
        }),

    resetPassword: (arg1, arg2) => {
        let payload = {};
        if (typeof arg1 === 'object' && arg1 !== null) {
            payload = arg1;
        } else {
            payload = { token: arg1, new_password: arg2 };
        }
        return request('/auth/reset-password', {
            method: 'POST',
            body: JSON.stringify(payload),
        });
    },

    googleLogin: async (credential, extra = {}) => {
        const utm = safeGetUtmParameters();
        const { headers, devicePayload } = buildDeviceContext();
        const geoPayload = await getClientGeoContext();
        return request('/auth/google-login', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                credential,
                ...utm,
                ...geoPayload,
                ...extra,
                ...devicePayload,
            }),
        });
    },

    verifyPhoneFirebase: async (id_token, userId = '') => {
        const headers = {
            'Content-Type': 'application/json',
            ...getAuthHeaders(),
            ...(userId ? { 'X-User-Id': userId } : {}),
        };
        const body = JSON.stringify({ id_token, user_id: userId });

        try {
            const res = await fetch('/api/v1/auth/verify-phone-firebase', {
                method: 'POST',
                headers,
                body,
            });
            if (res.ok) {
                return await res.json();
            }
        } catch (_) {}

        return request('/auth/verify-phone-firebase', {
            method: 'POST',
            headers,
            body,
        });
    },
};

export const fxApi = {
    chat: (arg1, arg2, arg3) => {
        let payload = {};
        if (typeof arg1 === 'object' && arg1 !== null) {
            const resolvedId = arg1.id || arg1.chat_id || arg1.conversation_id || arg1.session_id || arg1.sessionId;
            payload = {
                message: arg1.message || '',
                pair: arg1.pair || 'XAUUSD',
                timeframe: arg1.timeframe || '15m',
                image_base64: arg1.image_base64 || null,
                stream: arg1.stream ?? false,
                ...(arg1.response_format ? { response_format: arg1.response_format } : {}),
                ...(arg1.user_id ? { user_id: arg1.user_id } : {}),
                ...(resolvedId ? { id: resolvedId } : {})
            };
        } else {
            payload = {
                pair: arg1 || 'XAUUSD',
                message: arg2 || '',
                timeframe: '15m',
                image_base64: null,
                stream: false,
                ...(arg3 ? { user_id: arg3 } : {})
            };
        }
        return request('/chat', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
        });
    },

    askQuestion: (payload) => {
        if (typeof FormData !== 'undefined' && payload instanceof FormData) {
            return request('/chat', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: payload,
            });
        }
        return fxApi.chat(payload);
    },

    getAnalysisOptions: () =>
        request('/analysis/options', {
            headers: getAuthHeaders(),
        }),

    generateBlog: (input_data, is_content) =>
        request('/blog_generation', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ input_data, is_content }),
        }),

    getBlogHistory: (user_id) => {
        const path = (!user_id || user_id === 'all') ? '/users/blog-history' : `/users/blog-history?user_id=${user_id}`;
        return request(path, {
            headers: getAuthHeaders(),
        });
    },

    getQuestionHistory: (user_id) => {
        return request('/question-history', {
            headers: getAuthHeaders(),
        }).catch(() => {
            const path = (!user_id || user_id === 'all') ? '/users/question-history' : `/users/question-history?user_id=${user_id}`;
            return request(path, {
                headers: getAuthHeaders(),
            });
        });
    },

    getConversationHistory: (conversation_id) => {
        return request(`/conversation-history/${conversation_id}`, {
            headers: getAuthHeaders(),
        }).catch(() =>
            request(`/users/conversation-history/${conversation_id}`, {
                headers: getAuthHeaders(),
            })
        );
    },

    deleteQuestionHistory: (history_id, user_id) =>
        fxApi.deleteQuestionHistoryItem(user_id, history_id),

    deleteQuestionHistoryItem: (user_id, history_id) =>
        request(`/question-history/${history_id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        }).catch(() =>
            request(`/users/question-history/${history_id}?user_id=${user_id}`, {
                method: 'DELETE',
                headers: getAuthHeaders(),
            })
        ),

    deleteBlogHistoryItem: (user_id, history_id) =>
        request(`/users/blog-history/${history_id}?user_id=${user_id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        }),
};

const statsCache = new Map();

if (typeof window !== 'undefined') {
    window.addEventListener('credits:updated', () => {
        statsCache.clear();
    });
}

export const dashboardApi = {
    getStats: (user_id, timeframe = '7D', forceRefresh = false) => {
        if (!user_id) return Promise.resolve(null);
        const cacheKey = `${user_id}_${timeframe}`;
        const now = Date.now();
        const cached = statsCache.get(cacheKey);

        if (!forceRefresh && cached) {
            if (cached.promise) return cached.promise;
            if (cached.data && (now - cached.timestamp < 30000)) {
                return Promise.resolve(cached.data);
            }
        }

        let query = '';
        if (timeframe === '30D' || timeframe === '30' || timeframe === 30) {
            query = '?days=30&timeframe=30D';
        } else if (timeframe === '90D' || timeframe === '90' || timeframe === 90) {
            query = '?timeframe=90D';
        } else if (timeframe) {
            query = `?timeframe=${timeframe}`;
        }

        const fetchPromise = request(`/users/${user_id}/dashboard/stats${query}`, {
            headers: getAuthHeaders(),
        })
            .then((res) => {
                statsCache.set(cacheKey, { data: res, timestamp: Date.now(), promise: null });
                return res;
            })
            .catch((err) => {
                statsCache.delete(cacheKey);
                throw err;
            });

        statsCache.set(cacheKey, { data: cached?.data || null, timestamp: cached?.timestamp || 0, promise: fetchPromise });
        return fetchPromise;
    },

    clearStatsCache: (user_id) => {
        if (user_id) {
            for (const key of statsCache.keys()) {
                if (key.startsWith(`${user_id}_`)) statsCache.delete(key);
            }
        } else {
            statsCache.clear();
        }
    },

    getRecentActivity: (user_id) =>
        request(`/users/${user_id}/dashboard/recent-activity`, {
            headers: getAuthHeaders(),
        }),
};

export const tradeSnapApi = {
    getAnalysisHistory: (user_id) => {
        const path = (!user_id || user_id === 'all') ? '/users/analysis-history' : `/users/analysis-history?user_id=${user_id}`;
        return request(path, {
            headers: getAuthHeaders(),
        });
    },

    deleteAnalysisHistoryItem: (user_id, history_id) =>
        request(`/users/analysis-history/${history_id}?user_id=${user_id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
        }),
};

export const neweraApi = {
    linkAccount: async (user_id, email, brokerName = 'Newera') => {
        const cleanEmail = String(email || '').trim().toLowerCase();
        const payload = { email: cleanEmail };
        if (brokerName && String(brokerName).trim()) {
            payload.broker_name = String(brokerName).trim();
        }
        const res = await request('/newera/credit', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
        });

        const unwrapped = res && typeof res === 'object' ? res : {};
        return {
            ...unwrapped,
            success: unwrapped.success !== undefined ? Boolean(unwrapped.success) : true,
            message: unwrapped.message || '',
            data: unwrapped.data || unwrapped,
        };
    }
};

export { request as apiRequest, getAuthHeaders };

export const profileApi = {
    getProfile: () =>
        request('/profile', {
            method: 'GET',
            headers: getAuthHeaders(),
        }),

    updateProfile: ({ first_name = '', last_name = '', phone_number = '' } = {}) =>
        request('/profile', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                first_name,
                last_name,
                phone_number,
            }),
        }),

    changePassword: async ({ userId = '', email = '', currentPassword = '', newPassword = '' } = {}) => {
        let finalUserId = userId;
        let finalEmail = email;
        if ((!finalUserId || !finalEmail) && typeof window !== 'undefined') {
            try {
                const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
                finalUserId = finalUserId || storedUser.id || storedUser.user_id || '';
                finalEmail = finalEmail || storedUser.email || '';
            } catch (_) {}
        }
        const res = await fetch('/api/v1/user/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getAuthHeaders(),
            },
            body: JSON.stringify({ userId: finalUserId, email: finalEmail, currentPassword, newPassword }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok) {
            throw new Error(data?.error || data?.message || 'Failed to update password');
        }
        return data;
    },
};

export const depositApi = {
    createDeposit: ({ amount, plan_id, planId } = {}) => {
        const resolvedPlanId = plan_id ?? planId;
        return request('/deposit/create', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                amount: Number(amount),
                plan_id: resolvedPlanId !== undefined && resolvedPlanId !== null ? resolvedPlanId : null,
            }),
        });
    },

    getDepositHistory: (user_id) => {
        const path = (!user_id || user_id === 'all') ? '/deposit/history' : `/deposit/history?user_id=${user_id}`;
        return request(path, {
            headers: getAuthHeaders(),
        });
    },

    getDepositStatus: (deposit_id) =>
        request(`/deposit/${deposit_id}/status`, {
            headers: getAuthHeaders(),
        }),
};

export const tradeAnalyzeApi = {
    analyze: (files) => {
        const { analyzeTradesReport } = require('@/lib/tradeAnalyzeApi');
        return analyzeTradesReport(files);
    },
};






export const affiliateApi = {
    getDashboard: async () => {
        try {
            return await request('/affiliate/dashboard', {
                headers: getAuthHeaders(),
            });
        } catch (err) {
            // Fallback / mock response if backend route is not available yet
            return {
                status: 'success',
                data: {
                    total_earned: 1280.00,
                    withdrawable_balance: 420.00,
                    pending_lock_balance: 150.00,
                    total_withdrawn: 710.00,
                    referral_count: 24,
                    active_traders: 18,
                    referral_code: 'CHRONOS-8921',
                    referral_url: (typeof window !== 'undefined' ? window.location.origin : 'https://chronosx.com') + '/signup?ref=CHRONOS-8921',
                    current_tier: {
                        level: 1,
                        name: 'Tier 1 - Standard Partner',
                        rate_percentage: 10,
                        next_tier_name: 'Tier 2 - Pro Partner (20%)',
                        next_tier_threshold: 30,
                        progress_count: 18,
                        min_withdrawal: 50.00
                    }
                }
            };
        }
    },

    getCommissionHistory: async ({ page = 1, limit = 10 } = {}) => {
        try {
            return await request(`/affiliate/history?page=${page}&limit=${limit}`, {
                headers: getAuthHeaders(),
            });
        } catch (err) {
            return {
                status: 'success',
                page,
                limit,
                total: 24,
                data: [
                    { id: 'comm_1', date: '2026-09-08T14:32:00Z', trader: 'alex_fx99 (UID #8421)', deposit_volume: 2500, tier_rate: '10%', commission_amount: 250.00, status: 'CREDITED' },
                    { id: 'comm_2', date: '2026-09-07T11:15:00Z', trader: 'sarah_trader (UID #7742)', deposit_volume: 1200, tier_rate: '10%', commission_amount: 120.00, status: 'CREDITED' },
                    { id: 'comm_3', date: '2026-09-06T09:40:00Z', trader: 'crypto_marco (UID #9012)', deposit_volume: 5000, tier_rate: '10%', commission_amount: 500.00, status: 'CREDITED' },
                    { id: 'comm_4', date: '2026-09-04T18:22:00Z', trader: 'quant_dev (UID #6533)', deposit_volume: 800, tier_rate: '10%', commission_amount: 80.00, status: 'CREDITED' },
                    { id: 'comm_5', date: '2026-09-02T16:05:00Z', trader: 'elena_scalper (UID #4421)', deposit_volume: 3300, tier_rate: '10%', commission_amount: 330.00, status: 'CREDITED' }
                ]
            };
        }
    },

    getWithdrawals: async () => {
        try {
            return await request('/affiliate/withdrawals', {
                headers: getAuthHeaders(),
            });
        } catch (err) {
            return {
                status: 'success',
                data: [
                    { id: 'WTH-9021', created_at: '2026-09-05T10:12:00Z', asset: 'USDT', network: 'TRC20', amount: 350.00, wallet_address: 'TLA17mR8x9KpQ9VwNzL4mK7pE2Q', status: 'APPROVED', tx_hash: '0x9482fba89410283c7491028aef3901bca917283401283' },
                    { id: 'WTH-8842', created_at: '2026-08-28T16:40:00Z', asset: 'USDC', network: 'SOLANA', amount: 360.00, wallet_address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU', status: 'APPROVED', tx_hash: '5UxK9g889218hjsd882nmasd0192hjs812nmasd' },
                    { id: 'WTH-9104', created_at: '2026-09-08T09:30:00Z', asset: 'USDT', network: 'BEP20', amount: 150.00, wallet_address: '0x32Be343B94f860124dC4fEe278FDCBD38C102D88', status: 'PENDING', tx_hash: null }
                ]
            };
        }
    },

    requestWithdrawal: async ({ amount, asset, network, wallet_address }) => {
        try {
            return await request('/affiliate/withdraw', {
                method: 'POST',
                headers: getAuthHeaders(),
                body: JSON.stringify({ amount, asset, network, wallet_address }),
            });
        } catch (err) {
            // Simulated response on mock fallback
            return {
                success: true,
                message: `Withdrawal request for ${amount} ${asset} (${network}) submitted successfully and is pending review.`,
                data: {
                    id: 'WTH-' + Math.floor(1000 + Math.random() * 9000),
                    created_at: new Date().toISOString(),
                    asset,
                    network,
                    amount: Number(amount),
                    wallet_address,
                    status: 'PENDING',
                    tx_hash: null
                }
            };
        }
    }
};

export const notificationsApi = {
    getNotifications: ({ page = 1, limit = 20, category = null, readStatus = null } = {}) => {
        const params = new URLSearchParams();
        if (page) params.set('page', String(page));
        if (limit) params.set('limit', String(limit));
        if (category && category !== 'all') params.set('category', category);
        if (readStatus && readStatus !== 'all') params.set('read_status', readStatus);
        const qs = params.toString();
        return request(`/notifications${qs ? `?${qs}` : ''}`, {
            headers: getAuthHeaders(),
        });
    },

    getUnreadCount: () =>
        request('/notifications/unread-count', {
            headers: getAuthHeaders(),
        }),

    getWebsiteUpdates: ({ page = 1, limit = 20 } = {}) => {
        const params = new URLSearchParams();
        if (page) params.set('page', String(page));
        if (limit) params.set('limit', String(limit));
        params.set('category', 'website_updates');
        return request(`/notifications?${params.toString()}`, {
            headers: getAuthHeaders(),
        });
    },

    markAsRead: (id) => request(`/notifications/${id}/read`, { method: 'POST', body: JSON.stringify({}) }),
    markAllAsRead: () => request('/notifications/read-all', { method: 'POST', body: JSON.stringify({}) }),
};

// ─── Telegram Signal API ─────────────────────────────────────────────────────

export const telegramSignalApi = {
    /** GET /telegram/signals/config — Public, no auth required */
    getConfig: () =>
        request('/telegram/signals/config'),

    /** GET /telegram/signals/status — Requires JWT */
    getStatus: () =>
        request('/telegram/signals/status', {
            headers: getAuthHeaders(),
        }),

    /** POST /telegram/signals/toggle — Requires JWT */
    toggle: ({ symbol, strategy_id, is_active }) =>
        request('/telegram/signals/toggle', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ symbol, strategy_id, is_active }),
        }),

    /** POST /telegram/signals/connect-token — Requires JWT */
    connectToken: ({ symbol, strategy_id }) =>
        request('/telegram/signals/connect-token', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ symbol, strategy_id }),
        }),

    /** POST /telegram/signals/manual-verify — Requires JWT */
    manualVerify: ({ otp_code, chat_id, telegram_username }) =>
        request('/telegram/signals/manual-verify', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ otp_code, chat_id, telegram_username }),
        }),

    /** POST /telegram/signals/disconnect — Requires JWT */
    disconnect: () =>
        request('/telegram/signals/disconnect', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({}),
        }),
};

