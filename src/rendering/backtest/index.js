'use client';
import { openCreditsModal, refreshCreditsFromServer } from '@/lib/credits';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import styles from './backtest.module.scss';
import studioStyles from '../strategyStudio/styles/strategyStudio.module.scss';
import BackgroundCyberWaves from '../strategyStudio/components/BackgroundCyberWaves';
import StudioToolbar from '../strategyStudio/components/StudioToolbar';
import BacktestResultsView from '../strategyStudio/components/BacktestResultsView';
import SimulationProgressLoader from '../strategyStudio/components/SimulationProgressLoader';
import {
    AiBotSparkIcon,
    SlidersTuneIcon,
    ShieldCheckIcon,
    RocketRunIcon
} from '../strategyStudio/components/StudioIcons';
import { toast } from '@/components/toast';
import { strategyStudioApi } from '../strategyStudio/utils/strategyApi';
import { parseRoundTrips } from '../strategyStudio/utils/backtestEngine';
import {
    saveBacktestResponse,
    loadBacktestResponse,
    LATEST_BACKTEST_KEY
} from './utils/backtestPersistence';
import { resolveCanonicalEntryConditions, sanitizeAndSyncUserStrategy } from '@/lib/botBuilderApi';

const normalizeInterval = (tf) => {
    if (!tf) return '15min';
    let s = String(tf).toLowerCase().trim().replace(/\s+/g, '');
    // Strip accidental 'min'/'mins' glued onto any already-unitized timeframe (e.g. 4hourmin, 4hmin, 1dmin, 15mmin)
    s = s.replace(/^(\d+(?:min|mins|m|h|hr|hrs|hour|hours|d|day|days|w|wk|week|weeks|mth|mon|month|months))mins?$/i, '$1');
    s = s.replace(/^(\d+(?:hour|day|week|month))s$/i, '$1');
    if (['1m', '1min', 'm1'].includes(s)) return '5min';
    if (['5m', '5min', 'm5'].includes(s)) return '5min';
    if (['10m', '10min', 'm10'].includes(s)) return '10min';
    if (['15m', '15min', 'm15'].includes(s)) return '15min';
    if (['30m', '30min', 'm30'].includes(s)) return '30min';
    if (['45m', '45min', 'm45'].includes(s)) return '45min';
    if (['1h', '60m', '60min', '1hour', 'h1', '1hr'].includes(s)) return '60min';
    if (['2h', '2hour', 'h2', '2hr'].includes(s)) return '2hour';
    if (['3h', '3hour', 'h3', '3hr'].includes(s)) return '3hour';
    if (['4h', '4hour', 'h4', '4hr'].includes(s)) return '4hour';
    if (['1d', '1day', 'daily', 'd1'].includes(s)) return '1day';
    if (['1w', '1week', 'weekly', 'w1'].includes(s)) return '1week';
    if (['1mth', '1month', 'monthly'].includes(s)) return '1month';
    if (/^\d+$/.test(s)) return `${s}min`;
    return s;
};

const VALID_ENGINE_PAIRS = new Set(['EURUSD', 'GBPUSD', 'EURJPY', 'GBPJPY', 'USDCAD', 'XAUUSD']);

const normalizeSymbol = (sym) => {
    if (!sym) return 'XAUUSD';
    const raw = Array.isArray(sym) ? sym[0] : sym;
    const clean = String(raw || '').toUpperCase().replace(/[\/\-_\s]/g, '').trim();
    if (VALID_ENGINE_PAIRS.has(clean)) return clean;
    if (clean.includes('XAU') || clean.includes('GOLD')) return 'XAUUSD';
    if (clean.includes('JPY')) return clean.includes('GBP') ? 'GBPJPY' : 'EURJPY';
    if (clean.includes('GBP')) return 'GBPUSD';
    if (clean.includes('CAD')) return 'USDCAD';
    return 'EURUSD';
};

