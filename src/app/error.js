'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import styles from './not-found.module.scss';

export default function ErrorBoundary({ error, reset }) {
  let t = (k, fallback) => fallback;
  try {
    const langCtx = useLanguage();
    if (langCtx?.t) t = langCtx.t;
  } catch (_) {}

  const [countdown, setCountdown] = useState(5);
  const [isRetrying, setIsRetrying] = useState(false);

  const performHardRefresh = useCallback(() => {
    setIsRetrying(true);
    if (typeof window === 'undefined') {
      reset();
      return;
    }

    try {
      // Clear CacheStorage (PWA / service worker / asset cache)
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        }).catch(() => {});
      }

      // Unregister stale service workers to purge outdated chunk caches
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        }).catch(() => {});
      }

      // Force browser to bypass disk cache by navigating with cache-buster
      const url = new URL(window.location.href);
      url.searchParams.set('_r', String(Date.now()));
      window.location.replace(url.toString());
    } catch (_) {
      window.location.reload();
    }
  }, [reset]);

  const handleRetry = useCallback(() => {
    performHardRefresh();
  }, [performHardRefresh]);

  const handleResetSession = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      if ('caches' in window) {
        caches.keys().then((names) => {
          names.forEach((name) => caches.delete(name));
        }).catch(() => {});
      }
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        }).catch(() => {});
      }
      localStorage.clear();
      sessionStorage.clear();
      // Purge cookies
      document.cookie.split(';').forEach((c) => {
        document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/');
      });
      window.location.href = '/login';
    } catch (_) {
      window.location.href = '/login';
    }
  }, []);

  useEffect(() => {
    console.error('Lunar Wolf Segment Error caught:', error);

    const errorMessage = String(error?.message || '').toLowerCase();
    const errorStack = String(error?.stack || '').toLowerCase();
    const errorName = String(error?.name || '');

    // Ignore non-critical tracking/telemetry errors completely (Pi-hole / adblocker drops)
    const isThirdPartyNoise =
      errorMessage.includes('clarity') ||
      errorMessage.includes('gtag') ||
      errorMessage.includes('googletagmanager') ||
      errorMessage.includes('google-analytics') ||
      errorMessage.includes('doubleclick') ||
      errorMessage.includes('facebook') ||
      errorStack.includes('clarity.ms') ||
      errorStack.includes('googletagmanager.com');

    if (isThirdPartyNoise) {
      console.warn('Non-critical third-party analytics error ignored:', errorMessage);
      reset();
      return;
    }

    const isChunkOrNetworkError =
      errorName === 'ChunkLoadError' ||
      errorMessage.includes('loading chunk') ||
      errorMessage.includes('failed to fetch dynamically imported module') ||
      errorMessage.includes('load failed') ||
      errorMessage.includes('unexpected token') ||
      errorMessage.includes('networkerror');

    if (isChunkOrNetworkError && typeof window !== 'undefined') {
      const retryKey = 'chunk_err_retry_' + window.location.pathname;
      const lastRetry = sessionStorage.getItem(retryKey);
      const now = Date.now();
      // Auto-hard-refresh immediately for chunk errors (capped at once every 30 seconds per path)
      if (!lastRetry || now - Number(lastRetry) > 30000) {
        sessionStorage.setItem(retryKey, String(now));
        performHardRefresh();
        return;
      }
    }

    // Check if URL already has cache-buster '_r' from a previous retry to strictly cap retries at 1
    const hasAlreadyRetried = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('_r');
    if (hasAlreadyRetried) {
      setCountdown(0);
      return;
    }

    // Auto-countdown to reconnect automatically so transient network hiccups self-heal
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleRetry();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [error, handleRetry, reset, performHardRefresh]);

  return (
    <div className={styles.notFoundContainer}>
      <div className={styles.ambientGlowTop} aria-hidden="true" />
      <div className={styles.ambientGlowCenter} aria-hidden="true" />
      <div className={styles.gridOverlay} aria-hidden="true" />

      <main className={styles.mainContent}>
        <div className="container">
          <div className={styles.contentWrapper}>
            <div className={styles.syncStatusTag}>
              <span className={styles.pulseDotGreen} />
              <span>{t('errors.boundary.tag', 'AUTO-RECONNECTING • LIVE SYNC')}</span>
            </div>

            <div className={styles.reconnectVisualWrap} aria-hidden="true">
              <div className={styles.pulseWave} />
              <div className={styles.radarRingOuter} />
              <div className={styles.radarRingInner} />
              <div className={styles.reconnectOrbCore}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
              </div>
            </div>

            <h2 className={styles.heading}>
              {t('errors.boundary.headingPrefix', 'We Will')}{' '}
              <span className={styles.goldGradient}>{t('errors.boundary.headingHighlight', 'Connect Soon')}</span>
            </h2>

            <p className={styles.description}>
              {t('errors.boundary.description', 'Establishing a secure connection with the live telemetry engine. Your session and settings are safely preserved. You can retry connection or return to your main desk.')}
            </p>

            <div className={styles.actionButtons}>
              <button
                type="button"
                className={`${styles.btn} ${styles.primaryBtn}`}
                onClick={handleRetry}
                disabled={isRetrying}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span>
                  {isRetrying
                    ? (t('errors.boundary.reconnecting', 'RECONNECTING...'))
                    : `${t('errors.boundary.retry', 'RETRY CONNECTION')}${countdown > 0 ? ` (${countdown}s)` : ''}`}
                </span>
              </button>

              <button
                type="button"
                className={`${styles.btn} ${styles.secondaryBtn}`}
                onClick={handleResetSession}
                title={t('errors.boundary.safeLoginTitle', 'Wipe cached scripts, invalid tokens, and re-login cleanly')}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>{t('errors.boundary.safeLogin', 'CONTINUE TO LOGIN (SAFE MODE)')}</span>
              </button>

              <Link href="/" className={`${styles.btn} ${styles.secondaryBtn}`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
                <span>{t('errors.global.returnHome', 'RETURN HOME')}</span>
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
