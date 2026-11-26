'use client';

import React from 'react';
import styles from './verdictHeroBanner.module.scss';

/* ── Formats Dynamic Advisory Line with Inline Badge Pills (matches reference) ── */
function renderHighlightedSummary(text) {
    if (!text || typeof text !== 'string') return text;

    const parts = text.split(/(\b[A-Z]{3,6}\/[A-Z]{3,6}\b|\bBUY\b|\bSELL\b|\bLONG\b|\bSHORT\b|\bfavorable\b|\bsafety\b|\b\d+\s*:\s*[\d\.]+\b|\b\d+\/\d+\b)/gi);

    return parts.map((part, idx) => {
        const lower = part.toLowerCase();
        if (/^[A-Z]{3,6}\/[A-Z]{3,6}$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part}</span>;
        }
        if (/^(BUY|LONG)$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillGreen}`}>{part}</span>;
        }
        if (/^(SELL|SHORT)$/i.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillOrange}`}>{part}</span>;
        }
        if (lower === 'favorable') {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part}</span>;
        }
        if (/^\d+\s*:\s*[\d\.]+$/.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillPurple}`}>{part}</span>;
        }
        if (lower === 'safety') {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillOrange}`}>{part}</span>;
        }
        if (/^\d+\/\d+$/.test(part)) {
            return <span key={idx} className={`${styles.summaryPill} ${styles.pillBlue}`}>{part}</span>;
        }
        return part;
    });
}

/* ── Semicircle Speedometer for Banner Corner (Centered) ── */
function BannerSpeedometer({ score = 80, maxScore = 100 }) {
    const TOTAL = 32;
    const ARC = 180;
    const START = 270;
    const CX = 115;
    const CY = 102;
    const IR = 72;
    const OR = 106;
    const SW = 4.6;

    const validMax = maxScore > 0 ? maxScore : 100;
    const litCount = Math.round((Math.min(validMax, Math.max(0, score)) / validMax) * TOTAL);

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
                stroke={lit ? getColor(i) : 'rgba(255,255,255,0.07)'}
                strokeWidth={SW}
                strokeLinecap="round"
            />
        );
    }

    const scoreRatio = score / validMax;
    const scoreColor = scoreRatio >= 0.75 ? '#18C98B' : scoreRatio >= 0.5 ? '#38bdf8' : '#f59e0b';
    const isTripleDigit = String(score).length >= 3;
    const slashX = CX + (isTripleDigit ? 33 : 26);

    return (
        <div className={styles.speedometerContainer}>
            <svg viewBox="0 0 230 110" className={styles.bannerSpeedometerSvg}>
                {spokes}
                {/* Score centered horizontally and touching the bottom baseline line */}
                <text
                    x={CX} y={102}
                    textAnchor="middle"
                    fontSize="38" fontWeight="900"
                    fill={scoreColor}
                    fontFamily="inherit"
                    style={{ letterSpacing: '-0.03em' }}
                >
                    {score}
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
            {/* PORTFOLIO HEALTH below whole div */}
            <div className={styles.speedoBottomLabel}>PORTFOLIO HEALTH</div>
        </div>
    );
}

export default function VerdictHeroBanner({
    verdict,
    responseTimeMs,
    accountHealth,
    aiAdvisor,
    calculationResult,
    symbol = 'XAU/USD'
}) {
    if (!verdict) return null;

    const decision = verdict.decision || 'WAIT';
    const confidence = verdict.confidence || 'MEDIUM';
    const reasons = Array.isArray(verdict.reasons) ? verdict.reasons : [];

    const config = {
        ENTER_NOW: {
            title: 'TRADE AUDIT: APPROVED',
            subtitle: 'Risk metrics aligned with institutional safety parameters.',
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            )
        },
        WAIT: {
            title: 'TRADE AUDIT: CAUTION ADVISED',
            subtitle: 'Market conditions or impending economic release suggest waiting.',
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                </svg>
            )
        },
        AVOID: {
            title: 'TRADE AUDIT: HIGH HAZARD REJECTED',
            subtitle: 'Trade setup violates safe volatility or counter-trend guidelines.',
            icon: (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            )
        }
    }[decision] || config.WAIT;

    const healthScore = Number(accountHealth?.health_score ?? accountHealth?.safety_score ?? accountHealth?.score ?? 80);
    const healthMax = Number(accountHealth?.max_score ?? accountHealth?.health_score_max ?? accountHealth?.score_max ?? 100);

    // Dynamic advisory line from AI or constructed dynamically from trade data
    const formattedSymbol = symbol.includes('/') ? symbol : (symbol.slice(0, 3) + '/' + symbol.slice(3));
    const dynamicLine =
        aiAdvisor?.summary_banner ||
        `Your ${formattedSymbol} ${calculationResult?.direction || 'BUY'} setup displays a favorable ${accountHealth?.average_risk_reward || calculationResult?.rr_ratio || '1 : 2.2'} risk-to-reward ratio with a high safety score of ${healthScore}/${healthMax} (${accountHealth?.health_status || 'LOW_RISK'}). Volatility parameters align with institutional thresholds.`;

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
                                    {confidence} CONFIDENCE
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
                                    <span>{reason}</span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Dynamic line replacing static evaluate text */}
                    <div className={styles.portfolioResilienceBlock}>
                        <div className={styles.resilienceTitle}>Portfolio Resilience</div>
                        <div className={styles.resilienceDesc}>
                            {renderHighlightedSummary(dynamicLine)}
                        </div>
                        {accountHealth?.last_updated && (
                            <div className={styles.lastUpdated}>Updated: {accountHealth.last_updated}</div>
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
