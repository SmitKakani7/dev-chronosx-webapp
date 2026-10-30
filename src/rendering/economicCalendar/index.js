"use client";

import React, { useEffect, useRef, useState } from "react";
import CommonSectionHeader from '@/components/CommonSectionHeader';
import Loader from '@/components/loader';
import styles from "./economicCalendar.module.scss";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";

export default function EconomicCalendar() {
  const widgetContainerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const { t, language } = useLanguage();
  const { theme } = useTheme();

  useEffect(() => {
    if (!widgetContainerRef.current) return;

    let isMounted = true;
    setIsLoading(true);

    // Determine current theme from context or document attribute
    const currentTheme = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light')
      ? 'light'
      : 'dark';

    // Clear and restore TradingView widget DOM structure
    widgetContainerRef.current.innerHTML = `
      <div class="tradingview-widget-container__widget" style="width: 100%; height: 720px;"></div>
    `;

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-events.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      colorTheme: currentTheme,
      isTransparent: false,
      width: "100%",
      height: "720",
      locale: language === 'ar' ? 'ar' : 'en',
      importanceFilter: "-1,0,1",
      countryFilter: "ar,au,br,ca,cn,fr,de,in,id,it,jp,kr,mx,ru,sa,za,tr,gb,us,eu"
    });

    widgetContainerRef.current.appendChild(script);

    // Watch for TradingView iframe injection and listen for its load completion
    let observer = null;
    try {
      observer = new MutationObserver(() => {
        const iframe = widgetContainerRef.current?.querySelector('iframe');
        if (iframe) {
          iframe.addEventListener('load', () => {
            // Give a short buffer for TradingView events bundle to paint
            setTimeout(() => {
              if (isMounted) setIsLoading(false);
            }, 600);
          }, { once: true });
          observer.disconnect();
        }
      });
      observer.observe(widgetContainerRef.current, { childList: true, subtree: true });
    } catch (_) {}

    // Fallback timer: ensure overlay always dismisses cleanly
    const safetyTimer = setTimeout(() => {
      if (isMounted) setIsLoading(false);
    }, 2200);

    return () => {
      isMounted = false;
      clearTimeout(safetyTimer);
      if (observer) observer.disconnect();
      if (widgetContainerRef.current) {
        widgetContainerRef.current.innerHTML = "";
      }
    };
  }, [language, theme]);

  return (
    <section className={styles.economicCalendar}>
      <CommonSectionHeader
        as="h1"
        badge="MACROECONOMIC EVENT RADAR"
        badgeIcon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#18C98B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        }
        title={t('nav.economicCalendar', 'Economic Calendar')}
        subtitle={t('economicCalendar.subtitle', 'Track global market-moving events in real time and plan your trades around key macro releases.')}
        isCard={true}
      />

      <div className={styles.widgetCard}>
        {/* Branded ChronosX Calendar Loader Overlay */}
        <div className={`${styles.loaderOverlay} ${!isLoading ? styles.loaderHidden : ''}`} aria-hidden={!isLoading}>
          <div className={styles.loaderCenterContent}>
            <Loader size="xl" />
            <div className={styles.loaderStatusText}>
              <span className={styles.loaderMainTitle}>
                {t('economicCalendar.syncingEvents', 'Synchronizing Macroeconomic Events')}
              </span>
              <span className={styles.loaderSubtitle}>
                {t('economicCalendar.syncingSubtitle', 'Connecting to global central bank feeds and real-time market releases...')}
              </span>
            </div>
            {/* High-tech pulsing macro event indicator skeleton */}
            <div className={styles.calendarSkeletonPreview}>
              <div className={styles.skeletonRow}>
                <div className={styles.skeletonPill} style={{ width: '64px' }} />
                <div className={styles.skeletonBar} style={{ width: '45%' }} />
                <div className={styles.skeletonBadge} style={{ width: '70px' }} />
                <div className={styles.skeletonValue} style={{ width: '50px' }} />
              </div>
              <div className={styles.skeletonRow}>
                <div className={styles.skeletonPill} style={{ width: '64px' }} />
                <div className={styles.skeletonBar} style={{ width: '60%' }} />
                <div className={styles.skeletonBadge} style={{ width: '70px' }} />
                <div className={styles.skeletonValue} style={{ width: '50px' }} />
              </div>
              <div className={styles.skeletonRow}>
                <div className={styles.skeletonPill} style={{ width: '64px' }} />
                <div className={styles.skeletonBar} style={{ width: '38%' }} />
                <div className={styles.skeletonBadge} style={{ width: '70px' }} />
                <div className={styles.skeletonValue} style={{ width: '50px' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="tradingview-widget-container" ref={widgetContainerRef}>
          <div className="tradingview-widget-container__widget" />
          <div className="tradingview-widget-copyright">
            <a href="https://www.tradingview.com/economic-calendar/" rel="noopener nofollow" target="_blank">
              Economic Calendar by TradingView
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
