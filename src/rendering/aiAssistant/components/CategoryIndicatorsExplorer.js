'use client';

import React from 'react';
import styles from '../aiAssistant.module.scss';

function getSignalBadgeColors(signal, isDark) {
    const sig = String(signal || 'NEUTRAL').toUpperCase();
    if (sig === 'BUY' || sig === 'STRONG_BUY') {
        return isDark
            ? { sig: 'BUY', color: '#18C98B', bg: 'rgba(16, 185, 129, 0.14)', border: 'rgba(24, 201, 139, 0.55)' }
            : { sig: 'BUY', color: '#059669', bg: '#ECFDF5', border: '#A7F3D0' };
    }
    if (sig === 'SELL' || sig === 'STRONG_SELL') {
        return isDark
            ? { sig: 'SELL', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.55)' }
            : { sig: 'SELL', color: '#DC2626', bg: '#FEF2F2', border: '#FECACA' };
    }
    return isDark
        ? { sig: 'NEUTRAL', color: '#FACC15', bg: 'rgba(250, 204, 21, 0.12)', border: 'rgba(250, 204, 21, 0.50)' }
        : { sig: 'NEUTRAL', color: '#D97706', bg: '#FFFBEB', border: '#FDE68A' };
}

function getIndicatorSubtitle(name = '') {
    const upper = String(name).toUpperCase();
    if (upper.startsWith('RSI')) return 'Relative Strength Index';
    if (upper.startsWith('MACD')) return 'Moving Average Convergence Divergence';
    if (upper.startsWith('STOCH')) return 'Stochastic Oscillator';
    if (upper.startsWith('CCI')) return 'Commodity Channel Index';
    if (upper.startsWith('ADX')) return 'Average Directional Index';
    if (upper.startsWith('EMA')) return 'Exponential Moving Average';
    if (upper.startsWith('SMA')) return 'Simple Moving Average';
    if (upper.startsWith('ATR')) return 'Average True Range';
    if (upper.startsWith('OBV')) return 'On-Balance Volume';
    if (upper.startsWith('RVOL')) return 'Relative Volume';
    if (upper.startsWith('MFI')) return 'Money Flow Index';
    if (upper.startsWith('CMF')) return 'Chaikin Money Flow';
    if (upper.startsWith('VWAP')) return 'Volume Weighted Average Price';
    return 'Technical Indicator';
}

function parseIndicatorMetrics(ind) {
    const rawVal = ind?.value;
    if (rawVal === null || rawVal === undefined) {
        return { primaryValue: null, supportingPairs: [] };
    }
    const str = String(rawVal).trim();
    if (str.includes('=')) {
        const pairs = str
            .split(',')
            .map((part) => {
                const eqIdx = part.indexOf('=');
                if (eqIdx === -1) return null;
                return {
                    label: part.slice(0, eqIdx).trim().replace(/_/g, ' '),
                    value: part.slice(eqIdx + 1).trim(),
                };
            })
            .filter(Boolean);
        return {
            primaryValue: pairs[0]?.value ?? null,
            supportingPairs: pairs,
        };
    }
    const upperName = String(ind?.name || '').toUpperCase();
    const supportingPairs = [];
    if (upperName.startsWith('RSI')) {
        supportingPairs.push({ label: 'Overbought', value: '70.00' }, { label: 'Oversold', value: '30.00' });
    }
    return { primaryValue: str, supportingPairs };
}

function TrendChartIcon({ size = 18, color = '#18C98B' }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ flexShrink: 0 }}
        >
            <path d="M3 3v18h18" opacity="0.45" />
            <polyline points="4 16 9 11 13 14 20 6" />
            <polyline points="15 6 20 6 20 11" />
        </svg>
    );
}

