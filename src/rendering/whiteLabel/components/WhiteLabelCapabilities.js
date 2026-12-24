'use client';

import React from 'react';
import { motion } from 'framer-motion';
import SectionHeader from '@/components/sectionHeader';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../whiteLabel.module.scss';

const CAPABILITIES = [
    {
        num: '01',
        titleKey: 'whiteLabel.capabilities.cap1Title', title: 'AI Chart Intelligence',
        descKey: 'whiteLabel.capabilities.cap1Desc', desc: 'Give users an intelligent way to analyze charts and market structures. Users can upload chart screenshots and receive AI-powered analysis covering market structure, price action, patterns, support/resistance, and setups.',
        tags: ['Chart Analysis', 'Pattern Recognition', 'Multi-Timeframe', 'Technical Setups'],
        tagKeys: ['whiteLabel.capabilities.cap1Tag1', 'whiteLabel.capabilities.cap1Tag2', 'whiteLabel.capabilities.cap1Tag3', 'whiteLabel.capabilities.cap1Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
            </svg>
        )
    },
    {
        num: '02',
        titleKey: 'whiteLabel.capabilities.cap2Title', title: 'AI Market Assistant',
        descKey: 'whiteLabel.capabilities.cap2Desc', desc: 'Give your users an intelligent market companion that can help them explore market conditions and validate trading ideas through a conversational, real-time interface.',
        tags: ['Real-time Intelligence', 'Conversational AI', 'Scenario Analysis', 'Idea Validation'],
        tagKeys: ['whiteLabel.capabilities.cap2Tag1', 'whiteLabel.capabilities.cap2Tag2', 'whiteLabel.capabilities.cap2Tag3', 'whiteLabel.capabilities.cap2Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        )
    },
    {
        num: '03',
        titleKey: 'whiteLabel.capabilities.cap3Title', title: 'AI Trading Intelligence',
        descKey: 'whiteLabel.capabilities.cap3Desc', desc: 'Bring algorithmic market intelligence directly into your branded platform. Combines quantitative models, tick data, and strategy workflows to deliver structured market scanning.',
        tags: ['Algorithmic Insights', 'Strategy Intelligence', 'Market Scanner', 'Trade Setups'],
        tagKeys: ['whiteLabel.capabilities.cap3Tag1', 'whiteLabel.capabilities.cap3Tag2', 'whiteLabel.capabilities.cap3Tag3', 'whiteLabel.capabilities.cap3Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
        )
    },
    {
        num: '04',
        titleKey: 'whiteLabel.capabilities.cap4Title', title: 'AI Past Trade Analyzer',
        descKey: 'whiteLabel.capabilities.cap4Desc', desc: 'Help users learn from historical trading activity. Evaluates entries, exits, risk management, and market context to identify execution mistakes and turn trades into actionable insights.',
        tags: ['Execution Review', 'Risk Audit', 'Mistake Detection', 'Performance Analytics'],
        tagKeys: ['whiteLabel.capabilities.cap4Tag1', 'whiteLabel.capabilities.cap4Tag2', 'whiteLabel.capabilities.cap4Tag3', 'whiteLabel.capabilities.cap4Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 14 14" />
            </svg>
        )
    },
    {
        num: '05',
        titleKey: 'whiteLabel.capabilities.cap5Title', title: 'Backtesting & Strategy Suite',
        descKey: 'whiteLabel.capabilities.cap5Desc', desc: 'Give users the ability to evaluate trading strategies against deep historical market data before risking capital in live environments with detailed drawdown and Sharpe metrics.',
        tags: ['Historical Simulation', 'Drawdown Analysis', 'Risk Modeling', 'Sharpe Ratio'],
        tagKeys: ['whiteLabel.capabilities.cap5Tag1', 'whiteLabel.capabilities.cap5Tag2', 'whiteLabel.capabilities.cap5Tag3', 'whiteLabel.capabilities.cap5Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M3 9h18" />
                <path d="M9 21V9" />
            </svg>
        )
    },
    {
        num: '06',
        titleKey: 'whiteLabel.capabilities.cap6Title', title: 'Custom Bot & Strategy Tech',
        descKey: 'whiteLabel.capabilities.cap6Desc', desc: 'Create an environment where users can build, configure, and automate systematic strategies with custom risk controls and webhook bridges.',
        tags: ['Automated Execution', 'Rule Builder', 'Webhook Bridges', 'Custom Indicators'],
        tagKeys: ['whiteLabel.capabilities.cap6Tag1', 'whiteLabel.capabilities.cap6Tag2', 'whiteLabel.capabilities.cap6Tag3', 'whiteLabel.capabilities.cap6Tag4'],
        icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="4" y="4" width="16" height="16" rx="2" />
                <rect x="9" y="9" width="6" height="6" />
                <line x1="9" y1="1" x2="9" y2="4" />
                <line x1="15" y1="1" x2="15" y2="4" />
                <line x1="9" y1="20" x2="9" y2="23" />
                <line x1="15" y1="20" x2="15" y2="23" />
            </svg>
        )
    }
];

export default function WhiteLabelCapabilities() {
    const { t } = useLanguage();
    return (
        <section className={styles.capabilitiesSection}>
            <div className={styles.container}>
                {/* Section Header */}
                <SectionHeader
                    badge={t('whiteLabel.capabilities.badge', 'Core Capabilities')}
                    title={t('whiteLabel.capabilities.title', 'Everything You Need to Build a Modern Trading Ecosystem.')}
                    description={t('whiteLabel.capabilities.description', 'Modular, high-performance financial intelligence modules ready to deploy under your custom brand.')}
                />

                {/* Symmetrical 3x2 Grid of Capabilities */}
                <div className={styles.capabilitiesGrid}>
                    {CAPABILITIES.map((cap, index) => (
                        <motion.div
                            key={cap.num}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.45, delay: index * 0.07 }}
                            className={styles.capabilityCard}
                        >
                            <div className={styles.capabilityCardGlow} />
                            <div className={styles.capabilityIconRow}>
                                <div className={styles.capabilityIconWrap}>
                                    {cap.icon}
                                </div>
                                <span className={styles.capabilityBigNum}>{cap.num}</span>
                            </div>
                            <h3 className={styles.capabilityTitle}>{t(cap.titleKey, cap.title)}</h3>
                            <p className={styles.capabilityDesc}>{t(cap.descKey, cap.desc)}</p>
                            <div className={styles.capabilityTagList}>
                                {cap.tags.map((tag, tagIdx) => (
                                    <span key={tag}>{t(cap.tagKeys[tagIdx], tag)}</span>
                                ))}
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
}
