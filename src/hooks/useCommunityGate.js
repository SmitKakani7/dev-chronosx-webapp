'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import {
    fetchCommunitiesStatus,
    clearCommunityStatusCache,
    hasChannelAccess,
} from '@/services/communitiesService';

/**
 * Reusable gate hook that checks Telegram community membership status
 * before allowing a gated action to proceed.
 *
 * `requiredSlug` accepts a single slug (e.g. 'intelligence'), an array of slugs
 * (e.g. ['intelligence', 'ea_strategies']), or omitted (all backend channels).
 *
 * API call behavior (no polling loops):
 * 1. Calls `GET /api/v1/communities/status?refresh=false` ONCE when a gated action is triggered.
 * 2. Opens `CommunityJoinModal` if not yet joined (0 background calls while idle).
 * 3. Whenever the user leaves this tab/window and returns while the modal is open,
 *    triggers a SINGLE `GET /api/v1/communities/status?refresh=true`.
 */
export function useCommunityGate({ requiredSlug: defaultSlug, featureName: defaultFeatureName } = {}) {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [checkingAccess, setCheckingAccess] = useState(false);
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const [activeSlug, setActiveSlug] = useState(defaultSlug);
    const [activeFeatureName, setActiveFeatureName] = useState(defaultFeatureName);

    const pendingActionRef = useRef(null);
    const inFlightRef = useRef(false);
    const awaitingExternalReturnRef = useRef(false);
    const lastReturnCheckRef = useRef(0);
    const statusRef = useRef(null);
    const activeSlugRef = useRef(defaultSlug);
    const isMountedRef = useRef(true);

    useEffect(() => {
        isMountedRef.current = true;
        return () => {
            isMountedRef.current = false;
        };
    }, []);

    useEffect(() => {
        statusRef.current = status;
    }, [status]);

    useEffect(() => {
        activeSlugRef.current = activeSlug;
    }, [activeSlug]);

    const runPendingAction = useCallback(() => {
        const fn = pendingActionRef.current;
        pendingActionRef.current = null;
        if (typeof fn === 'function') {
            fn();
        }
    }, []);

    const closeGate = useCallback(() => {
        setIsOpen(false);
        setError(null);
        awaitingExternalReturnRef.current = false;
        pendingActionRef.current = null;
    }, []);

    const markAwaitingReturn = useCallback(() => {
        awaitingExternalReturnRef.current = true;
    }, []);

    /**
     * Refresh status from backend ONCE.
     */
    const refreshStatus = useCallback(
        async (refresh = true) => {
            if (inFlightRef.current) return false;
            inFlightRef.current = true;

            setError(null);
            if (!statusRef.current) {
                setLoading(true);
            } else {
                setVerifying(true);
            }

            try {
                const nextStatus = await fetchCommunitiesStatus(refresh);
                if (!isMountedRef.current) return false;
                setStatus(nextStatus);

                if (hasChannelAccess(nextStatus, activeSlugRef.current)) {
                    setIsOpen(false);
                    awaitingExternalReturnRef.current = false;
                    runPendingAction();
                    return true;
                }
                return false;
            } catch (err) {
                if (err?.status === 401) {
                    clearCommunityStatusCache();
                    if (isMountedRef.current) setIsOpen(false);
                    return false;
                }
                if (isMountedRef.current) {
                    setError(
                        err?.message ||
                            'Could not verify with Telegram right now. Please retry in a moment.'
                    );
                }
                return false;
            } finally {
                inFlightRef.current = false;
                if (isMountedRef.current) {
                    setLoading(false);
                    setVerifying(false);
                }
            }
        },
        [runPendingAction]
    );

    /**
     * Check community membership ONCE before executing `onAllowed`.
     */
    const requireCommunityAccess = useCallback(
        async (onAllowed, overrides = {}) => {
            if (inFlightRef.current) return false;

            const targetSlug = overrides.requiredSlug !== undefined ? overrides.requiredSlug : defaultSlug;
            const targetFeature = overrides.featureName !== undefined ? overrides.featureName : defaultFeatureName;
            activeSlugRef.current = targetSlug;
            setActiveSlug(targetSlug);
            setActiveFeatureName(targetFeature);

            inFlightRef.current = true;
            setCheckingAccess(true);
            setError(null);
            awaitingExternalReturnRef.current = false;

            try {
                const nextStatus = await fetchCommunitiesStatus(false);
                if (!isMountedRef.current) return false;
                setStatus(nextStatus);

                if (hasChannelAccess(nextStatus, targetSlug)) {
                    inFlightRef.current = false;
                    setCheckingAccess(false);
                    if (typeof onAllowed === 'function') {
                        onAllowed();
                    }
                    return true;
                }

                pendingActionRef.current = typeof onAllowed === 'function' ? onAllowed : null;
                setIsOpen(true);
                return false;
            } catch (err) {
                if (err?.status === 401) {
                    clearCommunityStatusCache();
                    return false;
                }
                if (isMountedRef.current) {
                    pendingActionRef.current = typeof onAllowed === 'function' ? onAllowed : null;
                    setError(
                        err?.message ||
                            'Could not verify with Telegram right now. Please retry in a moment.'
                    );
                    setIsOpen(true);
                }
                return false;
            } finally {
                inFlightRef.current = false;
                if (isMountedRef.current) {
                    setCheckingAccess(false);
                }
            }
        },
        [defaultSlug, defaultFeatureName]
    );

    // One-shot verify whenever the user returns from any other tab/window while modal is open
    useEffect(() => {
        if (!isOpen) return;

        const onLeaveTab = () => {
            awaitingExternalReturnRef.current = true;
        };

        const onVisibilityChange = () => {
            if (typeof document === 'undefined') return;
            if (document.visibilityState === 'hidden') {
                awaitingExternalReturnRef.current = true;
                return;
            }
            onReturnToTab();
        };

        const onReturnToTab = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
            if (!awaitingExternalReturnRef.current) return;
            const now = Date.now();
            if (now - lastReturnCheckRef.current < 800) return;
            awaitingExternalReturnRef.current = false;
            lastReturnCheckRef.current = now;
            void refreshStatus(true);
        };

        window.addEventListener('blur', onLeaveTab);
        window.addEventListener('focus', onReturnToTab);
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
            window.removeEventListener('blur', onLeaveTab);
            window.removeEventListener('focus', onReturnToTab);
            document.removeEventListener('visibilitychange', onVisibilityChange);
        };
    }, [isOpen, refreshStatus]);

    return {
        isOpen,
        loading,
        verifying,
        checkingAccess,
        status,
        error,
        requiredSlug: activeSlug,
        featureName: activeFeatureName,
        requireCommunityAccess,
        refreshStatus,
        markAwaitingReturn,
        closeGate,
    };
}

export default useCommunityGate;
