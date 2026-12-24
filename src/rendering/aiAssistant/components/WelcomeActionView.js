'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { BrainIcon } from '@/icons/visionIcons';
import { SparklesMiniIcon } from '@/rendering/strategyStudio/components/StudioIcons';
import styles from '../aiAssistant.module.scss';
import AiLearnGuideModal from './AiLearnGuideModal';
import AnalysisTypeCardRow from './AnalysisTypeCardRow';

const ROTATING_WORDS_KEYS = [
    { key: 'aiAssistant.welcomeHighlight1', fallback: 'Trade with Clarity.' },
    { key: 'aiAssistant.welcomeHighlight2', fallback: 'Trade with Speed.' },
    { key: 'aiAssistant.welcomeHighlight3', fallback: 'Trade with Conviction.' }
];

const WelcomeActionView = React.memo(function WelcomeActionView({
    t,
    handleDeepAnalysisClick,
    handleGenerateFromImageClick,
    handleUploadDeviceClick,
    handleMacroNewsClick,
    showChart = true,
    inputBar = null,
    selectedPair = 'XAU/USD',
    chatInput = '',
    onSelectStarterQuestion = null,
    activeAnalysisModes = []
}) {
    const [showImageChoice, setShowImageChoice] = useState(false);
    const [showLearnGuide, setShowLearnGuide] = useState(false);
    const [showAnalysisChoice, setShowAnalysisChoice] = useState(false);
    const [phraseIndex, setPhraseIndex] = useState(0);
    const [currentText, setCurrentText] = useState(() => {
        const first = ROTATING_WORDS_KEYS[0];
        return t ? t(first.key, first.fallback) : first.fallback;
    });
    const [isDeleting, setIsDeleting] = useState(false);
    const isHorizontal = !showChart;

    const isDeepActive = activeAnalysisModes.includes('deep');
    const isNewsActive = activeAnalysisModes.includes('news') || activeAnalysisModes.includes('fundamental');

    const suggestions = useMemo(() => {
        if (!chatInput || !chatInput.trim()) return [];
        const query = chatInput.toLowerCase().trim();
        const pair = selectedPair && !selectedPair.toLowerCase().includes('no pair') && !selectedPair.toLowerCase().includes('market overview')
            ? selectedPair
            : 'market';

        const pool = [
            `What is the current trend & key levels for ${pair}?`,
            `Identify support, resistance & momentum for ${pair}`,
            `Latest high-impact news & catalysts for ${pair}`,
            `What are the best entry and exit zones for ${pair}?`,
            `What is the risk-to-reward trade setup for ${pair}?`
        ];

        const matched = pool.filter(q => q.toLowerCase().includes(query));
        return matched.length > 0 ? matched.slice(0, 3) : pool.slice(0, 3);
    }, [chatInput, selectedPair]);

    useEffect(() => {
        const item = ROTATING_WORDS_KEYS[phraseIndex] || ROTATING_WORDS_KEYS[0];
        const fullPhrase = t(item.key, item.fallback);
        let timer;

        if (isDeleting) {
            if (currentText.length > 0) {
                timer = setTimeout(() => {
                    setCurrentText(fullPhrase.substring(0, currentText.length - 1));
                }, 40);
            } else {
                setIsDeleting(false);
                setPhraseIndex((prev) => (prev + 1) % ROTATING_WORDS_KEYS.length);
            }
        } else {
            if (currentText.length < fullPhrase.length) {
                timer = setTimeout(() => {
                    setCurrentText(fullPhrase.substring(0, currentText.length + 1));
                }, 80);
            } else {
                timer = setTimeout(() => {
                    setIsDeleting(true);
                }, 2200);
            }
        }

        return () => clearTimeout(timer);
    }, [currentText, isDeleting, phraseIndex, t]);

    return (
        <div className={`${styles.welcomeContainer} ${isHorizontal ? styles.welcomeContainerWide : styles.welcomeContainerCompact}`}>
            {/* 3D Animated Globe Sphere (Continuous Loop GIF) */}
            <div className={styles.welcomeGlobeWrapper}>
                <div className={styles.welcomeGlobeGlow} />
                <img
                    src="/assets/video/3dOrb.gif"
                    alt={t('aiAssistant.welcomeActionView.aiMarketCopilot', 'AI Market Copilot')}
                    className={styles.welcomeGlobeImage}
                    width={isHorizontal ? 250 : 180}
                    height={isHorizontal ? 250 : 180}
                />
            </div>

            <h2 className={styles.welcomeTitle}>
                <span>{t('aiAssistant.welcomeTitlePre', 'Understand the Market.')}</span>{' '}
                <span className={styles.typewriterText}>
                    {currentText}
                    <span className={styles.typewriterCursor} aria-hidden="true">|</span>
                </span>
            </h2>
            <p className={styles.welcomeSubtitle}>
                {t(
                    'aiAssistant.welcomeSubtitle',
                    'AI-powered market insights, chart analysis, and trading signals to help you make informed decisions.'
                )}
            </p>

            {/* Learn About button (temporarily hidden) */}
            {/* {isHorizontal && (
                <button
                    type="button"
                    className={styles.learnAboutBtn}
                    onClick={() => setShowLearnGuide(true)}
                >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                    </svg>
                    Learn about
                </button>
            )} */}

            {/* Centered Chat Input in Starting Phase */}
            {inputBar && (
                <div className={styles.welcomeInputWrapper}>
                    {inputBar}
                </div>
            )}

            {/* Fundamental & Macro card swaps this row for 3 analysis-type cards (pre-written prompt, no tag) */}
            {showAnalysisChoice ? (
                <AnalysisTypeCardRow
                    t={t}
                    isHorizontal={isHorizontal}
                    selectedPair={selectedPair}
                    onBack={() => setShowAnalysisChoice(false)}
                    onSelectPrompt={(prompt) => {
                        if (activeAnalysisModes.includes('news') && handleMacroNewsClick) handleMacroNewsClick();
                        setShowAnalysisChoice(false);
                        if (onSelectStarterQuestion) onSelectStarterQuestion(prompt);
                    }}
                />
            ) : (
            <div className={`${styles.welcomeActionCards} ${isHorizontal ? styles.cardsHorizontalGrid : styles.cardsVerticalStack}`}>
                {/* 1. Deep Technical Analysis */}
                <button
                    type="button"
                    className={`${styles.welcomeActionCard} ${styles.deepCard || ''} ${isHorizontal ? styles.cardHorizontal : ''} ${isDeepActive ? styles.welcomeActionCardActive : ''}`.trim()}
                    onClick={handleDeepAnalysisClick}
                >
                    {isHorizontal && (
                        <div className={styles.cardBgIcon} aria-hidden="true">
                            <BrainIcon size={145} />
                        </div>
                    )}
                    {isHorizontal ? (
                        <>
                            <div className={styles.cardTopRow}>
                                <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                    <BrainIcon size={20} />
                                </div>
                                <div className={styles.cardAuroraArt} aria-hidden="true">
                                    <svg width="115" height="65" viewBox="0 0 115 65" fill="none">
                                        <path d="M28 14l1.2 2.4L32 17.6l-2.8 1.2L28 21.2l-1.2-2.4L24 17.6l2.8-1.2z" fill="#FFFFFF" opacity="0.85"/>
                                        <path d="M60 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFFFFF" opacity="0.7"/>
                                        <path d="M45 26l0.8 1.6 1.6 0.8-1.6 0.8-0.8 1.6-0.8-1.6-1.6-0.8 1.6-0.8z" fill="#FFFFFF" opacity="0.6"/>
                                        <path d="M78 18l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="#FFFFFF" opacity="0.75"/>
                                        <path d="M96 12l1.2 2.4 2.8 1.2-2.8 1.2-1.2 2.4-1.2-2.4-2.8-1.2 2.8-1.2z" fill="#FFFFFF" opacity="0.85"/>
                                        <path d="M104 28l0.8 1.6 1.6 0.8-1.6 0.8-0.8 1.6-0.8-1.6-1.6-0.8 1.6-0.8z" fill="#FFFFFF" opacity="0.6"/>
                                    </svg>
                                </div>
                            </div>
                            <div className={styles.cardBottomRow}>
                                <div className={styles.cardTextContent}>
                                    <span className={styles.cardMainTitle}>
                                        {t('aiAssistant.deepMarketAnalysis', 'Deep Technical Analysis')}
                                    </span>
                                    <span className={styles.cardSubTitle}>
                                        {t('aiAssistant.deepAnalysisSub', 'Trends, indicators & key levels')}
                                    </span>
                                </div>
                                <div className={styles.cardArrow}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                <BrainIcon size={22} />
                            </div>
                            <div className={styles.cardTextContent}>
                                <span className={styles.cardMainTitle}>
                                    {t('aiAssistant.deepMarketAnalysis', 'Deep Technical Analysis')}
                                </span>
                                <span className={styles.cardSubTitle}>
                                    {t('aiAssistant.deepAnalysisSub', 'Trends, indicators & key levels')}
                                </span>
                            </div>
                            <div className={styles.cardArrow}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="m9 18 6-6-6-6" />
                                </svg>
                            </div>
                        </>
                    )}
                </button>

                {/* 2. Analyze Chart or upload Image */}
                <button
                    type="button"
                    className={`${styles.welcomeActionCard} ${styles.imageCard || ''} ${isHorizontal ? styles.cardHorizontal : ''}`.trim()}
                    onClick={() => setShowImageChoice(true)}
                >
                    {isHorizontal && (
                        <div className={styles.cardBgIcon} aria-hidden="true">
                            <svg width="140" height="140" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                <circle cx="12" cy="13" r="4" />
                            </svg>
                        </div>
                    )}
                    {isHorizontal ? (
                        <>
                            <div className={styles.cardTopRow}>
                                <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                        <circle cx="12" cy="13" r="4" />
                                    </svg>
                                </div>
                            </div>
                            <div className={styles.cardBottomRow}>
                                <div className={styles.cardTextContent}>
                                    <span className={styles.cardMainTitle}>
                                        {t('aiAssistant.generateFromImage', 'Analyze Chart or upload Image')}
                                    </span>
                                    <span className={styles.cardSubTitle}>
                                        {t('aiAssistant.generateFromImageSub', 'Upload a chart for AI insights')}
                                    </span>
                                </div>
                                <div className={styles.cardArrow}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                    <circle cx="12" cy="13" r="4" />
                                </svg>
                            </div>
                            <div className={styles.cardTextContent}>
                                <span className={styles.cardMainTitle}>
                                    {t('aiAssistant.generateFromImage', 'Analyze Chart or upload Image')}
                                </span>
                                <span className={styles.cardSubTitle}>
                                    {t('aiAssistant.generateFromImageSub', 'Upload a chart for AI insights')}
                                </span>
                            </div>
                            <div className={styles.cardArrow}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="m9 18 6-6-6-6" />
                                </svg>
                            </div>
                        </>
                    )}
                </button>

                {/* 3. Macro & News Analysis */}
                <button
                    type="button"
                    className={`${styles.welcomeActionCard} ${styles.newsCard || ''} ${isHorizontal ? styles.cardHorizontal : ''} ${isNewsActive ? styles.welcomeActionCardActive : ''}`.trim()}
                    onClick={() => setShowAnalysisChoice(true)}
                >
                    {isHorizontal && (
                        <div className={styles.cardBgIcon} aria-hidden="true">
                            <svg width="140" height="140" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                                <path d="M18 14h-8" />
                                <path d="M15 18h-5" />
                                <path d="M10 6h8v4h-8z" />
                            </svg>
                        </div>
                    )}
                    {isHorizontal ? (
                        <>
                            <div className={styles.cardTopRow}>
                                <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                                        <path d="M18 14h-8" />
                                        <path d="M15 18h-5" />
                                        <path d="M10 6h8v4h-8z" />
                                    </svg>
                                </div>
                            </div>
                            <div className={styles.cardBottomRow}>
                                <div className={styles.cardTextContent}>
                                    <span className={styles.cardMainTitle}>
                                        {t('aiAssistant.macroNews', 'Fundamental & Macro Analysis')}
                                    </span>
                                    <span className={styles.cardSubTitle}>
                                        {t('aiAssistant.macroNewsSub', 'Economic events & market sentiment')}
                                    </span>
                                </div>
                                <div className={styles.cardArrow}>
                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                                    <path d="M18 14h-8" />
                                    <path d="M15 18h-5" />
                                    <path d="M10 6h8v4h-8z" />
                                </svg>
                            </div>
                            <div className={styles.cardTextContent}>
                                <span className={styles.cardMainTitle}>
                                    {t('aiAssistant.macroNews', 'Fundamental & Macro Analysis')}
                                </span>
                                <span className={styles.cardSubTitle}>
                                    {t('aiAssistant.macroNewsSub', 'Economic events & market sentiment')}
                                </span>
                            </div>
                            <div className={styles.cardArrow}>
                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="m9 18 6-6-6-6" />
                                </svg>
                            </div>
                        </>
                    )}
                </button>
            </div>
            )}

            {/* Modal for 2 options: Take Snapshot OR Upload from device */}
            {showImageChoice && (
                <div
                    className={styles.imageChoiceOverlay}
                    onClick={() => setShowImageChoice(false)}
                >
                    <div
                        className={styles.imageChoiceModal}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={styles.imageChoiceHeader}>
                            <h4>{t('aiAssistant.analyzeChartOrUpload', 'Analyze Chart or Upload Image')}</h4>
                            <button
                                type="button"
                                className={styles.imageChoiceCloseBtn}
                                onClick={() => setShowImageChoice(false)}
                                aria-label={t('aiAssistant.welcomeActionView.close', 'Close')}
                            >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>
                        <div className={styles.imageChoiceList}>
                            <button
                                type="button"
                                className={styles.imageChoiceOption}
                                onClick={() => {
                                    setShowImageChoice(false);
                                    if (handleGenerateFromImageClick) handleGenerateFromImageClick();
                                }}
                            >
                                <div className={styles.imageChoiceOptionTopRow}>
                                    <div className={styles.imageChoiceOptionIcon}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                                            <circle cx="12" cy="13" r="4" />
                                        </svg>
                                    </div>
                                    <div className={styles.imageChoiceOptionArrow}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m9 18 6-6-6-6" />
                                        </svg>
                                    </div>
                                </div>
                                <div className={styles.imageChoiceOptionContent}>
                                    <span className={styles.imageChoiceOptionTitle}>
                                        {t('aiAssistant.takeSnapshot', 'Take snapshot')}
                                    </span>
                                    <span className={styles.imageChoiceOptionDesc}>
                                        {t('aiAssistant.takeSnapshotDesc', 'Capture live TradingView chart for analysis')}
                                    </span>
                                </div>
                            </button>
                            <button
                                type="button"
                                className={styles.imageChoiceOption}
                                onClick={() => {
                                    setShowImageChoice(false);
                                    if (handleUploadDeviceClick) handleUploadDeviceClick();
                                }}
                            >
                                <div className={styles.imageChoiceOptionTopRow}>
                                    <div className={styles.imageChoiceOptionIcon}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                            <polyline points="17 8 12 3 7 8" />
                                            <line x1="12" y1="3" x2="12" y2="15" />
                                        </svg>
                                    </div>
                                    <div className={styles.imageChoiceOptionArrow}>
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="m9 18 6-6-6-6" />
                                        </svg>
                                    </div>
                                </div>
                                <div className={styles.imageChoiceOptionContent}>
                                    <span className={styles.imageChoiceOptionTitle}>
                                        {t('aiAssistant.uploadFromDevice', 'Upload from device')}
                                    </span>
                                    <span className={styles.imageChoiceOptionDesc}>
                                        {t('aiAssistant.uploadFromDeviceDesc', 'Strictly image files (PNG, JPG, WebP — max 10MB)')}
                                    </span>
                                </div>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Learn Guide Modal */}
            {showLearnGuide && (
                <AiLearnGuideModal onClose={() => setShowLearnGuide(false)} t={t} />
            )}
        </div>
    );
});

export default WelcomeActionView;
