'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';
import SymbolIcon from '@/icons/symbolIcon';
import { AVAILABLE_STUDIES } from '../constants/tradingViewStudies';
import IndicatorsDropdownMenu from './IndicatorsDropdownMenu';
export { AVAILABLE_STUDIES };

const EXISTING_PAIRS = [
    'XAU/USD',
    'EUR/USD',
    'GBP/USD',
    'GBP/JPY',
    'EUR/JPY',
    'USD/CAD'
];

const TIMEFRAME_OPTIONS = ['1m', '5m', '15m', '1h', '4h', '1D'];

export default function ChartHeaderControls({
    chartSymbol = 'XAU/USD',
    onSymbolChange,
    currentTimeframe = '15m',
    onTimeframeChange,
    cameraDropdownRef,
    cameraDropdownOpen,
    toggleCameraDropdown,
    onCloseCameraDropdown,
    attachChartToChat,
    downloadChartImage,
    copyChartImageToClipboard,
    activeStudies = [],
    onToggleStudy,
    onClearStudies,
    isLight: isLightProp
}) {
    const { t } = useLanguage();
    const { theme } = useTheme();
    const isLight = isLightProp !== undefined ? isLightProp : theme === 'light';
    const [pairOpen, setPairOpen] = useState(false);
    const [indicatorsOpen, setIndicatorsOpen] = useState(false);
    const pairDropdownRef = useRef(null);
    const indicatorsDropdownRef = useRef(null);

    const closeAllDropdowns = () => {
        setPairOpen(false);
        setIndicatorsOpen(false);
        if (cameraDropdownOpen) {
            if (onCloseCameraDropdown) onCloseCameraDropdown();
            else if (toggleCameraDropdown) toggleCameraDropdown();
        }
    };

    useEffect(() => {
        function handleClickOutside(e) {
            if (pairDropdownRef.current && !pairDropdownRef.current.contains(e.target)) {
                setPairOpen(false);
            }
            if (indicatorsDropdownRef.current && !indicatorsDropdownRef.current.contains(e.target)) {
                setIndicatorsOpen(false);
            }
            if (cameraDropdownRef && cameraDropdownRef.current && !cameraDropdownRef.current.contains(e.target)) {
                if (cameraDropdownOpen) {
                    if (onCloseCameraDropdown) onCloseCameraDropdown();
                    else if (toggleCameraDropdown) toggleCameraDropdown();
                }
            }
        }

        function handleWindowBlur() {
            closeAllDropdowns();
        }

        function handleKeyDown(e) {
            if (e.key === 'Escape') {
                closeAllDropdowns();
            }
        }

        document.addEventListener('mousedown', handleClickOutside, true);
        document.addEventListener('touchstart', handleClickOutside, true);
        window.addEventListener('blur', handleWindowBlur);
        window.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside, true);
            document.removeEventListener('touchstart', handleClickOutside, true);
            window.removeEventListener('blur', handleWindowBlur);
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [cameraDropdownOpen, toggleCameraDropdown, onCloseCameraDropdown, cameraDropdownRef]);

    const cleanSymbol = chartSymbol ? chartSymbol.replace('/', '') : 'XAUUSD';

    return (
        <div
            className={styles.chartHeaderControls}
            style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 14px',
                background: isLight ? '#FFFFFF' : 'rgba(11, 14, 20, 0.95)',
                borderBottom: isLight ? '1px solid #E2E8F0' : '1px solid rgba(255, 255, 255, 0.08)',
                position: 'relative',
                zIndex: 100,
                overflow: 'visible'
            }}
        >
            {/* Full-viewport transparent backdrop to reliably intercept clicks outside (including over the chart iframe) */}
            {(pairOpen || indicatorsOpen || cameraDropdownOpen) && (
                <div
                    style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 95,
                        background: 'transparent',
                        cursor: 'default'
                    }}
                    onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        closeAllDropdowns();
                    }}
                    onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        closeAllDropdowns();
                    }}
                    onTouchStart={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        closeAllDropdowns();
                    }}
                />
            )}

            <div className={styles.leftControlsGroup} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, minWidth: 0 }}>
                {/* 1. Pair Selector Dropdown */}
                <div style={{ position: 'relative', zIndex: pairOpen ? 110 : 'auto', flexShrink: 0 }} ref={pairDropdownRef}>
                    <button
                        type="button"
                        onClick={() => {
                            setIndicatorsOpen(false);
                            if (cameraDropdownOpen && onCloseCameraDropdown) onCloseCameraDropdown();
                            setPairOpen((prev) => !prev);
                        }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            height: '28px',
                            minHeight: '28px',
                            maxHeight: '28px',
                            boxSizing: 'border-box',
                            background: isLight ? '#F1F5F9' : 'rgba(255, 255, 255, 0.06)',
                            border: isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.12)',
                            borderRadius: '6px',
                            padding: '0 10px',
                            color: isLight ? '#0F172A' : '#FFFFFF',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: 'pointer'
                        }}
                    >
                        <SymbolIcon symbol={chartSymbol} size={16} />
                        <span>{cleanSymbol}</span>
                        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={isLight ? '#475569' : 'currentColor'} strokeWidth="2.5">
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>

                    {pairOpen && (
                        <div
                            data-lenis-prevent="true"
                            onWheel={(e) => e.stopPropagation()}
                            onTouchMove={(e) => e.stopPropagation()}
                            style={{
                                position: 'absolute',
                                top: '100%',
                                left: 0,
                                marginTop: '4px',
                                background: isLight ? '#FFFFFF' : '#131313',
                                border: isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.14)',
                                borderRadius: '6px',
                                minWidth: '140px',
                                maxHeight: '280px',
                                overflowY: 'auto',
                                overscrollBehavior: 'contain',
                                WebkitOverflowScrolling: 'touch',
                                zIndex: 110,
                                boxShadow: isLight ? '0 12px 32px rgba(15, 23, 42, 0.15)' : '0 8px 24px rgba(0,0,0,0.5)'
                            }}
                        >
                            {EXISTING_PAIRS.map((p) => {
                                const isSelected = p === chartSymbol || p.replace('/', '') === cleanSymbol;
                                return (
                                    <button
                                        key={p}
                                        type="button"
                                        onClick={() => {
                                            if (onSymbolChange) onSymbolChange(p);
                                            setPairOpen(false);
                                        }}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '8px',
                                            width: '100%',
                                            padding: '8px 12px',
                                            background: isSelected
                                                ? (isLight ? '#ECFDF5' : 'rgba(24, 201, 139, 0.15)')
                                                : 'transparent',
                                            color: isSelected
                                                ? (isLight ? '#059669' : '#18C98B')
                                                : (isLight ? '#0F172A' : '#FFFFFF'),
                                            border: 'none',
                                            fontSize: '12px',
                                            fontWeight: isSelected ? 700 : 500,
                                            cursor: 'pointer',
                                            textAlign: 'left'
                                        }}
                                    >
                                        <SymbolIcon symbol={p} size={14} />
                                        <span>{p}</span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* 2. Timeframe Selector Pills */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        height: '28px',
                        minHeight: '28px',
                        maxHeight: '28px',
                        boxSizing: 'border-box',
                        background: isLight ? '#F1F5F9' : 'rgba(255, 255, 255, 0.04)',
                        borderRadius: '6px',
                        padding: '2px',
                        gap: '2px',
                        border: isLight ? '1px solid #E2E8F0' : 'none'
                    }}
                >
                    {TIMEFRAME_OPTIONS.map((tf) => {
                        const active = (currentTimeframe || '').toLowerCase() === tf.toLowerCase();
                        return (
                            <button
                                key={tf}
                                type="button"
                                onClick={() => onTimeframeChange && onTimeframeChange(tf)}
                                style={{
                                    border: 'none',
                                    borderRadius: '4px',
                                    height: '24px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    padding: '0 8px',
                                    fontSize: '11px',
                                    fontWeight: active ? 700 : 500,
                                    background: active
                                        ? (isLight ? '#FFFFFF' : 'rgba(24, 201, 139, 0.2)')
                                        : 'transparent',
                                    color: active
                                        ? (isLight ? '#059669' : '#18C98B')
                                        : (isLight ? '#64748B' : 'rgba(255, 255, 255, 0.65)'),
                                    boxShadow: active && isLight ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                {tf}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className={styles.rightControlsGroup} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                {/* Indicators Toggle Dropdown Menu */}
                <div
                    className={styles.controlDropdownWrapper}
                    ref={indicatorsDropdownRef}
                    style={{ position: 'relative', zIndex: indicatorsOpen ? 110 : 'auto' }}
                >
                    <button
                        type="button"
                        onClick={() => {
                            setPairOpen(false);
                            if (cameraDropdownOpen && onCloseCameraDropdown) onCloseCameraDropdown();
                            setIndicatorsOpen((prev) => !prev);
                        }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            height: '28px',
                            minHeight: '28px',
                            maxHeight: '28px',
                            boxSizing: 'border-box',
                            background: activeStudies.length > 0
                                ? (isLight ? '#ECFDF5' : 'rgba(24, 201, 139, 0.15)')
                                : (isLight ? '#F1F5F9' : 'rgba(255, 255, 255, 0.05)'),
                            border: activeStudies.length > 0
                                ? (isLight ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(24, 201, 139, 0.35)')
                                : (isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.12)'),
                            borderRadius: '6px',
                            padding: '0 10px',
                            color: activeStudies.length > 0
                                ? (isLight ? '#059669' : '#18C98B')
                                : (isLight ? '#475569' : 'rgba(255, 255, 255, 0.75)'),
                            fontSize: '11px',
                            fontWeight: 600,
                            cursor: 'pointer'
                        }}
                        title={t('aiAssistant.chartHeaderControls.addOrRemoveIndicators', 'Add or remove indicators')}
                    >
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                        </svg>
                        <span>{t('aiAssistant.chartHeaderControls.indicators', 'Indicators')}</span>
                        {activeStudies.length > 0 && (
                            <span style={{
                                background: isLight ? '#059669' : '#18C98B',
                                color: '#FFFFFF',
                                borderRadius: '10px',
                                padding: '1px 5px',
                                fontSize: '10px',
                                fontWeight: 800,
                                lineHeight: '12px'
                            }}>
                                {activeStudies.length}
                            </span>
                        )}
                    </button>

                    <IndicatorsDropdownMenu
                        isOpen={indicatorsOpen}
                        isLight={isLight}
                        activeStudies={activeStudies}
                        onToggleStudy={onToggleStudy}
                        onClearStudies={onClearStudies}
                    />
                </div>

                {/* Camera Screenshot Action Menu */}
                <div
                    className={styles.controlDropdownWrapper}
                    ref={cameraDropdownRef}
                    style={{ position: 'relative', zIndex: cameraDropdownOpen ? 110 : 'auto' }}
                >
                    <button
                        type="button"
                        className={styles.iconControlBtn}
                        title={t('aiAssistant.cameraActions', 'Camera Screenshot Actions')}
                        onClick={(e) => {
                            setPairOpen(false);
                            setIndicatorsOpen(false);
                            if (toggleCameraDropdown) toggleCameraDropdown(e);
                        }}
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            height: '28px',
                            minHeight: '28px',
                            maxHeight: '28px',
                            width: '28px',
                            minWidth: '28px',
                            maxWidth: '28px',
                            boxSizing: 'border-box',
                            borderRadius: '6px',
                            padding: 0,
                            cursor: 'pointer',
                            background: isLight ? '#F1F3F9' : 'rgba(255, 255, 255, 0.05)',
                            border: isLight ? '1px solid #CBD5E1' : '1px solid rgba(255, 255, 255, 0.12)',
                            color: isLight ? '#475569' : 'rgba(255, 255, 255, 0.75)'
                        }}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                        </svg>
                    </button>

                    {cameraDropdownOpen && (
                        <div
                            className={`${styles.dropdownMenuFloating} ${styles.rightAligned}`}
                            data-lenis-prevent="true"
                            onWheel={(e) => e.stopPropagation()}
                            style={isLight ? {
                                background: '#FFFFFF',
                                border: '1px solid #CBD5E1',
                                boxShadow: '0 12px 32px rgba(15, 23, 42, 0.15)',
                                color: '#0F172A'
                            } : {}}
                        >
                            <button
                                type="button"
                                className={styles.dropdownMenuItem}
                                style={isLight ? { color: '#0F172A' } : {}}
                                onClick={attachChartToChat}
                            >
                                <span>{t('aiAssistant.attachToChat', 'Attach to Chat')}</span>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                className={styles.dropdownMenuItem}
                                style={isLight ? { color: '#0F172A' } : {}}
                                onClick={downloadChartImage}
                            >
                                <span>{t('aiAssistant.downloadImage', 'Download Image')}</span>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                    <polyline points="7 10 12 15 17 10" />
                                    <line x1="12" y1="15" x2="12" y2="3" />
                                </svg>
                            </button>
                            <button
                                type="button"
                                className={styles.dropdownMenuItem}
                                style={isLight ? { color: '#0F172A' } : {}}
                                onClick={copyChartImageToClipboard}
                            >
                                <span>{t('aiAssistant.copyImage', 'Copy Image')}</span>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                </svg>
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
