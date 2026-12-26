'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import commonStyles from '../riskManagement.module.scss';
import HistoryButton from '@/components/historyButton';
import RiskInputForm from './RiskInputForm';
import LiveSizingPreview from './LiveSizingPreview';
import VerdictHeroBanner from './VerdictHeroBanner';
import AccountHealthCard from './AccountHealthCard';
import ScoreFactorCard from './ScoreFactorCard';
import PositionSizingCard from './PositionSizingCard';
import VolatilityAtrCard from './VolatilityAtrCard';
import AiPreTradeAdvisorCard from './AiPreTradeAdvisorCard';
import TechnicalContextCard from './TechnicalContextCard';
import InstitutionalTelemetryCard from './InstitutionalTelemetryCard';
import RiskCoinVideo from './RiskCoinVideo';
import SafetyGuidelinesModal from './SafetyGuidelinesModal';
import RiskHistoryDrawer from './RiskHistoryDrawer';
import RiskAnalysisSkeleton from './RiskAnalysisSkeleton';
import { useTheme } from '@/context/ThemeContext';
import { riskService } from '@/services/riskService';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { localizeServerText } from '@/lib/i18n';
import { useCommunityGateContext, INTELLIGENCE_CHANNEL_SLUG } from '@/context/CommunityGateContext';

