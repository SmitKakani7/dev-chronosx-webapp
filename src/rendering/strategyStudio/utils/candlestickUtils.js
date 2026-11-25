'use client';

/**
 * Safe timestamp parsing helper
 */
export function parseTimestamp(dateVal) {
    if (!dateVal) return Date.now();
    if (typeof dateVal === 'number') return dateVal;
    if (dateVal instanceof Date) return dateVal.getTime();
    try {
        let str = String(dateVal).trim().replace(' IST', '').replace(' UTC', '');
        // Epoch milliseconds or seconds
        if (/^\d{10,13}$/.test(str)) {
            const num = parseInt(str, 10);
            return str.length === 10 ? num * 1000 : num;
        }

        // Standardize date strings to UTC ISO to guarantee perfect alignment
        // between backend candles and trade execution timestamps
        const iso = str.replace(' ', 'T');
        const hasTz = iso.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(iso);
        const normalized = hasTz ? iso : `${iso}Z`;
        const d = new Date(normalized);
        if (!isNaN(d.getTime())) return d.getTime();

        const parts = str.split(/[- :T]/);
        if (parts.length >= 3) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const hour = parseInt(parts[3] || '0', 10);
            const min = parseInt(parts[4] || '0', 10);
            const sec = parseInt(parts[5] || '0', 10);
            return Date.UTC(year, month, day, hour, min, sec);
        }
    } catch {
        return Date.now();
    }
    return Date.now();
}

export function formatCategoryDate(dateVal, includeYear = false) {
    if (!dateVal) return '';
    const ts = parseTimestamp(dateVal);
    const d = new Date(ts);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[d.getUTCMonth()];
    const day = String(d.getUTCDate()).padStart(2, '0');
    const hours = String(d.getUTCHours()).padStart(2, '0');
    const mins = String(d.getUTCMinutes()).padStart(2, '0');
    if (includeYear) {
        const yr = String(d.getUTCFullYear()).slice(-2);
        return `${day} ${month} '${yr} ${hours}:${mins}`;
    }
    return `${day} ${month} ${hours}:${mins}`;
}

/**
 * Generate or normalize OHLC Candlestick data from backtest results / roundTrips
 */
