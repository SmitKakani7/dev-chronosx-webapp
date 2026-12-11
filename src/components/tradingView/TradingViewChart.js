'use client';

import React, { useState, useEffect, useRef, memo } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { toTradingViewSymbol, toTradingViewInterval } from './tradingViewSymbols';
import styles from './tradingView.module.scss';

const DEFAULT_STUDIES = Object.freeze([]);

function TradingViewChartComponent({
    symbol = 'XAUUSD',
    interval = '15',
    height = '100%',
    hideTopToolbar = false,
    hideSideToolbar = false,
    hideLegend = false,
    allowSymbolChange = false,
    studies = DEFAULT_STUDIES,
    className = '',
    style = {}
}) {
    const { t } = useLanguage();
    const containerRef = useRef(null);
    const lastConfigKeyRef = useRef('');
    const [isLoading, setIsLoading] = useState(true);
    const { theme } = useTheme();
    const isLight = theme === 'light';
    const colorTheme = isLight ? 'light' : 'dark';

    const tvSymbol = toTradingViewSymbol(symbol);
    const tvInterval = toTradingViewInterval(interval);
    const activeStudies = Array.isArray(studies) ? studies : DEFAULT_STUDIES;
    const studiesKey = activeStudies.join('|');

    const configKey = `${tvSymbol}::${tvInterval}::${colorTheme}::${hideTopToolbar}::${hideSideToolbar}::${hideLegend}::${allowSymbolChange}::${studiesKey}`;

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Skip re-initialization if configuration is identical and elements already exist
        if (lastConfigKeyRef.current === configKey && container.childNodes.length > 0) {
            return;
        }

        lastConfigKeyRef.current = configKey;
        setIsLoading(true);

        // Clean container before mounting new widget
        container.innerHTML = '';

        // Create widget element
        const widgetDiv = document.createElement('div');
        widgetDiv.className = 'tradingview-widget-container__widget';
        widgetDiv.style.width = '100%';
        widgetDiv.style.height = '100%';
        container.appendChild(widgetDiv);

        // Hide copyright element via inline cssText
        const hideCopyright = () => {
            if (!container) return;
            const elements = container.querySelectorAll('.tradingview-widget-copyright');
            elements.forEach((el) => {
                if (el) {
                    el.style.display = 'none';
                    el.style.visibility = 'hidden';
                    el.style.height = '0px';
                    el.style.overflow = 'hidden';
                    el.style.opacity = '0';
                    el.style.pointerEvents = 'none';
                }
            });
        };

        const loadStartTime = Date.now();
        let isMounted = true;
        let iframeLoadTimer = null;
        let safetyTimer = null;

        const handleDoneLoading = (minDisplayMs = 3600) => {
            if (!isMounted) return;
            const elapsed = Date.now() - loadStartTime;
            const remaining = Math.max(0, minDisplayMs - elapsed);
            if (iframeLoadTimer) clearTimeout(iframeLoadTimer);
            iframeLoadTimer = setTimeout(() => {
                if (isMounted) {
                    setIsLoading(false);
                    hideCopyright();
                }
            }, remaining);
        };

        // 1. Listen for TradingView postMessage event when chart is ready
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
                    handleDoneLoading(3600);
                }
            } catch (_) {}
        };

        window.addEventListener('message', handleTvMessage);

        // 2. Observe iframe creation and attach fallback wait for canvas/candle painting
        const checkIframeLoaded = () => {
            hideCopyright();
            const iframe = container.querySelector('iframe');
            if (iframe) {
                try {
                    iframe.style.setProperty('height', '100%', 'important');
                    iframe.style.setProperty('width', '100%', 'important');
                    const widgetEl = container.querySelector('.tradingview-widget-container__widget');
                    if (widgetEl) {
                        widgetEl.style.setProperty('height', '100%', 'important');
                        widgetEl.style.setProperty('width', '100%', 'important');
                    }
                } catch (_) {}
                const handleIframeLoaded = () => {
                    // Keep branded loader on until TradingView completes WebGL candle painting
                    handleDoneLoading(3600);
                };

                iframe.addEventListener('load', handleIframeLoaded, { once: true });

                try {
                    if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
                        handleIframeLoaded();
                    }
                } catch (_) {}
            }
        };

        const observer = new MutationObserver(() => {
            checkIframeLoaded();
        });
        observer.observe(container, { childList: true, subtree: true });

        // 3. Absolute safety fallback: guarantee chart reveals after 4.6s
        safetyTimer = setTimeout(() => {
            if (isMounted) {
                setIsLoading(false);
                hideCopyright();
            }
        }, 4600);

        // Create script tag
        const script = document.createElement('script');
        script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
        script.type = 'text/javascript';
        script.async = true;

        const config = {
            autosize: true,
            symbol: tvSymbol,
            interval: tvInterval,
            timezone: 'Etc/UTC',
            theme: colorTheme,
            style: '1',
            locale: 'en',
            enable_publishing: false,
            backgroundColor: isLight ? '#FFFFFF' : '#000000',
            gridColor: isLight ? 'rgba(0, 0, 0, 0.04)' : 'rgba(255, 255, 255, 0.04)',
            hide_top_toolbar: hideTopToolbar,
            hide_legend: hideLegend,
            hide_side_toolbar: hideSideToolbar,
            allow_symbol_change: allowSymbolChange,
            save_image: true,
            calendar: false,
            hide_volume: false,
            support_host: 'https://www.tradingview.com'
        };

        if (activeStudies && activeStudies.length > 0) {
            config.studies = activeStudies;
        }

        script.innerHTML = JSON.stringify(config);
        container.appendChild(script);

        hideCopyright();

        return () => {
            isMounted = false;
            window.removeEventListener('message', handleTvMessage);
            observer.disconnect();
            if (iframeLoadTimer) clearTimeout(iframeLoadTimer);
            if (safetyTimer) clearTimeout(safetyTimer);
        };
    }, [configKey, tvSymbol, tvInterval, colorTheme, isLight, hideTopToolbar, hideSideToolbar, hideLegend, allowSymbolChange, studiesKey, activeStudies]);

    useEffect(() => {
        return () => {
            lastConfigKeyRef.current = '';
            if (containerRef.current) {
                containerRef.current.innerHTML = '';
            }
        };
    }, []);

    const displaySymbolClean = symbol ? symbol.replace('/', '').replace('OANDA:', '') : t('tradingViewChart.chart', 'Chart');
    const displayIntervalClean = interval ? String(interval).toUpperCase() : '15M';

    return (
        <div
            className={`${styles.chartWrapper} ${isLight ? styles.lightTheme : ''} ${className}`}
            style={{ height, ...style }}
        >
            {/* Smooth Lunar Wolf Institutional Chart Loader */}
            <div
                className={`${styles.chartLoaderOverlay} ${isLight ? styles.loaderLight : ''} ${!isLoading ? styles.loaderHidden : ''}`}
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
                    <div className={styles.loaderSymbolBadge}>
                        <span className={styles.badgePulseDot} />
                        <span>{displaySymbolClean}</span>
                        <span className={styles.badgeDivider}>•</span>
                        <span>{displayIntervalClean}</span>
                    </div>
                    <span className={styles.loaderText}>
                        {t('tradingViewChart.loadingChart', 'Loading Real-Time Chart')}
                        <span className={styles.loaderDots}>
                            <span />
                            <span />
                            <span />
                        </span>
                    </span>
                    <span className={styles.loaderSubtext}>
                        {t('tradingViewChart.syncingFeed', 'Synchronizing live market feed')}
                    </span>
                </div>
            </div>

            <div className={`tradingview-widget-container ${styles.tvContainer}`} ref={containerRef} />
            <div className={`${styles.cornerMask} ${isLight ? styles.cornerMaskLight : ''}`} aria-hidden="true" />
        </div>
    );
}

export const TradingViewChart = memo(TradingViewChartComponent);
export default TradingViewChart;
