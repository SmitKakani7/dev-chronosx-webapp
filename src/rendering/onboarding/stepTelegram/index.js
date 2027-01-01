'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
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
import { markTelegramPostLinkCheck } from '@/lib/telegramReturnRoute';
import styles from './stepTelegram.module.scss';

function TelegramIcon({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22.26 2.27a1.6 1.6 0 0 0-1.63-.22L2.1 9.55a1.6 1.6 0 0 0 .1 3.01l4.08 1.35 1.56 4.9a1 1 0 0 0 1.7.4l2.46-2.46 4.35 3.25a1.6 1.6 0 0 0 2.49-1.02l2.9-15.2a1.6 1.6 0 0 0-.58-1.51ZM10.2 15.2l-.9 2.66-.97-3.02 8.44-7.3-6.57 7.66Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <polyline points="8.5 12.5 11 15 15.5 9.5" />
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
      width="15"
      height="15"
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

/**
 * Mandatory Telegram account-linking UI embedded inside Onboarding.
 * Runs the official Telegram Login SDK popup (`Telegram.Login.auth`) in place.
 *
 * Variants:
 * - `'step'` (default): normal Step 5 inside the onboarding stepper.
 * - `'modal'`: overlay popup opened when a user clicks **Skip for now**.
 * - `'standalone'`: clean centered card for already-onboarded unlinked users (no stepper).
 */
export default function StepTelegram({
  stepNumber = 5,
  variant = 'step',
  finishing = false,
  onLinked,
  onUnauthorized,
  onClose,
}) {
  const { t } = useLanguage();
  const isModal = variant === 'modal';
  const isStandalone = variant === 'standalone';

  const [phase, setPhase] = useState('loading'); // 'loading' | 'ready' | 'linking' | 'linked' | 'error'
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
  const linkedNotifiedRef = useRef(false);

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

  const notifyLinked = useCallback(() => {
    if (linkedNotifiedRef.current) return;
    linkedNotifiedRef.current = true;
    clearCommunityStatusCache();
    markTelegramPostLinkCheck();
    if (isMountedRef.current) {
      setPhase('linked');
    }
    if (typeof onLinked === 'function') {
      onLinked();
    }
  }, [onLinked]);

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
        err?.message ||
          t('onboarding.telegram.sdkLoadFailed', 'Failed to load Telegram Login. Please retry.')
      );
      return false;
    }
  }, [t]);

  const loadChallenge = useCallback(
    async ({ silent = false } = {}) => {
      const tokenAtStart = getCurrentAccessToken();
      if (!tokenAtStart) {
        if (typeof onUnauthorized === 'function') onUnauthorized();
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
          clearCommunityStatusCache();
          return null;
        }

        if (nextStatus?.telegram_linked === true) {
          notifyLinked();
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
              'onboarding.telegram.challengeUnavailable',
              'Could not prepare a Telegram verification challenge. Please refresh and try again.'
            )
          );
        }
        return nextStatus;
      } catch (err) {
        if (!isMountedRef.current) return null;
        if (err?.status === 401) {
          if (typeof onUnauthorized === 'function') onUnauthorized();
          return null;
        }
        setChallengeValid(false);
        setError(
          err?.message ||
            t(
              'onboarding.telegram.statusError',
              'Could not prepare Telegram verification right now. Please retry.'
            )
        );
        setPhase(silent ? 'ready' : 'error');
        return null;
      } finally {
        if (isMountedRef.current) {
          setRefreshingChallenge(false);
        }
      }
    },
    [notifyLinked, onUnauthorized, t]
  );

  // Preload official Telegram Login SDK and fetch initial challenge when Step 5 mounts.
  useEffect(() => {
    void ensureSdk();
    void loadChallenge({ silent: false });
  }, [ensureSdk, loadChallenge]);

  // Auto-refresh challenge once when it expires while Step 5 is open.
  useEffect(() => {
    if (expiryTimerRef.current) {
      clearTimeout(expiryTimerRef.current);
      expiryTimerRef.current = null;
    }

    if (phase === 'linked' || !challenge || !isTelegramChallengeValid(challenge)) {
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
  }, [challenge, phase, loadChallenge]);

  // Handle cross-tab logout or account switch cleanly.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== 'access_token' || linkingRef.current) return;
      clearCommunityStatusCache();
      if (!event.newValue) {
        if (typeof onUnauthorized === 'function') onUnauthorized();
      } else {
        void loadChallenge({ silent: false });
      }
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [loadChallenge, onUnauthorized]);

  // Modal accessibility: close on Escape and lock body scroll while open.
  useEffect(() => {
    if (!isModal || typeof window === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !linkingRef.current && typeof onClose === 'function') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModal, onClose]);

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
      if (typeof onUnauthorized === 'function') onUnauthorized();
      return;
    }

    setError(null);
    setPhase('linking');
    linkingRef.current = true;

    try {
      openTelegramLoginPopup(challenge, async (result) => {
        if (!isMountedRef.current) return;

        // Guard against website account switch or logout while the popup was open.
        const currentToken = getCurrentAccessToken();
        if (currentToken !== tokenAtStart) {
          linkingRef.current = false;
          clearCommunityStatusCache();
          if (!currentToken) {
            if (typeof onUnauthorized === 'function') onUnauthorized();
            return;
          }
          await loadChallenge({ silent: true });
          if (isMountedRef.current) {
            setError(
              t(
                'onboarding.telegram.accountChanged',
                'Your signed-in account changed during verification. Please try linking again.'
              )
            );
          }
          return;
        }

        // User cancelled or closed the popup -> keep button available.
        if (!result || !result.id_token) {
          linkingRef.current = false;
          setPhase('ready');
          const errStr = typeof result?.error === 'string' ? result.error : '';
          if (errStr && !/cancel|closed|abort|dismiss/i.test(errStr)) {
            setError(
              t(
                'onboarding.telegram.popupFailed',
                'Telegram verification was not completed. Please try again.'
              )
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
            if (!getCurrentAccessToken()) {
              if (typeof onUnauthorized === 'function') onUnauthorized();
              return;
            }
            await loadChallenge({ silent: true });
            return;
          }

          if (linkRes?.telegram_linked === true) {
            linkingRef.current = false;
            notifyLinked();
            return;
          }

          const refreshed = await fetchCommunitiesStatus({
            requestLoginChallenge: false,
            forceRefresh: true,
          });
          if (!isMountedRef.current) return;
          if (refreshed?.telegram_linked === true) {
            linkingRef.current = false;
            notifyLinked();
            return;
          }

          setPhase('ready');
          setError(
            t(
              'onboarding.telegram.incomplete',
              'Telegram linking could not be confirmed. Please try again.'
            )
          );
        } catch (err) {
          if (!isMountedRef.current) return;

          if (err?.status === 401) {
            linkingRef.current = false;
            if (typeof onUnauthorized === 'function') onUnauthorized();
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
                    'onboarding.telegram.invalidChallenge',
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
                notifyLinked();
                return;
              }
            } catch { /* fall through to conflict message */ }

            if (isMountedRef.current) {
              setPhase('ready');
              setError(
                err?.message ||
                  t(
                    'onboarding.telegram.alreadyLinked',
                    'This Telegram account is already linked to another Lunar Wolf account.'
                  )
              );
            }
            return;
          }

          setPhase('ready');
          setError(
            err?.message ||
              t(
                'onboarding.telegram.linkFailed',
                'Could not link your Telegram account right now. Please try again.'
              )
          );
        } finally {
          linkingRef.current = false;
        }
      });
    } catch (err) {
      linkingRef.current = false;
      setPhase('ready');
      setChallengeValid(false);
      setError(
        err?.message ||
          t('onboarding.telegram.openFailed', 'Could not open Telegram Login. Please try again.')
      );
      void loadChallenge({ silent: true });
    }
  }, [challenge, ensureSdk, loadChallenge, notifyLinked, onUnauthorized, refreshingChallenge, sdkReady, t]);

  const isLinked = phase === 'linked';
  const canContinue = Boolean(
    phase === 'ready' && sdkReady && challengeValid && !refreshingChallenge && !sdkError
  );

  const buttonLabel =
    phase === 'linking'
      ? t('onboarding.telegram.connecting', 'Connecting Telegram…')
      : sdkLoading
        ? t('onboarding.telegram.loadingSdk', 'Loading Telegram…')
        : refreshingChallenge || !challengeValid
          ? t('onboarding.telegram.preparingChallenge', 'Preparing Verification…')
          : t('onboarding.telegram.continueCta', 'Continue with Telegram');

  const badgeText = isModal
    ? t('onboarding.telegram.skipBadge', 'QUESTIONS SKIPPED · ONE STEP LEFT')
    : isStandalone
      ? t('onboarding.telegram.standaloneBadge', 'REQUIRED VERIFICATION')
      : t('onboarding.telegram.badge', `TELEGRAM VERIFICATION · STEP 0${stepNumber}`);

  const subtitleText = isLinked
    ? t(
        'onboarding.telegram.linkedSubtitle',
        'Your Telegram account is verified. Entering your workspace…'
      )
    : isModal
      ? t(
          'onboarding.telegram.skipSubtitle',
          'You skipped the optional questions. Link your Telegram account to enter the dashboard.'
        )
      : t(
          'onboarding.telegram.subtitle',
          'Verify your Telegram account once to check channel membership across Lunar Wolf.'
        );

  const cardBody = (
    <div className={isModal ? styles.modalCard : styles.card}>
      {isModal && (
        <div className={styles.modalHeader}>
          <div className={styles.tagBadge}>
            <span className={styles.tagDot} />
            <span>{badgeText}</span>
          </div>
          <h2 id="skip-telegram-title" className={styles.modalTitle}>
            {isLinked
              ? t('onboarding.telegram.linkedHeadingShort', 'Telegram Connected')
              : t('onboarding.telegram.skipTitle', 'Link Your Telegram')}
          </h2>
          <p className={styles.modalSubtitle}>{subtitleText}</p>
        </div>
      )}

      {phase === 'loading' ? (
        <div className={styles.statusBox}>
          <div className={styles.spinner} />
          <p className={styles.statusText}>
            {t('onboarding.telegram.preparing', 'Preparing Telegram verification…')}
          </p>
        </div>
      ) : isLinked ? (
        <div className={styles.statusBox}>
          <div className={styles.successIcon}>
            <CheckCircleIcon />
          </div>
          <h3 className={styles.cardTitle}>
            {t('onboarding.telegram.connectedHeading', 'Telegram Linked Successfully')}
          </h3>
          <p className={styles.cardDesc}>
            {finishing
              ? t('onboarding.telegram.finishing', 'Finishing your setup and redirecting…')
              : t(
                  'onboarding.telegram.connectedDesc',
                  'You are all set. Redirecting you to your dashboard…'
                )}
          </p>
        </div>
      ) : (
        <>
          <div className={styles.iconHalo}>
            <div className={styles.telegramIconWrap}>
              <TelegramIcon size={28} />
            </div>
          </div>

          {sdkError && (
            <div className={styles.errorBanner} role="alert">
              <AlertIcon />
              <span>{sdkError}</span>
            </div>
          )}

          {error && (
            <div className={styles.errorBanner} role="alert">
              <AlertIcon />
              <span>{error}</span>
            </div>
          )}

          <div className={styles.actions}>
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
                <span>{t('onboarding.telegram.retrySdk', 'Retry loading Telegram')}</span>
              </button>
            )}

            {!sdkError && (phase === 'error' || !challengeValid) && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={() => void loadChallenge({ silent: false })}
                disabled={refreshingChallenge}
              >
                <RefreshIcon spinning={refreshingChallenge} />
                <span>
                  {refreshingChallenge
                    ? t('onboarding.telegram.refreshing', 'Refreshing…')
                    : t('onboarding.telegram.refreshChallenge', 'Refresh challenge')}
                </span>
              </button>
            )}
          </div>

          <p className={styles.requiredNote}>
            {t(
              'onboarding.telegram.requiredNote',
              'Required for all accounts before entering the dashboard.'
            )}
          </p>

          {isModal && typeof onClose === 'function' && phase !== 'linking' && (
            <button type="button" className={styles.dismissLink} onClick={onClose}>
              {t('onboarding.telegram.backToQuestions', 'Back to questions')}
            </button>
          )}
        </>
      )}
    </div>
  );

  if (isModal) {
    return (
      <div
        className={styles.modalOverlay}
        role="dialog"
        aria-modal="true"
        aria-labelledby="skip-telegram-title"
        onClick={() => {
          if (!linkingRef.current && typeof onClose === 'function') {
            onClose();
          }
        }}
      >
        <div className={styles.modalShell} onClick={(e) => e.stopPropagation()}>
          {cardBody}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.stepContainer}>
      <div className={styles.headerSection}>
        <div className={styles.tagBadge}>
          <span className={styles.tagDot} />
          <span>{badgeText}</span>
        </div>
        <h1 className={styles.mainTitle}>
          {isLinked ? (
            <>
              {t('onboarding.telegram.linkedTitle', 'Telegram')}{' '}
              <span className={styles.accentText}>
                {t('onboarding.telegram.linkedTitleAccent', 'connected')}
              </span>
            </>
          ) : (
            <>
              {t('onboarding.telegram.title', 'Link your')}{' '}
              <span className={styles.accentText}>
                {t('onboarding.telegram.titleAccent', 'Telegram')}
              </span>
            </>
          )}
        </h1>
        <p className={styles.subtitle}>{subtitleText}</p>
      </div>

      {cardBody}
    </div>
  );
}