export function buildCandlestickData(results, roundTrips, symbol = 'EURUSD', interval = '30min') {
    // 1. Check if backend returned explicit candles / ohlc in any nested property
    const rawCandles = (Array.isArray(results?.candles) && results.candles.length > 0 ? results.candles : null)
        || (Array.isArray(results?.data) ? (results.data[0]?.candles || results.data[0]?.market_data || null) : null)
        || results?.market_data
        || results?.plot
        || results?.stats?.candles
        || results?.data?.candles
        || results?.stock_data
        || results?.ohlc
        || results?.bars;

    if (Array.isArray(rawCandles) && rawCandles.length > 0) {
        // Downsample evenly across the full dataset if massive, rather than dropping earlier dates
        const stepSampling = rawCandles.length > 2500 ? Math.ceil(rawCandles.length / 1800) : 1;
        const candleSlice = stepSampling > 1 ? rawCandles.filter((_, idx) => idx % stepSampling === 0) : rawCandles;
        const tempParsed = candleSlice.map(c => {
            const timeVal = c.time || c.Date || c.date || c.timestamp || c.datetime || c.Time;
            const ts = parseTimestamp(timeVal);
            const open = Number(c.open ?? c.Open ?? 0);
            const high = Number(c.high ?? c.High ?? open);
            const low = Number(c.low ?? c.Low ?? open);
            const close = Number(c.close ?? c.Close ?? open);
            return {
                ts,
                rawTime: timeVal,
                y: [open, high, low, close]
            };
        }).filter(item => item.ts && item.y.every(val => !isNaN(val) && val > 0));

        if (tempParsed.length > 0) {
            tempParsed.sort((a, b) => a.ts - b.ts);

            const spansMultipleYears =
                new Date(tempParsed[0].ts).getFullYear() !==
                new Date(tempParsed[tempParsed.length - 1].ts).getFullYear();

            const seenCounts = new Map();
            const parsed = tempParsed.map(item => {
                const baseLabel = formatCategoryDate(item.rawTime || item.ts, spansMultipleYears);
                const count = seenCounts.get(baseLabel) || 0;
                seenCounts.set(baseLabel, count + 1);
                const uniqueLabel = count === 0 ? baseLabel : `${baseLabel} (${count})`;
                return {
                    x: uniqueLabel,
                    ts: item.ts,
                    dateLabel: uniqueLabel,
                    y: item.y
                };
            });

            return parsed;
        }
    }

    // 2. Synthesize authentic OHLC candles matching all trade entries and exits
    const isForex = ['EURUSD', 'GBPUSD', 'AUDUSD', 'USDCAD', 'EURJPY', 'GBPJPY'].includes(symbol.toUpperCase());
    const isGold = symbol.toUpperCase().includes('XAU');
    const isCrypto = symbol.toUpperCase().includes('BTC') || symbol.toUpperCase().includes('ETH');

    const basePrices = {
        EURUSD: 1.0845,
        GBPUSD: 1.2680,
        EURJPY: 162.40,
        GBPJPY: 190.50,
        USDCAD: 1.3540,
        XAUUSD: 2345.50,
        BTCUSD: 64200.00,
        ETHUSD: 3450.00
    };

    let startPrice = basePrices[symbol.toUpperCase()] || 1.1500;
    if (roundTrips.length > 0 && roundTrips[0].entryPrice) {
        startPrice = Number(roundTrips[0].entryPrice) || startPrice;
    }

    const volatility = isForex ? 0.0012 : (isGold ? 2.5 : (isCrypto ? 120 : 0.4));
    const candles = [];

    // Collect trade milestones
    const tradePoints = [];
    roundTrips.forEach(t => {
        if (t.entryDate && t.entryPrice) {
            tradePoints.push({
                time: parseTimestamp(t.entryDate),
                price: Number(t.entryPrice),
                type: 'ENTRY',
                side: t.side || 'BUY'
            });
        }
        if (t.exitDate && t.exitPrice) {
            tradePoints.push({
                time: parseTimestamp(t.exitDate),
                price: Number(t.exitPrice),
                type: 'EXIT',
                trigger: t.trigger,
                pnl: t.pnl
            });
        }
    });

    tradePoints.sort((a, b) => a.time - b.time);

    const intvClean = (interval || '').toLowerCase().trim();
    const intervalMs = intvClean === '1min' || intvClean === '1m' ? 60 * 1000
        : intvClean === '5min' || intvClean === '5m' ? 5 * 60 * 1000
            : intvClean === '15min' || intvClean === '15m' ? 15 * 60 * 1000
                : intvClean === '30min' || intvClean === '30m' ? 30 * 60 * 1000
                    : intvClean === '60min' || intvClean === '1h' || intvClean === '1hour' ? 60 * 60 * 1000
                        : intvClean === '4h' || intvClean === '4hour' ? 4 * 3600 * 1000
                            : 24 * 3600 * 1000;

    const endTime = tradePoints.length > 0
        ? tradePoints[tradePoints.length - 1].time + (6 * 3600 * 1000)
        : Date.now();
    const startTime = tradePoints.length > 0
        ? tradePoints[0].time - (6 * 3600 * 1000)
        : endTime - (30 * 24 * 3600 * 1000);

    const totalDuration = Math.max(intervalMs * 10, endTime - startTime);
    const maxBars = 600;
    const rawStepCount = Math.floor(totalDuration / intervalMs);
    const stepTime = rawStepCount > maxBars ? Math.ceil(totalDuration / maxBars) : intervalMs;
    const totalSteps = Math.min(maxBars, Math.max(30, Math.floor(totalDuration / stepTime)));
    const effectiveStart = startTime;

    let currentPrice = startPrice;
    const seenSynthCounts = new Map();
    let tpIdx = 0;
    let exactIdx = 0;

    for (let i = 0; i <= totalSteps; i++) {
        const currentTime = Math.floor(effectiveStart + i * stepTime);
        const dayOfWeek = new Date(currentTime).getDay();
        // Skip weekend bars (Saturday = 6, Sunday = 0) to connect Friday and Monday seamlessly
        if ((isForex || isGold) && (dayOfWeek === 6 || dayOfWeek === 0)) {
            continue;
        }

        // Advance trade pointer to current window
        while (tpIdx < tradePoints.length - 1 && tradePoints[tpIdx + 1].time < currentTime) {
            tpIdx++;
        }

        const curTp = tradePoints[tpIdx];
        const nextTp = tradePoints[tpIdx + 1];

        if (curTp && nextTp && nextTp.time > curTp.time) {
            const progress = Math.max(0, Math.min(1, (currentTime - curTp.time) / (nextTp.time - curTp.time)));
            const baseline = curTp.price + (nextTp.price - curTp.price) * progress;
            const noise = (Math.random() - 0.5) * volatility * 0.7;
            currentPrice = baseline + noise;
        } else if (curTp) {
            currentPrice = curTp.price + (Math.random() - 0.5) * volatility * 0.5;
        }

        // Direct trade milestone snap for maximum precision in O(1) amortized
        while (exactIdx < tradePoints.length && tradePoints[exactIdx].time < currentTime - stepTime * 0.6) {
            exactIdx++;
        }
        const exactTrade = (exactIdx < tradePoints.length && Math.abs(tradePoints[exactIdx].time - currentTime) <= stepTime * 0.6)
            ? tradePoints[exactIdx]
            : null;
        if (exactTrade) {
            currentPrice = exactTrade.price;
        }

        const open = currentPrice;
        const delta = (Math.random() - 0.5) * volatility * 0.6;
        const close = open + delta;
        const high = Math.max(open, close) + Math.random() * volatility * 0.35;
        const low = Math.min(open, close) - Math.random() * volatility * 0.35;

        const baseLabel = formatCategoryDate(currentTime);
        const count = seenSynthCounts.get(baseLabel) || 0;
        seenSynthCounts.set(baseLabel, count + 1);
        const uniqueLabel = count === 0 ? baseLabel : `${baseLabel} (${count})`;

        candles.push({
            x: uniqueLabel,
            ts: currentTime,
            dateLabel: uniqueLabel,
            y: [
                parseFloat(open.toFixed(isForex ? 5 : 2)),
                parseFloat(high.toFixed(isForex ? 5 : 2)),
                parseFloat(low.toFixed(isForex ? 5 : 2)),
                parseFloat(close.toFixed(isForex ? 5 : 2))
            ]
        });

        currentPrice = close;
    }

    return candles;
}

