import { getLegacyStorageKey, getStoredValue, removeStoredValue } from '@/lib/lunarWolfStorage';
import { BASE_URL, getAuthHeaders, tryRefreshToken, clearAuthAndRedirect } from '@/lib/apiClient';
import { notifyCreditsUpdated, openCreditsModal } from '@/lib/credits';
import { readSseResponse } from '../utils/sseParser';

const REQUEST_TIMEOUT_MS = 120000;
const STORAGE_KEY_PREFIX = 'lunarwolf_dr_jobs_';

/**
 * Resolve the backend API origin (without trailing /api/v1 or slash).
 * @returns {string}
 */
export function getBackendOrigin() {
    const raw = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
    if (raw) return raw;
    if (typeof window !== 'undefined' && window.location?.origin) {
        return window.location.origin;
    }
    return '';
}

/**
 * Resolve a relative or absolute job status URL against the backend API origin.
 * @param {string} statusUrl
 * @returns {string}
 */
export function resolveJobStatusUrl(statusUrl) {
    const raw = String(statusUrl || '').trim();
    if (!raw) return '';
    const origin = getBackendOrigin();
    if (/^https?:\/\//i.test(raw)) {
        return raw;
    }
    if (raw.startsWith('/')) {
        return origin ? `${origin}${raw}` : raw;
    }
    return origin ? `${origin}/${raw}` : `/${raw}`;
}

function buildCombinedSignal(externalSignal) {
    const timeoutController = new AbortController();
    const timeoutId = setTimeout(() => {
        timeoutController.abort(new Error('Request timed out after 120 seconds.'));
    }, REQUEST_TIMEOUT_MS);

    let signal = timeoutController.signal;
    if (externalSignal) {
        if (typeof AbortSignal.any === 'function') {
            signal = AbortSignal.any([externalSignal, timeoutController.signal]);
        } else {
            externalSignal.addEventListener('abort', () => timeoutController.abort(externalSignal.reason), { once: true });
        }
    }

    return {
        signal,
        timeoutController,
        cleanup: () => clearTimeout(timeoutId),
    };
}

function extractErrorMessage(errData, fallback) {
    if (typeof errData?.detail === 'string') return errData.detail;
    if (Array.isArray(errData?.detail)) {
        return errData.detail.map((d) => d.msg || d.message || String(d)).join(', ');
    }
    if (errData?.detail?.message) return errData.detail.message;
    if (errData?.message) return errData.message;
    if (errData?.error) return errData.error;
    return fallback;
}

/**
 * Submit a Deep Research turn to POST /api/v1/chat with background: true and stream: false.
 * Handles 202 Accepted (background job), 200 OK (regular/clarification response),
 * 401 (refresh once), 402 (credits), 422 (validation), 503 (unavailable), and timeout.
 *
 * @param {Object} payload
 * @param {AbortSignal|null} externalSignal
 * @returns {Promise<{ statusCode: number, data: Object, jobId?: string, statusUrl?: string }>}
 */
export async function submitDeepResearchJob(payload, externalSignal = null) {
    const headers = {
        'Content-Type': 'application/json',
        accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...getAuthHeaders(),
    };

    const { signal, timeoutController, cleanup } = buildCombinedSignal(externalSignal);

    try {
        let res = await fetch(`${BASE_URL}/chat`, {
            method: 'POST',
            headers,
            body: JSON.stringify(payload),
            signal,
        });

        if (res.status === 401) {
            const freshToken = await tryRefreshToken();
            if (freshToken) {
                headers.Authorization = `Bearer ${freshToken}`;
                res = await fetch(`${BASE_URL}/chat`, {
                    method: 'POST',
                    headers,
                    body: JSON.stringify(payload),
                    signal,
                });
            } else {
                clearAuthAndRedirect();
                const err = new Error('Session expired. Please log in again.');
                err.status = 401;
                throw err;
            }
        }

        if (res.status === 202) {
            const data = await res.json();
            const jobId = data?.job_id || data?.jobId;
            if (!jobId) {
                const err = new Error('Background job accepted without a job ID.');
                err.status = 500;
                throw err;
            }
            // Prefer URLs from the 202 body; Location / Retry-After headers may be hidden by CORS
            const defaults = buildDefaultJobUrls(jobId);
            const statusUrl = data?.status_url || data?.statusUrl || res.headers.get('Location') || defaults.statusUrl;
            const streamUrl = data?.stream_url || data?.streamUrl || defaults.streamUrl;
            const retryAfterMs = parseRetryAfterMs(res);
            return { statusCode: 202, data, jobId: String(jobId), statusUrl, streamUrl, retryAfterMs };
        }

        if (res.status === 200) {
            const data = await res.json();
            if (data?.status !== 'error' && data?.available_credits !== undefined && data?.available_credits !== null) {
                notifyCreditsUpdated(data.available_credits);
            }
            return { statusCode: 200, data };
        }

        const errData = await res.json().catch(() => ({}));

        if (res.status === 402 || errData?.detail?.error_code === 'INSUFFICIENT_CREDITS') {
            notifyCreditsUpdated(0);
            setTimeout(() => openCreditsModal(), 400);
        }

        const fallbackMsg = res.status === 503
            ? 'Background research is temporarily unavailable. Please try again.'
            : res.status === 422
                ? 'Invalid research request parameters.'
                : 'Failed to submit research request.';

        const err = new Error(extractErrorMessage(errData, fallbackMsg));
        err.status = res.status;
        err.data = errData;
        err.error_code = errData?.detail?.error_code || errData?.error_code;
        err.retryable = res.status === 503 || res.status >= 500;
        throw err;
    } catch (err) {
        if (timeoutController.signal.aborted && !externalSignal?.aborted) {
            const timeoutErr = new Error(
                'Submission could not be confirmed before the request timed out. Please check your history or try again.'
            );
            timeoutErr.status = 408;
            timeoutErr.isSubmissionTimeout = true;
            timeoutErr.retryable = false;
            throw timeoutErr;
        }
        throw err;
    } finally {
        cleanup();
    }
}

