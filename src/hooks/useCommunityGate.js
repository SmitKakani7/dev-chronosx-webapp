'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import {
  fetchCommunitiesStatus,
  clearCommunityStatusCache,
  hasChannelAccess,
  getCurrentAccessToken,
} from '@/services/communitiesService';
import {
  saveTelegramLinkReturnRoute,
  clearTelegramLinkStorage,
  consumeTelegramPostLinkCheck,
} from '@/lib/telegramReturnRoute';
import { fetchVisibleTabNames, checkPermissionInSet } from '@/lib/useTabPermission';

export const COMMUNITY_JOIN_POPUP_TAB_NAME = 'Community Join PopUp';
const ONBOARDING_TELEGRAM_ROUTE = '/onboarding?step=telegram';

/**
 * Reusable gate hook for Telegram community membership checks on protected pages.
 *
 * `requiredSlug` accepts a single slug (e.g. 'intelligence'), an array of slugs
 * (e.g. ['intelligence', 'ea_strategies']), or omitted (all backend channels).
 *
 * Flow:
 * 1. Telegram account linking is enforced during onboarding and by AuthGuard.
 * 2. Protected tool gates call plain `GET /api/v1/communities/status` and show ONLY
 *    the **Join Channel** modal (`CommunityJoinModal`).
 * 3. Defensive fallback: if a user somehow becomes unlinked mid-session, redirect them
 *    to `/onboarding?step=telegram` with their current route saved instead of showing a Link popup.
 * 4. While modal is open, returning from Telegram refreshes status once.
 *    While modal is closed, leaving the tab clears cache so the next gated action re-checks.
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
  const needsLiveRecheckRef = useRef(false);
  const isOpenRef = useRef(false);
  const lastReturnCheckRef = useRef(0);
  const statusRef = useRef(null);
  const activeSlugRef = useRef(defaultSlug);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  useEffect(() => {
    isMountedRef.current = true;
    // If returning from onboarding Telegram linking, force the next status check to hit the backend live.
    if (consumeTelegramPostLinkCheck()) {
      clearCommunityStatusCache();
      needsLiveRecheckRef.current = true;
    }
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

  const resetGateState = useCallback(() => {
    setIsOpen(false);
    setStatus(null);
    setError(null);
    awaitingExternalReturnRef.current = false;
    needsLiveRecheckRef.current = false;
    pendingActionRef.current = null;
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

  const redirectToOnboardingTelegram = useCallback(() => {
    if (typeof window === 'undefined') return;
    saveTelegramLinkReturnRoute(`${window.location.pathname}${window.location.search}`);
    window.location.assign(ONBOARDING_TELEGRAM_ROUTE);
  }, []);

  /**
   * Refresh status from backend via plain `GET /api/v1/communities/status`.
   */
  const refreshStatus = useCallback(
    async (options = {}) => {
      const forceRefresh = typeof options === 'boolean' ? options : options?.forceRefresh !== false;

      if (inFlightRef.current) return false;
      inFlightRef.current = true;

      setError(null);
      if (!statusRef.current) {
        setLoading(true);
      } else {
        setVerifying(true);
      }

      const tokenAtStart = getCurrentAccessToken();

      try {
        const nextStatus = await fetchCommunitiesStatus({
          requestLoginChallenge: false,
          forceRefresh,
        });
        if (!isMountedRef.current) return false;

        if (getCurrentAccessToken() !== tokenAtStart) {
          return false;
        }

        if (nextStatus?.telegram_linked === false) {
          redirectToOnboardingTelegram();
          return false;
        }

        setStatus(nextStatus);

        if (hasChannelAccess(nextStatus, activeSlugRef.current)) {
          setIsOpen(false);
          awaitingExternalReturnRef.current = false;
          needsLiveRecheckRef.current = false;
          runPendingAction();
          return true;
        }
        return false;
      } catch (err) {
        if (err?.status === 401) {
          clearCommunityStatusCache();
          if (isMountedRef.current) resetGateState();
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
    [runPendingAction, resetGateState, redirectToOnboardingTelegram]
  );

  /**
   * Check community membership via plain `GET /api/v1/communities/status` before executing `onAllowed`.
   */
  const requireCommunityAccess = useCallback(
    async (onAllowed, overrides = {}) => {
      if (inFlightRef.current) return false;

      const targetSlug =
        overrides.requiredSlug !== undefined ? overrides.requiredSlug : defaultSlug;
      const targetFeature =
        overrides.featureName !== undefined ? overrides.featureName : defaultFeatureName;
      activeSlugRef.current = targetSlug;
      setActiveSlug(targetSlug);
      setActiveFeatureName(targetFeature);

      inFlightRef.current = true;
      setCheckingAccess(true);
      setError(null);
      awaitingExternalReturnRef.current = false;

      const postLinkRefresh = consumeTelegramPostLinkCheck();
      const shouldRefreshLive = needsLiveRecheckRef.current || postLinkRefresh;
      needsLiveRecheckRef.current = false;
      const tokenAtStart = getCurrentAccessToken();

      try {
        // Only enforce the Telegram popup when "Community Join PopUp" is enabled in dashboard-tabs API
        const visibleTabs = await fetchVisibleTabNames();
        if (!isMountedRef.current) return false;
        if (!visibleTabs || !checkPermissionInSet(visibleTabs, COMMUNITY_JOIN_POPUP_TAB_NAME)) {
          inFlightRef.current = false;
          setCheckingAccess(false);
          setIsOpen(false);
          if (typeof onAllowed === 'function') {
            onAllowed();
          }
          return true;
        }

        const nextStatus = await fetchCommunitiesStatus({
          requestLoginChallenge: false,
          forceRefresh: shouldRefreshLive,
        });
        if (!isMountedRef.current) return false;

        if (getCurrentAccessToken() !== tokenAtStart) {
          clearCommunityStatusCache();
          return false;
        }

        if (nextStatus?.telegram_linked === false) {
          inFlightRef.current = false;
          setCheckingAccess(false);
          redirectToOnboardingTelegram();
          return false;
        }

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
          resetGateState();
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
    [defaultSlug, defaultFeatureName, resetGateState, redirectToOnboardingTelegram]
  );

  // Clear membership state and saved return route on logout or cross-tab auth changes.
  useEffect(() => {
    const onLogout = () => {
      clearCommunityStatusCache();
      clearTelegramLinkStorage();
      resetGateState();
    };

    const onStorage = (event) => {
      if (event.key === 'access_token') {
        clearCommunityStatusCache();
        if (!event.newValue) {
          clearTelegramLinkStorage();
          resetGateState();
        } else if (isOpenRef.current) {
          setStatus(null);
          void refreshStatus(true);
        }
      }
    };

    window.addEventListener('auth:logout', onLogout);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:logout', onLogout);
      window.removeEventListener('storage', onStorage);
    };
  }, [resetGateState, refreshStatus]);

  // Track leaving/returning to this tab:
  // - Modal open: auto-refresh ONCE via plain `/communities/status` on return from Telegram.
  // - Modal closed: clear client cache & force live recheck on next gated action.
  useEffect(() => {
    const markTabLeft = ({ fromBlur = false } = {}) => {
      if (
        fromBlur &&
        typeof document !== 'undefined' &&
        document.activeElement?.tagName === 'IFRAME'
      ) {
        return;
      }
      needsLiveRecheckRef.current = true;
      clearCommunityStatusCache();
      if (isOpenRef.current) {
        awaitingExternalReturnRef.current = true;
      }
    };

    const onBlur = () => markTabLeft({ fromBlur: true });

    const onVisibilityChange = () => {
      if (typeof document === 'undefined') return;
      if (document.visibilityState === 'hidden') {
        markTabLeft({ fromBlur: false });
        return;
      }
      onReturnToTab();
    };

    const onReturnToTab = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (!isOpenRef.current || !awaitingExternalReturnRef.current) return;
      const now = Date.now();
      if (now - lastReturnCheckRef.current < 800) return;
      awaitingExternalReturnRef.current = false;
      lastReturnCheckRef.current = now;
      void refreshStatus(true);
    };

    const onTabPermissionsUpdated = (event) => {
      if (!isOpenRef.current) return;
      const visibleTabs = event?.detail;
      if (visibleTabs && !checkPermissionInSet(visibleTabs, COMMUNITY_JOIN_POPUP_TAB_NAME)) {
        setIsOpen(false);
        awaitingExternalReturnRef.current = false;
        needsLiveRecheckRef.current = false;
        runPendingAction();
      }
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onReturnToTab);
    window.addEventListener('tab_permissions:updated', onTabPermissionsUpdated);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onReturnToTab);
      window.removeEventListener('tab_permissions:updated', onTabPermissionsUpdated);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [refreshStatus, runPendingAction]);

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
