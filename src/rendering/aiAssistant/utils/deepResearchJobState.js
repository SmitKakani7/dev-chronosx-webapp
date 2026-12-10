/**
 * Pure helpers for the background Deep Research job state machine.
 * Shared by the SSE stream and status_url polling paths so both apply snapshots identically.
 */

export const DEFAULT_POLL_INTERVAL_MS = 3000;
export const MAX_STREAM_FAILURES_BEFORE_POLLING = 3;

const BACKOFF_SCHEDULE_MS = [3000, 6000, 12000, 24000, 30000];
const RECONNECT_SCHEDULE_MS = [1000, 2000, 4000, 8000];

const TERMINAL_COMPLETED = new Set(['completed', 'complete', 'done', 'succeeded', 'success']);
const TERMINAL_FAILED = new Set(['failed', 'error', 'cancelled', 'canceled', 'expired']);

export function isTerminalCompleted(status) {
    return TERMINAL_COMPLETED.has(String(status || '').toLowerCase());
}

export function isTerminalFailed(status) {
    return TERMINAL_FAILED.has(String(status || '').toLowerCase());
}

/** A snapshot without job_id is accepted; one naming a different job is ignored. */
export function snapshotMatchesJob(snapshot, jobId) {
    if (!snapshot || typeof snapshot !== 'object') return false;
    if (snapshot.job_id === undefined || snapshot.job_id === null || snapshot.job_id === '') return true;
    return String(snapshot.job_id) === String(jobId);
}

/** Backoff for transient failures (429 / 503 / network). A readable Retry-After wins. */
export function getBackoffDelay(errorCount, retryAfterMs = null) {
    if (typeof retryAfterMs === 'number' && Number.isFinite(retryAfterMs) && retryAfterMs >= 0) {
        return Math.max(retryAfterMs, 1000);
    }
    const idx = Math.min(Math.max(errorCount - 1, 0), BACKOFF_SCHEDULE_MS.length - 1);
    return BACKOFF_SCHEDULE_MS[idx];
}

/** Delay before reopening the stream after it ended or failed `failures` times in a row. */
export function getReconnectDelay(failures) {
    const idx = Math.min(Math.max(failures, 0), RECONNECT_SCHEDULE_MS.length - 1);
    return RECONNECT_SCHEDULE_MS[idx];
}

/**
 * Patch for a running snapshot. Every field is replaced, never appended:
 * - progress (stage, activity label, stats, sources, recent activity) replaces the previous snapshot
 * - partial_text is cumulative: replaces the answer preview when present
 * - thinking_text is cumulative: replaces the activity summary when present
 */
export function buildRunningJobPatch(existing, snapshot, jobId) {
    const prevActivity = existing?.researchActivity || {};
    const progress = snapshot?.progress ?? null;
    const partialText = typeof snapshot?.partial_text === 'string' ? snapshot.partial_text : undefined;
    const thinkingText = typeof snapshot?.thinking_text === 'string' ? snapshot.thinking_text : undefined;

    return {
        ...existing,
        isStreaming: true,
        job_id: String(jobId),
        ...(partialText !== undefined ? { partial_text: partialText } : {}),
        researchActivity: {
            ...prevActivity,
            jobId: String(jobId),
            status: 'running',
            progress: progress !== null ? progress : (prevActivity.progress ?? null),
            ...(thinkingText !== undefined ? { thinkingText } : {}),
            error: null,
        },
    };
}