/**
 * Only attach the bearer token to URLs on the configured backend origin or the app's same-origin API proxy.
 * @param {string} url
 * @returns {boolean}
 */
export function isTrustedJobUrl(url) {
    if (!url) return false;
    try {
        const pageOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
        const target = new URL(url, pageOrigin);
        const allowed = new Set();
        const backendOrigin = getBackendOrigin();
        if (backendOrigin) allowed.add(new URL(backendOrigin, pageOrigin).origin);
        if (pageOrigin) allowed.add(pageOrigin);
        return allowed.has(target.origin);
    } catch {
        return false;
    }
}

/** Build the default job URLs when the 202 body omitted them. */
export function buildDefaultJobUrls(jobId) {
    const id = encodeURIComponent(String(jobId || ''));
    return {
        statusUrl: `/api/v1/deep-research/jobs/${id}`,
        streamUrl: `/api/v1/deep-research/jobs/${id}/stream`,
    };
}

function parseRetryAfterMs(res) {
    const raw = res?.headers?.get?.('Retry-After');
    if (!raw) return null;
    const secs = Number(raw);
    if (Number.isFinite(secs) && secs >= 0) return Math.min(secs * 1000, 60000);
    const dateMs = Date.parse(raw);
    if (Number.isFinite(dateMs)) return Math.max(0, Math.min(dateMs - Date.now(), 60000));
    return null;
}

/**
 * Authenticated GET for job URLs with one token refresh on 401/403.
 * Returns the final Response, or a marker object for auth failure / untrusted URL.
 */
async function authedJobGet(url, accept, signal) {
    const resolvedUrl = resolveJobStatusUrl(url);
    if (!resolvedUrl) return { notFound: true };
    if (!isTrustedJobUrl(resolvedUrl)) {
        const err = new Error('Refusing to send credentials to an untrusted job URL.');
        err.status = 0;
        err.untrusted = true;
        throw err;
    }

    const headers = {
        accept,
        'ngrok-skip-browser-warning': 'true',
        ...getAuthHeaders(),
    };
    const init = { method: 'GET', headers, signal, cache: 'no-store' };

    let res = await fetch(resolvedUrl, init);
    if (res.status === 401 || res.status === 403) {
        const freshToken = await tryRefreshToken();
        if (!freshToken) {
            if (res.status === 401) clearAuthAndRedirect();
            return { authFailed: true, status: res.status };
        }
        headers.Authorization = `Bearer ${freshToken}`;
        res = await fetch(resolvedUrl, init);
        if (res.status === 401 || res.status === 403) {
            return { authFailed: true, status: res.status };
        }
    }
    return { res };
}

function buildHttpError(res, errData, fallback) {
    const err = new Error(extractErrorMessage(errData, fallback));
    err.status = res.status;
    err.data = errData;
    err.retryAfterMs = parseRetryAfterMs(res);
    return err;
}

/**
 * Read the latest Deep Research job snapshot once (recovery, reload, or polling fallback).
 * A research failure arrives as HTTP 200 with status: "failed" in the body.
 *
 * @param {string} statusUrl
 * @param {AbortSignal|null} externalSignal
 * @returns {Promise<{ ok: boolean, notFound?: boolean, authFailed?: boolean, data?: Object }>}
 * @throws Error with `.status` and `.retryAfterMs` on 429 / 5xx / network failures
 */
export async function fetchDeepResearchJobStatus(statusUrl, externalSignal = null) {
    const { signal, cleanup } = buildCombinedSignal(externalSignal);
    try {
        const out = await authedJobGet(statusUrl, 'application/json', signal);
        if (out.notFound) return { ok: false, notFound: true };
        if (out.authFailed) return { ok: false, authFailed: true, status: out.status };

        const { res } = out;
        if (res.status === 404) return { ok: false, notFound: true };
        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw buildHttpError(res, errData, `Status check failed (${res.status})`);
        }
        const data = await res.json();
        return { ok: true, data };
    } finally {
        cleanup();
    }
}

