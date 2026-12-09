'use client';

import React from 'react';
import styles from './verdictHeroBanner.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { useServerText } from '@/lib/i18n';

/* ── Formats Dynamic Advisory Line with Inline Badge Pills (matches reference) ── */
function renderHighlightedSummary(text) {
    if (!text || typeof text !== 'string') return text;

    // Pattern matching symbols (with or without slash), BUY/SELL/LONG/SHORT, favorable/acceptable/optimal, R:R ratios (1:2.2 or 1 : 2.2), safety, and score fractions (84/100)
    const regex = /(\b[A-Z]{3,6}\/[A-Z]{3,6}\b|\b(?:XAU|EUR|GBP|USD|JPY|CAD|AUD|NZD|CHF|BTC|ETH)[A-Z]{3,4}\b|\bBUY\b|\bSELL\b|\bLONG\b|\bSHORT\b|\bfavorable\b|\bacceptable\b|\boptimal\b|\bsafety\b|\b\d+\s*:\s*[\d\.]+\b|\b\d+\/\d+\b)/gi;

    const parts = text.split(regex);

    return parts.map((part, idx) => {
        if (!part) return null;
        const lower = part.toLowerCase();

        // Symbol pill (e.g. XAU/USD or XAUUSD formatted to XAU/USD)
        if (/^[A-Z]{3,6}\/[A-Z]{3,6}$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part.toUpperCase()}</span>;
        }
        if (/^(?:XAU|EUR|GBP|USD|JPY|CAD|AUD|NZD|CHF|BTC|ETH)[A-Z]{3,4}$/i.test(part)) {
            const formatted = part.length === 6 ? `${part.slice(0, 3)}/${part.slice(3)}` : part;
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{formatted.toUpperCase()}</span>;
        }
        // Action directions
        if (/^(BUY|LONG)$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillGreen}`}>{part.toUpperCase()}</span>;
        }
        if (/^(SELL|SHORT)$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillOrange}`}>{part.toUpperCase()}</span>;
        }
        // Sentiment / Quality
        if (lower === 'favorable' || lower === 'acceptable' || lower === 'optimal') {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part}</span>;
        }
        // Risk-to-reward ratio (e.g. 1 : 2.2)
        if (/^\d+\s*:\s*[\d\.]+$/.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillPurple}`}>{part.replace(/\s+/g, ' ')}</span>;
        }
        // Safety tag
        if (lower === 'safety') {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillOrange}`}>{part}</span>;
        }
        // Score tag (e.g. 84/100, 71/100)
        if (/^\d+\/\d+$/.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part}</span>;
        }
        return part;
    });
}

