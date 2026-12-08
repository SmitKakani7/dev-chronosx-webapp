import { BASE_URL, getAuthHeaders, tryRefreshToken, clearAuthAndRedirect } from '@/lib/apiClient';
import { notifyCreditsUpdated, openCreditsModal } from '@/lib/credits';

const REQUEST_TIMEOUT_MS = 120000;
const STORAGE_KEY_PREFIX = 'chronosx_dr_jobs_';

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
            const jobId = data?.job_id || data?.jobId || data?.id;
            const statusUrl = data?.status_url || data?.statusUrl || (jobId ? `/api/v1/chat/jobs/${jobId}` : '');
            const streamUrl = data?.stream_url || data?.streamUrl || null;
            if (!jobId) {
                const err = new Error('Background job accepted without a job ID.');
                err.status = 500;
                throw err;
            }
            return { statusCode: 202, data, jobId: String(jobId), statusUrl, streamUrl };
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
 * Poll a Deep Research job status endpoint once with auth refresh on 401 and 404 detection.
 *
 * @param {string} statusUrl
 * @param {AbortSignal|null} externalSignal
 * @returns {Promise<{ ok: boolean, notFound?: boolean, authFailed?: boolean, data?: Object }>}
 */
export async function fetchDeepResearchJobStatus(statusUrl, externalSignal = null) {
    const resolvedUrl = resolveJobStatusUrl(statusUrl);
    if (!resolvedUrl) {
        return { ok: false, notFound: true };
    }

    const headers = {
        accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...getAuthHeaders(),
    };

    const { signal, cleanup } = buildCombinedSignal(externalSignal);

    try {
        let res = await fetch(resolvedUrl, {
            method: 'GET',
            headers,
            signal,
        });

        if (res.status === 401) {
            const freshToken = await tryRefreshToken();
            if (freshToken) {
                headers.Authorization = `Bearer ${freshToken}`;
                res = await fetch(resolvedUrl, {
                    method: 'GET',
                    headers,
                    signal,
                });
            } else {
                clearAuthAndRedirect();
                return { ok: false, authFailed: true };
            }
        }

        if (res.status === 404) {
            return { ok: false, notFound: true };
        }

        if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            const err = new Error(extractErrorMessage(errData, `Status poll failed (${res.status})`));
            err.status = res.status;
            err.data = errData;
            throw err;
        }

        const data = await res.json();
        return { ok: true, data };
    } finally {
        cleanup();
    }
}

/**
 * Subscribe to a Deep Research job SSE stream (GET stream_url with Accept: text/event-stream).
 * Ignores comment keepalives, parses `event: job` snapshots, and imposes no fixed 120s deadline.
 *
 * @param {string} streamUrl
 * @param {Object} options
 * @param {Function} options.onJobSnapshot - (snapshotObj) => void
 * @param {AbortSignal|null} options.signal
 * @returns {Promise<{ ok: boolean, notFound?: boolean, authFailed?: boolean, ended?: boolean }>}
 */
export async function subscribeDeepResearchJobStream(streamUrl, { onJobSnapshot, signal = null } = {}) {
    const resolvedUrl = resolveJobStatusUrl(streamUrl);
    if (!resolvedUrl) {
        return { ok: false, notFound: true };
    }

    const headers = {
        accept: 'text/event-stream',
        'ngrok-skip-browser-warning': 'true',
        ...getAuthHeaders(),
    };

    let res = await fetch(resolvedUrl, {
        method: 'GET',
        headers,
        signal,
    });

    if (res.status === 401) {
        const freshToken = await tryRefreshToken();
        if (freshToken) {
            headers.Authorization = `Bearer ${freshToken}`;
            res = await fetch(resolvedUrl, {
                method: 'GET',
                headers,
                signal,
            });
        } else {
            clearAuthAndRedirect();
            return { ok: false, authFailed: true };
        }
    }

    if (res.status === 404) {
        return { ok: false, notFound: true };
    }

    if (!res.ok || !res.body) {
        const err = new Error(`Job stream connection failed (${res.status})`);
        err.status = res.status;
        throw err;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split(/\r?\n\r?\n/);
        buffer = blocks.pop() || '';

        for (const block of blocks) {
            const lines = block.split(/\r?\n/);
            let eventName = 'message';
            let dataStr = '';

            for (const line of lines) {
                if (!line || line.startsWith(':')) {
                    // Ignore SSE comment keepalives and empty lines
                    continue;
                }
                if (line.startsWith('event:')) {
                    eventName = line.slice(6).trim();
                } else if (line.startsWith('data:')) {
                    dataStr += (dataStr ? '\n' : '') + line.slice(5).trim();
                }
            }

            if (!dataStr) continue;

            let parsedData = null;
            try {
                parsedData = JSON.parse(dataStr);
            } catch {
                continue;
            }

            if (eventName === 'job' || (eventName === 'message' && parsedData && typeof parsedData === 'object' && ('status' in parsedData || 'progress' in parsedData || 'job_id' in parsedData))) {
                if (typeof onJobSnapshot === 'function') {
                    onJobSnapshot(parsedData);
                }
            }
        }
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
        const raw = window.sessionStorage.getItem(key);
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
            window.sessionStorage.removeItem(key);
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
            if (key) window.sessionStorage.removeItem(key);
            return;
        }
        const keysToRemove = [];
        for (let i = 0; i < window.sessionStorage.length; i += 1) {
            const k = window.sessionStorage.key(i);
            if (k && k.startsWith(STORAGE_KEY_PREFIX)) {
                keysToRemove.push(k);
            }
        }
        keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
    } catch {
        /* ignore */
    }
}

