'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Loader from '@/components/loader';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { tryRefreshToken } from '@/lib/apiClient';
import {
  clearCommunityStatusCache,
  fetchCommunitiesStatus,
  getApiErrorCode,
  getCurrentAccessToken,
  linkTelegramWithIdToken,
} from '@/services/communitiesService';
import {
  isTelegramChallengeValid,
  loadTelegramLoginSdk,
  openTelegramLoginPopup,
} from '@/lib/telegramLoginSdk';
import {
  clearTelegramLinkReturnRoute,
  clearTelegramLinkStorage,
  getTelegramLinkReturnRoute,
  markTelegramPostLinkCheck,
} from '@/lib/telegramReturnRoute';
import styles from './link.module.scss';

function TelegramIcon({ size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22.26 2.27a1.6 1.6 0 0 0-1.63-.22L2.1 9.55a1.6 1.6 0 0 0 .1 3.01l4.08 1.35 1.56 4.9a1 1 0 0 0 1.7.4l2.46-2.46 4.35 3.25a1.6 1.6 0 0 0 2.49-1.02l2.9-15.2a1.6 1.6 0 0 0-.58-1.51ZM10.2 15.2l-.9 2.66-.97-3.02 8.44-7.3-6.57 7.66Z"
        fill="currentColor"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
  );
}

function RefreshIcon({ spinning = false }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={spinning ? styles.spinIcon : undefined}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <polyline points="21 3 21 9 15 9" />
    </svg>
  );
}

