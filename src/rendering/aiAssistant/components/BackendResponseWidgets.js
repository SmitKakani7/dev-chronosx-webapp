'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { bidiMarkdownComponents } from '@/lib/bidi';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { stripEmojis } from '@/utils/chatParser';
import {
    TrendingUpIcon,
    TrendingDownIcon,
    ShieldAlertIcon,
    ActivityIcon,
    GaugeIcon,
    CopyIcon,
    CheckCircle2Icon
} from '@/icons/aiSnapIcons';
import styles from '../aiAssistant.module.scss';

// Highlight key market, sentiment & directional terms (red & green)
const highlightTradingKeywords = (text) => {
    if (!text || typeof text !== 'string') return text || '';
    if (text.includes('style=')) return text;

    const regex = /\b(US Dollar|Treasury yields|Gold|buying pressure|strong support|bullish|support|breakout|uptrend|rally|selling pressure|critical resistance|strong bearish|bearish|resistance|breakdown|downtrend|selloff)\b/gi;

    return text.replace(regex, (match) => {
        const lower = match.toLowerCase();
        if (
            lower.includes('bull') ||
            lower === 'us dollar' ||
            lower === 'treasury yields' ||
            lower === 'gold' ||
            lower === 'support' ||
            lower === 'strong support' ||
            lower === 'buying pressure' ||
            lower === 'breakout' ||
            lower === 'uptrend' ||
            lower === 'rally'
        ) {
            return `<span style="color: #10B981; font-weight: 700;">${match}</span>`;
        }
        if (
            lower.includes('bear') ||
            lower === 'resistance' ||
            lower === 'critical resistance' ||
            lower === 'selling pressure' ||
            lower === 'breakdown' ||
            lower === 'downtrend' ||
            lower === 'selloff'
        ) {
            return `<span style="color: #EF4444; font-weight: 700;">${match}</span>`;
        }
        return match;
    });
};

// ─── 1. Executive Summary / Short Response Card ──────────────────────────────
export const ExecutiveSummaryCard = React.memo(function ExecutiveSummaryCard({
    shortResponse,
}) {
    const { t } = useLanguage();
    const [copied, setCopied] = useState(false);

    if (!shortResponse || typeof shortResponse !== 'string' || !shortResponse.trim()) {
        return null;
    }

    const cleanText = highlightTradingKeywords(stripEmojis(shortResponse.trim()));

    const handleCopy = () => {
        navigator.clipboard.writeText(stripEmojis(shortResponse.trim()));
        setCopied(true);
        toast.success(t('aiAssistant.copiedSummary', 'Executive summary copied to clipboard!'));
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className={styles.executiveSummaryCard}>
            <div className={styles.summaryHeader}>
                <div className={styles.summaryTitleGroup}>
                    <span className={styles.summaryIcon}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                    </span>
                    <span className={styles.summaryTitle}>
                        {t('aiAssistant.executiveSummary', 'Executive Summary')}
                    </span>
                    <span className={styles.summaryPill}>
                        {t('aiAssistant.quickTakeaways', 'Quick Takeaways')}
                    </span>
                </div>
                <button
                    type="button"
                    onClick={handleCopy}
                    className={styles.copySummaryBtn}
                    title={t('aiAssistant.backendResponseWidgets.copyExecutiveSummary', 'Copy executive summary')}
                >
                    {copied ? <CheckCircle2Icon size={13} /> : <CopyIcon size={13} />}
                    <span>{copied ? t('common.copied', 'Copied') : t('common.copy', 'Copy')}</span>
                </button>
            </div>
            <div className={styles.summaryBody}>
                <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw]}
                    components={bidiMarkdownComponents}
                >
                    {cleanText}
                </ReactMarkdown>
            </div>
        </div>
    );
});