export default function BacktestPage() {
    const searchParams = useSearchParams();
    const router = useRouter();

    // Strategy Parameters (Toolbar & Execution)
    const [symbol, setSymbol] = useState('XAUUSD');
    const [interval, setInterval] = useState('15min');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [capital, setCapital] = useState(10000);
    const [quantity, setQuantity] = useState(0.01);

    // Active Strategy Meta & Header Title
    const [strategyName, setStrategyName] = useState('');
    const [strategyOrigin, setStrategyOrigin] = useState('');
    const [activeStrategyInfo, setActiveStrategyInfo] = useState(null);

    // Backtest Simulation Results
    const [simulationLoading, setSimulationLoading] = useState(false);
    const [simulationFinishing, setSimulationFinishing] = useState(false);
    const [results, setResults] = useState(null);
    const [roundTrips, setRoundTrips] = useState([]);
    const [executedParams, setExecutedParams] = useState(null);

    const hasInitiatedRun = useRef(false);
    const resultsRef = useRef(null);

    // Smooth scroll down to results when response arrives
    useEffect(() => {
        if (!resultsRef.current) return;
        const scrollToResults = () => {
            if (resultsRef.current) {
                resultsRef.current.scrollTo
                    ? resultsRef.current.scrollTo({ top: 0, behavior: 'smooth' })
                    : resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        };
        if (results && !simulationLoading) {
            scrollToResults();
            const raf = requestAnimationFrame(scrollToResults);
            const t1 = setTimeout(scrollToResults, 100);
            return () => {
                cancelAnimationFrame(raf);
                clearTimeout(t1);
            };
        }
    }, [results, simulationLoading]);

    // Initialize default date ranges
    useEffect(() => {
        const today = new Date();
        const yest = new Date(today);
        yest.setDate(yest.getDate() - 1);
        const sixtyDaysAgo = new Date(today);
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 61);

        setFromDate(sixtyDaysAgo.toISOString().split('T')[0]);
        setToDate(yest.toISOString().split('T')[0]);
    }, []);

    const handleToast = useCallback((msg) => {
        toast.success(msg, {
            style: {
                background: '#0D1424',
                color: '#00B7FF',
                border: '1px solid rgba(0, 183, 255, 0.3)'
            }
        });
    }, []);

    const handleErrorToast = useCallback((msg) => {
        toast.error(msg, {
            style: {
                background: '#0D1424',
                color: '#F43F5E',
                border: '1px solid rgba(244, 63, 94, 0.3)'
            }
        });
    }, []);

    /**
     * Rehydrate state from cached backtest payload
     */
    const applyCachedData = useCallback((cached) => {
        if (!cached || !cached.results) return;
        setResults(cached.results);
        setRoundTrips(Array.isArray(cached.roundTrips) ? cached.roundTrips : []);
        setExecutedParams(cached.executedParams || {
            symbol: cached.symbol || symbol,
            interval: cached.interval || interval,
            capital: cached.capital || capital,
            quantity: cached.quantity || quantity,
            fromDate: cached.fromDate || fromDate,
            toDate: cached.toDate || toDate
        });
        if (cached.strategyName) setStrategyName(cached.strategyName);
        if (cached.source || cached.strategyOrigin) {
            const src = cached.source || cached.strategyOrigin;
            if (src === 'user_strategies' || src === 'my-bots' || src === 'my_bots') {
                setStrategyOrigin('my-bots');
            } else if (src === 'trading_strategies' || src === 'predefined_strategies' || src === 'predefined') {
                setStrategyOrigin('predefined');
            } else {
                setStrategyOrigin(src);
            }
        }
        if (cached.activeStrategyInfo) setActiveStrategyInfo(cached.activeStrategyInfo);
        if (cached.symbol) setSymbol(cached.symbol);
        if (cached.interval) setInterval(cached.interval);
        if (cached.capital) setCapital(cached.capital);
        if (cached.quantity) setQuantity(cached.quantity);
        if (cached.fromDate) setFromDate(cached.fromDate);
        if (cached.toDate) setToDate(cached.toDate);
        setSimulationLoading(false);
    }, [symbol, interval, capital, quantity, fromDate, toDate]);

    /**
     * Execute Run Backtest by Strategy ID (POST /api/v1/backtest/interactive-run)
     */
    const executeRunById = useCallback(async (stratMeta) => {
        if (!stratMeta?.strategy_id) return;
        setSimulationLoading(true);

        const cap = parseFloat(stratMeta.capital || capital) || 10000;
        const qty = parseFloat(stratMeta.quantity || quantity) || 0.01;
        const sym = stratMeta.symbol || symbol;
        const intv = stratMeta.interval || interval;
        const fromD = stratMeta.fromDate || fromDate;
        const toD = stratMeta.toDate || toDate;
        const isAi = Boolean(
            stratMeta?.is_aibot ??
            stratMeta?.isAiBot ??
            stratMeta?.rawStrategy?.is_aibot ??
            (stratMeta?.creation_type === 'ai' || stratMeta?.rawStrategy?.creation_type === 'ai')
        );
        let resolvedConds = stratMeta.entry_conditions || resolveCanonicalEntryConditions(stratMeta.rawStrategy || activeStrategyInfo?.rawStrategy);

        // Pre-emptively sanitize the strategy record in the database if it originates from user strategies
        if (stratMeta.strategy_id && (stratMeta.source === 'user_strategies' || strategyOrigin === 'my-bots' || !resolvedConds)) {
            const syncedConds = await sanitizeAndSyncUserStrategy(stratMeta.strategy_id, stratMeta.rawStrategy || stratMeta).catch(() => null);
            if (syncedConds && !resolvedConds) {
                resolvedConds = syncedConds;
            }
        }

        try {
            let res = await strategyStudioApi.runBacktestById({
                strategy_id: stratMeta.strategy_id,
                symbol: sym,
                stock_name: [sym],
                interval: intv,
                from_date: fromD,
                to_date: toD,
                inital_capital: cap,
                capital: cap,
                quantity: qty,
                is_aibot: isAi,
                ...(resolvedConds ? { entry_conditions: resolvedConds } : {})
            });

            // If engine rejected with 400 due to unnormalized rules, repair DB record and retry
            if (!res?.success && (String(res?.error || '').includes('not supported by the backtest engine') || String(res?.error || '').includes('could not parse rule string') || String(res?.error || '').includes('entry_conditions'))) {
                await sanitizeAndSyncUserStrategy(stratMeta.strategy_id, {
                    config: {
                        entry_conditions: resolvedConds || {
                            condition_type: 'all',
                            entry_start_time: '00:00',
                            entry_end_time: '23:55',
                            rules: [
                                {
                                    indicator1: { name: 'ema', parameters: { length: 9, offset: 0 } },
                                    operator: 'crossover',
                                    indicator2: { name: 'ema', parameters: { length: 21, offset: 0 } }
                                }
                            ]
                        }
                    }
                }).catch(() => null);

                res = await strategyStudioApi.runBacktestById({
                    strategy_id: stratMeta.strategy_id,
                    symbol: sym,
                    stock_name: [sym],
                    interval: intv,
                    from_date: fromD,
                    to_date: toD,
                    inital_capital: cap,
                    capital: cap,
                    quantity: qty,
                    is_aibot: false,
                    ...(resolvedConds ? { entry_conditions: resolvedConds } : {})
                });
            }

            if (res && res.success && res.data) {
                const stockRes = Array.isArray(res.data) ? res.data[0] : res.data;
                const trips = parseRoundTrips(stockRes, cap, qty);

                const execParams = {
                    symbol: sym,
                    interval: intv,
                    capital: cap,
                    quantity: qty,
                    fromDate: fromD,
                    toDate: toD
                };

                // Sync header toolbar values if returned in strategy response
                if (res.strategy) {
                    const s = res.strategy;
                    if (s.name || s.strategy_name || s.title) {
                        setStrategyName(s.name || s.strategy_name || s.title);
                    }
                }

                // Cache successful response to storage so refresh and tab switch reuse previous data
                saveBacktestResponse({
                    strategy_id: stratMeta.strategy_id,
                    source: stratMeta.source || strategyOrigin,
                    strategyName: stratMeta.name || strategyName || res.strategy?.name || res.strategy?.strategy_name || '',
                    activeStrategyInfo: stratMeta,
                    results: stockRes,
                    roundTrips: trips,
                    executedParams: execParams,
                    strategy: res.strategy || null,
                    symbol: sym,
                    interval: intv,
                    capital: cap,
                    quantity: qty,
                    fromDate: fromD,
                    toDate: toD
                });

                handleToast('Backtest simulation complete!');
                if (Number(res.credits_deducted) > 0) {
                    toast.success(`${res.credits_deducted} credits have been deducted from your account.`);
                }
                refreshCreditsFromServer();

                // Smoothly synchronize completion with API response arrival
                setSimulationFinishing(true);
                setTimeout(() => {
                    setResults(stockRes);
                    setRoundTrips(trips);
                    setExecutedParams(execParams);
                    setSimulationLoading(false);
                    setSimulationFinishing(false);
                }, 260);
            } else {
                setResults(null);
                setRoundTrips([]);
                setSimulationLoading(false);
                setSimulationFinishing(false);
                const errMsg = res?.error || res?.detail || 'No backtest output returned from engine.';
                if (String(errMsg).toLowerCase().includes('insufficient credit') || String(errMsg).toLowerCase().includes('out of credit') || res?.error_code === 'INSUFFICIENT_CREDITS') {
                    openCreditsModal();
                    refreshCreditsFromServer();
                }
                handleErrorToast(errMsg);
            }
        } catch (err) {
            console.error('Error in executeRunById:', err);
            setResults(null);
            setRoundTrips([]);
            setSimulationLoading(false);
            setSimulationFinishing(false);
            handleErrorToast('Simulation execution error.');
        }
    }, [symbol, interval, capital, quantity, fromDate, toDate, strategyName, strategyOrigin, handleToast, handleErrorToast]);

    /**
     * Check incoming strategy payload from sessionStorage or query params on load
     */
    useEffect(() => {
        if (hasInitiatedRun.current) return;

        let stratId = searchParams?.get('strategy_id') || searchParams?.get('id');
        let stratSource = searchParams?.get('source') || searchParams?.get('from');
        let pendingData = null;

        try {
            if (typeof window !== 'undefined') {
                const raw = sessionStorage.getItem('pending_backtest_run');
                if (raw) {
                    pendingData = JSON.parse(raw);
                }
            }
        } catch (_) {}

        if (pendingData) {
            stratId = stratId || pendingData.strategy_id || pendingData.id;
            stratSource = stratSource || pendingData.source;
        }

        const rawName = pendingData?.name || pendingData?.strategy_name || pendingData?.raw_strategy?.name || pendingData?.raw_strategy?.strategy_name || searchParams?.get('name') || searchParams?.get('strategy_name') || '';
        if (rawName) setStrategyName(rawName);

        if (stratSource === 'user_strategies' || stratSource === 'my-bots' || stratSource === 'my_bots') {
            setStrategyOrigin('my-bots');
        } else if (stratSource === 'trading_strategies' || stratSource === 'predefined_strategies' || stratSource === 'predefined') {
            setStrategyOrigin('predefined');
        } else if (stratSource) {
            setStrategyOrigin(stratSource);
        }

        if (stratId) {
            hasInitiatedRun.current = true;
            const sym = normalizeSymbol(pendingData?.symbol || searchParams?.get('symbol') || symbol);
            const tf = normalizeInterval(pendingData?.interval || pendingData?.timeframe || searchParams?.get('interval') || interval);
            const cap = Number(pendingData?.capital || searchParams?.get('capital')) || capital;
            const qty = parseFloat(pendingData?.quantity || pendingData?.lots || searchParams?.get('quantity')) || quantity;
            const fromD = pendingData?.from_date || pendingData?.fromDate || searchParams?.get('from_date') || fromDate;
            const toD = pendingData?.to_date || pendingData?.toDate || searchParams?.get('to_date') || toDate;

            setSymbol(sym);
            setInterval(tf);
            setCapital(cap);
            setQuantity(qty);
            if (fromD) setFromDate(fromD);
            if (toD) setToDate(toD);

            const resolvedConds = pendingData?.entry_conditions || resolveCanonicalEntryConditions(pendingData?.raw_strategy);
            const stratMeta = {
                strategy_id: stratId,
                source: stratSource === 'user_strategies' ? 'user_strategies' : 'trading_strategies',
                symbol: sym,
                interval: tf,
                capital: cap,
                quantity: qty,
                fromDate: fromD,
                toDate: toD,
                name: rawName,
                rawStrategy: pendingData?.raw_strategy || null,
                entry_conditions: resolvedConds
            };
            setActiveStrategyInfo(stratMeta);

            // Check if we already have cached data from a previous run for this strategy
            const cachedResult = loadBacktestResponse(stratId);

            if (cachedResult && cachedResult.results) {
                // If previous response exists, load it immediately without re-running backtest API
                applyCachedData(cachedResult);
            } else {
                // First time run: execute POST /api/v1/backtest/interactive-run
                executeRunById(stratMeta);
            }
        } else {
            // No strategy ID in URL/pending data: restore latest backtest session if available
            const cachedLatest = loadBacktestResponse();
            if (cachedLatest && cachedLatest.results) {
                applyCachedData(cachedLatest);
            }
        }
    }, [searchParams, executeRunById, applyCachedData, symbol, interval, capital, quantity, fromDate, toDate]);

    // Preserve and sync backtest response on browser tab change and cross-tab storage events
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                const stratId = searchParams?.get('strategy_id') || searchParams?.get('id') || activeStrategyInfo?.strategy_id;
                const cached = loadBacktestResponse(stratId);
                if (cached && cached.results && !results) {
                    applyCachedData(cached);
                }
            }
        };

        const handleStorageChange = (e) => {
            if (e.key === LATEST_BACKTEST_KEY && e.newValue) {
                try {
                    const updated = JSON.parse(e.newValue);
                    if (updated && updated.results) {
                        const stratId = searchParams?.get('strategy_id') || searchParams?.get('id') || activeStrategyInfo?.strategy_id;
                        if (!stratId || updated.strategy_id === stratId) {
                            applyCachedData(updated);
                        }
                    }
                } catch (_) {}
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('storage', handleStorageChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('storage', handleStorageChange);
        };
    }, [searchParams, activeStrategyInfo, results, applyCachedData]);

    const handleBackNavigation = () => {
        if (strategyOrigin === 'my-bots' || searchParams?.get('source') === 'user_strategies') {
            router.push('/my-bots');
        } else if (strategyOrigin === 'predefined' || searchParams?.get('source') === 'trading_strategies') {
            router.push('/predefined-strategies');
        } else {
            if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
            } else {
                router.push('/predefined-strategies');
            }
        }
    };

    const backButtonLabel = useMemo(() => {
        if (strategyOrigin === 'my-bots' || searchParams?.get('source') === 'user_strategies') {
            return 'Back';
        }
        if (strategyOrigin === 'predefined' || searchParams?.get('source') === 'trading_strategies') {
            return 'Back';
        }
        return 'Back';
    }, [strategyOrigin, searchParams]);

    /**
     * Execute Backtest Simulation manually from Toolbar
     */
    const handleRunBacktest = async () => {
        if (activeStrategyInfo?.strategy_id) {
            await executeRunById({
                ...activeStrategyInfo,
                symbol,
                interval,
                capital,
                quantity,
                fromDate,
                toDate
            });
            return;
        }

        setSimulationLoading(true);

        try {
            const entryConditions = {
                entry_start_time: '00:00',
                entry_end_time: '23:45',
                condition_type: 'all',
                rules: [
                    {
                        indicator1: { name: 'ema', parameters: { length: 20 } },
                        operator: 'crossover',
                        indicator2: { name: 'ema', parameters: { length: 50 } }
                    }
                ]
            };

            const exitConditions = {
                target: 50,
                target_type: 'points',
                stoploss: 25,
                stoploss_type: 'points',
                condition_type: 'all',
                rules: []
            };

            const payload = {
                stock_name: [symbol || 'XAUUSD'],
                from_date: fromDate || '2024-01-01',
                to_date: toDate || '2024-03-01',
                interval: interval || '15min',
                is_mis: true,
                entry_type: 0,
                quantity: parseFloat(quantity) || 0.01,
                inital_capital: parseFloat(capital) || 10000,
                data_provider: 'DB',
                include_plot: true,
                entry_conditions: entryConditions,
                exit_conditions: exitConditions
            };

            const res = await strategyStudioApi.runBacktest({
                ...payload,
                is_aibot: false,
            });

            if (res.success && res.data && (Array.isArray(res.data) ? res.data.length > 0 : !!res.data)) {
                const stockRes = Array.isArray(res.data) ? res.data[0] : res.data;
                const trips = parseRoundTrips(stockRes, parseFloat(capital) || 10000, parseFloat(quantity) || 0.01);
                const execParams = {
                    symbol: symbol || 'XAUUSD',
                    interval: interval || '15min',
                    capital: parseFloat(capital) || 10000,
                    quantity: parseFloat(quantity) || 0.01,
                    fromDate: fromDate || '2024-01-01',
                    toDate: toDate || '2024-03-01'
                };

                saveBacktestResponse({
                    strategy_id: null,
                    source: strategyOrigin || 'custom',
                    strategyName: strategyName || 'Algorithmic Strategy Backtest',
                    activeStrategyInfo: null,
                    results: stockRes,
                    roundTrips: trips,
                    executedParams: execParams,
                    symbol: execParams.symbol,
                    interval: execParams.interval,
                    capital: execParams.capital,
                    quantity: execParams.quantity,
                    fromDate: execParams.fromDate,
                    toDate: execParams.toDate
                });

                handleToast('Backtest simulation complete!');

                // Smoothly synchronize completion with API response arrival
                setSimulationFinishing(true);
                setTimeout(() => {
                    setResults(stockRes);
                    setRoundTrips(trips);
                    setExecutedParams(execParams);
                    setSimulationLoading(false);
                    setSimulationFinishing(false);
                }, 260);
            } else {
                setResults(null);
                setRoundTrips([]);
                setSimulationLoading(false);
                setSimulationFinishing(false);
                const errMsg = res?.error || res?.detail || 'No trade signals found for the chosen parameters.';
                if (String(errMsg).toLowerCase().includes('insufficient credit') || String(errMsg).toLowerCase().includes('out of credit') || res?.error_code === 'INSUFFICIENT_CREDITS') {
                    openCreditsModal();
                    refreshCreditsFromServer();
                }
                handleToast(errMsg);
            }
        } catch (err) {
            setSimulationLoading(false);
            setSimulationFinishing(false);
            handleToast('Simulation execution error.');
        }
    };

    return (
        <div className={styles.backtestContainer} data-lenis-prevent="true">
            <div className={styles.backtestInner}>
                <div className={styles.backtestPanel}>
                    {/* Background Cyber Waves */}
                    <BackgroundCyberWaves />

                    {/* Contextual Top Navigation & Strategy Header Bar */}
                    <div className={styles.backtestTopNav}>
                        <div className={styles.navLeftSection}>
                            <button
                                type="button"
                                className={styles.backBtn}
                                onClick={handleBackNavigation}
                                title={backButtonLabel}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M19 12H5M12 19l-7-7 7-7" />
                                </svg>
                                <span>{backButtonLabel}</span>
                            </button>

                            <div className={styles.navDivider} aria-hidden="true" />

                            <div className={styles.strategyInfoBlock}>
                                <div className={styles.titleRowWrap}>
                                    <h1 className={styles.headerStrategyTitle}>
                                        {strategyName || (activeStrategyInfo?.strategy_id ? 'Active Strategy Backtest' : 'Algorithmic Strategy Backtester')}
                                    </h1>
                                    <span className={styles.strategyOriginTag}>
                                        <span className={styles.originDot} />
                                        {strategyOrigin === 'my-bots' ? 'My Bot Strategy' : 'Predefined Model'}
                                    </span>
                                </div>
                                <div className={styles.metaChipsRow}>
                                    <span className={styles.metaChip}>
                                        <span className={styles.chipKey}>PAIR</span>
                                        <strong className={styles.chipVal}>{executedParams?.symbol ?? symbol}</strong>
                                    </span>
                                    <span className={styles.metaChip}>
                                        <span className={styles.chipKey}>INTERVAL</span>
                                        <strong className={styles.chipVal}>{executedParams?.interval ?? interval}</strong>
                                    </span>
                                    <span className={styles.metaChip}>
                                        <span className={styles.chipKey}>CAPITAL</span>
                                        <strong className={styles.chipVal}>${Number(executedParams?.capital ?? capital).toLocaleString()}</strong>
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className={styles.navRightSection}>
                            <div className={styles.statusLivePill}>
                                <span className={styles.liveDot} />
                                <span>{simulationLoading ? 'Simulating Engine...' : results ? 'Simulation Completed' : 'Engine Ready'}</span>
                            </div>
                        </div>
                    </div>

                    {/* Parameter Command Toolbar */}
                    <StudioToolbar
                        symbol={symbol}
                        setSymbol={setSymbol}
                        interval={interval}
                        setInterval={setInterval}
                        fromDate={fromDate}
                        setFromDate={setFromDate}
                        toDate={toDate}
                        setToDate={setToDate}
                        capital={capital}
                        setCapital={setCapital}
                        quantity={quantity}
                        setQuantity={setQuantity}
                        onRunBacktest={handleRunBacktest}
                        loading={simulationLoading}
                    />

                    {/* Main Content Area */}
                    <div ref={resultsRef} className={styles.contentArea} data-lenis-prevent="true">
                        {simulationLoading ? (
                            <div className={studioStyles.loadingOverlay}>
                                <SimulationProgressLoader
                                    symbol={symbol}
                                    interval={interval}
                                    isCompleting={simulationFinishing}
                                />
                            </div>
                        ) : results ? (
                            <BacktestResultsView
                                results={results}
                                roundTrips={roundTrips}
                                initialCapital={parseFloat(executedParams?.capital ?? capital) || 10000}
                                symbol={executedParams?.symbol ?? symbol}
                                interval={executedParams?.interval ?? interval}
                                quantity={parseFloat(executedParams?.quantity ?? quantity) || 0.01}
                            />
                        ) : (
                            /* Empty State Screen */
                            <div className={studioStyles.emptyState}>
                                <div className={studioStyles.emptyIllustration}>
                                    <AiBotSparkIcon size={44} color="#00B7FF" />
                                </div>
                                <h2>Algorithmic Strategy Backtester</h2>
                                <p>
                                    Configure your trading parameters in the toolbar above and click &quot;Run Backtest&quot; to simulate. Inspect performance curves, win rates, and individual round-trip trades.
                                </p>
                                <div className={studioStyles.flowSteps}>
                                    <div className={studioStyles.stepBox}>
                                        <div className={studioStyles.stepIconWrap}>
                                            <SlidersTuneIcon size={16} color="#00B7FF" />
                                        </div>
                                        <h4>Configure Parameters</h4>
                                        <p>Set symbol, timeframe, date range, capital and quantity above.</p>
                                    </div>
                                    <div className={studioStyles.stepBox}>
                                        <div className={studioStyles.stepIconWrap}>
                                            <ShieldCheckIcon size={16} color="#00B7FF" />
                                        </div>
                                        <h4>Validate & Inspect</h4>
                                        <p>Review entry rules, stop loss, and target conditions.</p>
                                    </div>
                                    <div className={studioStyles.stepBox}>
                                        <div className={studioStyles.stepIconWrap}>
                                            <RocketRunIcon size={16} color="#00B7FF" />
                                        </div>
                                        <h4>Simulate & Audit</h4>
                                        <p>Run backtest across historical candles with 1-click execution.</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
