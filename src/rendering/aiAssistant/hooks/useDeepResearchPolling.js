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

const NORMAL_POLL_INTERVAL_MS = 3000;
const BACKOFF_SCHEDULE_MS = [3000, 6000, 12000, 24000, 30000];

const TERMINAL_COMPLETED = new Set(['completed', 'complete', 'done', 'succeeded', 'success']);
const TERMINAL_FAILED = new Set(['failed', 'error', 'cancelled', 'canceled', 'expired']);

function isMessageMatch(msg, job) {
    if (!msg || msg.role !== 'assistant') return false;
    if (job.jobId && msg.job_id && String(msg.job_id) === String(job.jobId)) return true;
    if (job.assistantMsgId && msg.id && String(msg.id) === String(job.assistantMsgId)) return true;
    return false;
}

/**
 * Per-job Deep Research state machine: subscribes to SSE stream_url when available,
 * falls back to status_url polling with backoff, persists pending jobs in sessionStorage,
 * and cleans up on unmount or logout.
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

    const stopJobSubscription = useCallback((jobId) => {
        const entry = activeJobsRef.current.get(String(jobId));
        if (!entry) return;
        if (entry.timerId) {
            clearTimeout(entry.timerId);
            entry.timerId = null;
        }
        if (entry.abortController) {
            try {
                entry.abortController.abort();
            } catch {}
            entry.abortController = null;
        }
        activeJobsRef.current.delete(String(jobId));
    }, []);

    const abortAllPolling = useCallback((clearStorage = false) => {
        for (const jobId of Array.from(activeJobsRef.current.keys())) {
            stopJobSubscription(jobId);
        }
        if (clearStorage) {
            clearPendingDeepResearchJobs();
        }
    }, [stopJobSubscription]);

    const updateJobMessage = useCallback((job, updater) => {
        if (!isMountedRef.current) return;
        setChatMessages((prev) => {
            let changed = false;
            const next = prev.map((m) => {
                if (!isMessageMatch(m, job)) return m;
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
        const progress = payload?.progress ?? payload?.result?.progress ?? null;
        const { resolvedQueryType, patch } = buildCompletedAssistantMessagePatch(
            resultData,
            {},
            {
                activeMode: job.chatMode,
                activeDrType: job.deepResearchEngine,
                activeThinkMode: job.activeThinkMode,
            }
        );

        updateJobMessage(job, (existing) => {
            const prevActivity = existing.researchActivity || {};
            const finalProgress = progress || prevActivity.progress || null;
            return {
                ...existing,
                ...patch,
                partial_text: null,
                job_id: jobId,
                researchActivity: {
                    ...prevActivity,
                    jobId,
                    status: 'completed',
                    progress: finalProgress,
                    error: null,
                },
            };
        });

        const respConvId = resultData?.id || resultData?.response?.id || extractChatId(resultData);
        const viewingConvId = currentConversationIdRef?.current;
        const shouldUpdateConvId = Boolean(
            respConvId &&
            (
                (job.conversationId && String(viewingConvId) === String(job.conversationId)) ||
                (!job.conversationId && !viewingConvId)
            )
        );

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
        updateJobMessage,
        currentConversationIdRef,
        setCurrentConversationId,
        fetchChatHistory,
        refreshCreditsFromServer,
        setHighlightPairSelector,
    ]);

    const applyTerminalFailed = useCallback((job, errorMessage, progress = null, isNotFound = false) => {
        const jobId = String(job.jobId);
        if (appliedTerminalJobsRef.current.has(jobId)) return;
        appliedTerminalJobsRef.current.add(jobId);

        stopJobSubscription(jobId);
        removePendingDeepResearchJob(job.userId || userId, jobId);

        const messageText = errorMessage || (isNotFound
            ? 'This research job is no longer available.'
            : 'Deep Research failed to complete. You can retry to start a new job.');

        updateJobMessage(job, (existing) => {
            const prevActivity = existing.researchActivity || {};
            return {
                ...existing,
                isStreaming: false,
                isThinking: false,
                streamingStage: null,
                job_id: jobId,
                researchActivity: {
                    ...prevActivity,
                    jobId,
                    status: 'failed',
                    progress: progress || prevActivity.progress || null,
                    error: messageText,
                    isNotFound,
                    retryPayload: job.retryPayload || existing.researchActivity?.retryPayload || null,
                },
            };
        });
    }, [userId, stopJobSubscription, updateJobMessage]);

    /**
     * Unified job-state reducer used by both SSE `event: job` and `status_url` polling.
     * Returns true if the snapshot was terminal.
     */
    const applyJobSnapshot = useCallback((job, snapshot) => {
        if (!snapshot || typeof snapshot !== 'object') return false;
        const data = snapshot;
        const rawStatus = String(data.status || 'running').toLowerCase();
        const progress = data.progress ?? null;
        const partialText = typeof data.partial_text === 'string' ? data.partial_text : undefined;

        if (TERMINAL_COMPLETED.has(rawStatus)) {
            applyTerminalCompleted(job, data);
            return true;
        }

        if (TERMINAL_FAILED.has(rawStatus)) {
            const errMsg = data.error || data.message || data.detail || 'Deep Research job failed.';
            applyTerminalFailed(job, typeof errMsg === 'string' ? errMsg : 'Deep Research job failed.', progress, false);
            return true;
        }

        updateJobMessage(job, (existing) => ({
            ...existing,
            isStreaming: true,
            job_id: String(job.jobId),
            ...(partialText !== undefined ? { partial_text: partialText } : {}),
            researchActivity: {
                ...(existing.researchActivity || {}),
                jobId: String(job.jobId),
                status: 'running',
                progress: progress !== null ? progress : (existing.researchActivity?.progress ?? null),
                error: null,
            },
        }));

        return false;
    }, [applyTerminalCompleted, applyTerminalFailed, updateJobMessage]);

    const scheduleNextPoll = useCallback((job, delayMs) => {
        if (!isMountedRef.current) return;
        const entry = activeJobsRef.current.get(String(job.jobId));
        if (!entry) return;

        entry.timerId = setTimeout(async () => {
            if (!isMountedRef.current || !activeJobsRef.current.has(String(job.jobId))) return;

            const controller = new AbortController();
            entry.abortController = controller;

            try {
                const res = await fetchDeepResearchJobStatus(job.statusUrl, controller.signal);

                if (!isMountedRef.current || !activeJobsRef.current.has(String(job.jobId))) return;

                if (res.authFailed) {
                    abortAllPolling(true);
                    return;
                }

                if (res.notFound) {
                    applyTerminalFailed(job, 'This research job is no longer available.', null, true);
                    return;
                }

                entry.errorCount = 0;
                const isTerminal = applyJobSnapshot(job, res.data || {});
                if (!isTerminal) {
                    scheduleNextPoll(job, NORMAL_POLL_INTERVAL_MS);
                }
            } catch {
                if (controller.signal.aborted || !isMountedRef.current) return;
                if (!activeJobsRef.current.has(String(job.jobId))) return;

                const idx = Math.min(entry.errorCount, BACKOFF_SCHEDULE_MS.length - 1);
                const nextDelay = BACKOFF_SCHEDULE_MS[idx];
                entry.errorCount += 1;

                updateJobMessage(job, (existing) => ({
                    ...existing,
                    researchActivity: {
                        ...(existing.researchActivity || {}),
                        jobId: String(job.jobId),
                        status: 'reconnecting',
                    },
                }));

                scheduleNextPoll(job, nextDelay);
            }
        }, delayMs);
    }, [abortAllPolling, applyJobSnapshot, applyTerminalFailed, updateJobMessage]);

    const startStreamWithPollingFallback = useCallback(async (job) => {
        const jobId = String(job.jobId);
        const entry = activeJobsRef.current.get(jobId);
        if (!entry || !isMountedRef.current) return;

        if (!job.streamUrl) {
            scheduleNextPoll(job, entry.immediate ? 0 : NORMAL_POLL_INTERVAL_MS);
            return;
        }

        const controller = new AbortController();
        entry.abortController = controller;
        let sawTerminal = false;

        try {
            const res = await subscribeDeepResearchJobStream(job.streamUrl, {
                signal: controller.signal,
                onJobSnapshot: (snapshot) => {
                    if (!isMountedRef.current || !activeJobsRef.current.has(jobId)) return;
                    entry.errorCount = 0;
                    if (applyJobSnapshot(job, snapshot)) {
                        sawTerminal = true;
                    }
                },
            });

            if (controller.signal.aborted || !isMountedRef.current) return;

            if (res.authFailed) {
                abortAllPolling(true);
                return;
            }
            if (res.notFound) {
                applyTerminalFailed(job, 'This research job is no longer available.', null, true);
                return;
            }
            if (!sawTerminal && !appliedTerminalJobsRef.current.has(jobId) && activeJobsRef.current.has(jobId)) {
                // Stream ended before a terminal snapshot -> fall back to status_url polling
                scheduleNextPoll(job, 0);
            }
        } catch {
            if (controller.signal.aborted || !isMountedRef.current) return;
            if (!sawTerminal && !appliedTerminalJobsRef.current.has(jobId) && activeJobsRef.current.has(jobId)) {
                // Stream failed -> fall back to status_url polling with reconnecting state
                updateJobMessage(job, (existing) => ({
                    ...existing,
                    researchActivity: {
                        ...(existing.researchActivity || {}),
                        jobId,
                        status: 'reconnecting',
                    },
                }));
                scheduleNextPoll(job, NORMAL_POLL_INTERVAL_MS);
            }
        }
    }, [abortAllPolling, applyJobSnapshot, applyTerminalFailed, scheduleNextPoll, updateJobMessage]);

    const startDeepResearchJob = useCallback((job, { immediate = false } = {}) => {
        if (!job?.jobId || !job?.statusUrl) return;
        const jobId = String(job.jobId);
        if (appliedTerminalJobsRef.current.has(jobId)) return;
        if (activeJobsRef.current.has(jobId)) return;

        const uid = job.userId || userId;
        const normalizedJob = { ...job, jobId, userId: uid };
        if (uid) {
            savePendingDeepResearchJob(uid, normalizedJob);
        }

        activeJobsRef.current.set(jobId, {
            job: normalizedJob,
            timerId: null,
            abortController: null,
            errorCount: 0,
            immediate,
        });

        startStreamWithPollingFallback(normalizedJob);
    }, [userId, startStreamWithPollingFallback]);

    const toggleResearchActivityExpanded = useCallback((jobId, assistantMsgId, nextExpanded) => {
        setChatMessages((prev) =>
            prev.map((m) => {
                if (!isMessageMatch(m, { jobId, assistantMsgId })) return m;
                return {
                    ...m,
                    researchActivity: {
                        ...(m.researchActivity || {}),
                        userExpandedChoice: Boolean(nextExpanded),
                    },
                };
            })
        );
    }, [setChatMessages]);

    const hideResearchActivity = useCallback((jobId, assistantMsgId) => {
        setChatMessages((prev) =>
            prev.map((m) => {
                if (!isMessageMatch(m, { jobId, assistantMsgId })) return m;
                return {
                    ...m,
                    researchActivity: {
                        ...(m.researchActivity || {}),
                        hidden: true,
                    },
                };
            })
        );
    }, [setChatMessages]);

    // Resume pending jobs from user-scoped sessionStorage after refresh in the same tab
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
                if (!belongsToView) continue;

                const alreadyHasMsg = prev.some((m) => isMessageMatch(m, job));
                if (alreadyHasMsg) continue;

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
                startDeepResearchJob(job, { immediate: true });
            }
        }
    }, [userId, currentConversationIdRef, setChatMessages, startDeepResearchJob]);

    // Abort outstanding GETs on unmount or logout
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
