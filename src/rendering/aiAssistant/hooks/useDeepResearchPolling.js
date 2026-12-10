'use client';

import { useEffect, useRef, useCallback } from 'react';
import {
    fetchDeepResearchJobStatus,
    subscribeDeepResearchJobStream,
    loadPendingDeepResearchJobs,
    savePendingDeepResearchJob,
    removePendingDeepResearchJob,
    clearPendingDeepResearchJobs,
} from '../services/deepResearchJobService';
import {
    buildCompletedAssistantMessagePatch,
    finalizeCompletedTurnSideEffects,
} from '../services/chatExecutionService';
import { extractChatId } from '@/context/toolState/aiAssistantStoreHelpers';
import { categorizeChatError } from '@/components/interactiveError';
import { appendSingleErrorMessage } from '../utils/chatErrorMessages';
import {
    DEFAULT_POLL_INTERVAL_MS,
    MAX_STREAM_FAILURES_BEFORE_POLLING,
    isTerminalCompleted,
    isTerminalFailed,
    snapshotMatchesJob,
    getBackoffDelay,
    getReconnectDelay,
    buildRunningJobPatch,
} from '../utils/deepResearchJobState';

const NOT_FOUND_MESSAGE = 'Progress for this research could not be recovered. The job may have expired or is no longer available.';
const SESSION_MESSAGE = 'Your session has expired. Please sign in again to see this research result.';

function isMessageMatch(msg, job) {
    if (!msg || msg.role !== 'assistant') return false;
    if (job.jobId && msg.job_id && String(msg.job_id) === String(job.jobId)) return true;
    if (job.assistantMsgId && msg.id && String(msg.id) === String(job.assistantMsgId)) return true;
    return false;
}

/**
 * Per-job Deep Research state machine.
 *
 * One live transport per job: the SSE stream_url is primary. When it ends or fails before a
 * terminal snapshot, the old reader is aborted, status_url is read once, and the stream is
 * reopened (or status polling takes over after repeated stream failures). Both GETs feed
 * the same snapshot reducer, and a terminal row never changes again.
 */
