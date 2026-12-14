'use client';

import { getStoredValue } from '@/lib/lunarWolfStorage';
import { useState, useEffect, useCallback, useRef } from 'react';
import { openCreditsModal, refreshCreditsFromServer } from '@/lib/credits';
import { useLanguage } from '@/context/LanguageContext';
import { interactiveCopilotApi, getInteractiveApiBase, categorizeChatError } from '../utils/strategyApi';
import { appendSingleErrorMessage } from '@/rendering/aiAssistant/utils/chatErrorMessages';
import { parseButtonsFromText } from '../utils/chatUiHelpers';
import { tryParseBacktestStats, formatBacktestStatsToReadable, normalizeBacktestResult } from '../utils/chatTextFormatter';

const generateSessionId = () =>
    'sess_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

const strategyCanonicalSignature = (s) => {
    if (!s || typeof s !== 'object') return '';
    const pair = Array.isArray(s.stock_name) ? s.stock_name[0] : (s.stock_name || s.symbol || '');
    const ent = s.entry_conditions || {};
    const ex = s.exit_conditions || {};
    return JSON.stringify({
        stock_name: pair ? [String(pair).toUpperCase()] : [],
        interval: s.interval || s.timeframe || null,
        from_date: s.from_date || null,
        to_date: s.to_date || null,
        entry_type: s.entry_type ?? null,
        quantity: Number(s.quantity ?? 0.01),
        inital_capital: Number(s.inital_capital ?? s.capital ?? 10000),
        entry_conditions: {
            timeframe: ent.timeframe || ent.interval || null,
            condition_type: ent.condition_type || 'all',
            entry_start_time: ent.entry_start_time || '00:00',
            entry_end_time: ent.entry_end_time || '23:59',
            rules: Array.isArray(ent.rules) ? ent.rules.map((r) => ({
                ...r,
                timeframe: r?.timeframe || r?.interval || null,
                indicator1: r?.indicator1 ? { ...r.indicator1, timeframe: r.indicator1.timeframe || null } : r?.indicator1,
                indicator2: r?.indicator2 ? { ...r.indicator2, timeframe: r.indicator2.timeframe || null } : r?.indicator2,
            })) : [],
        },
        exit_conditions: {
            timeframe: ex.timeframe || ex.interval || null,
            target: ex.target ?? null,
            target_type: ex.target_type || 'points',
            stoploss: ex.stoploss ?? null,
            stoploss_type: ex.stoploss_type || 'points',
            atr_length: ex.atr_length ?? 14,
            trailing_stoploss: Boolean(ex.trailing_stoploss),
            condition_type: ex.condition_type || 'any',
            rules: Array.isArray(ex.rules) ? ex.rules.map((r) => ({
                ...r,
                timeframe: r?.timeframe || r?.interval || null,
                indicator1: r?.indicator1 ? { ...r.indicator1, timeframe: r.indicator1.timeframe || null } : r?.indicator1,
                indicator2: r?.indicator2 ? { ...r.indicator2, timeframe: r.indicator2.timeframe || null } : r?.indicator2,
            })) : [],
        },
    });
};

const areStrategiesEqual = (a, b) => Boolean(a && b) && strategyCanonicalSignature(a) === strategyCanonicalSignature(b);

const hasCompleteStrategySpec = (s) => Boolean(
    s &&
    (Array.isArray(s.stock_name) ? s.stock_name[0] : (s.stock_name || s.symbol)) &&
    (s.interval || s.timeframe) &&
    s.from_date &&
    s.to_date &&
    Array.isArray(s.entry_conditions?.rules) &&
    s.entry_conditions.rules.length > 0 &&
    (
        s.exit_conditions?.target != null ||
        s.exit_conditions?.stoploss != null ||
        (s.exit_conditions?.rules?.length || 0) > 0
    )
);

