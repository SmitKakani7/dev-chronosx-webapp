"use client";

import React, { useState, useEffect, useRef } from "react";
import CommonSectionHeader from '@/components/CommonSectionHeader';
import styles from "./economicCalendar.module.scss";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";

export default function EconomicCalendar() {
  const widgetContainerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);
  const { t, language } = useLanguage();
  const { theme } = useTheme();

  const isLight = theme === 'light' || (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'light');
  const currentTheme = isLight ? 'light' : 'dark';

  useEffect(() => {
    if (!widgetContainerRef.current) return;

    setIsLoading(true);

    // Clear and restore TradingView widget DOM structure
    widgetContainerRef.current.innerHTML = `
      <div class="tradingview-widget-container__widget" style="width: 100%; height: 720px;"></div>
    `;

    const loadStartTime = Date.now();
    let isMounted = true;
    let loadTimer = null;
    let safetyTimer = null;

    const handleDoneLoading = (minDisplayMs = 2800) => {
      if (!isMounted) return;
      const elapsed = Date.now() - loadStartTime;
      const remaining = Math.max(0, minDisplayMs - elapsed);
      if (loadTimer) clearTimeout(loadTimer);
      loadTimer = setTimeout(() => {
        if (isMounted) setIsLoading(false);
      }, remaining);
    };

    const handleTvMessage = (event) => {
      try {
        let data = event.data;
        if (typeof data === 'string') {
          try { data = JSON.parse(data); } catch (_) {}
        }
        if (data && (
          data.name === 'tv-widget-load' ||
          data.name === 'tv-widget-ready' ||
          data.event === 'tv-widget-load' ||
          data.event === 'ready' ||
          (data.source === 'tradingview' && data.event === 'load')
        )) {
          handleDoneLoading(2800);
        }
      } catch (_) {}
    };

    window.addEventListener('message', handleTvMessage);

    safetyTimer = setTimeout(() => {
      if (isMounted) setIsLoading(false);
    }, 3800);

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

    return () => {
      isMounted = false;
      window.removeEventListener('message', handleTvMessage);
      if (loadTimer) clearTimeout(loadTimer);
      if (safetyTimer) clearTimeout(safetyTimer);
      if (widgetContainerRef.current) {
        widgetContainerRef.current.innerHTML = "";
      }
    };
  }, [language, theme, currentTheme]);

  return (
    <section className={styles.economicCalendar}>
      <CommonSectionHeader
        as="h1"
        badge={t('economicCalendar.index.badge', 'MACROECONOMIC EVENT RADAR')}
        badgeIcon={
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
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
        {/* Lunar Wolf Branded Macro Event Calendar Loader */}
        <div
          className={`${styles.calendarLoaderOverlay} ${isLight ? styles.loaderLight : ''} ${!isLoading ? styles.loaderHidden : ''}`}
          aria-hidden={!isLoading}
        >
          <div className={styles.loaderPulseAura} />
          <div className={styles.loaderSpinnerWrap}>
            <div className={styles.loaderRingOuter} />
            <div className={styles.loaderRing} />
            <div className={styles.loaderRingInner} />
            <div className={styles.loaderCenterDot} />
          </div>
          <div className={styles.loaderMeta}>
            <span className={styles.loaderText}>
              {t('economicCalendar.index.loading', 'Loading Economic Calendar')}
              <span className={styles.loaderDots}>
                <span />
                <span />
                <span />
              </span>
            </span>
            <span className={styles.loaderSubtext}>
              {t('economicCalendar.index.syncing', 'Synchronizing global macroeconomic releases')}
            </span>
          </div>
        </div>

        <div className="tradingview-widget-container" ref={widgetContainerRef}>
          <div className="tradingview-widget-container__widget" />
          <div className="tradingview-widget-copyright" style={{ display: 'none' }}>
            <a href="https://www.tradingview.com/economic-calendar/" rel="noopener nofollow" target="_blank">
              {t('economicCalendar.index.byTradingView', 'Economic Calendar by TradingView')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