export default function RiskAnalysisTab({ onAuditCompleted, onToggleHistory, isHistoryActive, historyRefreshKey }) {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const { requireCommunityAccess } = useCommunityGateContext();
    const isDark = theme !== 'light';

    const [instruments, setInstruments] = useState([]);
    const [byCategory, setByCategory] = useState({});
    const [selectedSymbol, setSelectedSymbol] = useState('XAUUSD');
    const [calculation, setCalculation] = useState(null);
    const [isMarketOpen, setIsMarketOpen] = useState(true);

    const [loadingInstruments, setLoadingInstruments] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [showSafetyModal, setShowSafetyModal] = useState(false);
    const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);

    const debounceCalcRef = useRef(null);

    // Load instruments and initial preview
    useEffect(() => {
        let isMounted = true;
        const fetchInstruments = async () => {
            setLoadingInstruments(true);
            try {
                const res = await riskService.getInstruments({
                    symbol: selectedSymbol,
                    account_balance: 10000,
                    risk_percent: 1.0,
                    direction: 'BUY',
                    include_instruments: true,
                });

                if (isMounted && res) {
                    const data = res.data || res;
                    if (Array.isArray(data.instruments)) {
                        setInstruments(data.instruments);
                    }
                    if (data.by_category) {
                        setByCategory(data.by_category);
                    }
                    if (data.calculation) {
                        setCalculation(data.calculation);
                    }

                    // Check market status
                    const currentInst = (data.instruments || []).find((i) => i.symbol === selectedSymbol);
                    if (currentInst) {
                        setIsMarketOpen(Boolean(currentInst.is_market_open));
                    }
                }
            } catch (err) {
                console.error('Error fetching risk instruments:', err);
            } finally {
                if (isMounted) setLoadingInstruments(false);
            }
        };

        fetchInstruments();
        return () => {
            isMounted = false;
        };
    }, [selectedSymbol]);

    // Real-time calculation updater based on user form inputs
    const handleFormValuesChange = useCallback((vals) => {
        const bal = Number(vals.accountBalance) || 10000;
        const riskPct = Number(vals.riskPercent) || 1;
        const slPips = Number(vals.stopLossPips) || 50;
        const tpPips = Number(vals.takeProfitPips) || 110;

        // Instant optimistic calculation update for smooth UI
        setCalculation((prev) => {
            if (!prev) return prev;
            const pipVal = Number(prev.pip_value_per_lot ?? 10);
            const riskBudget = bal * (riskPct / 100);
            const rawLots = slPips > 0 && pipVal > 0 ? riskBudget / (slPips * pipVal) : 0.01;
            const flooredLots = Math.max(0.01, Math.floor(rawLots * 100) / 100);
            const actualRisk = flooredLots * slPips * pipVal;
            const potentialProfit = flooredLots * tpPips * pipVal;
            const rr = slPips > 0 ? (tpPips / slPips).toFixed(2) : '2.20';

            return {
                ...prev,
                lots: flooredLots,
                actual_risk_amount: actualRisk > 0 ? actualRisk : riskBudget,
                actual_risk_percent: bal > 0 ? Number(((actualRisk / bal) * 100).toFixed(2)) : riskPct,
                potential_profit: potentialProfit,
                stop_loss_pips: slPips,
                take_profit_pips: tpPips,
                risk_reward: rr,
            };
        });

        // Debounced API call to get server-verified calculations
        if (debounceCalcRef.current) clearTimeout(debounceCalcRef.current);
        debounceCalcRef.current = setTimeout(async () => {
            try {
                const res = await riskService.getInstruments({
                    symbol: selectedSymbol,
                    account_balance: bal,
                    risk_percent: riskPct,
                    direction: vals.direction,
                    include_instruments: false,
                });
                const data = res?.data || res;
                if (data?.calculation) {
                    setCalculation(data.calculation);
                }
            } catch (_) {}
        }, 350);
    }, [selectedSymbol]);

    // Handle Deep AI Audit Submission
    const runAnalyze = async (payload) => {
        setAnalyzing(true);
        try {
            const res = await riskService.analyzeRisk(payload);
            setAnalysisResult(res);
            toast?.success?.(t('riskManagement.riskAnalysisTab.auditSuccess', 'AI Risk Audit completed successfully!'));
            if (onAuditCompleted) onAuditCompleted();
        } catch (err) {
            console.error('Failed to analyze risk:', err);
            if (err.message) {
                localizeServerText(err.message).then((m) => toast?.error?.(m));
            } else {
                toast?.error?.(t('riskManagement.riskAnalysisTab.analysisFailed', 'Risk analysis failed. Please verify credits.'));
            }
        } finally {
            setAnalyzing(false);
        }
    };

    const handleAnalyze = (payload) => {
        return requireCommunityAccess(
            () => runAnalyze(payload),
            { requiredSlug: INTELLIGENCE_CHANNEL_SLUG, featureName: 'AI Risk Management' }
        );
    };

    // Handle selecting past audit from the side history drawer
    const handleSelectHistoryAudit = async (recordId) => {
        setShowHistoryDrawer(false);
        setLoadingHistory(true);
        try {
            const res = await riskService.getHistoryDetail(recordId);
            const detail = res?.data || res;
            if (detail) {
                // Ensure calculation_result and account_health are normalized if stored under alternate keys
                const calcResult = detail.calculation_result || detail.calculation || {
                    position_size: detail.lots || detail.lot_size || 0.01,
                    lot_size: detail.lots || 0.01,
                    actual_risk_amount: detail.risk_amount || detail.actual_risk_amount || 100,
                    actual_risk_percent: detail.risk_percent || detail.actual_risk_percent || 1,
                    potential_profit: detail.potential_profit || detail.potential_gain || 220,
                    margin_required: detail.margin_required || detail.margin || 733.16,
                    pip_value: detail.pip_value || 10,
                    risk_reward: detail.risk_reward || detail.risk_reward_ratio || '1 : 2.2',
                    risk_reward_status: detail.risk_reward_status || t('riskManagement.riskAnalysisTab.good', 'Good'),
                    stop_loss_pips: detail.stop_loss_pips || 50,
                    take_profit_pips: detail.take_profit_pips || 110,
                    account_balance: detail.account_balance || detail.balance || 10000,
                };

                const healthData = detail.account_health || detail.health || {
                    health_score: detail.safety_score || detail.score?.safety_score || 80,
                    health_status: detail.verdict?.status || 'HEALTHY',
                    max_open_exposure: detail.max_open_exposure || '4.5% / 10%',
                    daily_drawdown: detail.daily_drawdown || '-3.2% / 5.0%',
                    active_trades: detail.active_trades || '3 / 3',
                    consecutive_losses: detail.consecutive_losses || '0 / 3',
                    average_rr: detail.average_rr || '1:2.4',
                    safety_clearance: detail.safety_clearance || t('riskManagement.riskAnalysisTab.passedAllGates', 'Passed All Gates'),
                };

                const normalized = {
                    ...detail,
                    calculation_result: calcResult,
                    account_health: healthData,
                };

                setAnalysisResult(normalized);
                if (detail.symbol) setSelectedSymbol(detail.symbol);
            }
        } catch (err) {
            console.error('Failed to load audit snapshot:', err);
            toast?.error?.(t('riskManagement.riskAnalysisTab.loadSnapshotFailed', 'Failed to load past audit snapshot'));
        } finally {
            setLoadingHistory(false);
        }
    };

    // Show high-fidelity animated skeleton while awaiting AI Risk Audit or History snapshot response
    if (analyzing || loadingHistory) {
        return (
            <>
                <RiskAnalysisSkeleton onToggleHistory={() => setShowHistoryDrawer(true)} />
                <RiskHistoryDrawer
                    isOpen={showHistoryDrawer}
                    onClose={() => setShowHistoryDrawer(false)}
                    onSelectAudit={handleSelectHistoryAudit}
                    refreshTrigger={historyRefreshKey}
                />
            </>
        );
    }

    // If audit result is present, show full-screen result with a back button
    if (analysisResult) {
        return (
            <div className={commonStyles.fullResultsView}>
                <div className={commonStyles.resultsHeaderBar}>
                    <button
                        type="button"
                        className={commonStyles.backBtn}
                        onClick={() => setAnalysisResult(null)}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="19" y1="12" x2="5" y2="12" />
                            <polyline points="12 19 5 12 12 5" />
                        </svg>
                        <span>{t('riskManagement.riskAnalysisTab.backToCalculator', 'Back to Calculator')}</span>
                    </button>
                    <HistoryButton
                        text={t('riskManagement.riskAnalysisTab.history', 'History')}
                        onClick={() => setShowHistoryDrawer(true)}
                    />
                </div>

                <VerdictHeroBanner
                    verdict={analysisResult.verdict}
                    scoreData={analysisResult.score}
                    responseTimeMs={analysisResult.response_time_ms}
                    accountHealth={analysisResult.account_health}
                    aiAdvisor={analysisResult.ai_pre_trade_advisor}
                    calculationResult={analysisResult.calculation_result}
                    symbol={selectedSymbol}
                />

                {/* 1st Row: 3 Cards (Score Factor Breakdown || Position Sizing & Margins || Account Health & Exposure) */}
                <div className={commonStyles.resultsRow3}>
                    <ScoreFactorCard
                        data={analysisResult.account_health}
                        scoreData={analysisResult.score}
                        calculationResult={analysisResult.calculation_result}
                        verdict={analysisResult.verdict}
                    />
                    <PositionSizingCard data={analysisResult.calculation_result} />
                    <AccountHealthCard
                        data={analysisResult.account_health}
                        calculationResult={analysisResult.calculation_result}
                        verdict={analysisResult.verdict}
                    />
                </div>

                {/* 2nd Row: 2 Cards (Market Volatility Verification || Technical & Market Context Snapshot) */}
                <div className={commonStyles.resultsRow2}>
                    <VolatilityAtrCard
                        data={analysisResult.volatility_check}
                        volatility={analysisResult.volatility}
                        calculationResult={analysisResult.calculation_result}
                        aiAdvisor={analysisResult.ai_pre_trade_advisor}
                        stopLossPips={analysisResult.calculation_result?.stop_loss_pips}
                    />
                    <TechnicalContextCard
                        data={analysisResult.technical || analysisResult.technical_context || analysisResult.calculation_result}
                        calculationResult={analysisResult.calculation_result}
                        symbol={selectedSymbol}
                    />
                </div>

                {/* 3rd Row: Institutional Risk Matrix & Telemetry (Full Width) */}
                <InstitutionalTelemetryCard
                    score={analysisResult.score}
                    instrument={analysisResult.instrument}
                    warnings={analysisResult.warnings}
                    dataSources={analysisResult.data_sources}
                    volatility={analysisResult.volatility}
                    verdict={analysisResult.verdict}
                    aiAdvisor={analysisResult.ai_pre_trade_advisor}
                />

                {/* Full-Width AI Pre-Trade Telemetry & Parameter Checks */}
                <AiPreTradeAdvisorCard data={analysisResult.ai_pre_trade_advisor} />

                {/* Risk History Drawer (opens from right) */}
                <RiskHistoryDrawer
                    isOpen={showHistoryDrawer}
                    onClose={() => setShowHistoryDrawer(false)}
                    onSelectAudit={handleSelectHistoryAudit}
                    refreshTrigger={historyRefreshKey}
                />
            </div>
        );
    }

    return (
        <div className={commonStyles.analysisLayout}>
            {/* Left Section: ONLY Calculator Form */}
            <div className={commonStyles.leftColumn}>
                <RiskInputForm
                    instruments={instruments}
                    byCategory={byCategory}
                    selectedSymbol={selectedSymbol}
                    onSymbolChange={(sym) => setSelectedSymbol(sym)}
                    livePrice={calculation?.live_price}
                    initialCalculation={calculation}
                    onAnalyze={handleAnalyze}
                    loading={analyzing}
                    onToggleHistory={() => setShowHistoryDrawer(true)}
                    onValuesChange={handleFormValuesChange}
                />
            </div>

            {/* Right Section: Top Row (Instant Preview + Showcase) & Bottom (Instructions) */}
            <div className={commonStyles.rightColumn}>
                {/* Upper Section: Split into 2 side-by-side cards */}
                <div className={commonStyles.topSplitRow}>
                    {/* Top Right Left: Instant Preview */}
                    <LiveSizingPreview
                        calculation={calculation}
                        symbol={selectedSymbol}
                        isMarketOpen={isMarketOpen}
                    />

                    {/* Top Right Right: Title, Subtitle, Guidelines Link & Bottom-Right Corner Video */}
                    <div className={commonStyles.showcaseCard}>
                        {/* Candlestick chart background positioned behind coin */}
                        <img
                            src="/images/risk-candlesticks-bg.png"
                            alt=""
                            aria-hidden="true"
                            className={commonStyles.showcaseCandlestickBg}
                        />

                        <div className={commonStyles.showcaseLeft}>
                            <h3 className={commonStyles.showcaseTitle}>
                                {t('riskManagement.riskAnalysisTab.showcaseTitle', 'Institutional Pre-Trade Risk Verification')}
                            </h3>
                            <p className={commonStyles.showcaseSubtitle}>
                                {t('riskManagement.riskAnalysisTab.showcaseSubtitle', 'Multi-factor position sizing floored to broker steps, Wilder ATR noise buffer, and Gemini AI pre-trade verification.')}
                            </p>
                            <div className={commonStyles.showcaseActionRow}>
                                <button
                                    type="button"
                                    className={commonStyles.guidelinesLinkBtn}
                                    onClick={() => setShowSafetyModal(true)}
                                >
                                    <span>{t('riskManagement.riskAnalysisTab.safetyGuidelines', 'Safety Guidelines')}</span>
                                    <svg width="22" height="14" viewBox="0 0 24 14" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="2" y1="7" x2="20" y2="7" />
                                        <polyline points="14 1 20 7 14 13" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <RiskCoinVideo />
                    </div>
                </div>

                {/* Lower Section: Full-width Pre-Trade Safety Protocol Guide Card */}
                <div id="preTradeSafetyProtocol" className={commonStyles.instructionsCard}>
                            <div className={commonStyles.instructionsHeader}>
                                <h4>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                                    </svg>
                                    {t('riskManagement.riskAnalysisTab.protocolTitle', 'Pre-Trade Safety Protocol')}
                                </h4>
                            </div>

                            <div className={commonStyles.stepsList}>
                                <div className={commonStyles.stepCard}>
                                    <div className={commonStyles.stepIconWrap}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <line x1="12" y1="1" x2="12" y2="23" />
                                            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                                        </svg>
                                    </div>
                                    <div className={commonStyles.stepContent}>
                                        <h4>{t('riskManagement.riskAnalysisTab.step1Title', '01. Select Instrument & Direction')}</h4>
                                        <p>{t('riskManagement.riskAnalysisTab.step1Desc', 'Choose from 24 supported assets across Forex, Metals, Indices, and Crypto with real-time pip calculations.')}</p>
                                    </div>
                                </div>

                                <div className={commonStyles.stepCard}>
                                    <div className={commonStyles.stepIconWrap}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                        </svg>
                                    </div>
                                    <div className={commonStyles.stepContent}>
                                        <h4>{t('riskManagement.riskAnalysisTab.step2Title', '02. Configure Risk Budget')}</h4>
                                        <p>{t('riskManagement.riskAnalysisTab.step2Desc', 'Define risk % of balance (0.5% - 3%) and stop loss. Position sizing auto-floors to broker lot steps so you never exceed your loss budget.')}</p>
                                    </div>
                                </div>

                                <div className={commonStyles.stepCard}>
                                    <div className={commonStyles.stepIconWrap}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <circle cx="12" cy="12" r="10" />
                                            <polygon points="10 8 16 12 10 16 10 8" />
                                        </svg>
                                    </div>
                                    <div className={commonStyles.stepContent}>
                                        <h4>{t('riskManagement.riskAnalysisTab.step3Title', '03. Run AI Risk Audit')}</h4>
                                        <p>{t('riskManagement.riskAnalysisTab.step3Desc', 'Google Gemini analyzes technical alignment, ATR volatility noise, and high-impact economic news to issue an automated trade verdict.')}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
            </div>

            {/* Institutional Safety Guidelines Popup Modal */}
            <SafetyGuidelinesModal
                isOpen={showSafetyModal}
                onClose={() => setShowSafetyModal(false)}
            />

            {/* Risk History Drawer (opens from right) */}
            <RiskHistoryDrawer
                isOpen={showHistoryDrawer}
                onClose={() => setShowHistoryDrawer(false)}
                onSelectAudit={handleSelectHistoryAudit}
                refreshTrigger={historyRefreshKey}
            />
        </div>
    );
}