// ─── 2. Instrument Quick Stats & Market Assessment Strip ─────────────────────
export const InstrumentOverviewStrip = React.memo(function InstrumentOverviewStrip({
    analysisResults,
    marketAssessment,
    detectedPair,
    detectedTimeframe,
}) {
    const { t } = useLanguage();
    if (!analysisResults && !marketAssessment) return null;

    const symbol = (analysisResults?.symbol || detectedPair || 'MARKET').toUpperCase();
    const rawTimeframe = analysisResults?.timeframe || detectedTimeframe || null;
    const timeframe = rawTimeframe ? String(rawTimeframe).toUpperCase() : null;
    const price = analysisResults?.price || null;
    const change = analysisResults?.change || null;
    const volume = analysisResults?.volume && analysisResults.volume !== '-' ? analysisResults.volume : null;

    const verdict = marketAssessment?.verdict || null;
    const confidence = marketAssessment?.confidence && marketAssessment.confidence !== '-' ? marketAssessment.confidence : null;
    const momentum = marketAssessment?.momentum && marketAssessment.momentum !== '-' ? marketAssessment.momentum : null;
    const strength = marketAssessment?.strength && marketAssessment.strength !== '-' ? marketAssessment.strength : null;

    const isBullish = verdict && verdict.toLowerCase().includes('bull');
    const isBearish = verdict && verdict.toLowerCase().includes('bear');
    const isNeutral = verdict && !isBullish && !isBearish;

    const isPositiveChange = change && !change.startsWith('-');

    return (
        <div className={styles.analysisHeaderStrip}>
            <div className={styles.statGroup}>
                <span className={styles.pairBadge}>
                    <ActivityIcon size={13} />
                    {timeframe ? `${symbol} • ${timeframe}` : symbol}
                </span>

                <div className={styles.statMetrics}>
                    {price && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>{t('aiAssistant.price', 'Price')}</span>
                            <span className={styles.statValue}>{price}</span>
                        </div>
                    )}

                    {change && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>{t('aiAssistant.change', 'Change')}</span>
                            <span className={`${styles.statValue} ${isPositiveChange ? styles.positive : styles.negative}`}>
                                {change}
                            </span>
                        </div>
                    )}

                    {volume && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>{t('aiAssistant.volume', 'Volume')}</span>
                            <span className={styles.statValue}>{volume}</span>
                        </div>
                    )}
                </div>
            </div>

            <div className={styles.statGroup}>
                {verdict && (
                    <span className={`${styles.verdictBadge} ${isBullish ? styles.verdictBullish : isBearish ? styles.verdictBearish : styles.verdictNeutral}`}>
                        {isBullish ? <TrendingUpIcon size={14} /> : isBearish ? <TrendingDownIcon size={14} /> : <GaugeIcon size={14} />}
                        {verdict}
                        {confidence ? ` (${confidence})` : ''}
                    </span>
                )}

                <div className={styles.statMetrics}>
                    {momentum && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>{t('aiAssistant.momentum', 'Momentum')}</span>
                            <span className={styles.statValue}>{momentum}</span>
                        </div>
                    )}

                    {strength && (
                        <div className={styles.statItem}>
                            <span className={styles.statLabel}>{t('aiAssistant.strength', 'Strength')}</span>
                            <span className={styles.statValue}>{strength}</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
});

