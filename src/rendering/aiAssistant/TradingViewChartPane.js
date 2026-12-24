'use client';

import React, { useRef, useState, useCallback, useImperativeHandle, forwardRef, useEffect } from 'react';
import styles from './aiAssistant.module.scss';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { TradingViewChart } from '@/components/tradingView/TradingViewChart';
import { toast } from '@/components/toast';
import { fetchChartCandlesOnce, parseCandleTimestamp } from '@/lib/chartStore';
import { getDefaultSymbolBasePrice } from './utils/indicatorCalculations';
import ChartHeaderControls from './components/ChartHeaderControls';
import {
    getSymbolPrecision,
    applySymbolPrecision,
    formatPrice,
    normalizeSymbol
} from './utils/indicatorCalculations';

// Re-export constants and calculations for 100% backwards compatibility
export {
    DEFAULT_INDICATOR_CONFIGS,
    SYMBOL_DATABASE,
    PAIR_GROUPS,
    ALL_PAIRS,
    TIMEFRAMES,
    CHART_TYPES,
    DEFAULT_MAIN_OVERLAYS,
    MA_COLOR_PALETTE
} from './constants/chartConstants';

export {
    getSymbolPrecision,
    applySymbolPrecision,
    formatPrice,
    normalizeSymbol,
    renderChartTypeIcon,
    getSymbolIcon,
    getTimeframeInterval,
    generateMockCandles,
    calculateEMA,
    calculateSMA,
    getIndicatorData,
    calculateBollingerBands,
    calculatePivotPoints,
    calculateRSI,
    calculateMACD,
    calculateStochastic
} from './utils/indicatorCalculations';

const DEFAULT_PANE_STUDIES = Object.freeze([]);