/**
 * Subscribe to a Deep Research job SSE stream (GET stream_url, Accept: text/event-stream).
 * Every `event: job` carries a complete snapshot. No fixed request deadline is applied:
 * research jobs can run for minutes; liveness is tracked through onActivity (bytes + keepalives).
 *
 * Resolves with:
 *  - { ok: true, ended: true }               body ended (caller decides whether the job is terminal)
 *  - { ok: false, interrupted: true, ... }   server sent `event: error` (status lookup / transport problem)
 *  - { ok: false, notFound | authFailed }    terminal transport outcomes
 * Throws on network errors, non-2xx (with .retryAfterMs), or a non-SSE content type.
 *
 * @param {string} streamUrl
 * @param {Object} options
 * @param {(snapshot: Object) => void} options.onJobSnapshot
 * @param {() => void} [options.onActivity] - called for every received chunk or keepalive
 * @param {AbortSignal|null} [options.signal]
 */
export async function subscribeDeepResearchJobStream(streamUrl, { onJobSnapshot, onActivity, signal = null } = {}) {
    const out = await authedJobGet(streamUrl, 'text/event-stream', signal);
    if (out.notFound) return { ok: false, notFound: true };
    if (out.authFailed) return { ok: false, authFailed: true, status: out.status };

    const { res } = out;
    if (res.status === 404) return { ok: false, notFound: true };
    if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({}));
        throw buildHttpError(res, errData, `Job stream connection failed (${res.status})`);
    }

    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('text/event-stream')) {
        try {
            await res.body.cancel();
        } catch {
            /* ignore */
        }
        const err = new Error(`Unexpected job stream content type: ${contentType || 'none'}`);
        err.status = res.status;
        err.badContentType = true;
        throw err;
    }

    let interruption = null;
    const activity = () => {
        if (typeof onActivity === 'function') onActivity();
    };

    await readSseResponse(res, {
        onBytes: activity,
        onComment: activity,
        onEvent: ({ event, data }) => {
            if (interruption) return;
            let parsed = null;
            try {
                parsed = JSON.parse(data);
            } catch {
                return;
            }
            if (!parsed || typeof parsed !== 'object') return;

            if (event === 'error') {
                interruption = {
                    statusCode: parsed.status_code ?? null,
                    error: parsed.error || parsed.message || 'Job stream interrupted.',
                };
                return;
            }
            if (event === 'job' && typeof onJobSnapshot === 'function') {
                onJobSnapshot(parsed);
            }
        },
    });

    if (interruption) {
        return { ok: false, interrupted: true, ...interruption };
    }
    return { ok: true, ended: true };
}

function getStorageKey(userId) {
    const uid = String(userId || '').trim();
    return uid ? `${STORAGE_KEY_PREFIX}${uid}` : null;
}

/**
 * Load persisted pending Deep Research jobs for the given user from sessionStorage.
 * @param {string} userId
 * @returns {Array<Object>}
 */
export function loadPendingDeepResearchJobs(userId) {
    if (typeof window === 'undefined') return [];
    const key = getStorageKey(userId);
    if (!key) return [];
    try {
        const raw = getStoredValue(window.sessionStorage, key);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((j) => j && j.jobId && j.statusUrl) : [];
    } catch {
        return [];
    }
}

/**
 * Persist or update a pending Deep Research job record in user-scoped sessionStorage.
 * @param {string} userId
 * @param {Object} jobRecord
 */
export function savePendingDeepResearchJob(userId, jobRecord) {
    if (typeof window === 'undefined' || !jobRecord?.jobId) return;
    const key = getStorageKey(userId);
    if (!key) return;
    try {
        const existing = loadPendingDeepResearchJobs(userId);
        const filtered = existing.filter((j) => String(j.jobId) !== String(jobRecord.jobId));
        filtered.push(jobRecord);
        window.sessionStorage.setItem(key, JSON.stringify(filtered));
    } catch {
        /* ignore storage quota errors */
    }
}

/**
 * Remove a completed, failed, or unavailable Deep Research job from user-scoped sessionStorage.
 * @param {string} userId
 * @param {string} jobId
 */
export function removePendingDeepResearchJob(userId, jobId) {
    if (typeof window === 'undefined' || !jobId) return;
    const key = getStorageKey(userId);
    if (!key) return;
    try {
        const existing = loadPendingDeepResearchJobs(userId);
        const next = existing.filter((j) => String(j.jobId) !== String(jobId));
        if (next.length === 0) {
            removeStoredValue(window.sessionStorage, key);
        } else {
            window.sessionStorage.setItem(key, JSON.stringify(next));
        }
    } catch {
        /* ignore */
    }
}

/**
 * Clear all persisted Deep Research jobs for a user (or all users if userId omitted on logout).
 * @param {string|null} userId
 */
export function clearPendingDeepResearchJobs(userId = null) {
    if (typeof window === 'undefined') return;
    try {
        if (userId) {
            const key = getStorageKey(userId);
            if (key) removeStoredValue(window.sessionStorage, key);
            return;
        }
        const keysToRemove = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
            const k = window.sessionStorage.key(i);
            if (k && (k.startsWith(STORAGE_KEY_PREFIX) || k.startsWith(getLegacyStorageKey(STORAGE_KEY_PREFIX)))) {
                keysToRemove.push(k);
            }
        }
        keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
    } catch {
        /* ignore */
    }
}

