'use client';
import { toast } from '@/components/toast';
import { openCreditsModal, refreshCreditsFromServer } from '@/lib/credits';
import { usePathname } from 'next/navigation';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import styles from './styles/strategyStudio.module.scss';
import BackgroundCyberWaves from './components/BackgroundCyberWaves';
import StrategyCopilotChat from './components/StrategyCopilotChat';
import ChatHistoryDrawer from './components/ChatHistoryDrawer';
import StudioToolbar from './components/StudioToolbar';
import SimulationProgressLoader from './components/SimulationProgressLoader';
import BacktestResultsView from './components/BacktestResultsView';
import StrategyModifyForm from './components/StrategyModifyForm';
import { EditPencilIcon, CloseXIcon } from './components/StudioIcons';
import useStrategyCopilot from './hooks/useStrategyCopilot';
import { strategyStudioApi } from './utils/strategyApi';
import { parseRoundTrips } from './utils/backtestEngine';
import { saveStudioSession, loadStudioSession, clearStudioSession } from './utils/sessionPersistence';

export default function StrategyStudio({ isAiBot: propIsAiBot } = {}) {
    const pathname = usePathname();
    const isAiBot = Boolean(
        propIsAiBot ??
        (pathname && (pathname.includes('/ai-bot-builder') || pathname.includes('/bot-builder') || pathname.includes('/strategy-studio')))
    );
    const {
        sessionId,
        metadata,
        indIndex,
        resp,
        messages,
        formErrors,
        result,
        busy,
        boot,
        sendMessage,
        retryMessage,
        saveDraft,
        runBacktest,
        historyList,
        setHistoryList,
        historyLoading,
        loadHistoryList,
        loadSession,
        newChat,
    } = useStrategyCopilot();

    const [isHistoryOpen, setIsHistoryOpen] = useState(false);

    const handleOpenHistoryAction = useCallback(() => {
        setIsHistoryOpen(true);
        loadHistoryList();
    }, [loadHistoryList]);

    // Backtest Parameters & State
    const [symbol, setSymbol] = useState('XAUUSD');
    const [interval, setInterval] = useState('15min');
    const [capital, setCapital] = useState(10000);
    const [quantity, setQuantity] = useState(0.01);
    const [fromDate, setFromDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 60);
        return d.toISOString().split('T')[0];
    });
    const [toDate, setToDate] = useState(() => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d.toISOString().split('T')[0];
    });

    const [isBacktestPanelOpen, setIsBacktestPanelOpen] = useState(false);
    const [isEditingForm, setIsEditingForm] = useState(false);
    const [editingStrategy, setEditingStrategy] = useState(null);
    const [simulationLoading, setSimulationLoading] = useState(false);
    const [simulationFinishing, setSimulationFinishing] = useState(false);
    const [backtestResults, setBacktestResults] = useState(null);
    const [backtestRoundTrips, setBacktestRoundTrips] = useState([]);
    const [executedParams, setExecutedParams] = useState(null);
    const [activeBacktestMsgId, setActiveBacktestMsgId] = useState(null);

    // Resizable Splitter State
    const gridRef = useRef(null);
    const rightPanelRef = useRef(null);
    const toolbarDirtyRef = useRef(false);

    // Smooth scroll right panel to top of results when response arrives
    useEffect(() => {
        if (!rightPanelRef.current) return;
        const scrollPanel = () => {
            if (rightPanelRef.current) {
                rightPanelRef.current.scrollTo({ top: 0, behavior: 'smooth' });
            }
        };
        if (backtestResults && !simulationLoading) {
            scrollPanel();
            const raf = requestAnimationFrame(scrollPanel);
            return () => cancelAnimationFrame(raf);
        }
    }, [backtestResults, simulationLoading]);
    const [chatWidthPercent, setChatWidthPercent] = useState(() => {
        if (typeof window !== 'undefined') {
            try {
                const saved = localStorage.getItem('chronosx_ai_bot_studio_chat_width');
                if (saved) {
                    const parsed = parseFloat(saved);
                    if (!isNaN(parsed) && parsed >= 22 && parsed <= 58) return parsed;
                }
            } catch (_) {}
        }
        return 35;
    });
    const [isDragging, setIsDragging] = useState(false);
    const [isMobile, setIsMobile] = useState(false);

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth <= 980);
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const handleSplitterMouseDown = useCallback((e) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleSplitterTouchStart = useCallback(() => {
        setIsDragging(true);
    }, []);

    useEffect(() => {
        if (!isDragging) return;

        let animationFrameId = null;

        const handlePointerMove = (clientX) => {
            if (!gridRef.current) return;
            if (animationFrameId) cancelAnimationFrame(animationFrameId);

            animationFrameId = requestAnimationFrame(() => {
                if (!gridRef.current) return;
                const rect = gridRef.current.getBoundingClientRect();
                const offsetX = clientX - rect.left;
                const totalWidth = rect.width;
                if (totalWidth <= 0) return;
                const newPercent = (offsetX / totalWidth) * 100;
                const clamped = Math.max(22, Math.min(58, newPercent));
                setChatWidthPercent(clamped);
            });
        };

        const onMouseMove = (e) => handlePointerMove(e.clientX);
        const onTouchMove = (e) => {
            if (e.touches && e.touches[0]) {
                handlePointerMove(e.touches[0].clientX);
            }
        };

        const onEnd = () => {
            setIsDragging(false);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            window.dispatchEvent(new Event('resize'));
        };

        window.addEventListener('mousemove', onMouseMove);
        window.addEventListener('mouseup', onEnd);
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('touchend', onEnd);
        window.addEventListener('touchcancel', onEnd);

        return () => {
            window.removeEventListener('mousemove', onMouseMove);
            window.removeEventListener('mouseup', onEnd);
            window.removeEventListener('touchmove', onTouchMove);
            window.removeEventListener('touchend', onEnd);
            window.removeEventListener('touchcancel', onEnd);
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
        };
    }, [isDragging]);

    useEffect(() => {
        if (typeof window !== 'undefined' && chatWidthPercent) {
            try {
                localStorage.setItem('chronosx_ai_bot_studio_chat_width', String(chatWidthPercent));
            } catch (_) {}
        }
    }, [chatWidthPercent]);

    // Rehydrate persisted backtest response and parameters on mount
    useEffect(() => {
        const cached = loadStudioSession();
        if (cached) {
            if (cached.results) {
                setBacktestResults(cached.results);
                if (Array.isArray(cached.roundTrips)) setBacktestRoundTrips(cached.roundTrips);
                if (cached.executedParams) setExecutedParams(cached.executedParams);
            }
            if (cached.symbol) setSymbol(cached.symbol);
            if (cached.interval) setInterval(cached.interval);
            if (cached.capital) setCapital(cached.capital);
            if (cached.quantity) setQuantity(cached.quantity);
            if (cached.fromDate) setFromDate(cached.fromDate);
            if (cached.toDate) setToDate(cached.toDate);
        }
        // Always preserve starting screen flow: backtest side opens only when user runs/opens backtest
        setIsBacktestPanelOpen(false);
    }, []);

    // Rehydrate on browser tab change / visibility change if discarded
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible' && !backtestResults) {
                const cached = loadStudioSession();
                if (cached?.results) {
                    setBacktestResults(cached.results);
                    if (Array.isArray(cached.roundTrips)) setBacktestRoundTrips(cached.roundTrips);
                    if (cached.executedParams) setExecutedParams(cached.executedParams);
                }
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [backtestResults]);

    // Sync parameters from configured strategy if present
    useEffect(() => {
        if (resp?.strategy) {
            const s = resp.strategy;
            const sym = (Array.isArray(s.stock_name) ? s.stock_name[0] : s.stock_name) || s.symbol;
            if (sym) setSymbol(sym);
            if (s.interval || s.timeframe) setInterval(s.interval || s.timeframe);
            if (s.from_date) setFromDate(s.from_date);
            if (s.to_date) setToDate(s.to_date);
            if (s.inital_capital || s.capital) setCapital(Number(s.inital_capital || s.capital));
            if (s.quantity) setQuantity(Number(s.quantity));
            toolbarDirtyRef.current = false;
        }
    }, [resp]);

    // Close Modify Form popup on Escape key
    useEffect(() => {
        if (!isEditingForm) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsEditingForm(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isEditingForm]);

    const handleMouseMove = useCallback((e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
        e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
    }, []);

    const handleNewChatAction = useCallback(() => {
        clearStudioSession();
        toolbarDirtyRef.current = false;
        setIsBacktestPanelOpen(false);
        setIsEditingForm(false);
        setEditingStrategy(null);
        setBacktestResults(null);
        setBacktestRoundTrips([]);
        setActiveBacktestMsgId(null);
        setIsHistoryOpen(false);
        newChat();
    }, [newChat]);

    const handleSelectBacktestResult = useCallback((btRes, msgId = null) => {
        if (!btRes) return;
        if (isBacktestPanelOpen && activeBacktestMsgId && msgId && activeBacktestMsgId === msgId) {
            setIsBacktestPanelOpen(false);
            return;
        }
        const execCap = parseFloat(btRes?.executed_payload?.inital_capital ?? capital) || 10000;
        const execQty = parseFloat(btRes?.executed_payload?.quantity ?? quantity) || 0.01;
        const trips = parseRoundTrips(btRes, execCap, execQty);
        const execSym = (Array.isArray(btRes?.executed_payload?.stock_name) ? btRes.executed_payload.stock_name[0] : btRes?.executed_payload?.stock_name) || symbol;
        const execIntv = btRes?.executed_payload?.interval || interval;
        const nextExecParams = {
            symbol: execSym,
            interval: execIntv,
            capital: execCap,
            quantity: execQty,
            fromDate: btRes?.executed_payload?.from_date || fromDate,
            toDate: btRes?.executed_payload?.to_date || toDate,
        };
        setBacktestResults(btRes);
        setBacktestRoundTrips(trips);
        setExecutedParams(nextExecParams);
        if (msgId) setActiveBacktestMsgId(msgId);
        setIsBacktestPanelOpen(true);
    }, [isBacktestPanelOpen, activeBacktestMsgId, capital, quantity, symbol, interval, fromDate, toDate]);

    // Full High-Fidelity Backtest Simulation via /interactive-run
    const handleExecuteBacktest = useCallback(async (customParams = null) => {
        setIsEditingForm(false);
        setIsBacktestPanelOpen(true);
        setSimulationLoading(true);
        setBacktestResults(null);
        setBacktestRoundTrips([]);

        const inlineCardStrat = customParams?.strategy || customParams?.strategy_json || null;
        const activeStrat = inlineCardStrat || resp?.strategy || {};
        const stratId = customParams?.strategy_id || customParams?.strategyId || activeStrat?.strategy_id || activeStrat?.id || resp?.strategy_id || resp?.id;
        const useInlineFields = Boolean(inlineCardStrat && !toolbarDirtyRef.current);
        const inlinePair = Array.isArray(activeStrat.stock_name) ? activeStrat.stock_name[0] : (activeStrat.stock_name || activeStrat.symbol);
        const sym = customParams?.symbol || (useInlineFields ? (inlinePair || symbol) : (symbol || inlinePair)) || 'EURUSD';
        const intv = customParams?.interval || (useInlineFields ? (activeStrat.interval || activeStrat.timeframe || interval) : (interval || activeStrat.interval)) || '30min';
        const cap = parseFloat(customParams?.capital || (useInlineFields ? (activeStrat.inital_capital || activeStrat.capital || capital) : (capital || activeStrat.inital_capital))) || 10000;
        const qty = parseFloat(customParams?.quantity || (useInlineFields ? (activeStrat.quantity || quantity) : (quantity || activeStrat.quantity))) || 0.01;
        const rawFrom = customParams?.fromDate || customParams?.from_date || (useInlineFields ? (activeStrat.from_date || fromDate) : fromDate);
        const rawTo = customParams?.toDate || customParams?.to_date || (useInlineFields ? (activeStrat.to_date || toDate) : toDate);
        const normalizeIso = (val) => {
            if (!val || typeof val !== 'string') return val;
            if (val.includes('/')) {
                const p = val.split('/');
                if (p.length === 3 && p[2].length === 4) {
                    return p[2] + '-' + p[0].padStart(2, '0') + '-' + p[1].padStart(2, '0');
                }
            }
            return val;
        };
        const from = normalizeIso(rawFrom);
        const to = normalizeIso(rawTo);

        const isCreditError = (val) => {
            if (!val) return false;
            if (typeof val === 'string') {
                const lower = val.toLowerCase();
                return lower.includes('insufficient credit') || lower.includes('out of credit') || lower.includes('not enough credit');
            }
            const code = val.error_code || val.errorCode || val.detail?.error_code || val.body?.error_code;
            if (code === 'INSUFFICIENT_CREDITS' || code === 'OUT_OF_CREDITS') return true;
            const msg = String(
                val.detail?.message ||
                val.detail ||
                val.message ||
                val.error ||
                val.body?.detail?.message ||
                val.body?.detail ||
                val.body?.message ||
                val.body?.error ||
                ''
            ).toLowerCase();
            return msg.includes('insufficient credit') || msg.includes('out of credit') || msg.includes('not enough credit');
        };

        const handleFail = (errOrMsg, isCredit = false) => {
            setSimulationLoading(false);
            setSimulationFinishing(false);
            setBacktestResults(null);
            setBacktestRoundTrips([]);
            setIsBacktestPanelOpen(false);
            saveStudioSession({
                sessionId,
                results: null,
                roundTrips: [],
                executedParams: null,
                isBacktestPanelOpen: false,
                symbol: sym,
                interval: intv,
                capital: cap,
                quantity: qty,
                fromDate: from,
                toDate: to
            });
            if (isCredit) {
                toast.error(typeof errOrMsg === 'string' ? errOrMsg : 'Insufficient credits to run backtest simulation.');
                openCreditsModal();
                refreshCreditsFromServer();
            } else if (errOrMsg) {
                toast.error(typeof errOrMsg === 'string' ? errOrMsg : 'Backtest execution failed.');
            }
        };

        try {
            let resData = null;

            // 1. Direct Run via /interactive-run with strategy_id ONLY when no inline strategy snapshot was provided
            if (stratId && !inlineCardStrat) {
                const overrideParams = customParams || (toolbarDirtyRef.current ? {
                    symbol: sym,
                    stock_name: [sym],
                    interval: intv,
                    from_date: from,
                    to_date: to,
                    inital_capital: cap,
                    capital: cap,
                    quantity: qty,
                } : {});
                const byIdRes = await strategyStudioApi.runBacktestById({
                    strategy_id: stratId,
                    is_aibot: isAiBot,
                    ...overrideParams,
                }).catch(() => null);
                if (isCreditError(byIdRes)) {
                    handleFail(byIdRes?.error || byIdRes?.message || byIdRes?.detail, true);
                    return;
                }
                if (byIdRes && (byIdRes.status === 'success' || byIdRes.success) && byIdRes.data) {
                    const dataObj = byIdRes.data || {};
                    const rawObj = byIdRes.raw || {};
                    const stockData = Array.isArray(rawObj.data) && rawObj.data.length > 0 ? rawObj.data[0] : (dataObj || {});
                    resData = {
                        ...rawObj,
                        ...dataObj,
                        candles: stockData.candles || stockData.market_data || dataObj.candles || rawObj.candles || [],
                        chart_markers: rawObj.chart_markers || stockData.chart_markers || dataObj.chart_markers || [],
                        positions: rawObj.positions || stockData.positions || dataObj.positions || [],
                    };
                }
            }

            // 2. Run via interactive-run API (/interactive-run with sessionId & strategy_id)
            if (!resData && sessionId) {
                const runRes = await runBacktest({
                    strategy_id: stratId,
                    includePlot: true,
                    is_aibot: isAiBot,
                    ...(customParams?.is_historical_run ? { is_historical_run: true } : {}),
                    strategy: {
                        ...activeStrat,
                        stock_name: [sym],
                        interval: intv,
                        from_date: from,
                        to_date: to,
                        inital_capital: cap,
                        quantity: qty,
                    },
                    strategy_json: {
                        ...activeStrat,
                        stock_name: [sym],
                        interval: intv,
                        from_date: from,
                        to_date: to,
                        inital_capital: cap,
                        quantity: qty,
                    },
                    symbol: sym,
                    stock_name: [sym],
                    interval: intv,
                    from_date: from,
                    to_date: to,
                    inital_capital: cap,
                    capital: cap,
                    quantity: qty,
                }).catch(() => null);
                if (isCreditError(runRes) || isCreditError(runRes?.body)) {
                    handleFail(runRes?.body?.detail || runRes?.body?.message || runRes?.body?.error || runRes?.error, true);
                    return;
                }
                if (runRes && runRes.btMessageId) {
                    setActiveBacktestMsgId(runRes.btMessageId);
                }
                if (runRes && runRes.ok && runRes.body) {
                    const body = runRes.body;
                    const hasPositions = Array.isArray(body?.positions) && body.positions.length > 0;
                    const hasData = Array.isArray(body?.data) && body.data.length > 0;
                    if (body.success || body.total_trades !== undefined || hasPositions || hasData) {
                        const stockData = hasData ? (body.data[0] || {}) : {};
                        resData = {
                            ...body,
                            candles: stockData.candles || stockData.market_data || body.candles || [],
                            chart_markers: body.chart_markers || stockData.chart_markers || [],
                            positions: hasPositions ? body.positions : (stockData.positions || []),
                        };
                    }
                }
            }

            // 3. Fallback direct execution via strategyStudioApi.runBacktest
            if (!resData || (!resData.success && !resData.data && resData.total_trades === undefined)) {
                const payload = {
                    stock_name: [sym],
                    from_date: from,
                    to_date: to,
                    interval: intv,
                    is_mis: true,
                    entry_type: 0,
                    quantity: qty,
                    inital_capital: cap,
                    data_provider: 'DB',
                    include_plot: true,
                    strategy_name: activeStrat.strategy_name || `Strategy_${sym}_${intv}`,
                    entry_conditions: activeStrat.entry_conditions || {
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
                    },
                    exit_conditions: activeStrat.exit_conditions || {
                        target: 50,
                        target_type: 'points',
                        stoploss: 25,
                        stoploss_type: 'points',
                        condition_type: 'all',
                        rules: []
                    }
                };

                const res = await strategyStudioApi.runBacktest({
                    ...payload,
                    is_aibot: isAiBot,
                }).catch(() => null);

                if (isCreditError(res)) {
                    handleFail(res?.error || res?.detail || res?.message, true);
                    return;
                }

                if (res && (res.status === 'success' || res.success) && res.data) {
                    const dataObj = Array.isArray(res.data) ? res.data[0] : res.data;
                    const rawObj = res.raw || {};
                    const stockData = Array.isArray(rawObj.data) && rawObj.data.length > 0 ? rawObj.data[0] : (dataObj || {});
                    resData = {
                        ...rawObj,
                        ...dataObj,
                        candles: stockData.candles || stockData.market_data || dataObj.candles || rawObj.candles || [],
                        chart_markers: rawObj.chart_markers || stockData.chart_markers || dataObj.chart_markers || [],
                        positions: rawObj.positions || stockData.positions || dataObj.positions || [],
                    };
                } else {
                    handleFail(res?.error || 'Backtest simulation could not be completed.', isCreditError(res));
                    return;
                }
            }

            if (!resData) {
                handleFail('No backtest results returned from engine.');
                return;
            }

            if (typeof window !== 'undefined') {
                window.dispatchEvent(new Event('user:updated'));
            }

            const trips = parseRoundTrips(resData, cap, qty);
            const execParams = {
                symbol: sym,
                interval: intv,
                capital: cap,
                quantity: qty,
                fromDate: from,
                toDate: to
            };
            saveStudioSession({
                sessionId,
                results: resData,
                roundTrips: trips,
                executedParams: execParams,
                isBacktestPanelOpen: true,
                symbol: sym,
                interval: intv,
                capital: cap,
                quantity: qty,
                fromDate: from,
                toDate: to
            });

            // Smooth completion animation synced with API arrival
            setSimulationFinishing(true);
            setTimeout(() => {
                setBacktestResults(resData);
                setBacktestRoundTrips(trips);
                setExecutedParams(execParams);
                setSimulationLoading(false);
                setSimulationFinishing(false);
            }, 260);
        } catch (err) {
            console.error('Backtest error:', err);
            handleFail(err?.message || 'Simulation execution error.', isCreditError(err));
        }
    }, [sessionId, runBacktest, resp, symbol, interval, capital, quantity, fromDate, toDate, isAiBot]);

    return (
        <div
            className={styles.studio}
            data-lenis-prevent="true"
        >
            {/* Global Interactive Pointer Spotlight */}
            <div className={styles.pointerSpotlight} />

            {/* Subtle Cyber Grid Matrix */}
            <div className={styles.cyberGridBackground} />

            {/* Ambient Animated Cyber Waves */}
            <BackgroundCyberWaves />

            {/* Main Workspace Layout (Centered single-column chat OR 2-panel with Backtest Studio) */}
            <div
                ref={gridRef}
                className={`${styles.activeBodyGrid} ${!isBacktestPanelOpen ? styles.singleMode : ''} ${isDragging ? styles.isDraggingGrid : ''}`}
                style={
                    !isMobile && isBacktestPanelOpen
                        ? {
                              gridTemplateColumns: `minmax(340px, ${chatWidthPercent}%) 12px minmax(420px, 1fr)`,
                              transition: isDragging ? 'none' : 'grid-template-columns 0.4s cubic-bezier(0.16, 1, 0.3, 1)'
                          }
                        : undefined
                }
            >
                <div className={styles.activeChat}>
                    <StrategyCopilotChat
                        messages={messages}
                        inputState={resp?.input}
                        ctaButtons={resp?.cta_buttons}
                        busy={busy}
                        resp={resp}
                        metadata={metadata}
                        indIndex={indIndex}
                        formErrors={formErrors}
                        result={result}
                        hasBacktestRun={Boolean(result || simulationLoading)}
                        isBacktestOpen={isBacktestPanelOpen}
                        activeBacktestMsgId={activeBacktestMsgId}
                        onSaveDraft={saveDraft}
                        onSendMessage={(text, extra) => {
                            if (isBacktestPanelOpen) {
                                setIsBacktestPanelOpen(false);
                            }
                            return sendMessage(text, extra);
                        }}
                        onRetryMessage={retryMessage}
                        onRunBacktest={handleExecuteBacktest}
                        onOpenHistory={handleOpenHistoryAction}
                        onNewChat={handleNewChatAction}
                        onSelectBacktestResult={handleSelectBacktestResult}
                        onOpenModifyForm={(cardStrat) => {
                            setEditingStrategy(cardStrat || resp?.strategy || null);
                            setIsEditingForm(true);
                            setIsBacktestPanelOpen(false);
                        }}
                        onOpenBacktest={() => {
                            setIsBacktestPanelOpen(true);
                            saveStudioSession({
                                sessionId,
                                results: backtestResults || result,
                                roundTrips: backtestRoundTrips,
                                executedParams,
                                isBacktestPanelOpen: true,
                                symbol,
                                interval,
                                capital,
                                quantity,
                                fromDate,
                                toDate
                            });
                        }}
                        onCloseBacktest={() => {
                            setIsBacktestPanelOpen(false);
                            saveStudioSession({
                                sessionId,
                                results: backtestResults || result,
                                roundTrips: backtestRoundTrips,
                                executedParams,
                                isBacktestPanelOpen: false,
                                symbol,
                                interval,
                                capital,
                                quantity,
                                fromDate,
                                toDate
                            });
                        }}
                        isEditingForm={isEditingForm}
                    />
                </div>

                {/* Resizable Splitter Line Handle */}
                {isBacktestPanelOpen && (
                    <div
                        className={`${styles.resizerSplitter} ${isDragging ? styles.resizerActive : ''}`}
                        onMouseDown={handleSplitterMouseDown}
                        onTouchStart={handleSplitterTouchStart}
                        title="Drag to resize panels"
                        role="separator"
                        aria-orientation="vertical"
                    >
                        <div className={styles.resizerLine} />
                    </div>
                )}

                {/* ── RIGHT PANEL: Backtest Studio & Results (Interactive Candlestick, Performance Curves, Trades) ── */}
                {isBacktestPanelOpen && (
                    <div className={styles.activeResultsCard} data-lenis-prevent="true">
                        {/* Top Parameter Command Toolbar */}
                        <StudioToolbar
                            symbol={symbol}
                            setSymbol={(v) => { toolbarDirtyRef.current = true; setSymbol(v); }}
                            interval={interval}
                            setInterval={(v) => { toolbarDirtyRef.current = true; setInterval(v); }}
                            fromDate={fromDate}
                            setFromDate={(v) => { toolbarDirtyRef.current = true; setFromDate(v); }}
                            toDate={toDate}
                            setToDate={(v) => { toolbarDirtyRef.current = true; setToDate(v); }}
                            capital={capital}
                            setCapital={(v) => { toolbarDirtyRef.current = true; setCapital(v); }}
                            quantity={quantity}
                            setQuantity={(v) => { toolbarDirtyRef.current = true; setQuantity(v); }}
                            onRunBacktest={() => handleExecuteBacktest()}
                            loading={simulationLoading}
                            onClose={() => {
                                setIsBacktestPanelOpen(false);
                                saveStudioSession({
                                    sessionId,
                                    results: backtestResults,
                                    roundTrips: backtestRoundTrips,
                                    executedParams,
                                    isBacktestPanelOpen: false,
                                    symbol,
                                    interval,
                                    capital,
                                    quantity,
                                    fromDate,
                                    toDate
                                });
                            }}
                        />

                        {/* Right Panel Main Content Area */}
                        <div ref={rightPanelRef} className={styles.rightPanelContentArea} data-lenis-prevent="true">
                            {simulationLoading ? (
                                <div className={styles.loadingOverlay}>
                                    <SimulationProgressLoader
                                        symbol={symbol}
                                        interval={interval}
                                        isCompleting={simulationFinishing}
                                    />
                                </div>
                            ) : backtestResults ? (
                                <BacktestResultsView
                                    results={backtestResults}
                                    roundTrips={backtestRoundTrips || []}
                                    initialCapital={parseFloat(executedParams?.capital ?? capital) || 10000}
                                    symbol={executedParams?.symbol ?? symbol}
                                    interval={executedParams?.interval ?? interval}
                                    quantity={parseFloat(executedParams?.quantity ?? quantity) || 0.01}
                                />
                            ) : (
                                <div className={styles.emptyState}>
                                    <h2>Algorithmic Strategy Backtester</h2>
                                    <p>Configure parameters above and click &quot;Run Backtest&quot; to simulate performance.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* ── MODAL POPUP: Strategy Modification Form (Centered Dialog Overlay) ── */}
            {isEditingForm && typeof document !== 'undefined' && createPortal(
                <div
                    className={styles.strategyModalOverlay}
                    data-lenis-prevent="true"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setIsEditingForm(false);
                    }}
                >
                    <div className={styles.strategyModalDialog}>
                        <div className={styles.strategyModalHeader}>
                            <div className={styles.sidePanelHeaderLeft}>
                                <div className={styles.headerIconWrap}>
                                    <EditPencilIcon size={16} color="#18c98b" />
                                </div>
                                <div>
                                    <div className={styles.title}>Modify Strategy</div>
                                    <div className={styles.statusPillSmall}>
                                        <span className={styles.statusDot} />
                                        <span>{resp?.strategy?.strategy_name || 'Dynamic Strategy Configuration'}</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                className={styles.sidePanelCloseBtn}
                                onClick={() => setIsEditingForm(false)}
                                title="Close strategy form"
                            >
                                <CloseXIcon size={14} />
                            </button>
                        </div>
                        <div className={styles.strategyModalBody} data-lenis-prevent="true">
                            <StrategyModifyForm
                                initialStrategy={editingStrategy || resp?.strategy}
                                metadata={metadata}
                                indIndex={indIndex}
                                formErrors={formErrors}
                                busy={busy}
                                hideTitle={true}
                                onSave={async (draft) => {
                                    await saveDraft(draft);
                                    setEditingStrategy(null);
                                    setIsEditingForm(false);
                                }}
                                onCancel={() => {
                                    setEditingStrategy(null);
                                    setIsEditingForm(false);
                                }}
                            />
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Chat History Slide-over Drawer */}
            <ChatHistoryDrawer
                isOpen={isHistoryOpen}
                onClose={() => setIsHistoryOpen(false)}
                historyList={historyList}
                loading={historyLoading}
                currentSessionId={sessionId}
                onSelectSession={async (sid) => {
                    setEditingStrategy(null);
                    setActiveBacktestMsgId(null);
                    const loadedRes = await loadSession(sid);
                    if (loadedRes?.backtestResult) {
                        setBacktestResults(loadedRes.backtestResult);
                        setBacktestRoundTrips(parseRoundTrips(loadedRes.backtestResult, capital, quantity));
                    } else {
                        setBacktestResults(null);
                        setBacktestRoundTrips([]);
                    }
                    setIsHistoryOpen(false);
                }}
                onDeleteSession={(sid, e) => {
                    if (e) e.stopPropagation();
                    setHistoryList((prev) => prev.filter((item) => (item.session_id || item.id) !== sid));
                }}
                onNewChat={handleNewChatAction}
            />
        </div>
    );
}