// ─── 3. Live Indicators Confluence Grid ───────────────────────────────────────
export const LiveIndicatorsConfluenceCard = React.memo(function LiveIndicatorsConfluenceCard({
    liveIndicators,
}) {
    const { t } = useLanguage();
    if (!liveIndicators || typeof liveIndicators !== 'object') return null;

    const rsi = liveIndicators.rsi;
    const macd = liveIndicators.macd;
    const atr = liveIndicators.atr;
    const ema = liveIndicators.ema;

    if (!rsi && !macd && !atr && !ema) return null;

    const getSignalClass = (label = '') => {
        const lower = String(label).toLowerCase();
        if (lower.includes('bull') || lower.includes('buy') || lower.includes('above') || lower.includes('oversold')) {
            return styles.signalBullish;
        }
        if (lower.includes('bear') || lower.includes('sell') || lower.includes('below') || lower.includes('overbought')) {
            return styles.signalBearish;
        }
        return styles.signalNeutral;
    };

    return (
        <div className={styles.liveIndicatorsGrid}>
            <div className={styles.sectionTitleRow}>
                <GaugeIcon size={15} />
                <span>{t('aiAssistant.liveIndicators', 'Live Indicators Confluence')}</span>
            </div>
            <div className={styles.indicatorsGrid}>
                {rsi && (
                    <div className={styles.indicatorCard}>
                        <span className={styles.indicatorName}>RSI {rsi.period ? `(${rsi.period})` : ''}</span>
                        <span className={styles.indicatorValue}>{rsi.value ?? '—'}</span>
                        {rsi.label && (
                            <span className={`${styles.indicatorSignal} ${getSignalClass(rsi.label)}`}>
                                {rsi.label}
                            </span>
                        )}
                    </div>
                )}

                {macd && (
                    <div className={styles.indicatorCard}>
                        <span className={styles.indicatorName}>MACD</span>
                        <span className={styles.indicatorValue}>{macd.value ?? '—'}</span>
                        {macd.label && (
                            <span className={`${styles.indicatorSignal} ${getSignalClass(macd.label)}`}>
                                {macd.label}
                            </span>
                        )}
                    </div>
                )}

                {atr && (
                    <div className={styles.indicatorCard}>
                        <span className={styles.indicatorName}>ATR {atr.period ? `(${atr.period})` : ''}</span>
                        <span className={styles.indicatorValue}>{atr.value ?? '—'}</span>
                        {atr.label && (
                            <span className={`${styles.indicatorSignal} ${getSignalClass(atr.label)}`}>
                                {atr.label}
                            </span>
                        )}
                    </div>
                )}

                {ema && (
                    <div className={styles.indicatorCard}>
                        <span className={styles.indicatorName}>EMA {ema.period ? `(${ema.period})` : ''}</span>
                        <span className={styles.indicatorValue}>{ema.value ?? '—'}</span>
                        {ema.label && (
                            <span className={`${styles.indicatorSignal} ${getSignalClass(ema.label)}`}>
                                {ema.label}
                            </span>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
});

// ─── 4. Patterns & Key Levels Strip ──────────────────────────────────────────
export const PatternsAndLevelsStrip = React.memo(function PatternsAndLevelsStrip({
    patternsDetected,
}) {
    const { t } = useLanguage();
    if (!patternsDetected || typeof patternsDetected !== 'object') return null;

    const supportLevels = Array.isArray(patternsDetected.support_levels) ? patternsDetected.support_levels : [];
    const resistanceLevels = Array.isArray(patternsDetected.resistance_levels) ? patternsDetected.resistance_levels : [];
    const chartPatterns = Array.isArray(patternsDetected.chart_patterns) ? patternsDetected.chart_patterns : [];

    if (!supportLevels.length && !resistanceLevels.length && !chartPatterns.length) return null;

    return (
        <div className={styles.patternsStrip}>
            <div className={styles.patternsTitle}>
                {t('aiAssistant.patternsAndLevels', 'Key Structure & Detected Patterns')}
            </div>
            <div className={styles.pillsCluster}>
                {supportLevels.map((lvl, idx) => (
                    <span key={`sup-${idx}`} className={`${styles.levelPill} ${styles.supportPill}`}>
                        {t('aiAssistant.backendResponseWidgets.supportPill', '▲ Support: {{value}}', { value: typeof lvl === 'object' ? (lvl.price || lvl.level || JSON.stringify(lvl)) : String(lvl) })}
                    </span>
                ))}
                {resistanceLevels.map((lvl, idx) => (
                    <span key={`res-${idx}`} className={`${styles.levelPill} ${styles.resistancePill}`}>
                        {t('aiAssistant.backendResponseWidgets.resistancePill', '▼ Resistance: {{value}}', { value: typeof lvl === 'object' ? (lvl.price || lvl.level || JSON.stringify(lvl)) : String(lvl) })}
                    </span>
                ))}
                {chartPatterns.map((pat, idx) => (
                    <span key={`pat-${idx}`} className={`${styles.levelPill} ${styles.patternPill}`}>
                        ◆ {typeof pat === 'object' ? (pat.name || pat.pattern || JSON.stringify(pat)) : String(pat)}
                    </span>
                ))}
            </div>
        </div>
    );
});

// ─── 5. Risk Flags Alert Box ─────────────────────────────────────────────────
export const RiskFlagsAlertCard = React.memo(function RiskFlagsAlertCard({
    riskFlags,
}) {
    const { t } = useLanguage();
    if (!Array.isArray(riskFlags) || riskFlags.length === 0) return null;

    return (
        <div className={styles.riskFlagsCard}>
            <div className={styles.riskHeader}>
                <ShieldAlertIcon size={16} />
                <span>{t('aiAssistant.riskFlagsTitle', 'Risk Factors & Volatility Watch')}</span>
            </div>
            <ul className={styles.riskList}>
                {riskFlags.map((flag, idx) => (
                    <li key={idx}>
                        {typeof flag === 'object' ? (flag.message || flag.flag || JSON.stringify(flag)) : String(flag)}
                    </li>
                ))}
            </ul>
        </div>
    );
});

// ─── 6. Macro & Fundamental Market News Feed ─────────────────────────────────
export const MacroNewsFeedCard = React.memo(function MacroNewsFeedCard({
    news,
}) {
    const { t } = useLanguage();
    const displaySentiment = (v) => {
        const k = String(v).toLowerCase();
        if (k === 'bullish') return t('aiAssistant.backendResponseWidgets.sentimentBullish', 'Bullish');
        if (k === 'bearish') return t('aiAssistant.backendResponseWidgets.sentimentBearish', 'Bearish');
        if (k === 'neutral') return t('aiAssistant.backendResponseWidgets.sentimentNeutral', 'Neutral');
        return v;
    };
    if (!news) return null;

    let newsItems = [];
    let macroAnswer = '';

    if (Array.isArray(news)) {
        newsItems = news;
    } else if (typeof news === 'object') {
        macroAnswer = news.answer || '';
        if (Array.isArray(news.articles)) {
            newsItems = news.articles;
        } else if (Array.isArray(news.results)) {
            newsItems = news.results;
        } else if (Array.isArray(news.results_content)) {
            newsItems = news.results_content.map((contentStr, idx) => {
                const text = typeof contentStr === 'string' ? contentStr : JSON.stringify(contentStr);
                // Extract possible source like "Source: TradingView"
                let source = t('aiAssistant.backendResponseWidgets.macroIntelligence', 'Macro Intelligence');
                const sourceMatch = text.match(/Source:\s*([^\n\(\)]+)/i);
                if (sourceMatch) {
                    source = sourceMatch[1].trim();
                }
                const cleanSummary = text
                    .replace(/Source:\s*[^\n\(\)]+/gi, '')
                    .replace(/\(click to enlarge\)/gi, '')
                    .replace(/\\n/g, ' ')
                    .trim();

                const firstSentence = cleanSummary.split(/\.\s+/)[0];
                const title = firstSentence.length > 95 ? firstSentence.slice(0, 92) + '...' : firstSentence;

                let sentiment = 'Neutral';
                const lower = text.toLowerCase();
                if (lower.includes('advancing') || lower.includes('gain') || lower.includes('bullish') || lower.includes('rally') || lower.includes('higher') || lower.includes('strong')) {
                    sentiment = 'Bullish';
                } else if (lower.includes('decline') || lower.includes('fall') || lower.includes('bearish') || lower.includes('lower') || lower.includes('drop') || lower.includes('weak') || lower.includes('pressure')) {
                    sentiment = 'Bearish';
                }

                return {
                    title: title || t('aiAssistant.backendResponseWidgets.marketCatalystN', 'Market Catalyst #{{n}}', { n: idx + 1 }),
                    source,
                    sentiment,
                    summary: cleanSummary,
                    url: null
                };
            });
        }
    }

    if (!newsItems.length && !macroAnswer) return null;

    const getSentimentClass = (sentiment = '') => {
        const lower = String(sentiment).toLowerCase();
        if (lower.includes('bull') || lower.includes('pos')) return styles.sentimentBullish;
        if (lower.includes('bear') || lower.includes('neg')) return styles.sentimentBearish;
        return styles.sentimentNeutral;
    };

    return (
        <div className={styles.macroNewsCard}>
            <div className={styles.newsHeader}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                    <path d="M18 14h-8" />
                    <path d="M15 18h-5" />
                    <path d="M10 6h8v4h-8V6Z" />
                </svg>
                <span>{t('aiAssistant.marketNews', 'Macro & Fundamental Market News')}</span>
            </div>

            {macroAnswer && (
                <div style={{
                    padding: '10px 12px',
                    marginBottom: '12px',
                    borderRadius: '8px',
                    background: 'rgba(24, 201, 139, 0.08)',
                    border: '1px solid rgba(24, 201, 139, 0.2)',
                    fontSize: '12px',
                    lineHeight: '1.5',
                    color: '#E0E6ED'
                }}>
                    <div style={{ fontWeight: '700', color: '#18C98B', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span> {t('aiAssistant.backendResponseWidgets.macroCatalystSynthesis', 'Macro Catalyst Synthesis')}</span>
                    </div>
                    <div>{macroAnswer}</div>
                </div>
            )}

            {newsItems.length > 0 && (
                <div className={styles.newsList}>
                    {newsItems.map((item, idx) => {
                        const title = item.title || item.headline || t('aiAssistant.backendResponseWidgets.marketNewsUpdate', 'Market News Update');
                        const source = item.source || item.publisher || t('aiAssistant.backendResponseWidgets.financialFeed', 'Financial Feed');
                        const sentiment = item.sentiment || 'Neutral';
                        const summary = item.summary || item.snippet || item.description || null;
                        const url = item.url || item.link || null;

                        return (
                            <div key={idx} className={styles.newsItem}>
                                <div className={styles.newsMetaRow}>
                                    <span className={styles.newsSource}>{source}</span>
                                    <span className={`${styles.newsSentiment} ${getSentimentClass(sentiment)}`}>
                                        {displaySentiment(sentiment)}
                                    </span>
                                </div>
                                {url ? (
                                    <a href={url} target="_blank" rel="noopener noreferrer" className={styles.newsTitleLink}>
                                        {title} ↗
                                    </a>
                                ) : (
                                    <span className={styles.newsTitleLink}>{title}</span>
                                )}
                                {summary && <p className={styles.newsSummary}>{summary}</p>}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
});

// ─── 7. Economic Calendar Card ───────────────────────────────────────────────
export const EconomicCalendarCard = React.memo(function EconomicCalendarCard({
    economicCalendar,
}) {
    const { t } = useLanguage();
    const displayImpact = (v) => {
        const k = String(v).toLowerCase();
        if (k === 'high') return t('aiAssistant.backendResponseWidgets.impactHigh', 'High');
        if (k === 'medium') return t('aiAssistant.backendResponseWidgets.impactMedium', 'Medium');
        if (k === 'low') return t('aiAssistant.backendResponseWidgets.impactLow', 'Low');
        return v;
    };
    const rawEvents = Array.isArray(economicCalendar)
        ? economicCalendar
        : (Array.isArray(economicCalendar?.data) ? economicCalendar.data : []);

    if (!rawEvents.length) return null;

    const getImpactClass = (impact = '') => {
        const lower = String(impact).toLowerCase();
        if (lower.includes('high')) return styles.impactHigh;
        if (lower.includes('med')) return styles.impactMedium;
        return styles.impactLow;
    };

    return (
        <div className={styles.calendarEventsCard}>
            <div className={styles.calendarHeader}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6" />
                    <line x1="8" y1="2" x2="8" y2="6" />
                    <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>{t('aiAssistant.economicEvents', 'Economic Calendar Events')}</span>
            </div>
            <div className={styles.eventsTableWrapper}>
            <table className={styles.eventsTable}>
                <thead>
                    <tr>
                        <th>{t('aiAssistant.impact', 'Impact')}</th>
                        <th>{t('aiAssistant.event', 'Event')}</th>
                        <th>{t('aiAssistant.country', 'Country')}</th>
                        <th>{t('aiAssistant.actual', 'Actual')}</th>
                        <th>{t('aiAssistant.forecast', 'Forecast')}</th>
                        <th>{t('aiAssistant.previous', 'Previous')}</th>
                    </tr>
                </thead>
                <tbody>
                    {rawEvents.slice(0, 8).map((ev, idx) => {
                        const eventName = ev.event || ev.headline || t('aiAssistant.backendResponseWidgets.economicRelease', 'Economic Release');
                        const country = ev.country || ev.currency || t('aiAssistant.backendResponseWidgets.global', 'Global');
                        const impact = ev.impact || 'Medium';
                        const actual = ev.actual ?? '—';
                        const forecast = ev.forecast ?? '—';
                        const previous = ev.previous ?? '—';

                        return (
                            <tr key={idx}>
                                <td>
                                    <span className={`${styles.impactPill} ${getImpactClass(impact)}`}>
                                        {displayImpact(impact)}
                                    </span>
                                </td>
                                <td>{eventName}</td>
                                <td>{country}</td>
                                <td><strong>{actual}</strong></td>
                                <td>{forecast}</td>
                                <td>{previous}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            </div>
        </div>
    );
});

// ─── 8. Forex Widgets Display (Backend Widget Payload) ───────────────────────
export const ForexWidgetsDisplay = React.memo(function ForexWidgetsDisplay({
    widgets,
}) {
    const { t } = useLanguage();
    if (!widgets || typeof widgets !== 'object') return null;

    const pairOverview = widgets.forex_pair_overview;
    const keyLevels = widgets.key_levels?.levels;
    const technicalSignals = widgets.technical_signals?.signals;
    const economicEvents = widgets.economic_events?.events;

    if (!pairOverview && !keyLevels && !technicalSignals && !economicEvents) {
        return null;
    }

    return (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {keyLevels && Array.isArray(keyLevels) && keyLevels.length > 0 && (
                <div className={styles.patternsStrip}>
                    <div className={styles.patternsTitle}>
                        {t('aiAssistant.keyPivots', 'Technical Key Levels & Pivot Breakdown')}
                    </div>
                    <div className={styles.pillsCluster}>
                        {keyLevels.map((lvl, idx) => (
                            <span key={idx} className={`${styles.levelPill} ${lvl.type?.toLowerCase().includes('support') ? styles.supportPill : styles.resistancePill}`}>
                                <strong>{lvl.type}:</strong> {lvl.price_zone} {lvl.rationale ? `(${lvl.rationale})` : ''}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {technicalSignals && Array.isArray(technicalSignals) && technicalSignals.length > 0 && (
                <div className={styles.liveIndicatorsGrid}>
                    <div className={styles.sectionTitleRow}>
                        <GaugeIcon size={14} />
                        <span>{t('aiAssistant.signalsSummary', 'Technical Indicators Signals Summary')}</span>
                    </div>
                    <div className={styles.indicatorsGrid}>
                        {technicalSignals.map((sig, idx) => (
                            <div key={idx} className={styles.indicatorCard}>
                                <span className={styles.indicatorName}>{sig.indicator}</span>
                                <span className={styles.indicatorValue}>{sig.value}</span>
                                <span className={`${styles.indicatorSignal} ${sig.signal?.toLowerCase().includes('bull') || sig.signal?.toLowerCase().includes('above') ? styles.signalBullish : sig.signal?.toLowerCase().includes('bear') || sig.signal?.toLowerCase().includes('below') ? styles.signalBearish : styles.signalNeutral}`}>
                                    {sig.signal}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
});

// ─── 9. LLM Usage / Token Metadata Badge ─────────────────────────────────────
export const LlmUsageBadge = React.memo(function LlmUsageBadge() {
    return null;
});

