'use client';

import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import styles from './riskDetailModal.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const getGuidelines = (t) => [
    {
        num: '01',
        title: t('riskManagement.safetyGuidelinesModal.g01Title', 'Strict Loss Budgeting (1% – 2% Max Risk)'),
        desc: t('riskManagement.safetyGuidelinesModal.g01Desc', 'Never risk more than 1% to 2% of total account balance on a single trade. Position size must always be calculated backwards from your stop-loss distance.'),
        tag: t('riskManagement.safetyGuidelinesModal.g01Tag', 'CAPITAL PRESERVATION'),
        tagColor: 'rgba(24, 201, 139, 0.15)',
        textColor: '#10b981'
    },
    {
        num: '02',
        title: t('riskManagement.safetyGuidelinesModal.g02Title', '1.5x ATR Volatility Noise Buffer'),
        desc: t('riskManagement.safetyGuidelinesModal.g02Desc', 'Place Stop Loss beyond 1.5x of the 14-period Average True Range (ATR). Tighter stop losses get swept by institutional liquidity sweeps and spread widening.'),
        tag: t('riskManagement.safetyGuidelinesModal.g02Tag', 'STOP-HUNT DEFENSE'),
        tagColor: 'rgba(245, 158, 11, 0.15)',
        textColor: '#f59e0b'
    },
    {
        num: '03',
        title: t('riskManagement.safetyGuidelinesModal.g03Title', 'Multi-Timeframe Trend Alignment'),
        desc: t('riskManagement.safetyGuidelinesModal.g03Desc', 'Always verify alignment with key EMAs (20 EMA & 50 EMA). Avoid taking counter-trend reversals unless confirmed by institutional divergence and exhausted momentum.'),
        tag: t('riskManagement.safetyGuidelinesModal.g03Tag', 'ORDER FLOW SYNC'),
        tagColor: 'rgba(56, 189, 248, 0.15)',
        textColor: '#0284c7'
    },
    {
        num: '04',
        title: t('riskManagement.safetyGuidelinesModal.g04Title', 'Red-Folder Economic Event Blackout'),
        desc: t('riskManagement.safetyGuidelinesModal.g04Desc', 'Do not open market orders within 30 minutes before or after high-impact news (CPI, NFP, FOMC, Rate Decisions). Slippage during spikes destroys statistical edge.'),
        tag: t('riskManagement.safetyGuidelinesModal.g04Tag', 'HIGH IMPACT NEWS'),
        tagColor: 'rgba(239, 68, 68, 0.15)',
        textColor: '#ef4444'
    },
    {
        num: '05',
        title: t('riskManagement.safetyGuidelinesModal.g05Title', 'Minimum 1:1.5 Risk-to-Reward Ratio'),
        desc: t('riskManagement.safetyGuidelinesModal.g05Desc', 'Every setup must offer at least $1.50 in targeted gain for every $1.00 at risk. Positive expectancy protects long-term equity growth across normal win rates.'),
        tag: t('riskManagement.safetyGuidelinesModal.g05Tag', 'ASYMMETRIC EDGE'),
        tagColor: 'rgba(168, 85, 247, 0.15)',
        textColor: '#a855f7'
    },
    {
        num: '06',
        title: t('riskManagement.safetyGuidelinesModal.g06Title', 'Broker Lot Step Precision'),
        desc: t('riskManagement.safetyGuidelinesModal.g06Desc', 'Position sizing must always floor to broker lot steps (0.01 lot). Never round up lot sizes as it will silently exceed your pre-calculated dollar loss limit.'),
        tag: t('riskManagement.safetyGuidelinesModal.g06Tag', 'EXECUTION AUDIT'),
        tagColor: 'rgba(24, 201, 139, 0.15)',
        textColor: '#10b981'
    }
];