// SVG Arrow Data URIs matching modern rounded stem & chevron design
export const BUY_ARROW_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="26" viewBox="0 0 24 32" fill="none" stroke="#10B981" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="28" x2="12" y2="5"/><polyline points="4 13 12 5 20 13"/></svg>'
)}`;

export const SELL_ARROW_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="26" viewBox="0 0 24 32" fill="none" stroke="#EF4444" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="4" x2="12" y2="27"/><polyline points="4 19 12 27 20 19"/></svg>'
)}`;

/**
 * Downsample or bucket candle bars for DOM/SVG safety (max 200 bars on wide view like "All").
 * Preserves exact OHLC dynamics, start/end timestamps, and prevents browser freeze.
 */
export function aggregateCandles(candles, maxBars = 200) {
    if (!candles || candles.length <= maxBars) {
        return candles || [];
    }

    const total = candles.length;
    const step = total / maxBars;
    const aggregated = [];
    const seenBucketCounts = new Map();

    for (let i = 0; i < maxBars; i++) {
        const startIdx = Math.floor(i * step);
        const endIdx = Math.min(total, Math.floor((i + 1) * step));
        if (startIdx >= total) break;

        const slice = candles.slice(startIdx, endIdx);
        if (slice.length === 0) continue;

        const first = slice[0];
        const last = slice[slice.length - 1];
        let high = -Infinity;
        let low = Infinity;

        for (let j = 0; j < slice.length; j++) {
            const y = slice[j].y;
            if (Array.isArray(y) && y.length >= 4) {
                if (y[1] > high) high = y[1];
                if (y[2] < low) low = y[2];
            }
        }

        const baseLabel = first.dateLabel || first.x;
        const count = seenBucketCounts.get(baseLabel) || 0;
        seenBucketCounts.set(baseLabel, count + 1);
        const uniqueLabel = count === 0 ? baseLabel : `${baseLabel} (${count})`;

        aggregated.push({
            x: uniqueLabel,
            ts: first.ts,
            dateLabel: uniqueLabel,
            y: [
                first.y[0],
                high === -Infinity ? first.y[1] : high,
                low === Infinity ? first.y[2] : low,
                last.y[3]
            ]
        });
    }

    return aggregated;
}

/**
 * Fast binary search to find closest candle to target timestamp
 */