/* ── Semicircle Speedometer for Banner Corner (Centered with Hover Zoom & Value) ── */
function BannerSpeedometer({ score = 80, maxScore = 100 }) {
    const { t } = useLanguage();
    const [isHovered, setIsHovered] = React.useState(false);
    const [animatedScore, setAnimatedScore] = React.useState(0);

    const validMax = maxScore > 0 ? maxScore : 100;
    const targetScore = Math.min(validMax, Math.max(0, score));

    React.useEffect(() => {
        setAnimatedScore(0);
        const duration = 900;
        const start = performance.now();
        let frameId;
        const animate = (now) => {
            const elapsed = now - start;
            const progress = Math.min(1, elapsed / duration);
            const ease = 1 - Math.pow(1 - progress, 3);
            setAnimatedScore(Math.round(targetScore * ease));
            if (progress < 1) {
                frameId = requestAnimationFrame(animate);
            }
        };
        frameId = requestAnimationFrame(animate);
        return () => {
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [score, targetScore]);

    const TOTAL = 32;
    const ARC = 180;
    const START = 270;
    const CX = 115;
    const CY = 102;
    const IR = 72;
    const OR = 106;
    const SW = 4.6;

    const litCount = Math.round((animatedScore / validMax) * TOTAL);

    const getColor = (i) => {
        const pct = i / (TOTAL - 1);
        const t = pct <= 0.5 ? pct * 2 : (1 - pct) * 2;
        const r = Math.round(0x18 + (0x38 - 0x18) * t);
        const g = Math.round(0xC9 + (0xbd - 0xC9) * t);
        const b = Math.round(0x8B + (0xf8 - 0x8B) * t);
        return `rgb(${r},${g},${b})`;
    };

    const pt = (angle, r) => {
        const rad = ((angle - 90) * Math.PI) / 180;
        return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
    };

    const STEP = ARC / (TOTAL - 1);
    const spokes = [];
    for (let i = 0; i < TOTAL; i++) {
        const angle = START + i * STEP;
        const [x1, y1] = pt(angle, IR);
        const [x2, y2] = pt(angle, OR);
        const lit = i < litCount;
        spokes.push(
            <line
                key={i}
                x1={x1} y1={y1}
                x2={x2} y2={y2}
                className={lit ? styles.litSpoke : styles.unlitSpoke}
                stroke={lit ? getColor(i) : 'rgba(255,255,255,0.07)'}
                strokeWidth={isHovered && lit ? SW + 0.8 : SW}
                strokeLinecap="round"
                style={{
                    transition: 'all 0.2s ease',
                    filter: isHovered && lit ? `drop-shadow(0 0 3px ${getColor(i)})` : 'none'
                }}
            />
        );
    }

    const scoreRatio = score / validMax;
    const scoreColor = scoreRatio >= 0.75 ? '#18C98B' : scoreRatio >= 0.5 ? '#38bdf8' : '#f59e0b';
    const riskLabel = scoreRatio >= 0.75 ? t('riskManagement.verdictHeroBanner.lowRisk', 'LOW RISK') : scoreRatio >= 0.5 ? t('riskManagement.verdictHeroBanner.moderate', 'MODERATE') : t('riskManagement.verdictHeroBanner.highHazard', 'HIGH HAZARD');
    const isTripleDigit = String(score).length >= 3;
    const slashX = CX + (isTripleDigit ? 33 : 26);

    return (
        <div
            className={`${styles.speedometerContainer} ${isHovered ? styles.speedometerHovered : ''}`}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <svg viewBox="0 0 230 110" className={styles.bannerSpeedometerSvg}>
                {spokes}
                {/* Score centered horizontally and touching the bottom baseline line */}
                <text
                    x={CX} y={102}
                    textAnchor="middle"
                    fontSize="38" fontWeight="900"
                    fill={scoreColor}
                    fontFamily="inherit"
                    style={{
                        letterSpacing: '-0.03em',
                        filter: isHovered ? `drop-shadow(0 0 8px ${scoreColor}80)` : 'none',
                        transition: 'filter 0.2s ease'
                    }}
                >
                    {animatedScore}
                </text>
                {/* /max touching the exact same baseline line */}
                <text
                    x={slashX} y={102}
                    textAnchor="start"
                    fontSize="13" fontWeight="700"
                    fill="#64748b"
                    fontFamily="inherit"
                >
                    /{validMax}
                </text>
            </svg>
            {/* PORTFOLIO HEALTH or Dynamic Hover Readout */}
            <div className={styles.speedoBottomLabel}>
                {isHovered ? (
                    <span className={styles.speedoHoverReadout} style={{ color: scoreColor }}>
                        {t('riskManagement.verdictHeroBanner.auditReadout', 'AUDIT: {{score}}/{{max}}', { score, max: validMax })} • {riskLabel}
                    </span>
                ) : (
                    t('riskManagement.verdictHeroBanner.portfolioHealth', 'PORTFOLIO HEALTH')
                )}
            </div>
        </div>
    );
}

function ServerText({ text }) {
    const shown = useServerText(text);
    return <>{shown}</>;
}

function AdvisoryLine({ text, isServer }) {
    const shown = useServerText(isServer ? text : '');
    return <>{renderHighlightedSummary(isServer ? shown : text)}</>;
}

export default function VerdictHeroBanner({
    verdict,
    scoreData,
    responseTimeMs,
    accountHealth,
    aiAdvisor,
    calculationResult,
    symbol = 'XAU/USD'
}) {
    const { t } = useLanguage();
    if (!verdict) return null;

    const decision = verdict.decision || 'WAIT';
    const confidence = verdict.confidence || 'MEDIUM';
    const reasons = Array.isArray(verdict.reasons) ? verdict.reasons : [];

    const config = {
        ENTER_NOW: {
            title: t('riskManagement.verdictHeroBanner.approvedTitle', 'TRADE AUDIT: APPROVED'),
            subtitle: t('riskManagement.verdictHeroBanner.approvedSubtitle', 'Risk metrics aligned with institutional safety parameters.'),
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            )
        },
        WAIT: {
            title: t('riskManagement.verdictHeroBanner.cautionTitle', 'TRADE AUDIT: CAUTION ADVISED'),
            subtitle: t('riskManagement.verdictHeroBanner.cautionSubtitle', 'Market conditions or impending economic release suggest waiting.'),
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                </svg>
            )
        },
        AVOID: {
            title: t('riskManagement.verdictHeroBanner.rejectedTitle', 'TRADE AUDIT: HIGH HAZARD REJECTED'),
            subtitle: t('riskManagement.verdictHeroBanner.rejectedSubtitle', 'Trade setup violates safe volatility or counter-trend guidelines.'),
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            )
        }
    }[decision] || config.WAIT;

    // Extract dynamic audit safety score from scoreData, verdict or reasons
    let parsedSafetyScore = scoreData?.safety_score ?? verdict?.safety_score ?? verdict?.score;
    if (parsedSafetyScore === undefined && Array.isArray(reasons)) {
        for (const r of reasons) {
            const m = String(r).match(/safety score\s*(\d+)/i);
            if (m) {
                parsedSafetyScore = Number(m[1]);
                break;
            }
        }
    }
    const healthScore = Number(parsedSafetyScore ?? accountHealth?.health_score ?? accountHealth?.safety_score ?? 80);
    const healthMax = Number(accountHealth?.max_score ?? accountHealth?.health_score_max ?? accountHealth?.score_max ?? 100);

    // Dynamic advisory line from AI or constructed dynamically from trade data
    const formattedSymbol = symbol.includes('/') ? symbol : (symbol.length === 6 ? `${symbol.slice(0, 3)}/${symbol.slice(3)}` : symbol);
    const riskStatus = accountHealth?.health_status || (healthScore >= 75 ? 'LOW_RISK' : healthScore >= 50 ? 'MODERATE_RISK' : 'HIGH_RISK');
    const rr = accountHealth?.average_risk_reward || (calculationResult?.risk_reward ? `1 : ${calculationResult.risk_reward}` : '1 : 2.2');

    let dynamicLine = aiAdvisor?.summary_banner;
    let lineIsServer = true;
    if (!dynamicLine || !dynamicLine.includes('safety score')) {
        lineIsServer = false;
        dynamicLine = t('riskManagement.verdictHeroBanner.dynamicLine', 'Your {{symbol}} {{direction}} setup displays a favorable {{rr}} risk-to-reward ratio with a high safety score of {{score}}/{{max}} ({{status}}). Volatility parameters align with institutional thresholds.', { symbol: formattedSymbol, direction: calculationResult?.direction || 'BUY', rr, score: healthScore, max: healthMax, status: riskStatus });
    }

    return (
        <div className={styles.heroCard}>
            <div className={styles.heroLayout}>
                {/* Left Side: Info, Reasons & Dynamic Portfolio Line */}
                <div className={styles.verdictInfo}>
                    <div className={styles.iconAndTitle}>
                        <div className={styles.iconBadge}>{config.icon}</div>
                        <div>
                            <div className={styles.badgeRow}>
                                <span className={styles.confidenceBadge}>
                                    {t('riskManagement.verdictHeroBanner.confidence', '{{level}} CONFIDENCE', { level: confidence })}
                                </span>
                                {responseTimeMs ? (
                                    <span className={styles.latencyBadge}>
                                        {responseTimeMs}ms
                                    </span>
                                ) : null}
                            </div>
                            <h2 className={styles.title}>{config.title}</h2>
                            <p className={styles.subtitle}>{config.subtitle}</p>
                        </div>
                    </div>

                    {reasons.length > 0 && (
                        <div className={styles.reasonsList}>
                            {reasons.map((reason, idx) => (
                                <div key={idx} className={styles.reasonItem}>
                                    <span className={styles.bulletDot} />
                                    <span><ServerText text={reason} /></span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* AI Pre-Trade Advisory Section with Sparkle Header & Pill Highlights */}
                    <div className={styles.portfolioResilienceBlock}>
                        <div className={styles.advisoryHeader}>
                            <span className={styles.advisoryIconBox}>
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="2.5" fill="#10b981" />
                                    <line x1="12" y1="2" x2="12" y2="5" />
                                    <line x1="12" y1="19" x2="12" y2="22" />
                                    <line x1="2" y1="12" x2="5" y2="12" />
                                    <line x1="19" y1="12" x2="22" y2="12" />
                                    <line x1="4.93" y1="4.93" x2="7.05" y2="7.05" />
                                    <line x1="16.95" y1="16.95" x2="19.07" y2="19.07" />
                                    <line x1="4.93" y1="19.07" x2="7.05" y2="16.95" />
                                    <line x1="16.95" y1="7.05" x2="19.07" y2="4.93" />
                                </svg>
                            </span>
                            <span className={styles.advisoryTitle}>{t('riskManagement.verdictHeroBanner.advisoryTitle', 'AI PRE-TRADE ADVISORY')}</span>
                        </div>
                        <div className={styles.resilienceDesc}>
                            <AdvisoryLine text={dynamicLine} isServer={lineIsServer} />
                        </div>
                        {accountHealth?.last_updated && (
                            <div className={styles.lastUpdated}>{t('riskManagement.verdictHeroBanner.updated', 'Updated: {{value}}', { value: accountHealth.last_updated })}</div>
                        )}
                    </div>
                </div>

                {/* Right Side Corner: Enlarged Speedometer */}
                <div className={styles.cornerSpeedometer}>
                    <BannerSpeedometer score={healthScore} maxScore={healthMax} />
                </div>
            </div>
        </div>
    );
}
