'use client';

import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import styles from '../styles/strategyStudio.module.scss';
import { formatCategoryDate } from '../utils/candlestickUtils';
import { useLanguage } from '@/context/LanguageContext';
import { formatNumber } from '@/lib/i18n';

// O(log N) binary search for nearest candle index within [firstTs - tol, lastTs + tol]
function findCandleIndexInRange(candles, targetTs, toleranceMs) {
    const n = candles.length;
    if (n === 0 || !targetTs) return -1;
    if (targetTs < candles[0].ts - toleranceMs || targetTs > candles[n - 1].ts + toleranceMs) {
        return -1;
    }
    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        const t = candles[mid].ts;
        if (t === targetTs) return mid;
        if (t < targetTs) lo = mid + 1;
        else hi = mid - 1;
    }
    const idxA = Math.min(n - 1, Math.max(0, lo));
    const idxB = Math.min(n - 1, Math.max(0, hi));
    const diffA = Math.abs(candles[idxA].ts - targetTs);
    const diffB = Math.abs(candles[idxB].ts - targetTs);
    return diffA <= diffB ? idxA : idxB;
}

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
    isDark,
    isGold,
    isJpy,
    parsedTrips = [],
    effectiveIntervalMs = 15 * 60 * 1000,
    showMarkers = true,
    onToggleMarkers,
}) {
    const { t: tx } = useLanguage();
    const canvasRef = useRef(null);
    const stageRef = useRef(null);
    const [range, setRange] = useState({ start: 0, end: 1500 });
    const rangeRef = useRef(range);
    rangeRef.current = range;

    const hoverIdxRef = useRef(-1);
    const hoverPosRef = useRef(null);
    const [hoverInfo, setHoverInfo] = useState(null);
    const isDraggingRef = useRef(false);
    const dragStartXRef = useRef(0);
    const dragStartRangeRef = useRef({ start: 0, end: 1500 });
    const [isPanning, setIsPanning] = useState(false);

    const priceDecimals = isGold || isJpy ? 2 : 5;

    // Reset range when modal opens or candleData changes
    useEffect(() => {
        if (isOpen && candleData.length > 0) {
            const next = { start: 0, end: candleData.length };
            setRange(next);
            rangeRef.current = next;
        }
    }, [isOpen, candleData]);

    // Map all in-range trades to candle indices in O(M log N); max 1 entry & 1 exit arrow per bar (no vertical stacking)
    const { barTradesMap, mappedTradeCount } = useMemo(() => {
        const map = new Map();
        if (!candleData || candleData.length === 0 || !parsedTrips || parsedTrips.length === 0) {
            return { barTradesMap: map, mappedTradeCount: 0 };
        }
        const tol = Math.max(effectiveIntervalMs * 1.5, 60 * 1000);
        let mapped = 0;

        const addToBar = (idx, info) => {
            let bucket = map.get(idx);
            if (!bucket) {
                bucket = { hasEntry: false, hasExit: false, entryShort: false, exitShort: false, items: [] };
                map.set(idx, bucket);
            }
            bucket.items.push(info);
            if (info.kind === 'ENTRY') {
                bucket.hasEntry = true;
                bucket.entryShort = info.side === 'SHORT';
            } else {
                bucket.hasExit = true;
                bucket.exitShort = info.isShort;
            }
        };

        for (let i = 0; i < parsedTrips.length; i++) {
            const tr = parsedTrips[i];
            const isShort = String(tr.side || '').toUpperCase().includes('SELL') || String(tr.side || '').toUpperCase().includes('SHORT');
            let anyMapped = false;

            if (tr.entryTs) {
                const idx = findCandleIndexInRange(candleData, tr.entryTs, tol);
                if (idx >= 0) {
                    anyMapped = true;
                    addToBar(idx, {
                        kind: 'ENTRY',
                        index: tr.index,
                        side: isShort ? 'SHORT' : 'LONG',
                        price: tr.entryPrice,
                    });
                }
            }
            if (tr.exitTs) {
                const idx = findCandleIndexInRange(candleData, tr.exitTs, tol);
                if (idx >= 0) {
                    anyMapped = true;
                    addToBar(idx, {
                        kind: 'EXIT',
                        index: tr.index,
                        isShort,
                        pnl: Number(tr.pnlNum || 0),
                        isWin: Number(tr.pnlNum || 0) >= 0,
                        price: tr.exitPrice,
                    });
                }
            }
            if (anyMapped) mapped++;
        }

        return { barTradesMap: map, mappedTradeCount: mapped };
    }, [candleData, parsedTrips, effectiveIntervalMs]);

    // Close on Escape
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    // Smooth rAF range setter
    const rafRef = useRef(null);
    const drawChartRef = useRef(null);

    const applyRange = useCallback((next) => {
        rangeRef.current = next;
        setRange(next);
    }, []);

    // Draw custom HTML5 Canvas candlestick chart (O(visibleBars))
    const drawChart = useCallback(() => {
        const canvas = canvasRef.current;
        const stage = stageRef.current;
        if (!canvas || !stage || !candleData || candleData.length === 0) return;

        const dpr = window.devicePixelRatio || 1;
        const width = stage.clientWidth;
        const height = stage.clientHeight;
        if (width <= 0 || height <= 0) return;

        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
        }

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const padLeft = 12;
        const padRight = 74;
        const padTop = 18;
        const padBottom = 30;
        const plotW = Math.max(10, width - padLeft - padRight);
        const plotH = Math.max(10, height - padTop - padBottom);

        // Background
        ctx.fillStyle = isDark ? '#07100c' : '#ffffff';
        ctx.fillRect(0, 0, width, height);

        const s = Math.max(0, Math.min(candleData.length - 1, rangeRef.current.start));
        const e = Math.max(s + 1, Math.min(candleData.length, rangeRef.current.end));
        const count = e - s;

        let minP = Infinity;
        let maxP = -Infinity;
        for (let i = s; i < e; i++) {
            const y = candleData[i].y;
            if (y[1] > maxP) maxP = y[1];
            if (y[2] < minP) minP = y[2];
        }
        if (!isFinite(minP) || !isFinite(maxP) || maxP <= minP) {
            minP = 0;
            maxP = 1;
        }
        const span = maxP - minP;
        minP -= span * 0.08;
        maxP += span * 0.08;
        const pSpan = maxP - minP;
        const priceToY = (p) => padTop + ((maxP - p) / pSpan) * plotH;

        // Horizontal grid & Y-axis labels
        const gridRows = 6;
        ctx.lineWidth = 1;
        ctx.font = '600 10.5px sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        for (let r = 0; r <= gridRows; r++) {
            const yPos = Math.round(padTop + (plotH * r) / gridRows) + 0.5;
            ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)';
            ctx.beginPath();
            ctx.moveTo(padLeft, yPos);
            ctx.lineTo(padLeft + plotW, yPos);
            ctx.stroke();

            const priceVal = maxP - (pSpan * r) / gridRows;
            ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
            ctx.fillText(priceVal.toFixed(priceDecimals), padLeft + plotW + 8, yPos);
        }

        // X-axis vertical grid & labels
        const stepX = plotW / count;
        const labelTarget = Math.max(4, Math.floor(plotW / 120));
        const labelStep = Math.max(1, Math.ceil(count / labelTarget));
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        for (let i = 0; i < count; i += labelStep) {
            const xCenter = padLeft + (i + 0.5) * stepX;
            ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.04)';
            ctx.beginPath();
            ctx.moveTo(xCenter, padTop);
            ctx.lineTo(xCenter, padTop + plotH);
            ctx.stroke();

            const c = candleData[s + i];
            const lbl = c?.ts ? formatCategoryDate(c.ts) : (c?.dateLabel || '');
            ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
            ctx.fillText(lbl, xCenter, padTop + plotH + 8);
        }

        // Draw candles + trade arrows
        const bodyW = Math.max(1.5, Math.min(14, stepX * 0.68));
        const drawArrow = (cx, cy, dirUp, color) => {
            const headW = Math.max(6, Math.min(10, stepX * 0.55 + 5));
            const headH = Math.max(6, Math.min(9, stepX * 0.5 + 5.5));
            const stemH = Math.max(5, Math.min(8, stepX * 0.35 + 4.5));
            const tipY = cy;

            ctx.save();
            ctx.fillStyle = color;
            ctx.strokeStyle = isDark ? '#040a07' : '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.lineJoin = 'round';

            ctx.beginPath();
            if (dirUp) {
                const baseY = tipY + headH;
                ctx.moveTo(cx, tipY);
                ctx.lineTo(cx + headW * 0.6, baseY);
                ctx.lineTo(cx + headW * 0.22, baseY);
                ctx.lineTo(cx + headW * 0.22, baseY + stemH);
                ctx.lineTo(cx - headW * 0.22, baseY + stemH);
                ctx.lineTo(cx - headW * 0.22, baseY);
                ctx.lineTo(cx - headW * 0.6, baseY);
            } else {
                const baseY = tipY - headH;
                ctx.moveTo(cx, tipY);
                ctx.lineTo(cx + headW * 0.6, baseY);
                ctx.lineTo(cx + headW * 0.22, baseY);
                ctx.lineTo(cx + headW * 0.22, baseY - stemH);
                ctx.lineTo(cx - headW * 0.22, baseY - stemH);
                ctx.lineTo(cx - headW * 0.22, baseY);
                ctx.lineTo(cx - headW * 0.6, baseY);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.fill();
            ctx.restore();
        };

        for (let i = 0; i < count; i++) {
            const barIdx = s + i;
            const [open, high, low, close] = candleData[barIdx].y;
            const xCenter = padLeft + (i + 0.5) * stepX;
            const isUp = close >= open;
            const color = isUp ? '#10B981' : '#EF4444';

            const yHigh = priceToY(high);
            const yLow = priceToY(low);
            const yOpen = priceToY(open);
            const yClose = priceToY(close);

            // Wick
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(Math.round(xCenter) + 0.5, yHigh);
            ctx.lineTo(Math.round(xCenter) + 0.5, yLow);
            ctx.stroke();

            // Body
            const topY = Math.min(yOpen, yClose);
            const bodyH = Math.max(1.2, Math.abs(yClose - yOpen));
            ctx.fillStyle = color;
            ctx.fillRect(xCenter - bodyW / 2, topY, bodyW, bodyH);

            // Entry/Exit arrows (at most 1 entry + 1 exit per bar — never stacks)
            if (showMarkers) {
                const bucket = barTradesMap.get(barIdx);
                if (bucket) {
                    if (bucket.hasEntry) {
                        if (bucket.entryShort) {
                            drawArrow(xCenter, Math.max(padTop + 18, yHigh - 7), false, '#10B981');
                        } else {
                            drawArrow(xCenter, Math.min(padTop + plotH - 18, yLow + 7), true, '#10B981');
                        }
                    }
                    if (bucket.hasExit) {
                        if (bucket.exitShort) {
                            drawArrow(xCenter, Math.min(padTop + plotH - 18, yLow + 7), true, '#EF4444');
                        } else {
                            drawArrow(xCenter, Math.max(padTop + 18, yHigh - 7), false, '#EF4444');
                        }
                    }
                }
            }
        }

        // Crosshair
        const hIdx = hoverIdxRef.current;
        const hPos = hoverPosRef.current;
        if (hIdx >= s && hIdx < e && hPos) {
            const xCenter = padLeft + (hIdx - s + 0.5) * stepX;
            const yClamped = Math.max(padTop, Math.min(padTop + plotH, hPos.y));
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = 'rgba(24, 201, 139, 0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(xCenter, padTop);
            ctx.lineTo(xCenter, padTop + plotH);
            ctx.moveTo(padLeft, yClamped);
            ctx.lineTo(padLeft + plotW, yClamped);
            ctx.stroke();
            ctx.restore();

            // Right price tag
            const hoverPrice = maxP - ((yClamped - padTop) / plotH) * pSpan;
            ctx.fillStyle = '#18C98B';
            ctx.fillRect(padLeft + plotW + 2, yClamped - 9, padRight - 6, 18);
            ctx.fillStyle = '#03130d';
            ctx.font = '700 10.5px sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(hoverPrice.toFixed(priceDecimals), padLeft + plotW + 7, yClamped);
        }
    }, [candleData, isDark, priceDecimals, showMarkers, barTradesMap]);

    drawChartRef.current = drawChart;

    useEffect(() => {
        if (!isOpen) return;
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => drawChartRef.current?.());
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    }, [isOpen, range, drawChart]);

    // ResizeObserver for crisp canvas redraw
    useEffect(() => {
        if (!isOpen || !stageRef.current) return;
        const ro = new ResizeObserver(() => {
            drawChartRef.current?.();
        });
        ro.observe(stageRef.current);
        return () => ro.disconnect();
    }, [isOpen]);

    // Mouse wheel zoom & horizontal trackpad pan
    useEffect(() => {
        if (!isOpen) return;
        const stage = stageRef.current;
        if (!stage) return;

        const onWheel = (e) => {
            const total = candleData.length;
            if (total <= 12) return;
            e.preventDefault();
            e.stopPropagation();

            const cur = rangeRef.current;
            const curLen = cur.end - cur.start;

            if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
                const shift = Math.round(e.deltaX > 0 ? Math.max(1, curLen * 0.05) : -Math.max(1, curLen * 0.05));
                const ns = Math.max(0, Math.min(total - curLen, cur.start + shift));
                applyRange({ start: ns, end: ns + curLen });
                return;
            }

            const rect = stage.getBoundingClientRect();
            const plotW = Math.max(10, rect.width - 86);
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left - 12) / plotW));
            const zoomFactor = e.deltaY < 0 ? 0.8 : 1.25;
            const newLen = Math.max(15, Math.min(total, Math.round(curLen * zoomFactor)));
            if (newLen === curLen) return;

            const anchor = cur.start + ratio * curLen;
            let ns = Math.round(anchor - ratio * newLen);
            let ne = ns + newLen;
            if (ns < 0) {
                ns = 0;
                ne = Math.min(total, newLen);
            }
            if (ne > total) {
                ne = total;
                ns = Math.max(0, total - newLen);
            }
            applyRange({ start: ns, end: ne });
        };

        stage.addEventListener('wheel', onWheel, { passive: false });
        return () => stage.removeEventListener('wheel', onWheel);
    }, [isOpen, candleData.length, applyRange]);

    // Drag-to-pan & crosshair hover
    useEffect(() => {
        if (!isOpen) return;
        const onMove = (e) => {
            const stage = stageRef.current;
            if (!stage || candleData.length === 0) return;
            const rect = stage.getBoundingClientRect();

            if (isDraggingRef.current) {
                const dx = e.clientX - dragStartXRef.current;
                const curLen = dragStartRangeRef.current.end - dragStartRangeRef.current.start;
                const plotW = Math.max(10, rect.width - 86);
                const shift = Math.round(-dx / Math.max(1, plotW / curLen));
                const ns = Math.max(0, Math.min(candleData.length - curLen, dragStartRangeRef.current.start + shift));
                applyRange({ start: ns, end: ns + curLen });
                return;
            }

            if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
                const cur = rangeRef.current;
                const count = Math.max(1, cur.end - cur.start);
                const plotW = Math.max(10, rect.width - 86);
                const relX = e.clientX - rect.left - 12;
                const localIdx = Math.floor((relX / plotW) * count);
                const barIdx = Math.max(cur.start, Math.min(cur.end - 1, cur.start + localIdx));
                hoverIdxRef.current = barIdx;
                hoverPosRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
                const bar = candleData[barIdx];
                if (bar) {
                    const bucket = barTradesMap.get(barIdx);
                    setHoverInfo({
                        open: bar.y[0],
                        high: bar.y[1],
                        low: bar.y[2],
                        close: bar.y[3],
                        date: bar.ts ? formatCategoryDate(bar.ts) : bar.dateLabel,
                        trades: bucket ? bucket.items : [],
                    });
                }
                drawChartRef.current?.();
            }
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
    }, [isOpen, candleData, barTradesMap, applyRange]);

    const handleZoom = useCallback((factor) => {
        const total = candleData.length;
        if (total <= 15) return;
        const cur = rangeRef.current;
        const curLen = cur.end - cur.start;
        const newLen = Math.max(15, Math.min(total, Math.round(curLen * factor)));
        const center = cur.start + curLen / 2;
        let ns = Math.round(center - newLen / 2);
        let ne = ns + newLen;
        if (ns < 0) {
            ns = 0;
            ne = Math.min(total, newLen);
        }
        if (ne > total) {
            ne = total;
            ns = Math.max(0, total - newLen);
        }
        applyRange({ start: ns, end: ne });
    }, [candleData.length, applyRange]);

    const handlePanStep = useCallback((dir) => {
        const total = candleData.length;
        const cur = rangeRef.current;
        const curLen = cur.end - cur.start;
        const step = Math.max(3, Math.round(curLen * 0.2)) * dir;
        const ns = Math.max(0, Math.min(total - curLen, cur.start + step));
        applyRange({ start: ns, end: ns + curLen });
    }, [candleData.length, applyRange]);

    const handleReset = useCallback(() => {
        applyRange({ start: 0, end: candleData.length });
    }, [candleData.length, applyRange]);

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
                        <h3>{tx('strategyStudio.fullscreenCandlestickModal.marketData', 'Market Data & Executions')}</h3>
                        <span className={styles.fullscreenMetaText}>
                            {tx('strategyStudio.fullscreenCandlestickModal.metaSummary', '{{qty}} Lots ({{units}} {{unit}}) · Lev {{lev}}x · TP {{tpPts}} pts ({{tpPips}} pips) · SL {{slPts}} pts ({{slPips}} pips) · P&L: {{quote}}', { qty: quantity, units: formatNumber(positionUnits, { maximumFractionDigits: 2 }), unit: unitLabel, lev: leverage, tpPts, tpPips, slPts, slPips, quote: quoteCurr })}
                        </span>
                    </div>

                    <div className={styles.fullscreenControlsBar}>
                        <span className={styles.fullscreenBarCount}>
                            {mappedTradeCount > 0 ? tx('strategyStudio.fullscreenCandlestickModal.tradesCount', '{{mapped}} / {{total}} trades · ', { mapped: mappedTradeCount, total: parsedTrips.length }) : ''}{tx('strategyStudio.fullscreenCandlestickModal.barsCount', '{{visible}} / {{total}} bars', { visible: visibleCount, total: candleData.length })}
                        </span>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handlePanStep(-1)} title={tx('strategyStudio.fullscreenCandlestickModal.panLeft', 'Pan Left')}>
                            ←
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handlePanStep(1)} title={tx('strategyStudio.fullscreenCandlestickModal.panRight', 'Pan Right')}>
                            →
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handleZoom(0.75)} title={tx('strategyStudio.fullscreenCandlestickModal.zoomIn', 'Zoom In')}>
                            +
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={() => handleZoom(1.33)} title={tx('strategyStudio.fullscreenCandlestickModal.zoomOut', 'Zoom Out')}>
                            −
                        </button>
                        <button type="button" className={styles.chartCtrlBtn} onClick={handleReset} title={tx('strategyStudio.fullscreenCandlestickModal.resetView', 'Reset View')}>
                            {tx('strategyStudio.fullscreenCandlestickModal.reset', 'Reset')}
                        </button>
                        <button
                            type="button"
                            className={`${styles.chartCtrlBtn} ${showMarkers ? styles.chartCtrlBtnActive : ''}`}
                            onClick={onToggleMarkers}
                            title={tx('strategyStudio.fullscreenCandlestickModal.toggleArrows', 'Toggle Entry/Exit Arrows')}
                        >
                            {tx('strategyStudio.fullscreenCandlestickModal.markers', 'Markers: {{state}}', { state: showMarkers ? tx('strategyStudio.fullscreenCandlestickModal.on', 'On') : tx('strategyStudio.fullscreenCandlestickModal.off', 'Off') })}
                        </button>
                        <button type="button" className={styles.fullscreenCloseBtn} onClick={onClose} title={tx('strategyStudio.fullscreenCandlestickModal.closeFullscreen', 'Close Fullscreen (Esc)')}>
                            ✕
                        </button>
                    </div>
                </div>

                <div
                    ref={stageRef}
                    className={`${styles.fullscreenChartStage} ${isPanning ? styles.isPanning : ''}`}
                    style={{ position: 'relative', padding: 0 }}
                    onMouseDown={(e) => {
                        if (e.button !== 0 || candleData.length === 0) return;
                        isDraggingRef.current = true;
                        dragStartXRef.current = e.clientX;
                        dragStartRangeRef.current = { ...rangeRef.current };
                        setIsPanning(true);
                    }}
                    onMouseLeave={() => {
                        hoverIdxRef.current = -1;
                        hoverPosRef.current = null;
                        setHoverInfo(null);
                        drawChartRef.current?.();
                    }}
                >
                    {hoverInfo && (
                        <div
                            style={{
                                position: 'absolute',
                                top: '10px',
                                left: '14px',
                                zIndex: 10,
                                pointerEvents: 'none',
                                background: isDark ? 'rgba(7, 16, 12, 0.88)' : 'rgba(255, 255, 255, 0.92)',
                                border: '1px solid rgba(24, 201, 139, 0.28)',
                                borderRadius: '6px',
                                padding: '5px 10px',
                                fontSize: '11.5px',
                                color: isDark ? '#e2e8f0' : '#0f172a',
                                display: 'flex',
                                flexWrap: 'wrap',
                                gap: '10px',
                            }}
                        >
                            {hoverInfo.date && <span style={{ color: '#94A3B8' }}>{hoverInfo.date}</span>}
                            <span>O <b>{hoverInfo.open.toFixed(priceDecimals)}</b></span>
                            <span>H <b>{hoverInfo.high.toFixed(priceDecimals)}</b></span>
                            <span>L <b>{hoverInfo.low.toFixed(priceDecimals)}</b></span>
                            <span>C <b>{hoverInfo.close.toFixed(priceDecimals)}</b></span>
                            {hoverInfo.trades.slice(0, 4).map((tr, idx) => (
                                <span key={idx} style={{ color: tr.kind === 'ENTRY' ? '#10B981' : (tr.isWin ? '#10B981' : '#EF4444'), fontWeight: 700 }}>
                                    #{tr.index} {tr.kind === 'ENTRY' ? (tr.side === 'LONG' ? tx('strategyStudio.fullscreenCandlestickModal.long', 'LONG') : tx('strategyStudio.fullscreenCandlestickModal.short', 'SHORT')) : tx('strategyStudio.fullscreenCandlestickModal.exitPnl', 'EXIT ({{pnl}})', { pnl: `${tr.pnl >= 0 ? '+' : ''}$${tr.pnl.toFixed(2)}` })}
                                </span>
                            ))}
                        </div>
                    )}
                    <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
                </div>
            </div>
        </div>,
        document.body
    );
}
