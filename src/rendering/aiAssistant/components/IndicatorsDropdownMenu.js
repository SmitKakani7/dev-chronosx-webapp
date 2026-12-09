'use client';

import React, { useState, useMemo, memo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';
import { STUDY_CATEGORIES, TRADINGVIEW_STUDIES } from '../constants/tradingViewStudies';

const CATEGORY_LABELS = {
    all: { key: 'aiAssistant.indicatorsDropdownMenu.catAll', fallback: 'All' },
    trend: { key: 'aiAssistant.indicatorsDropdownMenu.catTrend', fallback: 'Trend' },
    momentum: { key: 'aiAssistant.indicatorsDropdownMenu.catMomentum', fallback: 'Momentum' },
    volatility: { key: 'aiAssistant.indicatorsDropdownMenu.catVolatility', fallback: 'Volatility' },
    volume: { key: 'aiAssistant.indicatorsDropdownMenu.catVolume', fallback: 'Volume' }
};

function IndicatorsDropdownMenuComponent({
    isOpen,
    isLight,
    activeStudies = [],
    onToggleStudy,
    onClearStudies
}) {
    const { t } = useLanguage();
    const [indicatorSearch, setIndicatorSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');

    const filteredStudies = useMemo(() => {
        const query = indicatorSearch.trim().toLowerCase();
        return TRADINGVIEW_STUDIES.filter((study) => {
            const matchesCat = selectedCategory === 'all' || study.category === selectedCategory;
            if (!matchesCat) return false;
            if (!query) return true;
            return (
                study.name.toLowerCase().includes(query) ||
                study.fullName.toLowerCase().includes(query) ||
                (study.keywords && study.keywords.some((k) => k.toLowerCase().includes(query)))
            );
        });
    }, [indicatorSearch, selectedCategory]);

    if (!isOpen) return null;

    return (
        <div
            className={`${styles.dropdownMenuFloating} ${styles.rightAligned}`}
            data-lenis-prevent="true"
            onClick={(e) => e.stopPropagation()}
            onWheel={(e) => e.stopPropagation()}
            onTouchMove={(e) => e.stopPropagation()}
            style={{
                width: '290px',
                minWidth: '290px',
                padding: '8px',
                background: isLight ? '#FFFFFF' : '#121514',
                border: isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.14)',
                borderRadius: '10px',
                zIndex: 120,
                boxShadow: isLight ? '0 14px 36px rgba(15, 23, 42, 0.16)' : '0 16px 40px rgba(0,0,0,0.7)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
            }}
        >
            {/* Header Row */}
            <div
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '2px 4px 6px 4px',
                    borderBottom: isLight ? '1px solid #F1F5F9' : '1px solid rgba(255,255,255,0.06)'
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                        style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: isLight ? '#0F172A' : '#FFFFFF',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px'
                        }}
                    >
                        {t('aiAssistant.indicatorsDropdownMenu.indicators', 'Indicators')}
                    </span>
                    <span
                        style={{
                            fontSize: '10px',
                            fontWeight: 600,
                            color: isLight ? '#64748B' : 'rgba(255,255,255,0.45)',
                            background: isLight ? '#F1F5F9' : 'rgba(255,255,255,0.06)',
                            padding: '1px 5px',
                            borderRadius: '4px'
                        }}
                    >
                        {TRADINGVIEW_STUDIES.length}
                    </span>
                </div>
                {activeStudies.length > 0 && (
                    <button
                        type="button"
                        onClick={() => onClearStudies && onClearStudies()}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#EF4444',
                            fontSize: '10.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: 0
                        }}
                    >
                        {t('aiAssistant.indicatorsDropdownMenu.clearAll', 'Clear all ({{count}})', { count: activeStudies.length })}
                    </button>
                )}
            </div>

            {/* Search Input Bar */}
            <div
                style={{
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={isLight ? '#94A3B8' : 'rgba(255,255,255,0.4)'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ position: 'absolute', left: '8px', pointerEvents: 'none' }}
                >
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                    type="text"
                    value={indicatorSearch}
                    onChange={(e) => setIndicatorSearch(e.target.value)}
                    placeholder={t('aiAssistant.indicatorsDropdownMenu.searchPlaceholder', 'Search 35+ indicators...')}
                    style={{
                        width: '100%',
                        padding: '6px 26px 6px 26px',
                        fontSize: '11px',
                        background: isLight ? '#F8FAFC' : 'rgba(255,255,255,0.04)',
                        border: isLight ? '1px solid #E2E8F0' : '1px solid rgba(255,255,255,0.08)',
                        borderRadius: '6px',
                        color: isLight ? '#0F172A' : '#FFFFFF',
                        outline: 'none'
                    }}
                />
                {indicatorSearch && (
                    <button
                        type="button"
                        onClick={() => setIndicatorSearch('')}
                        style={{
                            position: 'absolute',
                            right: '6px',
                            background: 'transparent',
                            border: 'none',
                            color: isLight ? '#94A3B8' : 'rgba(255,255,255,0.4)',
                            fontSize: '14px',
                            lineHeight: '14px',
                            cursor: 'pointer',
                            padding: 0
                        }}
                        title={t('aiAssistant.indicatorsDropdownMenu.clearSearch', 'Clear search')}
                    >
                        ×
                    </button>
                )}
            </div>

            {/* Category Filter Pills */}
            <div
                data-lenis-prevent="true"
                onWheel={(e) => e.stopPropagation()}
                onTouchMove={(e) => e.stopPropagation()}
                style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    overflowX: 'auto',
                    paddingBottom: '2px',
                    scrollbarWidth: 'none',
                    overscrollBehavior: 'contain'
                }}
            >
                {STUDY_CATEGORIES.map((cat) => {
                    const isCatActive = selectedCategory === cat.id;
                    return (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategory(cat.id)}
                            style={{
                                background: isCatActive
                                    ? (isLight ? '#059669' : '#18C98B')
                                    : (isLight ? '#F1F5F9' : 'rgba(255,255,255,0.05)'),
                                color: isCatActive
                                    ? '#FFFFFF'
                                    : (isLight ? '#64748B' : 'rgba(255,255,255,0.6)'),
                                border: 'none',
                                borderRadius: '12px',
                                padding: '2px 8px',
                                fontSize: '10px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                whiteSpace: 'nowrap',
                                transition: 'all 0.15s ease'
                            }}
                        >
                            {t(CATEGORY_LABELS[cat.id]?.key || '', CATEGORY_LABELS[cat.id]?.fallback || cat.label)}
                        </button>
                    );
                })}
            </div>

            {/* Scrollable Indicator List with native mouse wheel support */}
            <div
                className={styles.dropdownScrollArea}
                data-lenis-prevent="true"
                onWheel={(e) => {
                    e.stopPropagation();
                }}
                onTouchMove={(e) => {
                    e.stopPropagation();
                }}
                style={{
                    maxHeight: '320px',
                    overflowY: 'auto',
                    overflowX: 'hidden',
                    overscrollBehavior: 'contain',
                    WebkitOverflowScrolling: 'touch',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                    paddingRight: '4px'
                }}
            >
                {filteredStudies.length === 0 ? (
                    <div
                        style={{
                            padding: '16px 8px',
                            textAlign: 'center',
                            fontSize: '11px',
                            color: isLight ? '#94A3B8' : 'rgba(255,255,255,0.4)'
                        }}
                    >
                        {t('aiAssistant.indicatorsDropdownMenu.noMatch', 'No indicators found matching "{{query}}"', { query: indicatorSearch })}
                    </div>
                ) : (
                    filteredStudies.map((study) => {
                        const isSelected = activeStudies.includes(study.id);
                        return (
                            <button
                                key={study.id}
                                type="button"
                                onClick={() => onToggleStudy && onToggleStudy(study.id)}
                                style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    width: '100%',
                                    padding: '6px 8px',
                                    borderRadius: '6px',
                                    background: isSelected
                                        ? (isLight ? '#ECFDF5' : 'rgba(24, 201, 139, 0.14)')
                                        : 'transparent',
                                    color: isSelected
                                        ? (isLight ? '#059669' : '#18C98B')
                                        : (isLight ? '#0F172A' : 'rgba(255, 255, 255, 0.85)'),
                                    border: isSelected
                                        ? (isLight ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(24, 201, 139, 0.25)')
                                        : '1px solid transparent',
                                    fontSize: '12px',
                                    cursor: 'pointer',
                                    textAlign: 'left',
                                    transition: 'all 0.12s ease'
                                }}
                            >
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0, paddingRight: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <span style={{ fontWeight: 600 }}>{study.name}</span>
                                        <span
                                            style={{
                                                fontSize: '9px',
                                                fontWeight: 600,
                                                textTransform: 'uppercase',
                                                color: isLight ? '#64748B' : 'rgba(255,255,255,0.4)',
                                                background: isLight ? '#F1F5F9' : 'rgba(255,255,255,0.06)',
                                                padding: '1px 4px',
                                                borderRadius: '3px'
                                            }}
                                        >
                                            {study.category}
                                        </span>
                                    </div>
                                    <span style={{ fontSize: '10px', color: isLight ? '#64748B' : 'rgba(255, 255, 255, 0.45)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        {study.fullName}
                                    </span>
                                </div>
                                {isSelected && (
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={isLight ? '#059669' : '#18C98B'} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                )}
                            </button>
                        );
                    })
                )}
            </div>
        </div>
    );
}

export const IndicatorsDropdownMenu = memo(IndicatorsDropdownMenuComponent);
export default IndicatorsDropdownMenu;
