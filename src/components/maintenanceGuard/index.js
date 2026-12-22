'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { systemApi } from '@/lib/api';
import { useLanguage } from '@/context/LanguageContext';
import ConstructionIcon from './ConstructionIcon';
import styles from './maintenanceGuard.module.scss';

let statusInFlightPromise = null;
let lastStatusFetchTime = 0;
let cachedStatus = false;

export default function MaintenanceGuard() {
  const [isMaintenance, setIsMaintenance] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [pollCountdown, setPollCountdown] = useState(15);
  const [mousePos, setMousePos] = useState({ x: -1000, y: -1000 });
  const { t } = useLanguage();
  const containerRef = useRef(null);

  const fetchStatus = useCallback(async (force = false) => {
    try {
      const now = Date.now();
      if (!force && now - lastStatusFetchTime < 15000 && !statusInFlightPromise) {
        setIsMaintenance(cachedStatus);
        return;
      }
      if (statusInFlightPromise) {
        const val = await statusInFlightPromise;
        setIsMaintenance(val);
        return;
      }

      statusInFlightPromise = (async () => {
        try {
          const data = await systemApi.getMaintenance();
          if (data && typeof data.is_maintenance === 'boolean') {
            cachedStatus = data.is_maintenance;
            lastStatusFetchTime = Date.now();
            return data.is_maintenance;
          }
        } catch (_) {}
        return cachedStatus;
      })();

      const finalVal = await statusInFlightPromise;
      statusInFlightPromise = null;
      setIsMaintenance(finalVal);
    } catch (_) {
      statusInFlightPromise = null;
    }
  }, []);

  // 1. Initial status fetch & periodic/focus sync
  useEffect(() => {
    fetchStatus();

    const handleFocusOrVisibility = () => {
      if (document.visibilityState === undefined || document.visibilityState === 'visible') {
        fetchStatus();
      }
    };

    window.addEventListener('focus', handleFocusOrVisibility);
    document.addEventListener('visibilitychange', handleFocusOrVisibility);

    const backgroundPoll = setInterval(() => {
      fetchStatus();
    }, 45000);

    return () => {
      window.removeEventListener('focus', handleFocusOrVisibility);
      document.removeEventListener('visibilitychange', handleFocusOrVisibility);
      clearInterval(backgroundPoll);
    };
  }, [fetchStatus]);

  // 2. Periodic verification ONLY while maintenance screen is actively showing
  useEffect(() => {
    if (!isMaintenance) return;

    const interval = setInterval(() => {
      setPollCountdown((prev) => {
        if (prev <= 1) {
          fetchStatus(true);
          return 15;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [fetchStatus, isMaintenance]);

  // 3. Pointer Glow Mouse Move Tracker
  const handleMouseMove = useCallback((e) => {
    setMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  const handleManualCheck = async () => {
    setIsChecking(true);
    await fetchStatus();
    setTimeout(() => setIsChecking(false), 600);
  };

  // Lock body scroll when maintenance is active
  useEffect(() => {
    if (isMaintenance) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isMaintenance]);

  if (!isMaintenance) return null;

  return (
    <AnimatePresence>
      <motion.div
        ref={containerRef}
        className={styles.guardOverlay}
        onMouseMove={handleMouseMove}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.35 }}
      >
        {/* Interactive Pointer Glow Spotlight */}
        <div
          className={styles.pointerGlow}
          style={{
            left: `${mousePos.x}px`,
            top: `${mousePos.y}px`,
          }}
          aria-hidden="true"
        />

        {/* Ambient Background Lights */}
        <div className={styles.ambientGlowTop} aria-hidden="true" />
        <div className={styles.ambientGlowCenter} aria-hidden="true" />
        <div className={styles.gridOverlay} aria-hidden="true" />

        <div className={styles.fullPageContent}>
          {/* Brand Logo */}
          <div className={styles.logoRow}>
            <Image
              src="/assets/logo/logo.png"
              alt={t('maintenance.logoAlt', 'Lunar Wolf')}
              width={190}
              height={44}
              priority
              className={styles.brandLogo}
            />
          </div>

          {/* Construction Icon with Emerald Pulse */}
          <div className={styles.heroVisualWrap}>
            <div className={styles.pulseRingWave} />
            <div className={styles.radarRing1} />
            <div className={styles.radarRing2} />
            
            <div className={styles.coreReactor}>
              <ConstructionIcon label={t('maintenance.imageAlt', 'Under Maintenance')} />
            </div>
          </div>

          {/* Big Impressive Heading: Under Maintenance */}
          <h1 className={styles.bigHeading}>
            {t('maintenance.titlePrefix', 'Under')}{' '}
            <span className={styles.emeraldGradient}>
              {t('maintenance.titleHighlight', 'Maintenance')}
            </span>
          </h1>

          {/* Reassuring Subtitle */}
          <p className={styles.subtext}>
            {t(
              'maintenance.desc',
              'We are deploying high-frequency model updates and database synchronizations to ensure zero-latency execution and optimal pattern recognition. All trading terminals and features will resume automatically.'
            )}
          </p>

          {/* Action Control Button */}
          <div className={styles.actionWrap}>
            <button
              type="button"
              className={styles.statusBtn}
              onClick={handleManualCheck}
              disabled={isChecking}
            >
              <svg
                className={isChecking ? styles.spinIcon : ''}
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
              </svg>
              <span>{isChecking ? t('maintenance.checking', 'CHECKING CONNECTIVITY...') : t('maintenance.checkNow', 'CHECK STATUS NOW')}</span>
            </button>
          </div>

          {/* Auto Sync Timer */}
          <div className={styles.autoSyncRow}>
            <span className={styles.syncPulseDot} />
            <span>{t('maintenance.autoCheck', 'Automatic reconnection check in {{seconds}}s', { seconds: pollCountdown })}</span>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