export default function TelegramLinkPage() {
  const router = useRouter();
  const { t } = useLanguage();

  const [isLightMode, setIsLightMode] = useState(false);
  const [returnPath, setReturnPath] = useState('/dashboard');
  const [phase, setPhase] = useState('loading'); // 'loading' | 'ready' | 'linking' | 'redirecting' | 'error'
  const [challenge, setChallenge] = useState(null);
  const [challengeValid, setChallengeValid] = useState(false);
  const [refreshingChallenge, setRefreshingChallenge] = useState(false);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkLoading, setSdkLoading] = useState(false);
  const [sdkError, setSdkError] = useState(null);
  const [error, setError] = useState(null);

  const isMountedRef = useRef(true);
  const linkingRef = useRef(false);
  const expiryTimerRef = useRef(null);
  const autoRefreshedNonceRef = useRef(null);
  const returnPathRef = useRef('/dashboard');

  let themeFromCtx = 'dark';
  try {
    const themeCtx = useTheme();
    themeFromCtx = themeCtx?.theme || 'dark';
  } catch { /* ignore */ }

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (expiryTimerRef.current) {
        clearTimeout(expiryTimerRef.current);
        expiryTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    returnPathRef.current = returnPath;
  }, [returnPath]);

  useEffect(() => {
    const checkTheme = () => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      setIsLightMode(
        root.classList.contains('light') ||
        root.getAttribute('data-theme') === 'light' ||
        themeFromCtx === 'light'
      );
    };
    checkTheme();
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });
    return () => observer.disconnect();
  }, [themeFromCtx]);

  const redirectToLogin = useCallback(() => {
    clearCommunityStatusCache();
    clearTelegramLinkStorage();
    router.replace('/login?redirect=/telegram/link');
  }, [router]);

  const finishAndReturn = useCallback(
    (targetOverride) => {
      const target = targetOverride || returnPathRef.current || '/dashboard';
      clearTelegramLinkReturnRoute();
      clearCommunityStatusCache();
      markTelegramPostLinkCheck();
      if (isMountedRef.current) {
        setPhase('redirecting');
      }
      router.replace(target);
    },
    [router]
  );

  const ensureSdk = useCallback(async () => {
    if (typeof window === 'undefined') return false;
    setSdkLoading(true);
    setSdkError(null);
    try {
      await loadTelegramLoginSdk();
      if (!isMountedRef.current) return false;
      setSdkReady(true);
      setSdkLoading(false);
      return true;
    } catch (err) {
      if (!isMountedRef.current) return false;
      setSdkReady(false);
      setSdkLoading(false);
      setSdkError(
        err?.message || t('telegramLink.sdkLoadFailed', 'Failed to load Telegram Login. Please retry.')
      );
      return false;
    }
  }, [t]);

  const loadChallenge = useCallback(
    async ({ silent = false } = {}) => {
      const tokenAtStart = getCurrentAccessToken();
      if (!tokenAtStart) {
        redirectToLogin();
        return null;
      }

      if (silent) {
        setRefreshingChallenge(true);
      } else {
        setPhase('loading');
      }
      setError(null);

      try {
        const nextStatus = await fetchCommunitiesStatus({
          requestLoginChallenge: true,
          forceRefresh: true,
        });
        if (!isMountedRef.current) return null;

        if (getCurrentAccessToken() !== tokenAtStart) {
          clearTelegramLinkReturnRoute();
          clearCommunityStatusCache();
          return null;
        }

        if (nextStatus?.telegram_linked === true) {
          finishAndReturn();
          return nextStatus;
        }

        const nextChallenge = nextStatus?.telegram_login || null;
        const valid = isTelegramChallengeValid(nextChallenge);
        setChallenge(nextChallenge);
        setChallengeValid(valid);
        setPhase('ready');
        if (!valid) {
          setError(
            t(
              'telegramLink.challengeUnavailable',
              'Could not prepare a Telegram verification challenge. Please refresh and try again.'
            )
          );
        }
        return nextStatus;
      } catch (err) {
        if (!isMountedRef.current) return null;
        if (err?.status === 401) {
          redirectToLogin();
          return null;
        }
        setChallengeValid(false);
        setError(
          err?.message ||
            t('telegramLink.statusError', 'Could not prepare Telegram verification right now. Please retry.')
        );
        setPhase(silent ? 'ready' : 'error');
        return null;
      } finally {
        if (isMountedRef.current) {
          setRefreshingChallenge(false);
        }
      }
    },
    [finishAndReturn, redirectToLogin, t]
  );

  // Initial auth restore + return route validation + status/challenge fetch.
  useEffect(() => {
    let active = true;

    const init = async () => {
      let token = getCurrentAccessToken();
      if (!token) {
        try {
          token = await tryRefreshToken();
        } catch {
          token = null;
        }
      }
      if (!active || !isMountedRef.current) return;

      if (!token) {
        redirectToLogin();
        return;
      }

      const savedRoute = getTelegramLinkReturnRoute('/dashboard');
      setReturnPath(savedRoute);
      returnPathRef.current = savedRoute;

      void ensureSdk();
      await loadChallenge({ silent: false });
    };

    void init();
    return () => {
      active = false;
    };
  }, [ensureSdk, loadChallenge, redirectToLogin]);

  // Auto-refresh challenge once when it expires while this page is open.
  useEffect(() => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }

    if (!challenge || !isTelegramChallengeValid(challenge)) {
      setChallengeValid(false);
      return;
    }

    setChallengeValid(true);
    const remainingMs = Math.max(0, challenge.expiresAt - Date.now());
    const expiredNonce = challenge.nonce;

    expiryTimerRef.current = setTimeout(() => {
      if (!isMountedRef.current) return;
      setChallengeValid(false);
      if (!linkingRef.current && autoRefreshedNonceRef.current !== expiredNonce) {
        autoRefreshedNonceRef.current = expiredNonce;
        void loadChallenge({ silent: true });
      }
    }, remainingMs);

    return () => {
      if (expiryTimerRef.current) {
        clearTimeout(expiryTimerRef.current);
        expiryTimerRef.current = null;
      }
    };
  }, [challenge, loadChallenge]);

  // Clear saved return location on logout or cross-tab account switch.
  useEffect(() => {
    const onLogout = () => {
      clearCommunityStatusCache();
      clearTelegramLinkStorage();
      if (!linkingRef.current) {
        router.replace('/login?redirect=/telegram/link');
      }
    };

    const onStorage = (event) => {
      if (event.key !== 'access_token') return;
      clearCommunityStatusCache();
      clearTelegramLinkReturnRoute();
      if (!linkingRef.current) {
        if (!event.newValue) {
          redirectToLogin();
        } else {
          setReturnPath('/dashboard');
          returnPathRef.current = '/dashboard';
          void loadChallenge({ silent: false });
        }
      }
    };

    window.addEventListener('auth:logout', onLogout);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('auth:logout', onLogout);
      window.removeEventListener('storage', onStorage);
    };
  }, [loadChallenge, redirectToLogin, router]);

  const handleContinueWithTelegram = useCallback(() => {
    if (linkingRef.current || refreshingChallenge) return;

    if (!isTelegramChallengeValid(challenge)) {
      setChallengeValid(false);
      void loadChallenge({ silent: true });
      return;
    }

    if (!sdkReady) {
      void ensureSdk();
      return;
    }

    const tokenAtStart = getCurrentAccessToken();
    if (!tokenAtStart) {
      redirectToLogin();
      return;
    }

    setError(null);
    setPhase('linking');
    linkingRef.current = true;

    try {
      openTelegramLoginPopup(challenge, async (result) => {
        if (!isMountedRef.current) return;

        // Discard popup result if the website account changed or logged out during linking.
        const currentToken = getCurrentAccessToken();
        if (currentToken !== tokenAtStart) {
          linkingRef.current = false;
          clearCommunityStatusCache();
          clearTelegramLinkReturnRoute();
          if (!currentToken) {
            redirectToLogin();
            return;
          }
          setReturnPath('/dashboard');
          returnPathRef.current = '/dashboard';
          await loadChallenge({ silent: true });
          if (isMountedRef.current) {
            setError(
              t(
                'telegramLink.accountChanged',
                'Your signed-in account changed during verification. Please try linking again.'
              )
            );
          }
          return;
        }

        // User cancelled or closed the popup — keep Continue with Telegram available.
        if (!result || !result.id_token) {
          linkingRef.current = false;
          setPhase('ready');
          const errStr = typeof result?.error === 'string' ? result.error : '';
          if (errStr && !/cancel|closed|abort|dismiss/i.test(errStr)) {
            setError(
              t('telegramLink.popupFailed', 'Telegram verification was not completed. Please try again.')
            );
          }
          return;
        }

        // Keep `id_token` strictly in memory and send only in the POST body.
        const idToken = result.id_token;
        try {
          const linkRes = await linkTelegramWithIdToken(idToken, tokenAtStart);
          if (!isMountedRef.current) return;

          if (getCurrentAccessToken() !== tokenAtStart) {
            clearCommunityStatusCache();
            clearTelegramLinkReturnRoute();
            if (!getCurrentAccessToken()) {
              redirectToLogin();
              return;
            }
            setReturnPath('/dashboard');
            returnPathRef.current = '/dashboard';
            await loadChallenge({ silent: true });
            return;
          }

          if (linkRes?.telegram_linked === true) {
            linkingRef.current = false;
            finishAndReturn();
            return;
          }

          const refreshed = await fetchCommunitiesStatus({
            requestLoginChallenge: false,
            forceRefresh: true,
          });
          if (!isMountedRef.current) return;
          if (refreshed?.telegram_linked === true) {
            linkingRef.current = false;
            finishAndReturn();
            return;
          }

          setPhase('ready');
          setError(
            t('telegramLink.incomplete', 'Telegram linking could not be confirmed. Please try again.')
          );
        } catch (err) {
          if (!isMountedRef.current) return;

          if (err?.status === 401) {
            linkingRef.current = false;
            redirectToLogin();
            return;
          }

          const code = getApiErrorCode(err);
          if (code === 'TELEGRAM_LOGIN_INVALID') {
            linkingRef.current = false;
            setChallengeValid(false);
            await loadChallenge({ silent: true });
            if (isMountedRef.current) {
              setError(
                err?.message ||
                  t(
                    'telegramLink.invalidChallenge',
                    'Your verification challenge expired or was invalid. Please try again.'
                  )
              );
            }
            return;
          }

          if (code === 'TELEGRAM_ACCOUNT_ALREADY_LINKED') {
            try {
              const refreshed = await fetchCommunitiesStatus({
                requestLoginChallenge: false,
                forceRefresh: true,
              });
              if (!isMountedRef.current) return;
              if (refreshed?.telegram_linked === true) {
                linkingRef.current = false;
                finishAndReturn();
                return;
              }
            } catch { /* show conflict below */ }

            if (isMountedRef.current) {
              setPhase('ready');
              setError(
                err?.message ||
                  t(
                    'telegramLink.alreadyLinked',
                    'This Telegram account is already linked to another Lunar Wolf account.'
                  )
              );
            }
            return;
          }

          setPhase('ready');
          setError(
            err?.message ||
              t('telegramLink.linkFailed', 'Could not link your Telegram account right now. Please try again.')
          );
        } finally {
          linkingRef.current = false;
        }
      });
    } catch (err) {
      linkingRef.current = false;
      setPhase('ready');
      setChallengeValid(false);
      setError(err?.message || t('telegramLink.openFailed', 'Could not open Telegram Login. Please try again.'));
      void loadChallenge({ silent: true });
    }
  }, [challenge, ensureSdk, finishAndReturn, loadChallenge, redirectToLogin, refreshingChallenge, sdkReady, t]);

  const handleBack = () => {
    const target = returnPathRef.current || '/dashboard';
    clearTelegramLinkReturnRoute();
    router.replace(target);
  };

  const canContinue = Boolean(
    phase === 'ready' && sdkReady && challengeValid && !refreshingChallenge && !sdkError
  );

  const buttonLabel =
    phase === 'linking'
      ? t('telegramLink.connecting', 'Connecting Telegram…')
      : sdkLoading
        ? t('telegramLink.loadingSdk', 'Loading Telegram…')
        : refreshingChallenge || !challengeValid
          ? t('telegramLink.preparingChallenge', 'Preparing Verification…')
          : t('telegramLink.continueCta', 'Continue with Telegram');

  return (
    <main className={`${styles.page} ${isLightMode ? styles.light : ''}`}>
      <div className={styles.card} role="region" aria-labelledby="telegram-link-title">
        <div className={styles.logoHalo}>
          <div className={styles.logoWrap}>
            <TelegramIcon size={28} />
          </div>
        </div>

        <h1 id="telegram-link-title" className={styles.title}>
          {phase === 'redirecting'
            ? t('telegramLink.linkedTitle', 'Telegram Linked')
            : t('telegramLink.title', 'Link Your Telegram')}
        </h1>

        <p className={styles.subtitle}>
          {phase === 'redirecting'
            ? t('telegramLink.redirecting', 'Your Telegram account is linked. Returning you to Lunar Wolf…')
            : t(
              'telegramLink.subtitle',
              'Verify your Telegram account once to check channel membership across Lunar Wolf.'
            )}
        </p>

        {phase === 'loading' || phase === 'redirecting' ? (
          <div className={styles.loadingState}>
            <Loader size="md" />
            <span>
              {phase === 'redirecting'
                ? t('telegramLink.returning', 'Returning…')
                : t('telegramLink.preparing', 'Preparing Telegram verification…')}
            </span>
          </div>
        ) : (
          <div className={styles.body}>
            {sdkError && (
              <div className={styles.errorBanner}>
                <AlertIcon />
                <span>{sdkError}</span>
              </div>
            )}

            {error && (
              <div className={styles.errorBanner}>
                <AlertIcon />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleContinueWithTelegram}
              disabled={!canContinue}
            >
              <TelegramIcon size={18} />
              <span>{buttonLabel}</span>
            </button>

            {sdkError && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={ensureSdk}
                disabled={sdkLoading}
              >
                <RefreshIcon spinning={sdkLoading} />
                <span>{t('telegramLink.retrySdk', 'Retry loading Telegram')}</span>
              </button>
            )}

            {!sdkError && (phase === 'error' || !challengeValid) && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => loadChallenge({ silent: false })}
                disabled={refreshingChallenge}
              >
                <RefreshIcon spinning={refreshingChallenge} />
                <span>
                  {refreshingChallenge
                    ? t('telegramLink.refreshing', 'Refreshing…')
                    : t('telegramLink.refreshChallenge', 'Refresh challenge')}
                </span>
              </button>
            )}

            <button type="button" className={styles.backBtn} onClick={handleBack}>
              {t('telegramLink.back', 'Back to Lunar Wolf')}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