const TradingViewChartPane = forwardRef(function TradingViewChartPane(
    { symbol = 'XAU/USD', onSymbolChange, onAttachScreenshot, timeframe = '15m', onTimeframeChange },
    ref
) {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const isDark = theme !== 'light';

    // Active Symbol Clean Resolution with local state to ensure instantaneous UI updates
    const isInvalidChartSymbol = (s) => !s || s === 'No Pair' || s === 'NO_PAIR' || s === 'Market Overview' || String(s).toUpperCase().includes('NO PAIR') || String(s).toUpperCase().includes('MARKET OVERVIEW');

    const [activePair, setActivePair] = useState(() => {
        if (isInvalidChartSymbol(symbol)) {
            return 'XAU/USD';
        }
        return symbol;
    });

    useEffect(() => {
        if (!isInvalidChartSymbol(symbol)) {
            setActivePair(symbol);
        }
    }, [symbol]);

    const handleSymbolChange = useCallback((newSymbol) => {
        if (isInvalidChartSymbol(newSymbol)) {
            return;
        }
        setActivePair(newSymbol);
        if (onSymbolChange) {
            onSymbolChange(newSymbol);
        }
    }, [onSymbolChange]);

    const chartSymbol = activePair;
    const activeSymbolClean = normalizeSymbol(chartSymbol);

    // Chart Timeframe & Active Studies State (synchronized with chat store)
    const [localTimeframe, setLocalTimeframe] = useState('15m');
    const currentTimeframe = timeframe || localTimeframe;

    const handleTimeframeChange = useCallback((newTf) => {
        const normalized = (newTf || '15m').toLowerCase();
        setLocalTimeframe(normalized);
        if (onTimeframeChange) {
            onTimeframeChange(normalized);
        }
    }, [onTimeframeChange]);
    const [activeStudies, setActiveStudies] = useState([]);
    const [cameraDropdownOpen, setCameraDropdownOpen] = useState(false);

    const toggleStudy = useCallback((studyId) => {
        setActiveStudies((prev) => {
            if (prev.includes(studyId)) {
                return prev.filter(s => s !== studyId);
            } else {
                return [...prev, studyId];
            }
        });
    }, []);

    const clearStudies = useCallback(() => {
        setActiveStudies([]);
    }, []);

    // DOM UI Dropdown Refs
    const candlesCacheRef = useRef([]);

    useEffect(() => {
        let isMounted = true;
        fetchChartCandlesOnce(chartSymbol, currentTimeframe)
            .then((data) => {
                if (!isMounted) return;
                const rawCandles = Array.isArray(data) ? data : (data?.candles || data?.data || []);
                if (Array.isArray(rawCandles) && rawCandles.length > 0) {
                    candlesCacheRef.current = rawCandles;
                }
            })
            .catch(() => {});
        return () => { isMounted = false; };
    }, [chartSymbol, currentTimeframe]);

    const cameraDropdownRef = useRef(null);
    const containerRef = useRef(null);

    const toggleCameraDropdown = (e) => {
        e?.stopPropagation();
        setCameraDropdownOpen((prev) => !prev);
    };

    // Direct High-Definition TradingView Snapshot (100% instant, no browser permission prompt)
    const captureSvgSnapshot = async () => {
        try {
            // 1. Fetch real candles if not already in cache
            let rawCandles = candlesCacheRef.current;
            if (!rawCandles || rawCandles.length === 0) {
                try {
                    const data = await fetchChartCandlesOnce(chartSymbol, currentTimeframe);
                    rawCandles = Array.isArray(data) ? data : (data?.candles || data?.data || []);
                    if (Array.isArray(rawCandles) && rawCandles.length > 0) {
                        candlesCacheRef.current = rawCandles;
                    }
                } catch (_) {}
            }

            // High-resolution TradingView canvas (1600 x 900, 16:9 HD standard)
            const canvas = document.createElement('canvas');
            canvas.width = 1600;
            canvas.height = 900;
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;

            // Theme Colors: Black in Dark Mode, White in Light Mode
            const tvDarkBg = '#000000';
            const tvLightBg = '#FFFFFF';
            const bg = isDark ? tvDarkBg : tvLightBg;
            const textPrimary = isDark ? '#F1F5F9' : '#0F172A';
            const textSecondary = isDark ? '#787B86' : '#787B86';
            const gridColor = isDark ? 'rgba(42, 46, 57, 0.45)' : 'rgba(240, 243, 250, 0.8)';
            const borderCol = isDark ? '#2A2E39' : '#E0E3EB';
            const greenBull = '#089981';
            const redBear = '#F23645';

            // Fill full canvas background
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, 1600, 900);

            // Chart area bounds
            const chartLeft = 20;
            const chartRight = 1495; // 105px for right price scale
            const chartTop = 15;
            const chartBottom = 865; // 35px for bottom time scale
            const chartHeight = chartBottom - chartTop;
            const chartWidth = chartRight - chartLeft;

            const { precision } = getSymbolPrecision(chartSymbol);

            // Prepare candles: take up to 95 candles to look natural, dense and authentic
            let visibleCandles = (rawCandles && rawCandles.length > 0)
                ? rawCandles.slice(-Math.min(95, rawCandles.length))
                : [];

            if (!visibleCandles || visibleCandles.length === 0) {
                const base = getDefaultSymbolBasePrice(chartSymbol);
                visibleCandles = [];
                let curr = base;
                const nowSec = Math.floor(Date.now() / 1000);
                for (let i = 90; i >= 0; i--) {
                    const ch = (Math.sin(i * 0.4) + (Math.random() - 0.49)) * (base * 0.002);
                    const o = curr;
                    const c = o + ch;
                    const h = Math.max(o, c) + Math.random() * (base * 0.001);
                    const l = Math.min(o, c) - Math.random() * (base * 0.001);
                    curr = c;
                    visibleCandles.push({
                        time: nowSec - i * 900,
                        open: o,
                        high: h,
                        low: l,
                        close: c,
                        volume: Math.floor(Math.random() * 2000) + 400
                    });
                }
            }

            const lows = visibleCandles.map(c => Number(c.low ?? c.close));
            const highs = visibleCandles.map(c => Number(c.high ?? c.close));
            const minVal = Math.min(...lows);
            const maxVal = Math.max(...highs);
            const padding = Math.max((maxVal - minVal) * 0.08, 0.0001);
            const minPrice = minVal - padding;
            const maxPrice = maxVal + padding;
            const priceSpan = Math.max(maxPrice - minPrice, 0.00001);

            const yFromPrice = (p) => chartBottom - ((p - minPrice) / priceSpan) * (chartHeight - 80);

            // 1. Horizontal Dotted Grid Lines
            ctx.lineWidth = 1;
            const priceSteps = 8;
            for (let i = 0; i <= priceSteps; i++) {
                const y = (chartTop + 40) + ((chartHeight - 80) / priceSteps) * i;
                ctx.setLineDash([2, 4]);
                ctx.strokeStyle = gridColor;
                ctx.beginPath();
                ctx.moveTo(chartLeft, y);
                ctx.lineTo(chartRight, y);
                ctx.stroke();

                // Price label on right scale
                const pRatio = 1 - (i / priceSteps);
                const priceLevel = minPrice + priceSpan * pRatio;
                ctx.setLineDash([]);
                ctx.fillStyle = textSecondary;
                ctx.font = '12px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
                ctx.fillText(priceLevel.toFixed(precision), chartRight + 12, y + 4);
            }

            // 3. Vertical Dotted Grid Lines
            const n = visibleCandles.length;
            const candleGap = chartWidth / Math.max(n, 1);
            const timeSteps = Math.min(10, n);
            const stepIdx = Math.max(1, Math.floor(n / timeSteps));

            for (let idx = 0; idx < n; idx += stepIdx) {
                const c = visibleCandles[idx];
                const x = chartLeft + idx * candleGap + candleGap / 2;

                ctx.setLineDash([2, 4]);
                ctx.strokeStyle = gridColor;
                ctx.beginPath();
                ctx.moveTo(x, chartTop);
                ctx.lineTo(x, chartBottom);
                ctx.stroke();

                // Bottom time label
                if (c.time) {
                    const d = new Date(parseCandleTimestamp(c.time) * 1000);
                    const hh = String(d.getUTCHours()).padStart(2, '0');
                    const mm = String(d.getUTCMinutes()).padStart(2, '0');
                    ctx.setLineDash([]);
                    ctx.fillStyle = textSecondary;
                    ctx.font = '11px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillText(`${hh}:${mm}`, x, chartBottom + 22);
                    ctx.textAlign = 'left';
                }
            }
            ctx.setLineDash([]);

            // 4. Volume Histogram at bottom
            const maxVol = Math.max(...visibleCandles.map(c => Number(c.volume || 1000)), 1000);
            const volAreaHeight = 90;
            visibleCandles.forEach((c, idx) => {
                const x = chartLeft + idx * candleGap + candleGap / 2;
                const v = Number(c.volume || 800);
                const vHeight = Math.max(2, (v / maxVol) * volAreaHeight);
                const isBull = Number(c.close) >= Number(c.open);
                ctx.fillStyle = isBull ? 'rgba(8, 153, 129, 0.28)' : 'rgba(242, 54, 69, 0.28)';
                const w = Math.max(candleGap * 0.7, 2);
                ctx.fillRect(x - w / 2, chartBottom - vHeight, w, vHeight);
            });

            // 5. Candlesticks (exact TradingView body & wick rendering)
            const candleWidth = Math.max(candleGap * 0.7, 3);
            const emaPoints = [];

            visibleCandles.forEach((c, idx) => {
                const x = chartLeft + idx * candleGap + candleGap / 2;
                const openY = yFromPrice(Number(c.open));
                const closeY = yFromPrice(Number(c.close));
                const highY = yFromPrice(Number(c.high));
                const lowY = yFromPrice(Number(c.low));

                const isBullish = Number(c.close) >= Number(c.open);
                const candleColor = isBullish ? greenBull : redBear;

                // Center 1px crisp wick
                ctx.strokeStyle = candleColor;
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(Math.round(x) + 0.5, Math.round(highY));
                ctx.lineTo(Math.round(x) + 0.5, Math.round(lowY));
                ctx.stroke();

                // Candle body
                ctx.fillStyle = candleColor;
                const bodyY = Math.min(openY, closeY);
                const bodyHeight = Math.max(Math.abs(closeY - openY), 1.5);
                ctx.fillRect(Math.round(x - candleWidth / 2), Math.round(bodyY), Math.round(candleWidth), Math.round(bodyHeight));

                if (c.ema20) {
                    emaPoints.push({ x, y: yFromPrice(Number(c.ema20)) });
                }
            });

            // 6. Smooth EMA 20 line (TradingView blue: #2962FF)
            if (emaPoints.length > 1) {
                ctx.strokeStyle = '#2962FF';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(emaPoints[0].x, emaPoints[0].y);
                for (let k = 1; k < emaPoints.length; k++) {
                    ctx.lineTo(emaPoints[k].x, emaPoints[k].y);
                }
                ctx.stroke();
            }

            // 7. Right Scale and Bottom Scale Dividers
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartRight, chartTop);
            ctx.lineTo(chartRight, 900);
            ctx.moveTo(0, chartBottom);
            ctx.lineTo(chartRight, chartBottom);
            ctx.stroke();

            // 8. Latest Price Line (horizontal dotted line across the chart)
            const latestCandle = visibleCandles[visibleCandles.length - 1];
            const latestClose = Number(latestCandle.close);
            const latestOpen = Number(latestCandle.open);
            const latestBullish = latestClose >= latestOpen;
            const lastColor = latestBullish ? greenBull : redBear;
            const lastY = yFromPrice(latestClose);

            ctx.setLineDash([3, 3]);
            ctx.strokeStyle = lastColor;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(chartLeft, lastY);
            ctx.lineTo(chartRight, lastY);
            ctx.stroke();
            ctx.setLineDash([]);

            // 9. TradingView Current Price Badge on Right Scale
            const badgeY = Math.max(chartTop + 14, Math.min(chartBottom - 14, lastY));
            ctx.fillStyle = lastColor;
            ctx.fillRect(chartRight + 1, badgeY - 11, 100, 22);

            ctx.fillStyle = '#FFFFFF';
            ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(latestClose.toFixed(precision), chartRight + 10, badgeY + 4);

            // 10. Authentic TradingView Top-Left Legend
            const prevClose = visibleCandles.length > 1 ? Number(visibleCandles[visibleCandles.length - 2].close) : latestOpen;
            const changeVal = latestClose - prevClose;
            const changePct = prevClose > 0 ? (changeVal / prevClose) * 100 : 0;
            const sign = changeVal >= 0 ? '+' : '';

            // Symbol title
            ctx.fillStyle = textPrimary;
            ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
            ctx.fillText(`${chartSymbol} · ${currentTimeframe.toUpperCase()} · OANDA`, chartLeft + 8, chartTop + 24);

            // OHLC status values
            ctx.font = '12px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
            let curX = chartLeft + 8;
            const renderStat = (label, val, col) => {
                ctx.fillStyle = textSecondary;
                ctx.fillText(label, curX, chartTop + 46);
                curX += ctx.measureText(label + ' ').width;
                ctx.fillStyle = col;
                ctx.fillText(val, curX, chartTop + 46);
                curX += ctx.measureText(val + '   ').width;
            };

            const ohlcCol = latestBullish ? greenBull : redBear;
            renderStat('O', Number(latestCandle.open).toFixed(precision), ohlcCol);
            renderStat('H', Number(latestCandle.high).toFixed(precision), ohlcCol);
            renderStat('L', Number(latestCandle.low).toFixed(precision), ohlcCol);
            renderStat('C', latestClose.toFixed(precision), ohlcCol);
            renderStat(
                changeVal >= 0 ? '▲' : '▼',
                `${sign}${changeVal.toFixed(precision)} (${sign}${changePct.toFixed(2)}%)`,
                ohlcCol
            );

            // Volume line & Indicator legend
            ctx.fillStyle = '#2962FF';
            ctx.font = '12px -apple-system, BlinkMacSystemFont, "Trebuchet MS", Roboto, sans-serif';
            const latestEma = latestCandle.ema20 ? Number(latestCandle.ema20).toFixed(precision) : latestClose.toFixed(precision);
            ctx.fillText(`EMA 20 close: ${latestEma}`, chartLeft + 8, chartTop + 68);

            // Subtle TradingView attribution mark at bottom-left
            ctx.fillStyle = isDark ? '#434651' : '#B2B5BE';
            ctx.font = '11px -apple-system, BlinkMacSystemFont, "Trebuchet MS", sans-serif';
            ctx.fillText('TradingView', chartLeft + 8, chartBottom - 12);

            return canvas.toDataURL('image/png');
        } catch (_) {
            return null;
        }
    };

    /**
     * Captures a real screenshot of only the TradingView chart area using browser displayMedia
     * with user permission, cleanly cropping to the chart canvas element.
     * Gracefully falls back to SVG/Canvas snapshot if user denies permission or browser lacks support.
     */
    const captureRealChartSnapshot = async () => {
        if (typeof window !== 'undefined' && navigator?.mediaDevices?.getDisplayMedia) {
            try {
                const stream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        displaySurface: 'browser',
                    },
                    audio: false,
                    preferCurrentTab: true,
                });

                const video = document.createElement('video');
                video.srcObject = stream;
                video.playsInline = true;
                video.muted = true;

                await new Promise((resolve) => {
                    video.onloadedmetadata = () => {
                        video.play().then(resolve).catch(resolve);
                    };
                });

                await new Promise((r) => setTimeout(r, 120));

                const videoWidth = video.videoWidth;
                const videoHeight = video.videoHeight;

                const chartEl = containerRef.current?.querySelector?.(`.${styles.chartCanvasArea}`) || containerRef.current;
                const rect = chartEl ? chartEl.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };

                const scaleX = videoWidth / (window.innerWidth || 1);
                const scaleY = videoHeight / (window.innerHeight || 1);

                const cropX = Math.max(0, rect.left * scaleX);
                const cropY = Math.max(0, rect.top * scaleY);
                const cropW = Math.min(videoWidth - cropX, rect.width * scaleX);
                const cropH = Math.min(videoHeight - cropY, rect.height * scaleY);

                const cropCanvas = document.createElement('canvas');
                cropCanvas.width = Math.max(100, cropW);
                cropCanvas.height = Math.max(100, cropH);
                const cropCtx = cropCanvas.getContext('2d');
                if (cropCtx) {
                    cropCtx.drawImage(video, cropX, cropY, cropW, cropH, 0, 0, cropCanvas.width, cropCanvas.height);
                }

                stream.getTracks().forEach((track) => track.stop());

                const dataUrl = cropCanvas.toDataURL('image/png');
                if (dataUrl && dataUrl.length > 500) {
                    return dataUrl;
                }
            } catch (mediaErr) {
                console.info('[TradingViewChartPane] Screen capture dismissed or unsupported, using canvas fallback');
            }
        }
        return await captureSvgSnapshot();
    };

    const attachChartToChat = async () => {
        const snap = await captureRealChartSnapshot();
        if (snap && onAttachScreenshot) {
            onAttachScreenshot({
                name: `${activeSymbolClean}_${currentTimeframe}_chart.png`,
                url: snap,
                type: 'image/png',
                symbol: chartSymbol,
                timeframe: currentTimeframe
            });
            toast.success(t('aiAssistant.tradingViewChartPane.snapshotAttached', 'Chart snapshot attached to chat!'));
        }
        setCameraDropdownOpen(false);
    };

    const downloadChartImage = async () => {
        const snap = await captureRealChartSnapshot();
        if (snap) {
            const brand = 'lunarwolf';
            const link = document.createElement('a');
            link.download = `${brand}_${activeSymbolClean}_${currentTimeframe}.png`;
            link.href = snap;
            link.click();
            toast.success(t('aiAssistant.tradingViewChartPane.chartDownloaded', 'Chart downloaded successfully!'));
        }
        setCameraDropdownOpen(false);
    };

    const copyChartImageToClipboard = async () => {
        const snap = await captureRealChartSnapshot();
        if (snap && typeof navigator !== 'undefined' && navigator.clipboard) {
            try {
                const res = await fetch(snap);
                const blob = await res.blob();
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
                toast.success(t('aiAssistant.tradingViewChartPane.screenshotCopied', 'Chart screenshot copied to clipboard!'));
            } catch (_) {}
        }
        setCameraDropdownOpen(false);
    };

    // Expose ref methods for parent
    useImperativeHandle(ref, () => ({
        exportChartImage: captureRealChartSnapshot,
        exportChartBase64: captureRealChartSnapshot,
        takeSnapshot: captureRealChartSnapshot,
        getScreenshotDataUrl: captureRealChartSnapshot,
        getChartData: () => ({ symbol: chartSymbol, timeframe: currentTimeframe }),
    }));

    const isChartLight = !isDark;

    return (
        <div className={`${styles.chartPaneContainer} ${isChartLight ? styles.lightThemePane : ''}`} ref={containerRef} style={{ display: 'flex', flexDirection: 'column', height: '100%', width: '100%', flex: 1, minHeight: 0 }}>
            {/* Clean Chart Header Controls Bar (Above Chart Canvas - No Overlap) */}
            <ChartHeaderControls
                chartSymbol={chartSymbol}
                onSymbolChange={handleSymbolChange}
                currentTimeframe={currentTimeframe}
                onTimeframeChange={handleTimeframeChange}
                cameraDropdownRef={cameraDropdownRef}
                cameraDropdownOpen={cameraDropdownOpen}
                toggleCameraDropdown={toggleCameraDropdown}
                onCloseCameraDropdown={() => setCameraDropdownOpen(false)}
                attachChartToChat={attachChartToChat}
                downloadChartImage={downloadChartImage}
                copyChartImageToClipboard={copyChartImageToClipboard}
                activeStudies={activeStudies}
                onToggleStudy={toggleStudy}
                onClearStudies={clearStudies}
                t={t}
                isLight={isChartLight}
            />

            {/* 100% Unobstructed TradingView Real-Time Chart Area */}
            <div className={styles.chartCanvasArea} style={{ position: 'relative', flex: 1, height: '100%', width: '100%', minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                <TradingViewChart
                    symbol={chartSymbol}
                    interval={currentTimeframe}
                    height="100%"
                    hideTopToolbar={false}
                    hideSideToolbar={false}
                    hideLegend={false}
                    allowSymbolChange={false}
                    studies={activeStudies}
                    style={{ flex: 1, height: '100%', width: '100%' }}
                />
            </div>
        </div>
    );
});

export default TradingViewChartPane;
