'use client';

import React, { useState, useEffect } from 'react';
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
import TradeExecutionLevelsCard from './TradeExecutionLevelsCard';
import InstitutionalTelemetryCard from './InstitutionalTelemetryCard';
import { riskService } from '@/services/riskService';
import { toast } from '@/components/toast';

export default function RiskAnalysisTab({ onAuditCompleted, onToggleHistory, isHistoryActive }) {
    const [instruments, setInstruments] = useState([]);
    const [byCategory, setByCategory] = useState({});
    const [selectedSymbol, setSelectedSymbol] = useState('XAUUSD');
    const [calculation, setCalculation] = useState(null);
    const [isMarketOpen, setIsMarketOpen] = useState(true);

    const [loadingInstruments, setLoadingInstruments] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);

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

    // Handle Deep AI Audit Submission
    const handleAnalyze = async (payload) => {
        setAnalyzing(true);
        try {
            const res = await riskService.analyzeRisk(payload);
            setAnalysisResult(res);
            toast?.success?.('AI Risk Audit completed successfully!');
            if (onAuditCompleted) onAuditCompleted();
        } catch (err) {
            console.error('Failed to analyze risk:', err);
            const msg = err.message || 'Risk analysis failed. Please verify credits.';
            toast?.error?.(msg);
        } finally {
            setAnalyzing(false);
        }
    };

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
                        <span>Back to Calculator</span>
                    </button>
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

                {/* 3rd Row: New Row using unused response data + Execution Levels Price Ladder Chart */}
                <div className={commonStyles.resultsRow2}>
                    <TradeExecutionLevelsCard
                        market={analysisResult.market}
                        position={analysisResult.position}
                        inputs={analysisResult.inputs}
                        volatility={analysisResult.volatility}
                        calculationResult={analysisResult.calculation_result}
                        symbol={selectedSymbol}
                    />
                    <InstitutionalTelemetryCard
                        score={analysisResult.score}
                        instrument={analysisResult.instrument}
                        warnings={analysisResult.warnings}
                        dataSources={analysisResult.data_sources}
                        volatility={analysisResult.volatility}
                    />
                </div>

                {/* Full-Width AI Pre-Trade Telemetry & Parameter Checks */}
                <AiPreTradeAdvisorCard data={analysisResult.ai_pre_trade_advisor} />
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
                        <div className={commonStyles.showcaseLeft}>
                            <h3 className={commonStyles.showcaseTitle}>
                                Institutional Pre-Trade Risk Verification
                            </h3>
                            <p className={commonStyles.showcaseSubtitle}>
                                Multi-factor position sizing floored to broker steps, Wilder ATR noise buffer, and Gemini AI pre-trade verification.
                            </p>
                            <div className={commonStyles.showcaseActionRow}>
                                <button
                                    type="button"
                                    className={commonStyles.guidelinesLinkBtn}
                                    onClick={() => {
                                        const protocolCard = document.getElementById('preTradeSafetyProtocol');
                                        if (protocolCard) {
                                            protocolCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                        }
                                    }}
                                >
                                    <span>Safety Guidelines</span>
                                    <svg width="22" height="14" viewBox="0 0 24 14" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="2" y1="7" x2="20" y2="7" />
                                        <polyline points="14 1 20 7 14 13" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                        <div className={commonStyles.showcaseVideoCorner}>
                            <video
                                src="/video/risk.mp4"
                                autoPlay
                                loop
                                muted
                                playsInline
                                className={commonStyles.riskVideoSmall}
                            />
                        </div>
                    </div>
                </div>

                {/* Lower Section: Full-width Pre-Trade Safety Protocol Guide Card */}
                <div id="preTradeSafetyProtocol" className={commonStyles.instructionsCard}>
                            <div className={commonStyles.instructionsHeader}>
                                <h4>
                                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                                    </svg>
                                    Pre-Trade Safety Protocol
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
                                        <h4>01. Select Instrument & Direction</h4>
                                        <p>Choose from 24 supported assets across Forex, Metals, Indices, and Crypto with real-time pip calculations.</p>
                                    </div>
                                </div>

                                <div className={commonStyles.stepCard}>
                                    <div className={commonStyles.stepIconWrap}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                        </svg>
                                    </div>
                                    <div className={commonStyles.stepContent}>
                                        <h4>02. Configure Risk Budget</h4>
                                        <p>Define risk % of balance (0.5% - 3%) and stop loss. Position sizing auto-floors to broker lot steps so you never exceed your loss budget.</p>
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
                                        <h4>03. Run AI Risk Audit</h4>
                                        <p>Google Gemini analyzes technical alignment, ATR volatility noise, and high-impact economic news to issue an automated trade verdict.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
            </div>
        </div>
    );
}