export default function SafetyGuidelinesModal({ isOpen, onClose }) {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const isDark = theme !== 'light';

    if (!isOpen) return null;

    return (
        <div className={styles.modalOverlay} onClick={onClose}>
            <div
                className={styles.modalContent}
                style={{
                    maxWidth: '640px',
                    background: isDark
                        ? 'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(24, 201, 139, 0.14) 0%, rgba(16, 185, 129, 0.03) 50%, transparent 80%), #0d1110'
                        : '#ffffff',
                    border: isDark ? '1px solid rgba(24, 201, 139, 0.22)' : '1px solid #e2e8f0',
                    boxShadow: isDark
                        ? '0 24px 60px rgba(0, 0, 0, 0.8), 0 0 35px rgba(24, 201, 139, 0.08)'
                        : '0 20px 50px rgba(0, 0, 0, 0.12)',
                    borderRadius: '20px',
                    overflow: 'hidden'
                }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div
                    className={styles.modalHeader}
                    style={{
                        padding: '18px 24px',
                        borderBottom: isDark ? '1px solid rgba(24, 201, 139, 0.12)' : '1px solid #e2e8f0'
                    }}
                >
                    <div className={styles.headerTitleRow}>
                        <div style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            background: isDark ? 'rgba(24, 201, 139, 0.16)' : 'rgba(24, 201, 139, 0.15)',
                            border: isDark ? '1px solid rgba(24, 201, 139, 0.3)' : 'none',
                            color: '#18C98B',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                            </svg>
                        </div>
                        <div>
                            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: isDark ? '#f8fafc' : '#0f172a' }}>
                                {t('riskManagement.safetyGuidelinesModal.title', 'Institutional Safety Guidelines')}
                            </h3>
                            <p style={{ margin: 0, fontSize: 12, color: isDark ? '#94a3b8' : '#64748b', marginTop: 2 }}>
                                {t('riskManagement.safetyGuidelinesModal.subtitle', 'Pre-trade rules enforced by the Institutional Risk Engine')}
                            </p>
                        </div>
                    </div>
                    <button
                        className={styles.closeBtn}
                        onClick={onClose}
                        aria-label={t('riskManagement.safetyGuidelinesModal.close', 'Close')}
                        style={{
                            background: isDark ? 'rgba(255, 255, 255, 0.04)' : '#f1f5f9',
                            border: isDark ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid #e2e8f0',
                            color: isDark ? '#94a3b8' : '#64748b',
                            cursor: 'pointer',
                            padding: 6,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderRadius: 8,
                            transition: 'all 0.2s ease'
                        }}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Body */}
                <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: '70vh' }}>
                    {getGuidelines(t).map((item) => (
                        <div
                            key={item.num}
                            style={{
                                background: isDark
                                    ? 'linear-gradient(135deg, rgba(24, 201, 139, 0.05) 0%, rgba(18, 22, 21, 0.95) 100%), #111514'
                                    : '#f8fafc',
                                border: isDark ? '1px solid rgba(24, 201, 139, 0.14)' : '1px solid #e2e8f0',
                                borderRadius: 12,
                                padding: '14px 16px',
                                display: 'flex',
                                gap: 14,
                                alignItems: 'flex-start'
                            }}
                        >
                            <span style={{
                                fontSize: 13,
                                fontWeight: 800,
                                color: isDark ? '#18C98B' : '#64748b',
                                background: isDark ? 'rgba(24, 201, 139, 0.12)' : '#e2e8f0',
                                border: isDark ? '1px solid rgba(24, 201, 139, 0.2)' : 'none',
                                padding: '3px 8px',
                                borderRadius: 6,
                                lineHeight: '18px'
                            }}>
                                {item.num}
                            </span>
                            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                                    <h4 style={{ margin: 0, fontSize: 13, fontWeight: 700, color: isDark ? '#f1f5f9' : '#0f172a' }}>
                                        {item.title}
                                    </h4>
                                    <span style={{
                                        fontSize: 10,
                                        fontWeight: 700,
                                        letterSpacing: '0.04em',
                                        padding: '2px 8px',
                                        borderRadius: 4,
                                        background: item.tagColor,
                                        color: item.textColor
                                    }}>
                                        {item.tag}
                                    </span>
                                </div>
                                <p style={{ margin: 0, fontSize: 12, color: isDark ? '#94a3b8' : '#475569', lineHeight: 1.5 }}>
                                    {item.desc}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Footer */}
                <div style={{
                    padding: '14px 24px',
                    borderTop: isDark ? '1px solid rgba(24, 201, 139, 0.12)' : '1px solid #e2e8f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    background: isDark ? 'rgba(10, 14, 13, 0.8)' : '#f8fafc'
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            background: '#18C98B',
                            color: '#080a0e',
                            fontWeight: 700,
                            fontSize: 13,
                            padding: '8px 20px',
                            borderRadius: 8,
                            border: 'none',
                            cursor: 'pointer',
                            boxShadow: '0 2px 10px rgba(24, 201, 139, 0.3)'
                        }}
                    >
                        {t('riskManagement.safetyGuidelinesModal.gotIt', 'Got It')}
                    </button>
                </div>
            </div>
        </div>
    );
}