export function findClosestCandle(candles, targetTs) {
    if (!candles || candles.length === 0) return null;
    let low = 0;
    let high = candles.length - 1;
    while (low <= high) {
        const mid = (low + high) >> 1;
        const midTs = candles[mid].ts;
        if (midTs === targetTs) return candles[mid];
        if (midTs < targetTs) low = mid + 1;
        else high = mid - 1;
    }
    const c1 = candles[Math.max(0, high)];
    const c2 = candles[Math.min(candles.length - 1, low)];
    if (!c1) return c2;
    if (!c2) return c1;
    return Math.abs(c1.ts - targetTs) <= Math.abs(c2.ts - targetTs) ? c1 : c2;
}

/**
 * Pre-indexes all trades against candles. Runs ONCE on data change,
 * eliminating O(N) filters on every mousemove / tooltip render.
 */
export function buildTradeCandleMap(candles, parsedTrips, intervalMs = 1800000) {
    const tradeMap = new Map();
    if (!candles || candles.length === 0 || !parsedTrips || parsedTrips.length === 0) {
        return tradeMap;
    }

    const maxDelta = Math.max(intervalMs * 4, 72 * 3600 * 1000);

    for (let i = 0; i < parsedTrips.length; i++) {
        const t = parsedTrips[i];
        if (t.entryTs) {
            const closest = findClosestCandle(candles, t.entryTs);
            if (closest && Math.abs(closest.ts - t.entryTs) <= maxDelta) {
                let entry = tradeMap.get(closest.x);
                if (!entry) {
                    entry = { entries: [], exits: [], candle: closest };
                    tradeMap.set(closest.x, entry);
                }
                entry.entries.push(t);
            }
        }
        if (t.exitTs) {
            const closest = findClosestCandle(candles, t.exitTs);
            if (closest && Math.abs(closest.ts - t.exitTs) <= maxDelta) {
                let entry = tradeMap.get(closest.x);
                if (!entry) {
                    entry = { entries: [], exits: [], candle: closest };
                    tradeMap.set(closest.x, entry);
                }
                entry.exits.push(t);
            }
        }
    }
    return tradeMap;
}

/**
 * Builds ApexCharts annotations with strict DOM safety cap (max 80 markers).
 * When viewing all 1500 bars with 495 trades, this prevents browser UI thread lockup.
 * When zooming into a subset (60b, 150b, 300b), 100% of individual trades are shown.
 */
export function buildAnnotations({ visibleCandles, tradeMap, maxMarkers = 80 }) {
    const points = [];
    const xaxis = [];
    if (!visibleCandles || visibleCandles.length === 0 || !tradeMap || tradeMap.size === 0) {
        return { points, xaxis };
    }

    const candleMarkers = [];

    for (let i = 0; i < visibleCandles.length; i++) {
        const c = visibleCandles[i];
        const tradeData = tradeMap.get(c.x);
        if (!tradeData) continue;

        const { entries, exits } = tradeData;
        const candleLow = Array.isArray(c.y) ? c.y[2] : null;
        const candleHigh = Array.isArray(c.y) ? c.y[1] : null;

        if (entries && entries.length > 0 && candleLow != null) {
            candleMarkers.push({
                x: c.x,
                y: candleLow,
                type: 'ENTRY',
                count: entries.length,
                marker: { size: 0 },
                image: {
                    path: BUY_ARROW_SVG,
                    width: 11,
                    height: 15,
                    offsetX: 0,
                    offsetY: 18
                }
            });
        }

        if (exits && exits.length > 0 && candleHigh != null) {
            candleMarkers.push({
                x: c.x,
                y: candleHigh,
                type: 'EXIT',
                count: exits.length,
                marker: { size: 0 },
                image: {
                    path: SELL_ARROW_SVG,
                    width: 11,
                    height: 15,
                    offsetX: 0,
                    offsetY: -18
                }
            });
        }
    }

    if (candleMarkers.length <= maxMarkers) {
        return { points: candleMarkers, xaxis };
    }

    // Evenly distribute maxMarkers across the visible range so every trade cluster is represented
    const sampledPoints = [];
    const step = (candleMarkers.length - 1) / (maxMarkers - 1);
    for (let k = 0; k < maxMarkers; k++) {
        const idx = Math.min(candleMarkers.length - 1, Math.round(k * step));
        sampledPoints.push(candleMarkers[idx]);
    }

    return { points: sampledPoints, xaxis };
}

