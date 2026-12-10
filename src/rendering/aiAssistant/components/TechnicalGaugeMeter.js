'use client';

import React, { useState } from 'react';
import {
    GAUGE_ZONE_BANDS,
    GAUGE_COLORS,
    resolveGaugeData,
    describeArc,
    TECHNICAL_I18N,
} from '../utils/technicalGauge';
import styles from '../aiAssistant.module.scss';

export default function TechnicalGaugeMeter({
    meter = {},
    size = 'sm',
    isDark = true,
    lang = 'en',
    initiallyExpanded = false,
    isExpanded: controlledExpanded,
    onToggleExpand,
}) {
    const [localExpanded, setLocalExpanded] = useState(initiallyExpanded);
    const isControlled = typeof onToggleExpand === 'function';
    const isExpanded = isControlled ? Boolean(controlledExpanded) : localExpanded;
    const handleToggle = () => {
        if (isControlled) {
            onToggleExpand();
        } else {
            setLocalExpanded((prev) => !prev);
        }
    };
    const data = resolveGaugeData(meter, isDark, lang);
    const palette = isDark ? GAUGE_COLORS.dark : GAUGE_COLORS.light;

    const isLarge = size === 'lg';

    // SVG Speedometer Sizing Parameters
    const config = isLarge
        ? {
              viewWidth: 200,
              viewHeight: 115,
              cx: 100,
              cy: 100,
              rInner: 62,
              rOuter: 84,
              needleLength: 76,
              hubRadius: 6.5,
              needleWidth: 3.5,
          }
        : {
              viewWidth: 160,
              viewHeight: 92,
              cx: 80,
              cy: 80,
              rInner: 48,
              rOuter: 66,
              needleLength: 58,
              hubRadius: 5,
              needleWidth: 3,
          };

    const { cx, cy, rInner, rOuter, needleLength, hubRadius, needleWidth } = config;

    // Dict for localization
    const langKey = TECHNICAL_I18N[lang] ? lang : 'en';
    const dict = TECHNICAL_I18N[langKey] || TECHNICAL_I18N.en;

    const hasIndicators = Array.isArray(data.indicators) && data.indicators.length > 0;
    const isUnavailable = data.ratingCode === 'UNAVAILABLE' || data.counts?.evaluated === 0;

    return (
        <div className={`${styles.technicalGaugeCard} ${isLarge ? styles.gaugeCardLg : styles.gaugeCardSm} ${isUnavailable ? styles.gaugeCardUnavailable : ''}`}>
            {/* Header: Title & Dynamic Verdict */}
            <div className={styles.gaugeCardHeader}>
                <span className={styles.gaugeTitle}>{data.title}</span>
                <span
                    className={styles.gaugeVerdict}
                    style={{ color: isUnavailable ? palette.UNAVAILABLE : data.activeColor }}
                >
                    {isUnavailable ? dict.unavailable : data.rating}
                </span>
            </div>

            {/* Semicircular Speedometer Graphic */}
            <div className={styles.gaugeSvgWrapper}>
                <svg
                    viewBox={`0 0 ${config.viewWidth} ${config.viewHeight}`}
                    className={styles.gaugeSvg}
                    role="img"
                    aria-label={`${data.title} Gauge: ${data.rating}`}
                >
                    <defs>
                        {/* Subtle glow filter for active arc band */}
                        <filter id={`glow-${data.id}`} x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation={isLarge ? 2.5 : 1.8} result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                    </defs>

                    {/* Five Segmented Arc Bands (bright up to needle: Red -> Orange -> Yellow -> Green -> Strong Green) */}
                    {(() => {
                        const activeBandIdx = isUnavailable
                            ? -1
                            : GAUGE_ZONE_BANDS.findIndex((b) => b.code === data.ratingCode);
                        const brightBandColors = {
                            STRONG_SELL: isDark ? '#EF4444' : '#DC2626',
                            SELL: isDark ? '#F97316' : '#EA580C',
                            NEUTRAL: isDark ? '#FACC15' : '#EAB308',
                            BUY: isDark ? '#22C55E' : '#16A34A',
                            STRONG_BUY: isDark ? '#10B981' : '#15803D',
                        };

                        return GAUGE_ZONE_BANDS.map((band, bandIdx) => {
                            const isCurrentBand = !isUnavailable && bandIdx === activeBandIdx;
                            const isFilledToNeedle = !isUnavailable && activeBandIdx >= 0 && bandIdx <= activeBandIdx;
                            const bandColor = brightBandColors[band.code] || palette[band.code] || palette.NEUTRAL;
                            const pathD = describeArc(cx, cy, rInner, rOuter, band.startAngle + 2, band.endAngle - 2);

                            return (
                                <path
                                    key={band.code}
                                    d={pathD}
                                    fill={bandColor}
                                    opacity={isFilledToNeedle ? 1 : (isDark ? 0.24 : 0.22)}
                                    filter={isCurrentBand ? `url(#glow-${data.id})` : undefined}
                                    className={styles.gaugeArcBand}
                                />
                            );
                        });
                    })()}

                    {/* Baseline Track Arc (Muted Inner Ring) */}
                    <path
                        d={describeArc(cx, cy, rInner - 2, rInner - 1, -90, 90)}
                        fill={palette.arcBackground}
                        opacity={0.5}
                    />

                    {/* Tapered Rotating Needle (hidden when Unavailable) */}
                    {!isUnavailable && (
                    <g
                        className={styles.gaugeNeedleGroup}
                        style={{
                            transform: `rotate(${data.needleAngleDeg}deg)`,
                            transformOrigin: `${cx}px ${cy}px`,
                            transition: 'transform 450ms cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                    >
                        {/* Needle Blade */}
                        <polygon
                            points={`
                                ${cx - needleWidth},${cy}
                                ${cx},${cy - needleLength}
                                ${cx + needleWidth},${cy}
                            `}
                            fill={data.activeColor || palette.needleBody}
                            className={styles.needleBlade}
                        />

                        {/* Center Hub Outer Circle */}
                        <circle
                            cx={cx}
                            cy={cy}
                            r={hubRadius}
                            fill={palette.needleHub}
                            stroke={data.activeColor}
                            strokeWidth={isLarge ? 2 : 1.5}
                        />

                        {/* Center Hub Inner Pin */}
                        <circle
                            cx={cx}
                            cy={cy}
                            r={hubRadius * 0.45}
                            fill={data.activeColor}
                        />
                    </g>
                    )}
                </svg>
            </div>

            {/* Bottom Counts Capsule Bar: Sell | Neutral | Buy */}
            <div
                className={styles.gaugeCountsPill}
                style={{
                    background: isLarge ? palette.pillBackground : 'transparent',
                    border: isLarge ? `1px solid ${palette.border}` : 'none',
                }}
            >
                <div className={styles.countSegment} style={{ color: palette.SELL }}>
                    <span className={styles.countLabel}>{dict.sell}</span>
                    <span className={styles.countNumber}>&nbsp;{data.counts.sell}</span>
                </div>
                <div className={styles.countDivider} />
                <div className={styles.countSegment} style={{ color: palette.NEUTRAL }}>
                    <span className={styles.countLabel}>{dict.neutral}</span>
                    <span className={styles.countNumber}>&nbsp;{data.counts.neutral}</span>
                </div>
                <div className={styles.countDivider} />
                <div className={styles.countSegment} style={{ color: palette.BUY }}>
                    <span className={styles.countLabel}>{dict.buy}</span>
                    <span className={styles.countNumber}>&nbsp;{data.counts.buy}</span>
                </div>
            </div>

            {/* Expandable Drill-Down Indicator Breakdown (Category Cards) */}
            {hasIndicators && (
                <div className={styles.indicatorsDrawerSection}>
                    <button
                        type="button"
                        className={styles.indicatorsToggleBtn}
                        onClick={handleToggle}
                        aria-expanded={isExpanded}
                        style={isExpanded ? { color: '#18C98B' } : undefined}
                    >
                        <span>{isExpanded ? dict.hideIndicators : dict.viewIndicators} ({data.indicators.length})</span>
                        <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            style={{
                                transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                                transition: 'transform 0.2s ease',
                            }}
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>

                    {!isControlled && isExpanded && (
                        <div className={styles.indicatorsListDrawer}>
                            {data.indicators.map((ind, idx) => {
                                const sig = String(ind?.signal || 'NEUTRAL').toUpperCase();
                                const sigColor = palette[sig] || palette.NEUTRAL;
                                return (
                                    <div key={idx} className={styles.indicatorRow}>
                                        <div className={styles.indicatorHeaderRow}>
                                            <span className={styles.indicatorName} title={ind.name}>{ind.name}</span>
                                            <span
                                                className={styles.indicatorSignalBadge}
                                                style={{
                                                    backgroundColor: `${sigColor}22`,
                                                    color: sigColor,
                                                    borderColor: `${sigColor}44`,
                                                }}
                                            >
                                                {sig}
                                            </span>
                                        </div>
                                        {ind.value !== null && ind.value !== undefined && (
                                            <div className={styles.indicatorVal}>
                                                {String(ind.value)}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
