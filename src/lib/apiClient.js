import { extractAvailableCredits, notifyCreditsUpdated, openCreditsModal } from '@/lib/credits';
import { clearAuthSession } from '@/lib/authSession';

export const BASE_URL = `${(process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '')}/api/v1`;

// Prevent multiple simultaneous refresh calls
let refreshPromise = null;

/** Clear stored auth session and notify listeners of an unauthorized state. */
export function clearAuthAndRedirect() {
    if (typeof window === 'undefined') return;
    clearAuthSession();
    window.dispatchEvent(new CustomEvent('auth:unauthorized'));
}

/** Refresh the access token using the stored refresh token, deduplicating concurrent calls. */
export async function tryRefreshToken() {
    const refreshToken = typeof window !== 'undefined'
        ? localStorage.getItem('refresh_token')
        : null;

    if (!refreshToken) return null;

    if (!refreshPromise) {
        refreshPromise = fetch(`${BASE_URL}/auth/refresh-token`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                accept: 'application/json',
                'ngrok-skip-browser-warning': 'true',
            },
            body: JSON.stringify({ refresh_token: refreshToken }),
        })
            .then(async (res) => {
                if (!res.ok) return null;
                const data = await res.json().catch(() => null);
                const newToken = data?.data?.access_token || data?.access_token;
                const newRefresh = data?.data?.refresh_token || data?.refresh_token;
                if (!newToken) return null;
                localStorage.setItem('access_token', newToken);
                if (newRefresh) localStorage.setItem('refresh_token', newRefresh);
                document.cookie = `auth_token=${newToken}; path=/; SameSite=Lax`;
                return newToken;
            })
            .catch(() => null)
            .finally(() => { refreshPromise = null; });
    }

    return refreshPromise;
}

/** Return the active token refresh promise if one is currently in flight. */
export function getActiveRefreshPromise() {
    return refreshPromise;
}

/** Build Authorization header from the access_token stored in localStorage. */
export function getAuthHeaders() {
    if (typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        if (token) {
            return { Authorization: `Bearer ${token}` };
        }
    }
    return {};
}

// In-flight deduplication cache for concurrent identical GET requests
const inFlightGetRequests = new Map();

/** Send an API request with token-refresh waiting and GET deduplication. */
export async function request(path, options = {}, _isRetry = false) {
    const isAuthEndpoint = path.startsWith('/auth/');
    const method = (options.method || 'GET').toUpperCase();

    if (refreshPromise && !isAuthEndpoint) {
        try {
            const freshToken = await refreshPromise;
            if (freshToken) {
                options = {
                    ...options,
                    headers: {
                        ...options.headers,
                        Authorization: `Bearer ${freshToken}`,
                    },
                };
            }
        } catch (_) {}
    }

    if (method === 'GET' && !_isRetry && !isAuthEndpoint) {
        const authHeader = options.headers?.Authorization || (typeof window !== 'undefined' ? (localStorage.getItem('access_token') || '') : '');
        const dedupKey = `GET:${path}:${authHeader}`;

        if (inFlightGetRequests.has(dedupKey)) {
            return inFlightGetRequests.get(dedupKey);
        }

        const promise = executeRequest(path, options, _isRetry)
            .finally(() => {
                inFlightGetRequests.delete(dedupKey);
            });

        inFlightGetRequests.set(dedupKey, promise);
        return promise;
    }

    return executeRequest(path, options, _isRetry);
}

async function executeRequest(path, options = {}, _isRetry = false) {
    const isAuthEndpoint = path.startsWith('/auth/');
    let { headers = {}, body, skipAuthRedirect = false, skipAuth = false, ...restOptions } = options;

    if (!skipAuth && !isAuthEndpoint && !headers.Authorization && typeof window !== 'undefined') {
        const token = localStorage.getItem('access_token');
        if (token) {
            headers = { ...headers, Authorization: `Bearer ${token}` };
        }
    }

    const hasAuthToken = Boolean(headers.Authorization);

    const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
    const defaultHeaders = {
        accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
    };
    const res = await fetch(`${BASE_URL}${path}`, {
        headers: defaultHeaders,
        body,
        ...restOptions,
    });

    if (res.status === 401 && !_isRetry && !isAuthEndpoint && !skipAuthRedirect && hasAuthToken) {
        const newToken = await tryRefreshToken();
        if (newToken) {
            const retryOptions = {
                ...options,
                headers: {
                    ...options.headers,
                    Authorization: `Bearer ${newToken}`,
                },
            };
            return executeRequest(path, retryOptions, true);
        }
        clearAuthAndRedirect();
        const err = new Error('Session expired. Please log in again.');
        err.status = 401;
        throw err;
    }

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        if ((res.status === 401 || res.status === 403) && !isAuthEndpoint && !skipAuthRedirect && hasAuthToken) {
            clearAuthAndRedirect();
            const err = new Error('Session expired. Please log in again.');
            err.status = 401;
            throw err;
        }
        let errorMessage = null;

        if (Array.isArray(data?.detail)) {
            errorMessage = data.detail
                .map((item) => item?.msg || item?.message || (typeof item === 'string' ? item : ''))
                .filter(Boolean)
                .join(', ');
        }

        if (!errorMessage && typeof data?.detail === 'string') {
            try {
                const jsonMatch = data.detail.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    const parsed = JSON.parse(jsonMatch[0]);
                    errorMessage = parsed?.msg || parsed?.detail || parsed?.message;
                }
            } catch (_) {}
            if (!errorMessage) {
                errorMessage = data.detail;
            }
        }

        if (!errorMessage) {
            errorMessage = data?.detail?.message || data?.message || (typeof data?.detail === 'string' ? data.detail : null) || data?.error || 'Something went wrong';
        }

        if (typeof errorMessage === 'string') {
            const lower = errorMessage.toLowerCase().trim();
            if (
                lower.includes('account is not active') ||
                lower.includes('account is inactive') ||
                lower === 'account not active' ||
                lower === 'account is not active.'
            ) {
                errorMessage = 'Account is not active. Please contact admin.';
            }
        }

        const isCreditError =
            res.status === 402 ||
            data?.detail?.error_code === 'INSUFFICIENT_CREDITS' ||
            data?.error_code === 'INSUFFICIENT_CREDITS' ||
            (typeof errorMessage === 'string' && (
                errorMessage.toLowerCase().includes('insufficient credits') ||
                errorMessage.toLowerCase().includes('out of credits') ||
                errorMessage.toLowerCase().includes('no credit')
            ));

        if (isCreditError) {
            notifyCreditsUpdated(0);
            setTimeout(() => openCreditsModal(), 500);
        }

        const err = new Error(errorMessage);
        err.detail = data?.detail;
        err.status = res.status;
        err.data = data;
        if (res.status === 503 || data?.status === 'maintenance' || data?.error === 'Service Temporarily Unavailable') {
            err.isMaintenance = true;
        }
        throw err;
    }

    const credits = extractAvailableCredits(data);
    if (credits !== null) notifyCreditsUpdated(credits);

    return data;
}

/**
 * Unwrap standard `{ status, success, data }` envelope when `success === true`,
 * returning `payload.data` if present or the payload itself.
 */
export function unwrapApiResponse(payload) {
    if (payload && typeof payload === 'object' && payload.success === true && 'data' in payload) {
        return payload.data;
    }
    if (payload && typeof payload === 'object' && 'data' in payload && !Array.isArray(payload)) {
        return payload.data;
    }
    return payload;
}
