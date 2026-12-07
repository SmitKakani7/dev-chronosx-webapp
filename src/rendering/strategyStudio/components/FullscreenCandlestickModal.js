'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import styles from '../styles/strategyStudio.module.scss';
import ChartSkeletonLoader from './ChartSkeletonLoader';
import { renderCandleTooltip } from '../utils/candlestickUtils';

const ReactApexChart = dynamic(() => import('react-apexcharts'), {
    ssr: false,
    loading: () => <ChartSkeletonLoader type="candlestick" />
});

export default function FullscreenCandlestickModal({
    isOpen,
    onClose,
    symbol,
    interval,
    quantity,
    positionUnits,
    unitLabel,
    leverage,
    tpPts,
    tpPips,
    slPts,
    slPips,
    quoteCurr,
    candleData = [],
    renderedCandles = [],
    range,
    onRangeChange,
    annotations,
    yaxisBounds,
    isDark,
    isGold,
    isJpy,
    parsedTrips,
    tradeCandleMap,
    effectiveIntervalMs,
    showMarkers = true,
    onToggleMarkers,
    theme,
}) {
    const stageRef = useRef(null);
    const isDraggingRef = useRef(false);
    const startXRef = useRef(0);
    const startRangeRef = useRef(range);
    const rangeRef = useRef(range);
    rangeRef.current = range;
    const candleDataRef = useRef(candleData);
    candleDataRef.current = candleData;
    const [isPanning, setIsPanning] = useState(false);
    const [chartHeight, setChartHeight] = useState(600);

    // Compute dynamic chart height from viewport
    useEffect(() => {
        if (!isOpen) return;
        const updateHeight = () => {
            setChartHeight(Math.max(360, window.innerHeight - 170));
        };
        updateHeight();
        window.addEventListener('resize', updateHeight);
        return () => window.removeEventListener('resize', updateHeight);
    }, [isOpen]);

    // Close on Escape
    useEffect(() => {
        if (!isOpen) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [isOpen, onClose]);

    // Direct wheel zoom + horizontal pan inside fullscreen stage
    useEffect(() => {
        if (!isOpen) return;
        const el = stageRef.current;
        if (!el) return;

        const handleWheel = (e) => {
            const data = candleDataRef.current;
            if (!data || data.length <= 10) return;
            e.preventDefault();
            e.stopPropagation();

            const total = data.length;
            const cur = rangeRef.current;
            const curLen = cur.end - cur.start;

            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
                const shift = Math.round(e.deltaX > 0 ? Math.max(1, curLen * 0.06) : -Math.max(1, curLen * 0.06));
                let newStart = Math.max(0, Math.min(total - curLen, cur.start + shift));
                onRangeChange({ start: newStart, end: newStart + curLen });
                return;
            }

            const rect = el.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            const zoomFactor = e.deltaY < 0 ? 0.8 : 1.25;
            const MIN_CANDLES = 12;
            let newLen = Math.max(MIN_CANDLES, Math.min(total, Math.round(curLen * zoomFactor)));
            if (newLen === curLen) return;

            const anchorIdx = cur.start + ratio * curLen;
            let newStart = Math.round(anchorIdx - ratio * newLen);
            let newEnd = newStart + newLen;
            if (newStart < 0) {
                newStart = 0;
                newEnd = Math.min(total, newLen);
            }
            if (newEnd > total) {
                newEnd = total;
                newStart = Math.max(0, total - newLen);
            }
            onRangeChange({ start: newStart, end: newEnd });
        };

        el.addEventListener('wheel', handleWheel, { passive: false });
        return () => el.removeEventListener('wheel', handleWheel);
    }, [isOpen, onRangeChange]);

    // Drag-to-pan in fullscreen stage
    useEffect(() => {
        if (!isOpen) return;
        const onMove = (e) => {
            if (!isDraggingRef.current || !stageRef.current) return;
            const data = candleDataRef.current;
            if (!data || data.length === 0) return;
            const dx = e.clientX - startXRef.current;
            const curLen = startRangeRef.current.end - startRangeRef.current.start;
            const rect = stageRef.current.getBoundingClientRect();
            const candlePx = Math.max(1, rect.width / curLen);
            const shift = Math.round(-dx / candlePx);
            let newStart = Math.max(0, Math.min(data.length - curLen, startRangeRef.current.start + shift));
            onRangeChange({ start: newStart, end: newStart + curLen });
        };
        const onUp = () => {
            if (isDraggingRef.current) {
                isDraggingRef.current = false;
                setIsPanning(false);
            }
        };
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
        return () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
        };
    }, [isOpen, onRangeChange]);

    const handleZoom = useCallback((factor) => {
        const total = candleData.length;
        if (total <= 12) return;
        const curLen = range.end - range.start;
        const newLen = Math.max(12, Math.min(total, Math.round(curLen * factor)));
        const center = range.start + curLen / 2;
        let newStart = Math.round(center - newLen / 2);
        let newEnd = newStart + newLen;
        if (newStart < 0) {
            newStart = 0;
            newEnd = Math.min(total, newLen);
        }
        if (newEnd > total) {
            newEnd = total;
            newStart = Math.max(0, total - newLen);
        }
        onRangeChange({ start: newStart, end: newEnd });
    }, [candleData.length, range, onRangeChange]);

    const handlePanStep = useCallback((dir) => {
        const total = candleData.length;
        const curLen = range.end - range.start;
        const step = Math.max(2, Math.round(curLen * 0.2)) * dir;
        let newStart = Math.max(0, Math.min(total - curLen, range.start + step));
        onRangeChange({ start: newStart, end: newStart + curLen });
    }, [candleData.length, range, onRangeChange]);

    const handleReset = useCallback(() => {
        onRangeChange({ start: 0, end: candleData.length || 10000 });
    }, [candleData.length, onRangeChange]);

    const chartOptions = useMemo(() => ({
        chart: {
            type: 'candlestick',
            height: chartHeight,
            background: 'transparent',
            autoScaleYaxis: false,
            zoom: { enabled: false },
            toolbar: {
                show: true,
                tools: {
                    download: true,
                    selection: false,
                    zoom: false,
                    zoomin: false,
                    zoomout: false,
                    pan: false,
                    reset: false,
                },
            },
            animations: { enabled: false },
        },
        legend: { show: false },
        theme: { mode: isDark ? 'dark' : 'light' },
        plotOptions: {
            candlestick: {
                colors: { upward: '#10B981', downward: '#EF4444' },
                wick: { useFillColor: true },
            },
        },
        xaxis: {
            type: 'category',
            tickPlacement: 'on',
            tickAmount: 12,
            crosshairs: {
                show: true,
                width: 1,
                position: 'back',
                opacity: 0.85,
                stroke: {
                    color: isDark ? 'rgba(24, 201, 139, 0.45)' : 'rgba(0, 0, 0, 0.3)',
                    width: 1,
                    dashArray: 3,
                },
            },
            labels: {
                rotate: 0,
                hideOverlappingLabels: true,
                showDuplicates: false,
                style: {
                    colors: isDark ? '#94A3B8' : '#334155',
                    fontSize: '11px',
                    fontWeight: 600,
                },
                formatter: (val, timestamp, opts) => {
                    if (!val) return '';
                    const total = renderedCandles.length;
                    if (total <= 14) return val;
                    const step = Math.max(1, Math.floor(total / 12));
                    const idx = opts?.i != null ? opts.i : -1;
                    if (idx >= 0 && idx % step !== 0 && idx !== total - 1) return '';
                    return val;
                },
            },
            axisBorder: { show: true, color: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)' },
            axisTicks: { show: false },
        },
        yaxis: {
            min: yaxisBounds.min,
            max: yaxisBounds.max,
            forceNiceScale: false,
            decimalsInFloat: isGold || isJpy || (yaxisBounds.min && yaxisBounds.min >= 100) ? 2 : 5,
            tooltip: { enabled: true },
            crosshairs: {
                show: true,
                position: 'back',
                stroke: {
                    color: isDark ? 'rgba(24, 201, 139, 0.45)' : 'rgba(0, 0, 0, 0.3)',
                    width: 1,
                    dashArray: 3,
                },
            },
            labels: {
                style: {
                    colors: isDark ? '#94A3B8' : '#334155',
                    fontSize: '11px',
                    fontWeight: 600,
                },
                formatter: (val) => {
                    if (typeof val !== 'number' || isNaN(val)) return '';
                    return val >= 100 ? val.toFixed(2) : val.toFixed(5);
                },
            },
        },
        grid: {
            borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)',
            strokeDashArray: 3,
            xaxis: { lines: { show: false } },
            yaxis: { lines: { show: true } },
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
                    intervalMs: effectiveIntervalMs,
                });
            },
        },
    }), [chartHeight, isDark, renderedCandles, annotations, showMarkers, tradeCandleMap, parsedTrips, effectiveIntervalMs, yaxisBounds, isGold, isJpy]);

    const series = useMemo(() => [{ name: `${symbol} Price`, data: renderedCandles }], [symbol, renderedCandles]);

    if (!isOpen || typeof document === 'undefined') return null;

    const visibleCount = Math.max(0, Math.min(candleData.length, range.end) - Math.max(0, range.start));

    return createPortal(
        <div
            className={styles.fullscreenChartOverlay}
            data-lenis-prevent="true"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className={styles.fullscreenChartDialog}>
                <div className={styles.fullscreenChartHeader}>
                    <div className={styles.fullscreenChartTitleRow}>
                        <span className={styles.badgeSymbolSmall}>{symbol}</span>
                        <span className={styles.fullscreenIntervalBadge}>{interval}</span>
                        <h3>Market Data &amp; Executions</h3>
                        <span className={styles.fullscreenMetaText}>
                            {quantity} Lots ({positionUnits.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unitLabel}) · Lev {leverage}x · TP {tpPts} pts ({tpPips} pips) · SL {slPts} pts ({slPips} pips) · P&amp;L: {quoteCurr}
                        </span>
                    </div>

                    <div className={styles.fullscreenControlsBar}>
                        <span className={styles.fullscreenBarCount}>
                            {visibleCount} / {candleData.length} bars
                        </span>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handlePanStep(-1)} title="Pan Left">
                            ←
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handlePanStep(1)} title="Pan Right">
                            →
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handleZoom(0.75)} title="Zoom In">
                            +
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handleZoom(1.33)} title="Zoom Out">
                            −
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={handleReset} title="Reset Zoom">
                            Reset
                        </button>
                        <button
                            type="button"
                            className={`${styles.chartCtrlBtn} ${showMarkers ? styles.chartCtrlBtnActive : ''}`}
                            onClick={onToggleMarkers}
                            title="Toggle Entry/Exit Markers"
                        >
                            Markers: {showMarkers ? 'On' : 'Off'}
                        </button>
                        <button type="button" className={styles.fullscreenCloseBtn} onClick={onClose} title="Close Fullscreen (Esc)">
                            ✕
                        </button>
                    </div>
                </div>

                <div
                    ref={stageRef}
                    className={`${styles.fullscreenChartStage} ${isPanning ? styles.isPanning : ''}`}
                    onMouseDown={(e) => {
                        if (e.button !== 0 || candleData.length === 0) return;
                        isDraggingRef.current = true;
                        startXRef.current = e.clientX;
                        startRangeRef.current = { ...rangeRef.current };
                        setIsPanning(true);
                    }}
                >
                    <ReactApexChart
                        key={`fs_${symbol}_${interval}_${theme}_${chartHeight}`}
                        options={chartOptions}
                        series={series}
                        type="candlestick"
                        height={chartHeight}
                    />
                </div>
            </div>
        </div>,
        document.body
    );
}
