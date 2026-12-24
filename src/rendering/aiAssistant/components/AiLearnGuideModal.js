'use client';

import React, { useState } from 'react';
import { AI_CHAT_FEATURE_TOUR } from '../constants/aiChatTourData';
import { useLanguage } from '@/context/LanguageContext';
import styles from './AiLearnGuide.module.scss';

export default function AiLearnGuideModal({ onClose }) {
    const { t } = useLanguage();
    const TABS = [
        t('aiAssistant.aiLearnGuideModal.tabFeatures', 'Features'),
        t('aiAssistant.aiLearnGuideModal.tabHowItWorks', 'How It Works'),
        t('aiAssistant.aiLearnGuideModal.tabFaq', 'FAQ'),
        t('aiAssistant.aiLearnGuideModal.tabVsGeneric', 'vs Generic AI'),
    ];
    const [activeTab, setActiveTab] = useState(0);
    const [openFaq, setOpenFaq] = useState(null);
    const data = AI_CHAT_FEATURE_TOUR;

    return (
        <div className={styles.overlay} onClick={onClose} aria-modal="true" role="dialog">
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                {/* Header */}
                <div className={styles.header}>
                    <div className={styles.headerLeft}>
                        <span className={styles.heroBadge}>{data.hero.badge}</span>
                        <h2 className={styles.heroTitle}>{data.hero.title}</h2>
                        <p className={styles.heroSubtitle}>{data.hero.subtitle}</p>
                    </div>
                    <button type="button" className={styles.closeBtn} onClick={onClose} aria-label={t('aiAssistant.aiLearnGuideModal.close', 'Close')}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                    </button>
                </div>

                {/* Tabs */}
                <div className={styles.tabs}>
                    {TABS.map((tab, i) => (
                        <button
                            key={tab}
                            type="button"
                            className={`${styles.tab} ${activeTab === i ? styles.tabActive : ''}`}
                            onClick={() => setActiveTab(i)}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className={styles.tabContent}>
                    {/* Tab 0: Features */}
                    {activeTab === 0 && (
                        <div className={styles.featuresGrid}>
                            {data.features.map((f) => (
                                <div key={f.id} className={styles.featureCard}>
                                    <div className={styles.featureCardTop}>
                                        <span className={styles.featureId}>{f.id}</span>
                                        <span className={styles.featureBadge}>{f.badge}</span>
                                    </div>
                                    <h4 className={styles.featureTitle}>{f.title}</h4>
                                    <p className={styles.featureDesc}>{f.desc}</p>
                                    <div className={styles.featureStat}>
                                        <span className={styles.featureStatLabel}>{f.statLabel}</span>
                                        <span className={styles.featureStatValue}>{f.statValue}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Tab 1: How It Works */}
                    {activeTab === 1 && (
                        <div className={styles.stepsContainer}>
                            {data.steps.map((s) => (
                                <div key={s.step} className={styles.stepRow}>
                                    <div className={styles.stepNumber}>{s.step}</div>
                                    <div className={styles.stepContent}>
                                        <h4 className={styles.stepTitle}>{s.title}</h4>
                                        <p className={styles.stepDesc}>{s.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Tab 2: FAQ */}
                    {activeTab === 2 && (
                        <div className={styles.faqContainer}>
                            {data.faqs.map((faq, i) => (
                                <div key={i} className={`${styles.faqItem} ${openFaq === i ? styles.faqOpen : ''}`}>
                                    <button
                                        type="button"
                                        className={styles.faqQuestion}
                                        onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                    >
                                        <span>{faq.q}</span>
                                        <svg
                                            className={`${styles.faqChevron} ${openFaq === i ? styles.faqChevronOpen : ''}`}
                                            width="16" height="16" viewBox="0 0 24 24" fill="none"
                                            stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
                                        >
                                            <polyline points="6 9 12 15 18 9" />
                                        </svg>
                                    </button>
                                    {openFaq === i && (
                                        <div className={styles.faqAnswer}>{faq.a}</div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Tab 3: vs Generic AI */}
                    {activeTab === 3 && (
                        <div className={styles.comparisonWrapper}>
                            <div className={styles.comparisonHeader}>
                                <span className={styles.compColLabel}>{t('aiAssistant.aiLearnGuideModal.colFeature', 'Feature')}</span>
                                <span className={styles.compColGeneric}>{t('aiAssistant.aiLearnGuideModal.colGeneric', 'Generic Chatbots')}</span>
                                <span className={styles.compColCopilot}>{t('aiAssistant.aiLearnGuideModal.colCopilot', 'AI Market Copilot')}</span>
                            </div>
                            {data.comparison.map((row, i) => (
                                <div key={i} className={styles.comparisonRow}>
                                    <span className={styles.compFeature}>{row.feature}</span>
                                    <span className={styles.compGeneric}>{row.generic}</span>
                                    <span className={styles.compCopilot}>{row.copilot}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