export function useDeepResearchPolling({
    userId,
    currentConversationIdRef,
    setCurrentConversationId,
    setChatMessages,
    fetchChatHistory,
    refreshCreditsFromServer,
    setHighlightPairSelector,
}) {
    const activeJobsRef = useRef(new Map());
    const appliedTerminalJobsRef = useRef(new Set());
    const isMountedRef = useRef(true);

    const getEntry = (jobId) => activeJobsRef.current.get(String(jobId));
    const isLive = (jobId) =>
        isMountedRef.current &&
        activeJobsRef.current.has(String(jobId)) &&
        !appliedTerminalJobsRef.current.has(String(jobId));

    /** Abort the current reader / request and clear the pending timer, keeping the entry. */
    const stopTransport = useCallback((entry) => {
        if (!entry) return;
        entry.generation += 1;
        if (entry.timerId) {
            clearTimeout(entry.timerId);
            entry.timerId = null;
        }
        if (entry.abortController) {
            try {
                entry.abortController.abort();
            } catch {
                /* ignore */
            }
            entry.abortController = null;
        }
    }, []);

    const stopJobSubscription = useCallback((jobId) => {
        const entry = getEntry(jobId);
        if (!entry) return;
        stopTransport(entry);
        activeJobsRef.current.delete(String(jobId));
    }, [stopTransport]);

    const abortAllPolling = useCallback((clearStorage = false) => {
        for (const jobId of Array.from(activeJobsRef.current.keys())) {
            stopJobSubscription(jobId);
        }
        if (clearStorage) clearPendingDeepResearchJobs();
    }, [stopJobSubscription]);

    const updateJobMessage = useCallback((job, updater) => {
        if (!isMountedRef.current) return;
        setChatMessages((prev) => {
            let changed = false;
            const next = prev.map((m) => {
                if (!isMessageMatch(m, job)) return m;
                // A terminal row stays terminal: never revert it with a late running snapshot
                if (m.researchActivity?.status === 'completed' || m.researchActivity?.status === 'failed') return m;
                changed = true;
                return updater(m);
            });
            return changed ? next : prev;
        });
    }, [setChatMessages]);

    const applyTerminalCompleted = useCallback((job, payload) => {
        const jobId = String(job.jobId);
        if (appliedTerminalJobsRef.current.has(jobId)) return;
        appliedTerminalJobsRef.current.add(jobId);

        stopJobSubscription(jobId);
        removePendingDeepResearchJob(job.userId || userId, jobId);

        const resultData = payload?.result || payload;
        const progress = payload?.progress ?? null;
        const thinkingText = typeof payload?.thinking_text === 'string' ? payload.thinking_text : undefined;
        const { resolvedQueryType, patch } = buildCompletedAssistantMessagePatch(
            resultData,
            {},
            {
                activeMode: job.chatMode,
                activeDrType: job.deepResearchEngine,
                activeThinkMode: job.activeThinkMode,
                hasAttachment: Boolean(job.hasAttachment),
            }
        );

        if (isMountedRef.current) {
            setChatMessages((prev) => prev.map((existing) => {
                if (!isMessageMatch(existing, job)) return existing;
                const prevActivity = existing.researchActivity || {};
                return {
                    ...existing,
                    ...patch,
                    partial_text: null,
                    job_id: jobId,
                    researchActivity: {
                        ...prevActivity,
                        jobId,
                        status: 'completed',
                        progress: progress || prevActivity.progress || null,
                        ...(thinkingText !== undefined ? { thinkingText } : {}),
                        error: null,
                    },
                };
            }));
        }

        const respConvId = resultData?.id || resultData?.response?.id || extractChatId(resultData);
        const viewingConvId = currentConversationIdRef?.current;
        const shouldUpdateConvId = Boolean(
            respConvId &&
            (
                (job.conversationId && String(viewingConvId) === String(job.conversationId)) ||
                (!job.conversationId && !viewingConvId)
            )
        );

        // Credits are reconciled exactly once here (result.available_credits / credits_used)
        finalizeCompletedTurnSideEffects(resultData, resolvedQueryType, {
            activeUid: job.userId || userId,
            currentConversationIdRef: shouldUpdateConvId ? currentConversationIdRef : null,
            setCurrentConversationId: shouldUpdateConvId ? setCurrentConversationId : null,
            fetchChatHistory,
            refreshCreditsFromServer,
            setHighlightPairSelector: shouldUpdateConvId ? setHighlightPairSelector : null,
        });
    }, [
        userId,
        stopJobSubscription,
        setChatMessages,
        currentConversationIdRef,
        setCurrentConversationId,
        fetchChatHistory,
        refreshCreditsFromServer,
        setHighlightPairSelector,
    ]);

    /**
     * Terminal failure: clear provisional text and replace the turn with ONE error card.
     * Credits are left unchanged (a failed job with zero credits_used never alters the balance).
     */
    const applyTerminalFailed = useCallback((job, { message, errorCode = null, statusCode = 0, keepPending = false } = {}) => {
        const jobId = String(job.jobId);
        if (appliedTerminalJobsRef.current.has(jobId)) return;
        appliedTerminalJobsRef.current.add(jobId);

        stopJobSubscription(jobId);
        if (!keepPending) removePendingDeepResearchJob(job.userId || userId, jobId);

        const text = message || 'Deep Research failed to complete. You can retry to start a new job.';
        const errorDetail = categorizeChatError({ message: text, error_code: errorCode }, statusCode);

        if (!isMountedRef.current) return;
        setChatMessages((prev) => {
            const row = prev.find((m) => isMessageMatch(m, job));
            if (!row) return prev;
            return appendSingleErrorMessage(prev, {
                id: `err_${jobId}`,
                role: 'error',
                isError: true,
                ...errorDetail,
                message: text,
                rawError: text,
                error_code: errorCode || errorDetail.error_code || null,
                job_id: jobId,
                user_prompt: job.userMsgText,
                retryPayload: job.retryPayload || null,
            }, row.id);
        });
    }, [userId, stopJobSubscription, setChatMessages]);

    const handleNotFound = useCallback((job) => {
        applyTerminalFailed(job, { message: NOT_FOUND_MESSAGE, errorCode: 'JOB_NOT_FOUND', statusCode: 404 });
        // The turn may already be saved: refresh history so a completed answer can be reopened
        const uid = job.userId || userId;
        if (job.conversationId && uid && fetchChatHistory) {
            fetchChatHistory(uid).catch(() => {});
        }
    }, [applyTerminalFailed, userId, fetchChatHistory]);

    const handleAuthFailure = useCallback((job, status) => {
        // The server job keeps running; keep its record so it can be recovered after sign-in
        applyTerminalFailed(job, { message: SESSION_MESSAGE, errorCode: 'SESSION_EXPIRED', statusCode: status || 401, keepPending: true });
        appliedTerminalJobsRef.current.delete(String(job.jobId));
        if (status === 401) abortAllPolling(true);
    }, [applyTerminalFailed, abortAllPolling]);

    /** Unified reducer for SSE `event: job` and status_url snapshots. Returns true when terminal. */
    const applyJobSnapshot = useCallback((job, snapshot) => {
        if (!snapshot || typeof snapshot !== 'object') return false;
        if (!snapshotMatchesJob(snapshot, job.jobId)) return false;
        if (appliedTerminalJobsRef.current.has(String(job.jobId))) return true;

        if (isTerminalCompleted(snapshot.status)) {
            applyTerminalCompleted(job, snapshot);
            return true;
        }
        if (isTerminalFailed(snapshot.status)) {
            const raw = snapshot.message || snapshot.error || snapshot.detail;
            applyTerminalFailed(job, {
                message: typeof raw === 'string' ? raw : 'Deep Research job failed.',
                errorCode: snapshot.error_code || null,
            });
            return true;
        }

        updateJobMessage(job, (existing) => buildRunningJobPatch(existing, snapshot, job.jobId));
        return false;
    }, [applyTerminalCompleted, applyTerminalFailed, updateJobMessage]);

    const markReconnecting = useCallback((job) => {
        updateJobMessage(job, (existing) => ({
            ...existing,
            researchActivity: { ...(existing.researchActivity || {}), jobId: String(job.jobId), status: 'reconnecting' },
        }));
    }, [updateJobMessage]);

    // Transport functions reference each other; route calls through refs to keep identities stable.
    const openStreamRef = useRef(null);
    const checkStatusRef = useRef(null);

    const schedule = useCallback((job, delayMs, fn) => {
        const entry = getEntry(job.jobId);
        if (!entry || !isLive(job.jobId)) return;
        if (entry.timerId) clearTimeout(entry.timerId);
        entry.timerId = setTimeout(() => {
            entry.timerId = null;
            if (isLive(job.jobId)) fn(job);
        }, Math.max(0, delayMs));
    }, []);

    /**
     * One status read. Terminal -> settle. Running -> reopen the stream, or keep polling once
     * streaming has failed repeatedly. Transient errors back off (honouring Retry-After).
     */
    const checkStatus = useCallback(async (job) => {
        const entry = getEntry(job.jobId);
        if (!entry || !isLive(job.jobId) || entry.statusInFlight) return;

        stopTransport(entry);
        const generation = entry.generation;
        const controller = new AbortController();
        entry.abortController = controller;
        entry.statusInFlight = true;

        try {
            const res = await fetchDeepResearchJobStatus(job.statusUrl, controller.signal);
            if (entry.generation !== generation || !isLive(job.jobId)) return;

            if (res.authFailed) return handleAuthFailure(job, res.status);
            if (res.notFound) return handleNotFound(job);

            entry.errorCount = 0;
            if (applyJobSnapshot(job, res.data || {})) return;

            const usePolling = !job.streamUrl || entry.streamFailures >= MAX_STREAM_FAILURES_BEFORE_POLLING;
            if (usePolling) {
                schedule(job, entry.retryAfterMs || DEFAULT_POLL_INTERVAL_MS, checkStatusRef.current);
            } else {
                schedule(job, getReconnectDelay(entry.streamFailures), openStreamRef.current);
            }
        } catch (err) {
            if (controller.signal.aborted || entry.generation !== generation || !isLive(job.jobId)) return;
            entry.errorCount += 1;
            markReconnecting(job);
            schedule(job, getBackoffDelay(entry.errorCount, err?.retryAfterMs), checkStatusRef.current);
        } finally {
            entry.statusInFlight = false;
        }
    }, [stopTransport, applyJobSnapshot, handleAuthFailure, handleNotFound, markReconnecting, schedule]);

    const openStream = useCallback(async (job) => {
        const jobId = String(job.jobId);
        const entry = getEntry(jobId);
        if (!entry || !isLive(jobId)) return;
        if (!job.streamUrl) return checkStatusRef.current(job);

        stopTransport(entry);
        const generation = entry.generation;
        const controller = new AbortController();
        entry.abortController = controller;
        let receivedSnapshot = false;

        try {
            const res = await subscribeDeepResearchJobStream(job.streamUrl, {
                signal: controller.signal,
                onActivity: () => {
                    if (entry.generation === generation) entry.lastActivityAt = Date.now();
                },
                onJobSnapshot: (snapshot) => {
                    // Ignore callbacks from a replaced or aborted connection
                    if (entry.generation !== generation || !isLive(jobId)) return;
                    receivedSnapshot = true;
                    entry.streamFailures = 0;
                    entry.errorCount = 0;
                    applyJobSnapshot(job, snapshot);
                },
            });

            if (entry.generation !== generation || !isLive(jobId)) return;
            if (res.authFailed) return handleAuthFailure(job, res.status);
            if (res.notFound) return handleNotFound(job);

            // EOF or `event: error` before a terminal snapshot: recover through the status endpoint
            if (!receivedSnapshot || res.interrupted) entry.streamFailures += 1;
            entry.abortController = null;
            checkStatusRef.current(job);
        } catch (err) {
            if (controller.signal.aborted || entry.generation !== generation || !isLive(jobId)) return;
            entry.streamFailures += 1;
            entry.retryAfterMs = err?.retryAfterMs || null;
            entry.abortController = null;
            markReconnecting(job);
            if (err?.status === 429 || err?.status === 503) {
                entry.errorCount += 1;
                schedule(job, getBackoffDelay(entry.errorCount, err?.retryAfterMs), checkStatusRef.current);
            } else {
                checkStatusRef.current(job);
            }
        }
    }, [stopTransport, applyJobSnapshot, handleAuthFailure, handleNotFound, markReconnecting, schedule]);

    openStreamRef.current = openStream;
    checkStatusRef.current = checkStatus;

    /**
     * Begin tracking a job. Fresh jobs open the stream immediately (it starts with the current
     * snapshot); resumed jobs read status first so an already-finished job settles at once.
     */
    const startDeepResearchJob = useCallback((job, { immediate = false, resume = false } = {}) => {
        if (!job?.jobId || !job?.statusUrl) return;
        const jobId = String(job.jobId);
        if (appliedTerminalJobsRef.current.has(jobId) || activeJobsRef.current.has(jobId)) return;

        const uid = job.userId || userId;
        const normalizedJob = { ...job, jobId, userId: uid };
        if (uid) {
            // Persist only what recovery needs: no tokens, no chart image bytes (storage quota)
            const { retryPayload, ...persistable } = normalizedJob;
            savePendingDeepResearchJob(uid, {
                ...persistable,
                retryPayload: retryPayload ? { ...retryPayload, activeAttachment: null } : null,
            });
        }

        activeJobsRef.current.set(jobId, {
            job: normalizedJob,
            generation: 0,
            timerId: null,
            abortController: null,
            statusInFlight: false,
            errorCount: 0,
            streamFailures: 0,
            retryAfterMs: job.retryAfterMs || null,
            lastActivityAt: Date.now(),
        });

        if (resume || immediate) {
            checkStatusRef.current(normalizedJob);
        } else {
            openStreamRef.current(normalizedJob);
        }
    }, [userId]);

    const toggleResearchActivityExpanded = useCallback((jobId, assistantMsgId, nextExpanded) => {
        setChatMessages((prev) => prev.map((m) => (
            isMessageMatch(m, { jobId, assistantMsgId })
                ? { ...m, researchActivity: { ...(m.researchActivity || {}), userExpandedChoice: Boolean(nextExpanded) } }
                : m
        )));
    }, [setChatMessages]);

    const hideResearchActivity = useCallback((jobId, assistantMsgId) => {
        setChatMessages((prev) => prev.map((m) => (
            isMessageMatch(m, { jobId, assistantMsgId })
                ? { ...m, researchActivity: { ...(m.researchActivity || {}), hidden: true } }
                : m
        )));
    }, [setChatMessages]);

    // Resume pending jobs from user-scoped sessionStorage after a reload in the same tab
    useEffect(() => {
        if (!userId) return;
        const persisted = loadPendingDeepResearchJobs(userId);
        if (persisted.length === 0) return;

        setChatMessages((prev) => {
            const additions = [];
            for (const job of persisted) {
                if (appliedTerminalJobsRef.current.has(String(job.jobId))) continue;
                const viewingConvId = currentConversationIdRef?.current;
                const belongsToView =
                    (!viewingConvId && !job.conversationId) ||
                    (viewingConvId && job.conversationId && String(viewingConvId) === String(job.conversationId));
                if (!belongsToView || prev.some((m) => isMessageMatch(m, job))) continue;

                if (job.userMsgText && !prev.some((m) => m.id === job.userMsgId)) {
                    additions.push({
                        id: job.userMsgId || `msg_restored_${job.jobId}`,
                        role: 'user',
                        content: job.userMsgText,
                        pair: job.pair || 'ALL',
                        timeframe: job.timeframe || null,
                        tags: ['Deep Analysis'],
                        status: 'delivered',
                        time: job.createdAt || new Date().toISOString(),
                    });
                }

                additions.push({
                    id: job.assistantMsgId || `asst_restored_${job.jobId}`,
                    role: 'assistant',
                    content: '',
                    partial_text: null,
                    isStreaming: true,
                    chat_mode: job.chatMode,
                    pair: job.pair || 'ALL',
                    timeframe: job.timeframe || null,
                    job_id: String(job.jobId),
                    status_url: job.statusUrl,
                    stream_url: job.streamUrl || null,
                    user_prompt: job.userMsgText,
                    time: job.createdAt || new Date().toISOString(),
                    researchActivity: {
                        jobId: String(job.jobId),
                        status: 'running',
                        progress: null,
                        hidden: false,
                        userExpandedChoice: null,
                        error: null,
                        retryPayload: job.retryPayload || null,
                    },
                });
            }
            return additions.length > 0 ? [...prev, ...additions] : prev;
        });

        for (const job of persisted) {
            if (!appliedTerminalJobsRef.current.has(String(job.jobId))) {
                startDeepResearchJob(job, { resume: true });
            }
        }
    }, [userId, currentConversationIdRef, setChatMessages, startDeepResearchJob]);

    // Detach readers and timers on unmount or logout; the server job keeps running
    useEffect(() => {
        isMountedRef.current = true;
        const handleLogout = () => abortAllPolling(true);

        if (typeof window !== 'undefined') {
            window.addEventListener('auth:logout', handleLogout);
            window.addEventListener('auth:unauthorized', handleLogout);
        }

        return () => {
            isMountedRef.current = false;
            if (typeof window !== 'undefined') {
                window.removeEventListener('auth:logout', handleLogout);
                window.removeEventListener('auth:unauthorized', handleLogout);
            }
            abortAllPolling(false);
        };
    }, [abortAllPolling]);

    return {
        startDeepResearchJob,
        toggleResearchActivityExpanded,
        hideResearchActivity,
    };
}
