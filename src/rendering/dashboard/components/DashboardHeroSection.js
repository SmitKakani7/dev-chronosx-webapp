'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../dashboard.module.scss';

export default function DashboardHeroSection({
    greeting,
    name,
    dailyCreditChartData,
    chartTimeframe,
    setChartTimeframe,
    activeHoverPoint,
    setActiveHoverPoint
}) {
    const { t } = useLanguage();

    return (
        <section className={`${styles.hologramHero} ${styles.lunarEdgeAccent}`}>
            {/* Seamless Atmospheric Lunar Wolf Backdrop (No image box seams) */}
            <div className={styles.heroWolfAtmosphere} aria-hidden="true">
                <div className={styles.heroMoonNebula} />
                <div className={styles.heroWolfMoonStage}>
                    <div className={styles.heroHowlRipple} />
                    <div className={styles.heroHowlRippleSecondary} />
                    <svg
                        className={styles.heroMoonVectorRings}
                        viewBox="0 0 200 200"
                        fill="none"
                        aria-hidden="true"
                    >
                        <defs>
                            <linearGradient id="lwEclipseArc" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#81d9ff" stopOpacity="0" />
                                <stop offset="45%" stopColor="#bae6fd" stopOpacity="0.95" />
                                <stop offset="78%" stopColor="#00b7ff" stopOpacity="0.55" />
                                <stop offset="100%" stopColor="#355eb1" stopOpacity="0" />
                            </linearGradient>
                        </defs>
                        {/* Outer counter-rotating dotted celestial ring */}
                        <g className={styles.orbitRingOuterGroup}>
                            <circle cx="100" cy="100" r="88" stroke="rgba(129, 217, 255, 0.24)" strokeWidth="1" strokeDasharray="3 7" />
                            <circle className={styles.orbitStarOne} cx="42" cy="34" r="2.6" fill="#e0f2fe" />
                            <circle className={styles.orbitStarTwo} cx="168" cy="154" r="2" fill="#7dd3fc" />
                            <circle className={styles.orbitStarThree} cx="184" cy="86" r="1.8" fill="#5eead4" />
                        </g>
                        {/* Inner smooth rotating moonlight crescent arc */}
                        <g className={styles.orbitRingInnerGroup}>
                            <circle
                                cx="100"
                                cy="100"
                                r="72"
                                stroke="url(#lwEclipseArc)"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeDasharray="175 280"
                            />
                        </g>
                    </svg>
                    <div className={styles.heroMoonGlow} />
                    <img src="/assets/images/wolf-moon.webp" alt="" className={styles.heroMoonImg} />
                    <img src="/assets/images/wolf-howling.png" alt="" className={styles.heroWolfSilhouette} />
                </div>
            </div>

            <div className={styles.heroGrid}>
                {/* Left: Greeting & Fast Action Triggers */}
                <div className={styles.heroLeftCol}>
                    <h1 className={styles.heroHeadline}>
                        {greeting}, <span className={styles.nameGradient}>{name || t('dashboard.traderFallback', 'Trader')}!</span>
                    </h1>

                    <p className={styles.heroSubtext}>
                        {t('dashboard.heroSubtext', 'Real-time multi-timeframe algorithmic pattern detection, neural OCR chart vision, and automated institutional trade setups.')}
                    </p>
                </div>

                {/* Dynamic Daily LW Credit Consumption Graph */}
                <div className={styles.heroChartSection}>
                    <div className={styles.chartHeaderRow}>
                        <div className={styles.chartTitleGroup}>
                            <span className={styles.chartPulseDot} />
                            <div className={styles.titleTextCol}>
                                <span className={styles.chartTitle}>{t('dashboard.creditChartTitle', 'Daily LW Credit Consumption')}</span>
                                <span className={styles.chartSubtitle}>{t('dashboard.creditChartSubtitle', 'Track credit usage per day across AI Chart Scanner & AI Market Assistant')}</span>
                            </div>
                        </div>

                        <div className={styles.headerRightGroup}>
                            <div className={styles.chartSubBadge}>
                                <span>{t('dashboard.totalCreditsUsedPrefix', 'Total:')} {dailyCreditChartData.totalUsed} {t('dashboard.totalCreditsUsedSuffix', 'Credits Used')}</span>
                            </div>

                            <div className={styles.timeframeFilterGroup}>
                                {['7D', '30D', '90D'].map((tf) => (
                                    <button
                                        key={tf}
                                        type="button"
                                        className={`${styles.tfBtn} ${chartTimeframe === tf ? styles.activeTf : ''}`}
                                        onClick={() => setChartTimeframe && setChartTimeframe(tf)}
                                    >
                                        {tf}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Interactive Distortion-Free SVG Spline Canvas */}
                    <div className={styles.splineCanvasWrap}>
                        {activeHoverPoint && (
                            <div
                                className={styles.floatingChartTooltip}
                                style={{
                                    left: `${activeHoverPoint.xPercent}%`,
                                    top: `${Math.max(10, activeHoverPoint.yPercent - 15)}%`
                                }}
                            >
                                <span className={styles.tooltipDay}>{activeHoverPoint.dateFormatted}:</span>
                                <span className={styles.tooltipVal}>{activeHoverPoint.credits} {t('dashboard.credits', 'Credits')}</span>
                            </div>
                        )}

                        <div className={styles.chartCanvasInner} onMouseLeave={() => setActiveHoverPoint(null)}>
                            <svg viewBox="0 0 1000 170" preserveAspectRatio="none" className={styles.splineSvg}>
                                <defs>
                                    <linearGradient id="creditAreaGlow" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#00b7ff" stopOpacity="0.28" />
                                        <stop offset="52%" stopColor="#19424b" stopOpacity="0.14" />
                                        <stop offset="100%" stopColor="#040709" stopOpacity="0" />
                                    </linearGradient>
                                    <linearGradient id="creditLineStroke" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="#355eb1" />
                                        <stop offset="42%" stopColor="#00b7ff" />
                                        <stop offset="78%" stopColor="#81d9ff" />
                                        <stop offset="100%" stopColor="#10b981" />
                                    </linearGradient>
                                    <filter id="wolfChartGlow" x="-5%" y="-20%" width="110%" height="140%">
                                        <feGaussianBlur stdDeviation="3.5" result="blur" />
                                        <feMerge>
                                            <feMergeNode in="blur" />
                                            <feMergeNode in="SourceGraphic" />
                                        </feMerge>
                                    </filter>
                                </defs>

                                {/* Subtle Horizontal Gridlines */}
                                <line x1="0" y1="35" x2="1000" y2="35" stroke="rgba(129, 217, 255, 0.08)" strokeDasharray="5 5" />
                                <line x1="0" y1="85" x2="1000" y2="85" stroke="rgba(129, 217, 255, 0.08)" strokeDasharray="5 5" />
                                <line x1="0" y1="135" x2="1000" y2="135" stroke="rgba(129, 217, 255, 0.08)" strokeDasharray="5 5" />

                                {/* Smooth Bezier Spline Area Fill & Luminous Stroke */}
                                <path d={dailyCreditChartData.pathArea} fill="url(#creditAreaGlow)" />
                                <path d={dailyCreditChartData.pathLine} fill="none" stroke="url(#creditLineStroke)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#wolfChartGlow)" />
                            </svg>

                            {/* Crisp HTML Data Point Markers (100% Round & Distortion-Free) */}
                            <div className={styles.chartPointsOverlay}>
                                {(dailyCreditChartData.displayPoints || dailyCreditChartData.points || []).map((pt) => {
                                    const isHovered = activeHoverPoint?.dateKey === pt.dateKey;
                                    return (
                                        <div
                                            key={pt.dateKey}
                                            className={`${styles.dataPointMarker} ${isHovered ? styles.activeMarker : ''} ${pt.isToday ? styles.todayMarker : ''}`}
                                            style={{ left: `${pt.xPercent}%`, top: `${pt.yPercent}%` }}
                                            onMouseEnter={() => setActiveHoverPoint(pt)}
                                        >
                                            <span className={styles.pointHalo} />
                                            <span className={styles.pointDot} />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* X-Axis Time Labels displaying Clean Dates */}
                        <div className={styles.chartTimeLabels}>
                            {(dailyCreditChartData.labels || dailyCreditChartData.points || []).map((pt) => (
                                <div key={pt.dateKey} className={`${styles.dayLabelItem} ${pt.isToday ? styles.todayLabel : ''}`}>
                                    <span className={styles.dayName}>{pt.dateFormatted}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