export default function CategoryIndicatorsExplorer({
    indicators = [],
    selectedIndex = 0,
    onSelectIndex,
    isDark = true,
}) {
    if (!Array.isArray(indicators) || indicators.length === 0) return null;

    const safeIdx = selectedIndex >= 0 && selectedIndex < indicators.length ? selectedIndex : 0;
    const activeInd = indicators[safeIdx];
    const badge = getSignalBadgeColors(activeInd?.signal, isDark);
    const { primaryValue, supportingPairs } = parseIndicatorMetrics(activeInd);
    const subtitle = activeInd?.description || activeInd?.subtitle || getIndicatorSubtitle(activeInd?.name);

    const emeraldAccent = isDark ? '#18C98B' : '#059669';
    const selectedTabBg = isDark
        ? 'linear-gradient(135deg, rgba(24, 201, 139, 0.20) 0%, rgba(6, 78, 59, 0.35) 100%)'
        : '#D1FAE5';
    const selectedTabBorder = emeraldAccent;
    const selectedGlow = isDark
        ? '0 0 18px rgba(24, 201, 139, 0.38)'
        : '0 0 14px rgba(5, 150, 105, 0.22)';
    const unselectedTabBg = isDark ? 'rgba(255, 255, 255, 0.03)' : '#F8FAFC';
    const unselectedTabBorder = isDark ? 'rgba(255, 255, 255, 0.10)' : '#E2E8F0';
    const unselectedTabText = isDark ? '#CBD5E1' : '#475569';

    const panelBg = isDark
        ? 'linear-gradient(135deg, rgba(24, 201, 139, 0.12) 0%, rgba(6, 20, 22, 0.88) 55%, rgba(24, 201, 139, 0.08) 100%)'
        : 'linear-gradient(135deg, rgba(16, 185, 129, 0.09) 0%, #FFFFFF 100%)';
    const panelBorder = isDark ? 'rgba(24, 201, 139, 0.55)' : '#10B981';
    const panelGlow = isDark
        ? '0 0 20px rgba(24, 201, 139, 0.18)'
        : '0 4px 14px rgba(16, 185, 129, 0.12)';

    const dividerColor = isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0';
    const titleColor = isDark ? '#FFFFFF' : '#0F172A';
    const mutedColor = isDark ? '#94A3B8' : '#64748B';

    return (
        <div
            className={styles.horizontalIndicatorsExplorer}
            style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%' }}
        >
            {/* Horizontal Row of Indicator Tabs */}
            <div
                className={styles.indicatorTabsRow}
                role="tablist"
                aria-label="Category Indicators"
                style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                    gap: 10,
                    width: '100%',
                }}
            >
                {indicators.map((ind, idx) => {
                    const isSelected = idx === safeIdx;
                    return (
                        <button
                            key={`${ind?.name || 'ind'}-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => onSelectIndex && onSelectIndex(idx)}
                            className={`${styles.indicatorTabBtn} ${isSelected ? styles.indicatorTabBtnSelected : ''}`}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 8,
                                padding: '10px 14px',
                                borderRadius: 10,
                                border: `1px solid ${isSelected ? selectedTabBorder : unselectedTabBorder}`,
                                background: isSelected ? selectedTabBg : unselectedTabBg,
                                color: isSelected ? titleColor : unselectedTabText,
                                boxShadow: isSelected ? selectedGlow : 'none',
                                cursor: 'pointer',
                                transition: 'border-color 0.2s ease, background-color 0.2s ease, color 0.2s ease',
                            }}
                        >
                            <span
                                className={styles.indicatorTabLeft}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}
                            >
                                {isSelected && <TrendChartIcon size={15} color={emeraldAccent} />}
                                <span
                                    className={styles.indicatorTabName}
                                    title={ind?.name}
                                    style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                                >
                                    {ind?.name}
                                </span>
                            </span>
                            <svg
                                width="13"
                                height="13"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className={styles.indicatorTabChevron}
                                style={{
                                    flexShrink: 0,
                                    transform: isSelected ? 'rotate(180deg)' : 'rotate(0deg)',
                                    transition: 'transform 0.2s ease',
                                }}
                            >
                                <polyline points="6 9 12 15 18 9" />
                            </svg>
                        </button>
                    );
                })}
            </div>

            {/* Lower Full-Width Selected Indicator Details Panel (Green Highlighted) */}
            {activeInd && (
                <div
                    className={styles.indicatorDetailsPanel}
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '14px 20px',
                        padding: '16px 20px',
                        borderRadius: 12,
                        border: `1px solid ${panelBorder}`,
                        background: panelBg,
                        boxShadow: panelGlow,
                        width: '100%',
                        boxSizing: 'border-box',
                    }}
                >
                    <div
                        className={styles.indicatorDetailIdentity}
                        style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: '1 1 200px' }}
                    >
                        <div
                            className={styles.indicatorDetailIconBox}
                            style={{
                                width: 42,
                                height: 42,
                                borderRadius: 10,
                                border: `1px solid rgba(24, 201, 139, 0.45)`,
                                backgroundColor: 'rgba(24, 201, 139, 0.12)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0,
                            }}
                        >
                            <TrendChartIcon size={20} color={emeraldAccent} />
                        </div>
                        <div
                            className={styles.indicatorDetailTitleGroup}
                            style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}
                        >
                            <span className={styles.indicatorDetailTitle} style={{ fontSize: 15, fontWeight: 700, color: titleColor }}>
                                {activeInd.name}
                            </span>
                            <span className={styles.indicatorDetailSubtitle} style={{ fontSize: 12, color: mutedColor }}>
                                {subtitle}
                            </span>
                        </div>
                    </div>

                    <div
                        className={styles.indicatorDetailPrimary}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 14,
                            paddingLeft: 20,
                            borderLeft: `1px solid ${dividerColor}`,
                            flexShrink: 0,
                        }}
                    >
                        {primaryValue !== null && !String(activeInd?.value || '').includes('=') && (
                            <span
                                className={styles.indicatorDetailValue}
                                style={{ fontSize: 22, fontWeight: 700, color: titleColor, fontVariantNumeric: 'tabular-nums' }}
                            >
                                {primaryValue}
                            </span>
                        )}
                        <span
                            className={styles.indicatorDetailSignalBadge}
                            style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '4px 11px',
                                borderRadius: 7,
                                border: `1px solid ${badge.border}`,
                                color: badge.color,
                                backgroundColor: badge.bg,
                                letterSpacing: '0.4px',
                                textTransform: 'uppercase',
                            }}
                        >
                            {badge.sig}
                        </span>
                    </div>

                    {supportingPairs.length > 0 && (
                        <div
                            className={styles.indicatorDetailMetrics}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '12px 24px',
                                paddingLeft: 20,
                                borderLeft: `1px solid ${dividerColor}`,
                            }}
                        >
                            {supportingPairs.map((pair, pIdx) => (
                                <div
                                    key={pIdx}
                                    className={styles.indicatorDetailMetricCol}
                                    style={{ display: 'flex', flexDirection: 'column', gap: 3 }}
                                >
                                    <span
                                        className={styles.indicatorDetailMetricLabel}
                                        style={{ fontSize: 11.5, color: mutedColor, textTransform: 'capitalize' }}
                                    >
                                        {pair.label}
                                    </span>
                                    <span
                                        className={styles.indicatorDetailMetricVal}
                                        style={{ fontSize: 14, fontWeight: 700, color: titleColor, fontVariantNumeric: 'tabular-nums' }}
                                    >
                                        {pair.value}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