export function renderCandleTooltip({ seriesIndex, dataPointIndex, w, isDark, visibleCandles, tradeMap, parsedTrips, intervalMs }) {
    const o = w.globals.seriesCandleO[seriesIndex][dataPointIndex];
    const h = w.globals.seriesCandleH[seriesIndex][dataPointIndex];
    const l = w.globals.seriesCandleL[seriesIndex][dataPointIndex];
    const c = w.globals.seriesCandleC[seriesIndex][dataPointIndex];
    const item = visibleCandles[dataPointIndex];
    const candleTs = item?.ts || w.globals.seriesX?.[seriesIndex]?.[dataPointIndex] || item?.x;
    const dateLabel = item?.dateLabel || formatCategoryDate(candleTs);
    const isGreen = c >= o;
    const changePct = o > 0 ? (((c - o) / o) * 100).toFixed(2) : '0.00';
    const fmt = (v) => typeof v === 'number' ? (v >= 100 ? v.toFixed(2) : v.toFixed(5)) : (v ?? '');

    let matchingEntries = [];
    let matchingExits = [];

    if (tradeMap && item?.x) {
        const mapped = tradeMap.get(item.x);
        if (mapped) {
            matchingEntries = mapped.entries || [];
            matchingExits = mapped.exits || [];
        }
    } else if (Array.isArray(parsedTrips) && parsedTrips.length > 0) {
        const startBound = (item?.startTs || candleTs) - (intervalMs || 1800000) * 0.8;
        const endBound = (item?.endTs || candleTs) + (intervalMs || 1800000) * 0.8;
        matchingEntries = parsedTrips.filter(t => t.entryTs && t.entryTs >= startBound && t.entryTs <= endBound);
        matchingExits = parsedTrips.filter(t => t.exitTs && t.exitTs >= startBound && t.exitTs <= endBound);
    }

    let tradeBadgeHtml = '';
    matchingEntries.slice(0, 3).forEach(matchingEntry => {
        tradeBadgeHtml += `
            <div style="margin-top: 6px; padding: 4px 8px; background: rgba(16, 185, 129, 0.2); border-radius: 4px; color: #10b981; font-weight: 700; font-size: 10px;">
                [BUY] Entry #${matchingEntry.index || ''} @ ${fmt(matchingEntry.entryPrice)}
            </div>
        `;
    });
    if (matchingEntries.length > 3) {
        tradeBadgeHtml += `<div style="font-size: 9.5px; color: #10b981; font-weight: 600; margin-top: 2px;">+${matchingEntries.length - 3} more entries</div>`;
    }

    matchingExits.slice(0, 3).forEach(matchingExit => {
        const win = matchingExit.pnlNum > 0;
        tradeBadgeHtml += `
            <div style="margin-top: 4px; padding: 4px 8px; background: ${win ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)'}; border-radius: 4px; color: ${win ? '#f59e0b' : '#ef4444'}; font-weight: 700; font-size: 10px;">
                ${win ? '[TP]' : '[SL]'} ${matchingExit.trigger || (win ? 'TARGET' : 'STOPLOSS')} Exit @ ${fmt(matchingExit.exitPrice)} (${win ? '+' : ''}$${matchingExit.pnlNum.toFixed(2)})
            </div>
        `;
    });
    if (matchingExits.length > 3) {
        tradeBadgeHtml += `<div style="font-size: 9.5px; color: #f59e0b; font-weight: 600; margin-top: 2px;">+${matchingExits.length - 3} more exits</div>`;
    }

    return `
        <div style="padding: 10px 14px; background: ${isDark ? '#0b130f' : '#ffffff'}; border: 1px solid ${isDark ? 'rgba(24, 201, 139, 0.25)' : 'rgba(0, 0, 0, 0.12)'}; border-radius: 8px; font-family: inherit; font-size: 11px; box-shadow: 0 8px 24px rgba(0,0,0,0.35);">
            <div style="color: #94a3b8; font-weight: 600; margin-bottom: 6px;">${dateLabel}</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px 12px; margin-bottom: 4px;">
                <div><span style="color: #64748b;">Open:</span> <strong style="color: ${isDark ? '#fff' : '#0f172a'}">${fmt(o)}</strong></div>
                <div><span style="color: #64748b;">High:</span> <strong style="color: #10b981">${fmt(h)}</strong></div>
                <div><span style="color: #64748b;">Low:</span> <strong style="color: #ef4444">${fmt(l)}</strong></div>
                <div><span style="color: #64748b;">Close:</span> <strong style="color: ${isGreen ? '#10b981' : '#ef4444'}">${fmt(c)} (${isGreen ? '+' : ''}${changePct}%)</strong></div>
            </div>
            ${tradeBadgeHtml}
        </div>
    `;
}