export default function useStrategyCopilot() {
    const { language = 'en' } = useLanguage();
    const [sessionId, setSessionId] = useState(generateSessionId);
    const [metadata, setMetadata] = useState(null);
    const [indIndex, setIndIndex] = useState({});
    const [resp, setResp] = useState(null);
    const [messages, setMessages] = useState([]);
    const [mode, setMode] = useState('view'); // 'view' | 'edit'
    const [editDraft, setEditDraft] = useState(null);
    const [formErrors, setFormErrors] = useState([]);
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [apiBase, setApiBase] = useState('');
    const [bootError, setBootError] = useState(null);

    const isInitializedRef = useRef(false);

    // Initialize apiBase on mount
    useEffect(() => {
        setApiBase(getInteractiveApiBase());
    }, []);

    // Apply Copilot Response to state and chat messages
    const applyResponse = useCallback((r, withMessage = true) => {
        setResp(r);
        const replyText = r?.reply || r?.text || r?.message || '';
        let rawButtons =
            (Array.isArray(r?.cta_buttons) && r.cta_buttons.length > 0)
                ? r.cta_buttons
                : (Array.isArray(r?.options) && r.options.length > 0)
                    ? r.options
                    : (Array.isArray(r?.buttons) && r.buttons.length > 0)
                        ? r.buttons
                        : (Array.isArray(r?.ctaButtons) && r.ctaButtons.length > 0)
                            ? r.ctaButtons
                            : [];

        if (rawButtons.length === 0 && replyText) {
            const parsed = parseButtonsFromText(replyText);
            if (parsed.length > 0) rawButtons = parsed;
        }

        const rIsComplete = Boolean(
            r?.json_fulfilled === true ||
            String(r?.json_fulfilled) === 'true' ||
            r?.complete === true ||
            String(r?.complete) === 'true' ||
            r?.ready_for_backtest === true ||
            r?.asking_for === 'none'
        );

        if (withMessage && (replyText || rawButtons.length > 0)) {
            setMessages((prev) => {
                let lastSnap = null;
                for (let i = prev.length - 1; i >= 0; i--) {
                    if (prev[i]?.strategySnapshot) {
                        lastSnap = prev[i].strategySnapshot;
                        break;
                    }
                }
                const shouldAttachSnapshot = Boolean(
                    rIsComplete &&
                    hasCompleteStrategySpec(r?.strategy) &&
                    (!lastSnap || !areStrategiesEqual(r.strategy, lastSnap))
                );
                return [
                    ...prev,
                    {
                        id: 'ai_' + Date.now() + Math.random(),
                        role: 'ai',
                        text: replyText,
                        cta_buttons: rawButtons,
                        options: rawButtons,
                        buttons: rawButtons,
                        ...(typeof r === 'object' ? r : {}),
                        ...(shouldAttachSnapshot
                            ? {
                                strategySnapshot: r.strategy,
                                strategySummarySnapshot: r.strategy_summary,
                            }
                            : {}),
                    },
                ];
            });
        }
    }, []);

    // Core Chat invocation
    const chat = useCallback(
        async (payload, userText, sid = sessionId, extra = {}) => {
            if (busy) return;
            if (userText) {
                setMessages((prev) => [
                    ...prev,
                    {
                        id: 'usr_' + Date.now() + Math.random(),
                        role: 'user',
                        text: userText,
                        ...extra
                    },
                ]);
            }
            setBusy(true);

            try {
                const { ok, status, body } = await interactiveCopilotApi.chat({
                    session_id: sid,
                    language: payload?.language || language,
                    ...payload,
                });

                setBusy(false);

                if (!ok || !body?.success) {
                    const errorDetail = categorizeChatError(body, status);
                    setMessages((prev) => appendSingleErrorMessage(prev, {
                        id: 'err_' + Date.now(),
                        role: 'error',
                        ...errorDetail,
                        retryPayload: { payload, userText, sid, extra }
                    }));
                    return;
                }

                // If backend returned a new or normalized session_id
                if (body.session_id && body.session_id !== sid) {
                    setSessionId(body.session_id);
                }

                // Merge body and body.data to ensure cta_buttons / options are never missed
                const combinedData = {
                    ...(typeof body === 'object' ? body : {}),
                    ...(typeof body?.data === 'object' ? body.data : {}),
                    language: body?.data?.language || body?.language || undefined,
                    language_code: body?.data?.language_code || body?.language_code || undefined,
                };

                let buttons =
                    (Array.isArray(combinedData.cta_buttons) && combinedData.cta_buttons.length > 0)
                        ? combinedData.cta_buttons
                        : (Array.isArray(combinedData.options) && combinedData.options.length > 0)
                            ? combinedData.options
                            : (Array.isArray(body?.cta_buttons) && body.cta_buttons.length > 0)
                                ? body.cta_buttons
                                : (Array.isArray(body?.data?.cta_buttons) && body.data.cta_buttons.length > 0)
                                    ? body.data.cta_buttons
                                    : (Array.isArray(body?.options) && body.options.length > 0)
                                        ? body.options
                                        : (Array.isArray(body?.data?.options) && body.data.options.length > 0)
                                            ? body.data.options
                                            : [];

                if ((!buttons || buttons.length === 0) && combinedData.reply) {
                    const parsed = parseButtonsFromText(combinedData.reply);
                    if (parsed.length > 0) buttons = parsed;
                }

                combinedData.cta_buttons = buttons;
                combinedData.options = buttons;
                combinedData.buttons = buttons;

                applyResponse(combinedData, true);
            } catch (err) {
                setBusy(false);
                const errorDetail = categorizeChatError(err.message, 0);
                setMessages((prev) => appendSingleErrorMessage(prev, {
                    id: 'err_' + Date.now(),
                    role: 'error',
                    ...errorDetail,
                    retryPayload: { payload, userText, sid, extra }
                }));
            }
        },
        [busy, sessionId, language, applyResponse]
    );

    // Retry a failed message seamlessly
    const retryMessage = useCallback(
        (retryPayload) => {
            if (!retryPayload || busy) return;
            const { payload, sid, extra } = retryPayload;
            // Remove previous error bubble
            setMessages((prev) => prev.filter((m) => m.role !== 'error'));
            chat(payload, null, sid || sessionId, extra);
        },
        [busy, chat, sessionId]
    );

    // Send a message typed by user or clicked via CTA
    const sendMessage = useCallback(
        (text, extra = {}) => {
            const trimmed = (text || '').trim();
            if (!trimmed || busy) return;
            chat({ message: trimmed, ...extra }, trimmed, sessionId, extra);
        },
        [busy, chat, sessionId]
    );

    // Boot fresh session (resets to initial clean state)
    const boot = useCallback(async (shouldStartChat = false) => {
        const nextSid = generateSessionId();
        setSessionId(nextSid);
        setResp(null);
        setResult(null);
        setMode('view');
        setFormErrors([]);
        setMessages([]);
        setBootError(null);
        setBusy(true);

        try {
            const metaRes = await interactiveCopilotApi.getMetadata();
            let m = null;
            if (metaRes.ok && metaRes.body?.success) {
                m = metaRes.body;
            } else {
                console.warn('[useStrategyCopilot] Metadata fetch unsuccessful, using local fallback catalog.');
            }

            const rawData = m || {};
            // API may return indicator_groups at top level or nested under .data
            const metaData = {
                ...rawData,
                pairs: rawData.pairs || rawData.data?.pairs || [],
                timeframes: rawData.timeframes || rawData.data?.timeframes || [],
                directions: rawData.directions || rawData.data?.directions || [],
                exit_value_types: rawData.exit_value_types || rawData.data?.exit_value_types || [],
                condition_types: rawData.condition_types || rawData.data?.condition_types || [],
                operators: rawData.operators || rawData.data?.operators || [],
                indicator_groups: rawData.indicator_groups || rawData.data?.indicator_groups || [],
            };
            setMetadata(metaData);

            // Build indicator index
            const index = {};
            (metaData.indicator_groups || []).forEach((g) => {
                (g.indicators || []).forEach((ind) => {
                    index[ind.name] = ind;
                });
            });
            setIndIndex(index);
            setBusy(false);

            // Only trigger starting chat if explicitly requested
            if (shouldStartChat) {
                await chat({ action: 'start' }, null, nextSid);
            }
        } catch (err) {
            setBootError(err.message);
            setBusy(false);
        }
    }, [chat]);

    // Initial boot on mount: loads metadata in background, leaves messages empty for explore screen
    useEffect(() => {
        if (!isInitializedRef.current) {
            isInitializedRef.current = true;
            boot(false);
        }
    }, [boot]);

    // Save manual modifications from form
    const saveDraft = useCallback(
        async (strategyData) => {
            setBusy(true);
            try {
                const { ok, body } = await interactiveCopilotApi.modify({
                    sessionId,
                    strategy: strategyData,
                });
                setBusy(false);

                if (ok && body?.success) {
                    setMode('view');
                    setFormErrors([]);
                    applyResponse(body.data, false);
                    const savedStrat = body.data?.strategy || strategyData;
                    const savedSummary = body.data?.strategy_summary;
                    setMessages((prev) => {
                        let lastSnapIdx = -1;
                        let lastBtIdx = -1;
                        for (let i = 0; i < prev.length; i++) {
                            if (prev[i]?.strategySnapshot && prev[i]?.role !== 'backtest') lastSnapIdx = i;
                            if (prev[i]?.role === 'backtest') lastBtIdx = i;
                        }
                        const unchangedSinceLastBox =
                            lastSnapIdx >= 0 &&
                            areStrategiesEqual(prev[lastSnapIdx].strategySnapshot, savedStrat);
                        const shouldAttach =
                            hasCompleteStrategySpec(savedStrat) &&
                            (!unchangedSinceLastBox || lastBtIdx > lastSnapIdx);
                        return [
                            ...prev,
                            {
                                id: 'sys_' + Date.now(),
                                role: 'sys',
                                text: 'Strategy updated and saved from the form.',
                                ...(shouldAttach
                                    ? {
                                        strategySnapshot: savedStrat,
                                        strategySummarySnapshot: savedSummary,
                                    }
                                    : {}),
                            },
                        ];
                    });
                    return { success: true };
                } else {
                    const errs =
                        body?.errors ||
                        body?.data?.errors ||
                        [body?.error || body?.message || 'Failed to save strategy changes'];
                    setFormErrors(Array.isArray(errs) ? errs : [String(errs)]);
                    return { success: false, errors: errs };
                }
            } catch (err) {
                setBusy(false);
                const errs = [err.message || 'Network error saving strategy'];
                setFormErrors(errs);
                return { success: false, errors: errs };
            }
        },
        [sessionId, applyResponse]
    );

    // Run Backtest
    const runBacktest = useCallback(
        async ({ includePlot = true, strategy: customStrat, strategy_json: customJson, strategy_id: customStratId, strategyId, userId, is_aibot = false, isAiBot = false, is_historical_run = false, isHistoricalRun = false } = {}) => {
            setBusy(true);
            try {
                const stratToRun = customJson || customStrat || resp?.strategy || {};
                const effectiveStratId = customStratId || strategyId || stratToRun?.strategy_id || stratToRun?.id || resp?.strategy_id || resp?.id;
                const isAi = Boolean(is_aibot || isAiBot);
                const isHist = Boolean(is_historical_run || isHistoricalRun);
                const { ok, body } = await interactiveCopilotApi.run({
                    sessionId,
                    strategy_id: effectiveStratId,
                    includePlot,
                    strategy: stratToRun,
                    strategy_json: stratToRun,
                    userId,
                    is_aibot: isAi,
                    ...(isHist ? { is_historical_run: true } : {}),
                });
                setBusy(false);
                setResult(body);

                const isCreditErr =
                    body?.error_code === 'INSUFFICIENT_CREDITS' ||
                    body?.detail?.error_code === 'INSUFFICIENT_CREDITS' ||
                    /insufficient credit|out of credit|not enough credit/i.test(String(body?.detail || body?.message || body?.error || ''));

                if (isCreditErr) {
                    openCreditsModal();
                    refreshCreditsFromServer();
                }

                const btId = 'bt_' + Date.now() + Math.random().toString(36).slice(2, 6);
                if (ok && body?.success) {
                    const total = body.total_trades ?? 0;
                    const winRate = Number(body.win_rate ?? 0).toFixed(2);
                    const pnl = Number(body.pnl ?? 0).toFixed(2);
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: btId,
                            role: 'backtest',
                            text: `Backtest finished: ${total} trades, win rate ${winRate}%, PnL $${pnl}.`,
                            backtestResult: body,
                            strategySnapshot: stratToRun,
                        },
                    ]);
                } else {
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: btId,
                            role: 'backtest',
                            text: body?.error || body?.message || 'Backtest execution failed',
                            backtestResult: body || { success: false, error: 'Backtest execution failed' },
                            strategySnapshot: stratToRun,
                        },
                    ]);
                }
                return { ok, body, btMessageId: btId };
            } catch (err) {
                setBusy(false);
                const errRes = { success: false, error: err.message };
                setResult(errRes);
                const btId = 'bt_' + Date.now() + Math.random().toString(36).slice(2, 6);
                setMessages((prev) => [
                    ...prev,
                    {
                        id: btId,
                        role: 'backtest',
                        text: `Backtest network error: ${err.message}`,
                        backtestResult: errRes,
                    },
                ]);
                return { ok: false, error: err.message, btMessageId: btId };
            }
        },
        [sessionId, resp]
    );

    const handleUpdateApiBase = useCallback(
        (newBase) => {
            const clean = (newBase || '').trim().replace(/\/+$/, '');
            if (typeof window !== 'undefined') {
                localStorage.setItem('copilot_api', clean);
            }
            setApiBase(clean);
            boot();
        },
        [boot]
    );

    const [historyList, setHistoryList] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);

    // Load user chat sessions from /interactive-sessions and local history fallback
    const loadHistoryList = useCallback(async () => {
        setHistoryLoading(true);
        try {
            let remoteSessions = [];
            try {
                const { ok, body } = await interactiveCopilotApi.getSessions();
                if (ok && body) {
                    remoteSessions = Array.isArray(body.data) ? body.data : (Array.isArray(body.sessions) ? body.sessions : (Array.isArray(body) ? body : []));
                }
            } catch (_) {}

            let localSessions = [];
            try {
                if (typeof window !== 'undefined') {
                    const raw = getStoredValue(localStorage, 'lunarwolf_ai_bot_studio_history');
                    if (raw) localSessions = JSON.parse(raw);
                }
            } catch (_) {}

            const mergedMap = new Map();
            remoteSessions.forEach((s) => {
                const id = s.session_id || s.id;
                if (id) mergedMap.set(String(id), s);
            });
            localSessions.forEach((s) => {
                const id = s.session_id || s.id;
                if (id && !mergedMap.has(String(id))) mergedMap.set(String(id), s);
            });

            setHistoryList(Array.from(mergedMap.values()));
        } catch (err) {
            console.warn('[useStrategyCopilot] loadHistoryList error:', err);
        } finally {
            setHistoryLoading(false);
        }
    }, []);

    // Load past session messages and strategy state from /interactive-sessions?session_id=...
    const loadSession = useCallback(async (sid) => {
        if (!sid) return;
        setBusy(true);
        try {
            const { ok, body } = await interactiveCopilotApi.getSessionState(sid);
            setBusy(false);
            if (ok && body) {
                setSessionId(sid);
                const sData = body.data || body;
                setResp(sData);

                const rawMsgs = sData.messages || sData.history || body.messages || body.history || [];
                let normalized = [];
                let extractedBacktest = sData.result || sData.backtest_results || sData.backtest || body.result || null;

                if (Array.isArray(rawMsgs) && rawMsgs.length > 0) {
                    let lastHistSnap = null;
                    normalized = rawMsgs.map((m, idx) => {
                        let rawText = typeof m.content === 'string'
                            ? m.content
                            : (m.text || m.message || m.reply || (m.content ? JSON.stringify(m.content) : ''));
                        const isSys = m.role === 'sys' || m.role === 'system';
                        const backtestStats = m.backtest_result || tryParseBacktestStats(rawText);
                        if (backtestStats) {
                            const normBt = normalizeBacktestResult(backtestStats);
                            extractedBacktest = normBt;
                            return {
                                id: m.id || `hist_bt_${idx}_${Date.now()}`,
                                role: 'backtest',
                                text: formatBacktestStatsToReadable(backtestStats),
                                backtestResult: normBt,
                                fromHistory: true,
                            };
                        }

                        const roleNorm = (m.role === 'user' || m.role === 'human') ? 'user' : (isSys ? 'sys' : 'ai');
                        let rawButtons = m.cta_buttons || m.options || m.buttons || [];
                        if ((!Array.isArray(rawButtons) || rawButtons.length === 0) && rawText && roleNorm === 'ai') {
                            const parsed = parseButtonsFromText(rawText);
                            if (parsed.length > 0) rawButtons = parsed;
                        }
                        const candStrat = m.strategy || m.strategy_snapshot || null;
                        let snapFields = {};
                        if (hasCompleteStrategySpec(candStrat) && (!lastHistSnap || !areStrategiesEqual(candStrat, lastHistSnap))) {
                            lastHistSnap = candStrat;
                            snapFields = {
                                strategySnapshot: candStrat,
                                strategySummarySnapshot: m.strategy_summary || m.summary_snapshot || null,
                            };
                        }
                        return {
                            id: m.id || `hist_${idx}_${Date.now()}`,
                            role: roleNorm,
                            text: rawText,
                            cta_buttons: Array.isArray(rawButtons) ? rawButtons : [],
                            options: Array.isArray(rawButtons) ? rawButtons : [],
                            buttons: Array.isArray(rawButtons) ? rawButtons : [],
                            language_code: sData.language_code || body.language_code || undefined,
                            fromHistory: true,
                            ...snapFields,
                        };
                    });
                } else if (sData.reply || body.reply) {
                    const fallbackText = sData.reply || body.reply;
                    const backtestStats = tryParseBacktestStats(fallbackText);
                    if (backtestStats) {
                        const normBt = normalizeBacktestResult(backtestStats);
                        extractedBacktest = normBt;
                        normalized.push({
                            id: `hist_0_${Date.now()}`,
                            role: 'backtest',
                            text: formatBacktestStatsToReadable(backtestStats),
                            backtestResult: normBt,
                            fromHistory: true,
                        });
                    } else {
                        let rawButtons = sData.cta_buttons || sData.options || body.cta_buttons || body.options || [];
                        if ((!Array.isArray(rawButtons) || rawButtons.length === 0) && fallbackText) {
                            const parsed = parseButtonsFromText(fallbackText);
                            if (parsed.length > 0) rawButtons = parsed;
                        }
                        normalized.push({
                            id: `hist_0_${Date.now()}`,
                            role: 'ai',
                            text: fallbackText,
                            cta_buttons: Array.isArray(rawButtons) ? rawButtons : [],
                            options: Array.isArray(rawButtons) ? rawButtons : [],
                            buttons: Array.isArray(rawButtons) ? rawButtons : [],
                            fromHistory: true,
                        });
                    }
                }

                const finalBacktest = extractedBacktest ? normalizeBacktestResult(extractedBacktest) : null;
                const sessionStrat = sData.draft || sData.strategy || null;
                const sessionComplete = Boolean(
                    sData.complete ||
                    sData.json_fulfilled ||
                    sData.ready_for_backtest ||
                    sData.asking_for === 'none' ||
                    finalBacktest
                );
                if (sessionComplete && hasCompleteStrategySpec(sessionStrat) && !normalized.some((m) => m.strategySnapshot)) {
                    const firstBtIdx = normalized.findIndex((m) => m.role === 'backtest');
                    let targetAiIdx = -1;
                    const limit = firstBtIdx >= 0 ? firstBtIdx : normalized.length;
                    for (let i = limit - 1; i >= 0; i--) {
                        if (normalized[i].role === 'ai') {
                            targetAiIdx = i;
                            break;
                        }
                    }
                    if (targetAiIdx >= 0) {
                        normalized[targetAiIdx] = {
                            ...normalized[targetAiIdx],
                            strategySnapshot: sessionStrat,
                            strategySummarySnapshot: sData.strategy_summary || sData.blueprint || null,
                        };
                    }
                }
                if (finalBacktest && !normalized.some((m) => m.role === 'backtest')) {
                    normalized.push({
                        id: `hist_bt_tail_${Date.now()}`,
                        role: 'backtest',
                        backtestResult: finalBacktest,
                        fromHistory: true,
                    });
                }

                setMessages(normalized);
                setResult(finalBacktest);
                if (sessionStrat) {
                    setEditDraft(sessionStrat);
                }
                return { ok, body, backtestResult: finalBacktest };
            }
        } catch (err) {
            setBusy(false);
            console.warn('[useStrategyCopilot] loadSession error:', err);
        }
    }, []);

    // Start a fresh new chat session
    const newChat = useCallback(() => {
        setSessionId(generateSessionId());
        setMessages([]);
        setResp(null);
        setResult(null);
        setEditDraft(null);
    }, []);

    return {
        sessionId,
        metadata,
        indIndex,
        resp,
        messages,
        mode,
        setMode,
        editDraft,
        setEditDraft,
        formErrors,
        setFormErrors,
        result,
        busy,
        apiBase,
        bootError,
        boot,
        sendMessage,
        retryMessage,
        saveDraft,
        runBacktest,
        handleUpdateApiBase,
        historyList,
        setHistoryList,
        historyLoading,
        loadHistoryList,
        loadSession,
        newChat,
    };
}
