/**
 * HTTP client for the Recorded Classes API.
 *
 * It is separate from `request()` in lib/apiClient because that helper treats every 403
 * as an expired session and logs the user out. Here a 403 is a normal answer
 * ("not enrolled", "access expired"), and errors carry `error_code`, `details` and
 * per-field messages which the screens need.
 */
import { BASE_URL, getActiveRefreshPromise, tryRefreshToken } from '@/lib/apiClient';
import { clearAuthSession } from '@/lib/authSession';
import { tr } from '@/lib/i18n';

export class RecordedClassError extends Error {
    constructor(message, { status = 0, code = '', fieldErrors = {}, problems = [] } = {}) {
        super(message);
        this.name = 'RecordedClassError';
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors;
        this.problems = problems;
    }
}

function getToken() {
    if (typeof window === 'undefined') return '';
    const token = localStorage.getItem('access_token');
    return token && token !== 'undefined' && token !== 'null' ? token : '';
}

/** True when API calls can be made as a signed-in user. */
export function hasSession() {
    return Boolean(getToken());
}

/**
 * Send the visitor to login and bring them back to `target` (a path), or to this exact URL (query included).
 * Also used directly as a click handler, so anything but a string is ignored.
 */
export function goToLogin(target) {
    if (typeof window === 'undefined') return;
    const { pathname, search } = window.location;
    const returnTo = typeof target === 'string' && target.startsWith('/') ? target : `${pathname}${search}`;
    // A stale auth cookie would make the proxy bounce /login straight back here.
    clearAuthSession();
    window.location.assign(`/login?redirect=${encodeURIComponent(returnTo)}`);
}

/**
 * After logging in to buy, land on the same class (or lesson) inside the dashboard,
 * keeping any language prefix. Any other page comes back to itself.
 * `?buy=1` asks that page to open the purchase popup again (see useBuyIntent).
 */
export const BUY_INTENT_PARAM = 'buy';

export function getDashboardReturnPath() {
    if (typeof window === 'undefined') return '';
    const { pathname, search } = window.location;
    const dashboardPath = pathname
        .replace(/\/education\/courses\/([^/]+)\/lessons\/([^/]+)\/?$/, '/recorded-classes/$1/learn/$2')
        .replace(/\/education\/courses\/([^/]+)\/?$/, '/recorded-classes/$1');
    const params = new URLSearchParams(dashboardPath === pathname ? search : '');
    params.set(BUY_INTENT_PARAM, '1');
    return `${dashboardPath}?${params.toString()}`;
}

function cleanMessage(message) {
    return String(message || '').replace(/^Value error,\s*/i, '');
}

/** Map both error formats (business rule and FastAPI validation) to one error class. */
export function toRecordedClassError(status, body) {
    const detail = body?.detail;

    if (Array.isArray(detail)) {
        const fieldErrors = {};
        detail.forEach(({ loc = [], msg }) => {
            const field = loc.filter((part, index) => !(index === 0 && ['body', 'query', 'path'].includes(part))).join('.');
            if (field && !fieldErrors[field]) fieldErrors[field] = cleanMessage(msg);
        });
        return new RecordedClassError(
            cleanMessage(detail[0]?.msg) || tr('recordedClasses.errors.checkForm', 'Please check the highlighted fields.'),
            { status, code: 'FIELD_ERRORS', fieldErrors }
        );
    }

    const source = detail && typeof detail === 'object' ? detail : body || {};
    const message = source.message
        || (typeof detail === 'string' ? detail : '')
        || tr('recordedClasses.errors.generic', 'Something went wrong. Please try again.');

    return new RecordedClassError(message, {
        status,
        code: source.error_code || '',
        problems: Array.isArray(source.details?.problems) ? source.details.problems : [],
    });
}

const inFlightGets = new Map();

async function send(path, options, isRetry = false) {
    const { method = 'GET', body, auth = 'required', keepalive = false, loginOn401 = true } = options;

    const activeRefresh = getActiveRefreshPromise();
    // Only await when needed: a keepalive call must start before the page is gone.
    if (activeRefresh) await activeRefresh;

    const token = auth === 'none' || options.asGuest ? '' : getToken();
    let response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            keepalive,
            headers: {
                accept: 'application/json',
                'ngrok-skip-browser-warning': 'true',
                ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
        });
    } catch {
        throw new RecordedClassError(
            tr('recordedClasses.errors.network', 'Could not reach the server. Check your connection and try again.'),
            { code: 'NETWORK' }
        );
    }

    if (response.status === 401 && token && !isRetry) {
        const freshToken = await tryRefreshToken();
        if (freshToken) return send(path, options, true);
        // Public pages still work for a visitor whose session has expired.
        if (auth === 'optional') return send(path, { ...options, asGuest: true }, true);
    }

    const payload = await response.json().catch(() => null);

    if (!response.ok) {
        if (response.status === 401 && auth === 'required' && loginOn401 && !keepalive) goToLogin();
        throw toRecordedClassError(response.status, payload);
    }
    if (!payload || payload.success === false) throw toRecordedClassError(response.status, payload);

    return { data: payload.data ?? null, meta: payload.meta ?? null };
}

/**
 * @param {string} path Path after /api/v1
 * @param {{ method?: string, body?: object, auth?: 'none'|'optional'|'required', keepalive?: boolean, loginOn401?: boolean }} options
 * @returns {Promise<{ data: any, meta: { page: number, limit: number, total: number, pages: number } | null }>}
 */
export function rcRequest(path, options = {}) {
    if (options.method && options.method !== 'GET') return send(path, options);

    // Share identical concurrent GETs: every /play call counts as a view.
    const key = `${path}|${options.auth || 'required'}|${getToken()}`;
    if (!inFlightGets.has(key)) {
        inFlightGets.set(key, send(path, options).finally(() => inFlightGets.delete(key)));
    }
    return inFlightGets.get(key);
}

/** Build a query string, leaving out empty values. */
export function toQuery(params = {}) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
    });
    const text = query.toString();
    return text ? `?${text}` : '';
}
