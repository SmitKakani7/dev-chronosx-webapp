'use client';

import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import styles from '../styles/strategyStudio.module.scss';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';
import ChartSkeletonLoader from './ChartSkeletonLoader';
import FullscreenCandlestickModal from './FullscreenCandlestickModal';
import {
    parseTimestamp,
    formatCategoryDate,
    buildCandlestickData,
    buildTradeCandleMap,
    buildAnnotations,
    renderCandleTooltip,
    aggregateCandles
} from '../utils/candlestickUtils';

const ReactApexChart = dynamic(() => import('react-apexcharts'), {
    ssr: false,
    loading: () => <ChartSkeletonLoader type="candlestick" />
});

export default function BacktestCandlestickChart({
    results,
    roundTrips = [],
    symbol = 'EURUSD',
    interval = '15min',
    quantity = 0.01,
    capital = 10000
}) {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const isDark = theme !== 'light';
    const [mounted, setMounted] = useState(false);

    // Instrument metadata
    const symUpper = (symbol || 'EURUSD').toUpperCase();
    const isGold = symUpper.includes('XAU');
    const isJpy = symUpper.includes('JPY');
    const isForex = ['EURUSD', 'GBPUSD', 'AUDUSD', 'USDCAD', 'EURJPY', 'GBPJPY', 'NZDUSD', 'USDCHF'].includes(symUpper) || (!isGold && !symUpper.includes('BTC') && !symUpper.includes('ETH'));

    // Range state for zoom & pan (start and end indices into candleData - defaults to full dataset)
    const [range, setRange] = useState({ start: 0, end: 10000 });
    const rangeRef = useRef(range);
    rangeRef.current = range;

    const canvasWrapRef = useRef(null);
    const isDraggingRef = useRef(false);
    const startXRef = useRef(0);
    const startRangeRef = useRef({ start: 0, end: 10000 });
    const [isPanning, setIsPanning] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [showMarkers, setShowMarkers] = useState(true);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Build Candlestick Series (Continuous without weekend/calendar dead spaces)
    const candleData = useMemo(() => {
        return buildCandlestickData(results, roundTrips, symbol, interval);
    }, [results, roundTrips, symbol, interval]);

    const candleDataRef = useRef(candleData);
    candleDataRef.current = candleData;

    // Default view: load ALL candles & ALL trades across the backtest
    useEffect(() => {
        if (candleData && candleData.length > 0) {
            const total = candleData.length;
            const initial = {
                start: 0,
                end: total
            };
            setRange(initial);
            rangeRef.current = initial;
        }
    }, [candleData]);

    // Pre-index trades with parsed timestamps for lookup
    const parsedTrips = useMemo(() => {
        const safeTrips = Array.isArray(roundTrips) ? roundTrips : [];
        return safeTrips.map((t, idx) => ({
            ...t,
            index: idx + 1,
            entryTs: t.entryDate ? parseTimestamp(t.entryDate) : null,
            exitTs: t.exitDate ? parseTimestamp(t.exitDate) : null,
            pnlNum: Number(t.pnl) || 0
        }));
    }, [roundTrips]);

    // Active visible window of candles
    const visibleCandles = useMemo(() => {
        if (!candleData || candleData.length === 0) return [];
        const s = Math.max(0, Math.min(candleData.length - 1, range.start));
        const e = Math.max(s + 5, Math.min(candleData.length, range.end));
        return candleData.slice(s, e);
    }, [candleData, range]);

    // Rendered candles for ApexCharts SVG DOM optimization (capped at 200 bars for buttery 60fps)
    const renderedCandles = useMemo(() => {
        return aggregateCandles(visibleCandles, 200);
    }, [visibleCandles]);

    // Dynamic Y-axis min/max computed from rendered candles so candlesticks fill vertical height comfortably
    const yaxisBounds = useMemo(() => {
        if (!renderedCandles || renderedCandles.length === 0) {
            return { min: undefined, max: undefined };
        }
        let minPrice = Infinity;
        let maxPrice = -Infinity;

        for (let i = 0; i < renderedCandles.length; i++) {
            const y = renderedCandles[i].y;
            if (Array.isArray(y) && y.length >= 4) {
                // y is [open, high, low, close]
                const h = Number(y[1]);
                const l = Number(y[2]);
                if (!isNaN(h) && h > maxPrice) maxPrice = h;
                if (!isNaN(l) && l < minPrice) minPrice = l;
            }
        }

        if (minPrice === Infinity || maxPrice === -Infinity || maxPrice <= minPrice) {
            return { min: undefined, max: undefined };
        }

        const span = maxPrice - minPrice;
        // 8% padding so candles occupy ~85% of chart height with clean headroom/footroom for trade arrows
        const pad = Math.max(span * 0.08, minPrice * 0.0005);

        return {
            min: Number((minPrice - pad).toFixed(4)),
            max: Number((maxPrice + pad).toFixed(4))
        };
    }, [renderedCandles]);


    // Smooth rAF-throttled range updates to guarantee 60fps pan/zoom without event-loop starvation
    const rafIdRef = useRef(null);
    const pendingRangeRef = useRef(null);

    const updateRangeSmooth = useCallback((next) => {
        pendingRangeRef.current = next;
        rangeRef.current = next;
        if (!rafIdRef.current) {
            rafIdRef.current = requestAnimationFrame(() => {
                if (pendingRangeRef.current) {
                    setRange(pendingRangeRef.current);
                }
                rafIdRef.current = null;
            });
        }
    }, []);

    useEffect(() => {
        return () => {
            if (rafIdRef.current) {
                cancelAnimationFrame(rafIdRef.current);
            }
        };
    }, []);

    // Wheel zoom handler: cursor-centered zoom in / out
    useEffect(() => {
        const el = canvasWrapRef.current;
        if (!el) return;

        const handleWheel = (e) => {
            const data = candleDataRef.current;
            if (!data || data.length <= 10) return;

            // Allow natural, buttery-smooth page scrolling when scrolling vertically without Ctrl/Cmd
            if (!e.ctrlKey && !e.metaKey) {
                // If horizontal gesture, pan the chart horizontally
                if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
                    e.preventDefault();
                    e.stopPropagation();
                    const total = data.length;
                    const cur = rangeRef.current;
                    const curLen = cur.end - cur.start;
                    const shift = Math.round(e.deltaX > 0 ? Math.max(1, curLen * 0.05) : -Math.max(1, curLen * 0.05));
                    let newStart = cur.start + shift;
                    if (newStart < 0) newStart = 0;
                    if (newStart + curLen > total) newStart = total - curLen;
                    updateRangeSmooth({ start: newStart, end: newStart + curLen });
                }
                // Do not preventDefault or stopPropagation - let the right panel scroll naturally
                return;
            }

            // Ctrl/Cmd + Wheel or Trackpad Pinch: Zoom the chart
            e.preventDefault();
            e.stopPropagation();

            const total = data.length;
            const cur = rangeRef.current;
            const curLen = cur.end - cur.start;

            // Anchor ratio from mouse X coordinate relative to chart element
            const rect = el.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const ratio = Math.max(0, Math.min(1, mouseX / rect.width));

            // Zoom in: deltaY < 0 (fewer bars), Zoom out: deltaY > 0 (more bars)
            const zoomFactor = e.deltaY < 0 ? 0.8 : 1.25;
            const MIN_CANDLES = 12;
            const MAX_CANDLES = total;

            let newLen = Math.round(curLen * zoomFactor);
            if (newLen < MIN_CANDLES) newLen = MIN_CANDLES;
            if (newLen > MAX_CANDLES) newLen = MAX_CANDLES;

            if (newLen === curLen && (curLen === MIN_CANDLES || curLen === MAX_CANDLES)) {
                return;
            }

            // Keep anchor index stationary under cursor
            const anchorIdx = cur.start + ratio * curLen;
            let newStart = Math.round(anchorIdx - ratio * newLen);
            let newEnd = newStart + newLen;

            if (newStart < 0) {
                newStart = 0;
                newEnd = Math.min(total, newStart + newLen);
            }
            if (newEnd > total) {
                newEnd = total;
                newStart = Math.max(0, newEnd - newLen);
            }

            const next = { start: newStart, end: newEnd };
            updateRangeSmooth(next);
        };

        el.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            el.removeEventListener('wheel', handleWheel);
        };
    }, [updateRangeSmooth]);

    // Global mouseup / mousemove listener for smooth panning
    useEffect(() => {
        const onGlobalMouseMove = (e) => {
            if (!isDraggingRef.current || !canvasWrapRef.current) return;
            const data = candleDataRef.current;
            if (!data || data.length <= 0) return;

            const dx = e.clientX - startXRef.current;
            const total = data.length;
            const curLen = startRangeRef.current.end - startRangeRef.current.start;
            const rect = canvasWrapRef.current.getBoundingClientRect();
            const candlePxWidth = Math.max(1, rect.width / curLen);
            const candleShift = Math.round(-dx / candlePxWidth);

            let newStart = startRangeRef.current.start + candleShift;
            if (newStart < 0) newStart = 0;
            if (newStart + curLen > total) newStart = total - curLen;

            const next = { start: newStart, end: newStart + curLen };
            updateRangeSmooth(next);
        };

        const onGlobalMouseUp = () => {
            if (isDraggingRef.current) {
                isDraggingRef.current = false;
                setIsPanning(false);
            }
        };

        window.addEventListener('mousemove', onGlobalMouseMove);
        window.addEventListener('mouseup', onGlobalMouseUp);
        return () => {
            window.removeEventListener('mousemove', onGlobalMouseMove);
            window.removeEventListener('mouseup', onGlobalMouseUp);
        };
    }, [updateRangeSmooth]);

    const handleMouseDown = (e) => {
        if (e.button !== 0) return;
        if (!candleData || candleData.length === 0) return;
        isDraggingRef.current = true;
        startXRef.current = e.clientX;
        startRangeRef.current = { ...rangeRef.current };
        setIsPanning(true);
    };

    const handleTouchStart = (e) => {
        if (!candleData || candleData.length === 0 || e.touches.length !== 1) return;
        isDraggingRef.current = true;
        startXRef.current = e.touches[0].clientX;
        startRangeRef.current = { ...rangeRef.current };
        setIsPanning(true);
    };

    const handleTouchMove = (e) => {
        if (!isDraggingRef.current || !canvasWrapRef.current || e.touches.length !== 1) return;
        const data = candleDataRef.current;
        if (!data || data.length <= 0) return;

        const dx = e.touches[0].clientX - startXRef.current;
        const total = data.length;
        const curLen = startRangeRef.current.end - startRangeRef.current.start;
        const rect = canvasWrapRef.current.getBoundingClientRect();
        const candlePxWidth = Math.max(1, rect.width / curLen);
        const candleShift = Math.round(-dx / candlePxWidth);

        let newStart = startRangeRef.current.start + candleShift;
        if (newStart < 0) newStart = 0;
        if (newStart + curLen > total) newStart = total - curLen;

        const next = { start: newStart, end: newStart + curLen };
        updateRangeSmooth(next);
    };

    const handleTouchEnd = () => {
        if (isDraggingRef.current) {
            isDraggingRef.current = false;
            setIsPanning(false);
        }
    };

    const intervalMs = useMemo(() => {
        const intvClean = (interval || '').toLowerCase().trim();
        if (intvClean === '1min' || intvClean === '1m') return 60 * 1000;
        if (intvClean === '5min' || intvClean === '5m') return 5 * 60 * 1000;
        if (intvClean === '15min' || intvClean === '15m') return 15 * 60 * 1000;
        if (intvClean === '30min' || intvClean === '30m') return 30 * 60 * 1000;
        if (intvClean === '60min' || intvClean === '1h' || intvClean === '1hour') return 60 * 60 * 1000;
        if (intvClean === '4h' || intvClean === '4hour') return 4 * 3600 * 1000;
        if (intvClean === '1d' || intvClean === '1day' || intvClean === 'day') return 24 * 3600 * 1000;
        return 30 * 60 * 1000;
    }, [interval]);

    const effectiveIntervalMs = useMemo(() => {
        if (!visibleCandles || visibleCandles.length <= 200) return intervalMs;
        const factor = Math.ceil(visibleCandles.length / 200);
        return intervalMs * factor;
    }, [visibleCandles, intervalMs]);

    // Pre-indexes all trades against rendered candles: runs ONCE on data change, O(1) in tooltip & markers
    const tradeCandleMap = useMemo(() => {
        return buildTradeCandleMap(renderedCandles, parsedTrips, effectiveIntervalMs);
    }, [renderedCandles, parsedTrips, effectiveIntervalMs]);

    // Build Annotations with strict safety cap (max 60 markers to guarantee 60fps & prevent browser freezing)
    const annotations = useMemo(() => {
        return buildAnnotations({
            visibleCandles: renderedCandles,
            tradeMap: tradeCandleMap,
            maxMarkers: 500
        });
    }, [renderedCandles, tradeCandleMap]);

    const chartOptions = useMemo(() => ({
        chart: {
            type: 'candlestick',
            height: 380,
            background: 'transparent',
            autoScaleYaxis: false,
            zoom: {
                enabled: false // Managed custom range for high responsiveness & precision
            },
            toolbar: {
                show: false
            },
            animations: {
                enabled: false
            }
        },
        legend: {
            show: false
        },
        theme: {
            mode: isDark ? 'dark' : 'light'
        },
        plotOptions: {
            candlestick: {
                colors: {
                    upward: '#10B981',
                    downward: '#EF4444'
                },
                wick: {
                    useFillColor: true
                }
            }
        },
        xaxis: {
            type: 'category',
            tickPlacement: 'on',
            tickAmount: 8,
            crosshairs: {
                show: true,
                width: 1,
                position: 'back',
                opacity: 0.85,
                stroke: {
                    color: isDark ? 'rgba(24, 201, 139, 0.45)' : 'rgba(0, 0, 0, 0.3)',
                    width: 1,
                    dashArray: 3
                }
            },
            labels: {
                rotate: 0,
                hideOverlappingLabels: true,
                showDuplicates: false,
                style: {
                    colors: isDark ? '#94A3B8' : '#334155',
                    fontSize: '10px',
                    fontWeight: 600
                },
                formatter: (val, timestamp, opts) => {
                    if (!val) return '';
                    const total = renderedCandles.length;
                    if (total <= 12) return val;
                    const step = Math.max(1, Math.floor(total / 8));
                    const idx = opts?.i != null ? opts.i : -1;
                    if (idx >= 0 && idx % step !== 0 && idx !== total - 1) {
                        return '';
                    }
                    return val;
                }
            },
            axisBorder: {
                show: true,
                color: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'
            },
            axisTicks: {
                show: false
            }
        },
        yaxis: {
            min: yaxisBounds.min,
            max: yaxisBounds.max,
            forceNiceScale: false,
            decimalsInFloat: isGold || isJpy || (yaxisBounds.min && yaxisBounds.min >= 100) ? 2 : 5,
            tooltip: {
                enabled: true
            },
            crosshairs: {
                show: true,
                position: 'back',
                stroke: {
                    color: isDark ? 'rgba(24, 201, 139, 0.45)' : 'rgba(0, 0, 0, 0.3)',
                    width: 1,
                    dashArray: 3
                }
            },
            labels: {
                style: {
                    colors: isDark ? '#94A3B8' : '#334155',
                    fontSize: '10px',
                    fontWeight: 600
                },
                formatter: (val) => {
                    if (typeof val !== 'number' || isNaN(val)) return '';
                    return val >= 100 ? val.toFixed(2) : val.toFixed(5);
                }
            }
        },
        grid: {
            borderColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)',
            strokeDashArray: 3,
            xaxis: {
                lines: {
                    show: false
                }
            },
            yaxis: {
                lines: {
                    show: true
                }
            }
        },
        annotations: showMarkers ? annotations : { xaxis: [], yaxis: [], points: [] },
        tooltip: {
            theme: isDark ? 'dark' : 'light',
            custom: function ({ seriesIndex, dataPointIndex, w }) {
                return renderCandleTooltip({
                    seriesIndex,
                    dataPointIndex,
                    w,
                    isDark,
                    visibleCandles: renderedCandles,
                    tradeMap: tradeCandleMap,
                    parsedTrips,
                    intervalMs: effectiveIntervalMs
                });
            }
        }
    }), [isDark, renderedCandles, annotations, showMarkers, tradeCandleMap, parsedTrips, effectiveIntervalMs, yaxisBounds, isGold, isJpy]);

    const series = useMemo(() => [
        {
            name: t('strategyStudio.backtestCandlestickChart.seriesPrice', '{{symbol}} Price', { symbol }),
            data: renderedCandles
        }
    ], [symbol, renderedCandles, t]);

    // Compute Position Sizing Metrics dynamically
    const assumptions = results?.stats?.backtest_assumptions || {};
    const baseCurr = symUpper.slice(0, 3) || (isGold ? 'XAU' : 'EUR');
    const quoteCurr = symUpper.length >= 6 ? symUpper.slice(3, 6) : 'USD';

    const lotUnits = Number(assumptions.contract_size || (isGold ? 100 : 100000));
    const positionUnits = Number(quantity) * lotUnits;
    const unitLabel = isGold ? 'oz' : baseCurr;

    const tpPts = Number(
        results?.stats?.target_points ??
        results?.exit_conditions?.target ??
        results?.stats?.backtest_assumptions?.tp_points ??
        results?.executed_payload?.exit_conditions?.target ??
        500
    );
    const slPts = Number(
        results?.stats?.stoploss_points ??
        results?.exit_conditions?.stoploss ??
        results?.stats?.backtest_assumptions?.sl_points ??
        results?.executed_payload?.exit_conditions?.stoploss ??
        250
    );
    const pipFactor = isJpy ? 100 : 10;
    const tpPips = (tpPts / pipFactor).toFixed(isGold ? 0 : 1).replace('.0', '');
    const slPips = (slPts / pipFactor).toFixed(isGold ? 0 : 1).replace('.0', '');

    const lastPrice = candleData && candleData.length > 0 ? candleData[candleData.length - 1].y[3] : (isGold ? 2300 : 1.08);
    const nominalValue = positionUnits * (isGold ? lastPrice : 1);
    const leverage = ((nominalValue) / (Number(capital) || 10000)).toFixed(2);


    return (
        <div className={styles.candlestickChartCard}>
            {/* Top Position Sizing Summary Banner */}
            <div className={styles.positionSizingRibbon}>
                <div className={styles.sizingTag}>
                    <span className={styles.sizingDot} />
                    <span>{t('strategyStudio.backtestCandlestickChart.positionSizing', 'POSITION SIZING')}</span>
                </div>
                <div className={styles.sizingItem}>
                    <span className={styles.badgeSymbolSmall}>{symbol}</span>
                </div>
                <div className={styles.sizingItem}>
                    <strong>{t('strategyStudio.backtestCandlestickChart.lots', '{{n}} Lots', { n: quantity })}</strong> ({formatNumber(positionUnits, { maximumFractionDigits: 2 })} {unitLabel})
                </div>
                <div className={styles.sizingDivider} />
                <div className={styles.sizingItem}>
                    {t('strategyStudio.backtestCandlestickChart.oneLotEquals', '1 Lot =')} {formatNumber(lotUnits)} {unitLabel}
                </div>
                <div className={styles.sizingDivider} />
                <div className={styles.sizingItem}>
                    {t('strategyStudio.backtestCandlestickChart.lev', 'Lev:')} <strong style={{ color: '#10B981' }}>{leverage}x</strong>
                </div>
                <div className={styles.sizingDivider} />
                <div className={styles.sizingItem}>
                    {t('strategyStudio.backtestCandlestickChart.tp', 'TP:')} <strong style={{ color: '#10B981' }}>{t('strategyStudio.backtestCandlestickChart.ptsPips', '{{pts}} pts ({{pips}} pips)', { pts: tpPts, pips: tpPips })}</strong>
                </div>
                <div className={styles.sizingDivider} />
                <div className={styles.sizingItem}>
                    {t('strategyStudio.backtestCandlestickChart.sl', 'SL:')} <strong style={{ color: '#EF4444' }}>{t('strategyStudio.backtestCandlestickChart.ptsPips', '{{pts}} pts ({{pips}} pips)', { pts: slPts, pips: slPips })}</strong>
                </div>
                <div className={styles.sizingDivider} />
                <div className={styles.sizingItem}>
                    {t('strategyStudio.backtestCandlestickChart.pnl', 'P&L:')} <strong>{quoteCurr}</strong>
                </div>
                <button
                    type="button"
                    className={styles.chartExpandCornerBtn}
                    onClick={() => setIsFullscreen(true)}
                    title={t('strategyStudio.backtestCandlestickChart.openFullscreen', 'Open Fullscreen Chart')}
                    aria-label={t('strategyStudio.backtestCandlestickChart.openFullscreen', 'Open Fullscreen Chart')}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="15 3 21 3 21 9" />
                        <polyline points="9 21 3 21 3 15" />
                        <line x1="21" y1="3" x2="14" y2="10" />
                        <line x1="3" y1="21" x2="10" y2="14" />
                    </svg>
                </button>
            </div>

            {/* Candlestick Chart Header */}
            <div className={styles.chartCardHeaderRow}>
                <div className={styles.chartTitleGroup}>
                    <div className={styles.liveIndicatorPulse} />
                    <h3>{t('strategyStudio.backtestCandlestickChart.marketData', 'Market Data & Executions')}</h3>
                    <span className={styles.chartSubBadge}>{t('strategyStudio.backtestCandlestickChart.chartSubtitle', 'Candlestick Chart with Entry/Exit Markers')}</span>
                </div>
            </div>

            {/* ApexCharts Candlestick Stage with Crosshair & Drag-to-Pan */}
            <div 
                ref={canvasWrapRef}
                className={`${styles.candlestickCanvasWrap} ${isPanning ? styles.isPanning : ''}`}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
            >
                {!mounted || !candleData || candleData.length === 0 ? (
                    <ChartSkeletonLoader
                        type="candlestick"
                        symbol={symbol}
                        interval={interval}
                    />
                ) : (
                    <ReactApexChart
                        key={`${symbol}_${interval}_${theme}`}
                        options={chartOptions}
                        series={series}
                        type="candlestick"
                        height={380}
                    />
                )}
            </div>
            <FullscreenCandlestickModal
                isOpen={isFullscreen}
                onClose={() => setIsFullscreen(false)}
                symbol={symbol}
                interval={interval}
                quantity={quantity}
                positionUnits={positionUnits}
                unitLabel={unitLabel}
                leverage={leverage}
                tpPts={tpPts}
                tpPips={tpPips}
                slPts={slPts}
                slPips={slPips}
                quoteCurr={quoteCurr}
                candleData={candleData}
                renderedCandles={renderedCandles}
                range={range}
                onRangeChange={updateRangeSmooth}
                annotations={annotations}
                yaxisBounds={yaxisBounds}
                isDark={isDark}
                isGold={isGold}
                isJpy={isJpy}
                parsedTrips={parsedTrips}
                tradeCandleMap={tradeCandleMap}
                effectiveIntervalMs={effectiveIntervalMs}
                showMarkers={showMarkers}
                onToggleMarkers={() => setShowMarkers((prev) => !prev)}
                theme={theme}
            />
        </div>
    );
}
