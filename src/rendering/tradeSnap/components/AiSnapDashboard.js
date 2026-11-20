'use client';
import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiSnapDashboard.module.scss';
import AnalysisSummaryHeader from './AnalysisSummaryHeader';
import TechnicalScoreGauge from './TechnicalScoreGauge';
import BullBearBanner from './BullBearBanner';
import TradeSignalSetupCard from './TradeSignalSetupCard';
import LiveIndicatorsGrid from './LiveIndicatorsGrid';
import PatternsKeyLevelsCard from './PatternsKeyLevelsCard';
import RiskFlagsStack from './RiskFlagsStack';
import IndicatorPivotTabs from './IndicatorPivotTabs';
import TimeframeSelectionModal from './TimeframeSelectionModal';
import { useTradeSnapExport } from '../hooks/useTradeSnapExport';
import { getTradeSnapText } from '../utils/tradeSnapTranslations';

export default function AiSnapDashboard({ analysisData, rawData, translation, activeLang }) {
    const dashboardRef = useRef(null);
    const { exportToPdf, isExporting } = useTradeSnapExport();
    const { language: appLanguage } = useLanguage();

    // Support both new AI Snap schema (analysis) and legacy normalizeTradeRecord schema
    const rawPayload = analysisData || rawData;
    const analysis = analysisData?.analysis || analysisData || rawData?.analysis || rawData;

    const [selectedTimeframe, setSelectedTimeframe] = useState(
        analysis?.timeframe || analysis?.Timeframe || analysis?.data?.timeframe || '15M'
    );
    const [timeframeModalOpen, setTimeframeModalOpen] = useState(false);

    // Auto-trigger condition specified in Section 2:
    // When timeframe_detected === false or timeframe is null, open popup modal automatically
    useEffect(() => {
        if (!rawPayload && !analysis) return;
        const isDetected = rawPayload?.timeframe_detected ?? rawPayload?.data?.timeframe_detected ?? true;
        const currentTf = analysis?.timeframe || analysis?.Timeframe || analysis?.data?.timeframe;
        if (isDetected === false || !currentTf || currentTf === 'null') {
            setTimeframeModalOpen(true);
        }
    }, [rawPayload, analysis]);

    if (!analysisData && !rawData) return null;

    const symbol = analysis.symbol || analysis.Symbol || rawPayload.symbol || analysis.data?.pair || 'XAUUSD';
    const timeframe = selectedTimeframe || rawPayload.timeframe || 'M15';
    const currentPrice = rawPayload?.current_price ?? analysis?.current_price ?? rawPayload?.Current_price ?? analysis?.Current_price ?? analysis?.analysis_results?.price ?? '—';
    const volume = analysis.analysis_results?.volume || rawPayload.volume || '—';
    const change = analysis.analysis_results?.change || rawPayload.change || '0.00%';
    const isChartValid = analysis.data?.is_valid_chart ?? rawPayload.is_valid_chart ?? true;

    const technicalScore = analysis.technical_score || {
        total: parseInt(analysis.confidence || rawPayload.confidence || 75, 10),
        max: 100,
        label: (() => { const _c = (analysis.trade_call || rawPayload.trade_call || 'NO_TRADE').toUpperCase(); return _c.includes('BUY') ? 'STRONG BULLISH' : _c.includes('SELL') ? 'STRONG BEARISH' : 'NEUTRAL'; })(),
        confidence: analysis.confidence || rawPayload.confidence || '75%'
    };

    const marketAssessment = analysis.market_assessment || {
        verdict: (() => { const _c = (analysis.trade_call || rawPayload.trade_call || 'NO_TRADE').toUpperCase(); return _c.includes('BUY') ? 'Bullish' : _c.includes('SELL') ? 'Bearish' : 'Neutral'; })(),
        confidence: analysis.confidence || rawPayload.confidence || '75%',
        momentum: 'Neutral',
        strength: 'Moderate'
    };

    const currentLang = activeLang || translation?.lang || appLanguage || 'en';

    const rawDecision = analysis.trade_decision || {};
    const rawAct = String(rawDecision.action || analysis.trade_call || rawPayload.trade_call || 'NO_TRADE').toUpperCase();
    const isNoTradeDecision = !rawAct.includes('BUY') && !rawAct.includes('SELL');
    const noTradeText = getTradeSnapText('No Trade', currentLang);

    const tradeDecision = {
        action: rawAct,
        signal_type: rawDecision.signal_type || analysis.trade_call || rawPayload.trade_call || 'NO_TRADE',
        conviction: rawDecision.conviction || analysis.confidence || rawPayload.confidence || '75%',
        entry_zone: {
            entry_price: isNoTradeDecision ? noTradeText : getTradeSnapText(rawDecision.entry_zone?.entry_price ?? (typeof rawDecision.entry_zone !== 'object' ? rawDecision.entry_zone : null) ?? analysis.entry ?? rawPayload.entry ?? '—', currentLang),
            execution_type: getTradeSnapText(rawDecision.entry_zone?.execution_type || (isNoTradeDecision ? 'WAIT / HOLD ⏸️ — Awaiting Directional Confirmation' : 'Vision AI & Technical Confluence'), currentLang)
        },
        stop_loss: {
            price: isNoTradeDecision ? noTradeText : (rawDecision.stop_loss?.price ?? (typeof rawDecision.stop_loss !== 'object' ? rawDecision.stop_loss : null) ?? analysis.stop_loss ?? rawPayload.stop_loss ?? '—'),
            invalidation_reason: getTradeSnapText(rawDecision.stop_loss?.invalidation_reason || rawDecision.stop_loss?.reason || (isNoTradeDecision ? 'No active stop loss — market is consolidating / awaiting breakout confirmation' : 'Structure protection level'), currentLang)
        },
        take_profit_targets: isNoTradeDecision ? { tp1: noTradeText, tp2: noTradeText, tp3: noTradeText } : (rawDecision.take_profit_targets || analysis.targets || rawPayload.targets || {
            tp1: '—',
            tp2: '—',
            tp3: '—'
        }),
        risk_reward_ratio: isNoTradeDecision ? noTradeText : (rawDecision.risk_reward_ratio || analysis.risk_reward || rawPayload.risk_reward || '—'),
        rationale: (translation?.isTranslated && translation?.text) ? translation.text : getTradeSnapText(rawDecision.rationale || analysis.rationale || rawPayload.rationale || '', currentLang)
    };

    const liveIndicators = analysis.live_indicators || rawPayload.live_indicators;
    
    const rawPatternsList = analysis.patterns_detected?.chart_patterns 
        || analysis.chart_patterns 
        || analysis.patterns 
        || rawPayload.chart_patterns 
        || rawPayload.patterns 
        || (analysis.pattern ? [{ name: analysis.pattern, confidence: parseInt(analysis.confidence || 65, 10) }] : [])
        || (rawPayload.pattern ? [{ name: rawPayload.pattern, confidence: parseInt(rawPayload.confidence || 65, 10) }] : []);

    const defaultPatterns = Array.isArray(rawPatternsList) && rawPatternsList.length > 0 
        ? rawPatternsList 
        : [
            {
                name: (() => { const _c = (analysis.trade_call || rawPayload.trade_call || 'NO_TRADE').toUpperCase(); return _c.includes('BUY') ? "Bull Flag / Accumulation Breakout" : _c.includes('SELL') ? "Bearish Channel / Distribution Breakdown" : "Sideways Consolidation / Range-Bound Market"; })(),
                confidence: parseInt(analysis.confidence || rawPayload.confidence || 65, 10)
            }
        ];

    const defaultSup = currentPrice && !isNaN(parseFloat(currentPrice))
        ? (parseFloat(currentPrice) * 0.995).toFixed(parseFloat(currentPrice) > 50 ? 2 : 4)
        : '—';
    const defaultRes = currentPrice && !isNaN(parseFloat(currentPrice))
        ? (parseFloat(currentPrice) * 1.005).toFixed(parseFloat(currentPrice) > 50 ? 2 : 4)
        : '—';

    const patternsDetected = {
        support_levels: (analysis.patterns_detected?.support_levels && analysis.patterns_detected.support_levels.length > 0)
            ? analysis.patterns_detected.support_levels
            : [(analysis.Support_price || rawPayload.Support_price || defaultSup)],
        resistance_levels: (analysis.patterns_detected?.resistance_levels && analysis.patterns_detected.resistance_levels.length > 0)
            ? analysis.patterns_detected.resistance_levels
            : [(analysis.Resistance_price || rawPayload.Resistance_price || defaultRes)],
        chart_patterns: defaultPatterns
    };

    const riskFlags = analysis.risk_flags || [];

    const trendIndicators = analysis.trend_indicators || rawPayload.trend_indicators;
    const momentumIndicators = analysis.momentum_indicators || rawPayload.momentum_indicators;
    const volatilityIndicators = analysis.volatility_indicators || rawPayload.volatility_indicators;
    const pivotPoints = analysis.pivot_points || rawPayload.pivot_points;

    const handleDownloadPdf = () => {
        exportToPdf(dashboardRef.current, symbol, timeframe);
    };

    return (
        <div className={styles.dashboardWrapper} ref={dashboardRef}>
            {/* Top Split Row: Section D (Summary) + Section A (Speedometer Technical Score Gauge) */}
            <div className={styles.topSplitRow}>
                <AnalysisSummaryHeader
                    symbol={symbol}
                    timeframe={timeframe}
                    currentPrice={currentPrice}
                    volume={volume}
                    change={change}
                    isChartValid={isChartValid}
                    onOpenTimeframeModal={() => setTimeframeModalOpen(true)}
                    onDownloadPdf={handleDownloadPdf}
                    isExporting={isExporting}
                    activeLang={currentLang}
                />
                <TechnicalScoreGauge
                    technicalScore={technicalScore}
                    marketAssessment={marketAssessment}
                    activeLang={currentLang}
                />
            </div>

            {/* Section B: Dynamic Animated Bull & Bear Running Hero Banner */}
            <BullBearBanner
                tradeDecision={tradeDecision}
                technicalScore={technicalScore}
                marketAssessment={marketAssessment}
                activeLang={currentLang}
            />

            {/* Section C: Actionable Buy / Sell Trade Signal Setup Card */}
            <TradeSignalSetupCard
                tradeDecision={tradeDecision}
                activeLang={currentLang}
            />

            {/* Section E: Market Assessment & Live Indicators */}
            <LiveIndicatorsGrid
                liveIndicators={liveIndicators}
                marketAssessment={marketAssessment}
                activeLang={currentLang}
            />

            {/* Section F: Patterns & Key Levels Card */}
            <PatternsKeyLevelsCard
                patternsDetected={patternsDetected}
                activeLang={currentLang}
            />

            {/* Section G: Risk Flags Warning Stack */}
            <RiskFlagsStack
                riskFlags={riskFlags}
                activeLang={currentLang}
            />

            {/* Section H: Multi-Indicator & Pivot Breakdown Accordion / Tabs */}
            <IndicatorPivotTabs
                trendIndicators={trendIndicators}
                momentumIndicators={momentumIndicators}
                volatilityIndicators={volatilityIndicators}
                pivotPoints={pivotPoints}
                activeLang={currentLang}
            />

            {/* Timeframe Selection Popup Modal (Triggered automatically when timeframe_detected === false) */}
            <TimeframeSelectionModal
                open={timeframeModalOpen}
                onClose={() => setTimeframeModalOpen(false)}
                onSelectTimeframe={(newTf) => setSelectedTimeframe(newTf)}
                timeframeOptions={rawPayload?.timeframe_options}
            />
        </div>
    );
}
