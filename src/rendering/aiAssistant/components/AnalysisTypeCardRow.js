'use client';

import React from 'react';
import styles from '../aiAssistant.module.scss';

const ICON_PROPS = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' };

const TechnicalIcon = ({ size = 20 }) => (
    <svg width={size} height={size} {...ICON_PROPS}><polyline points="3 17 9 11 13 15 21 7" /><polyline points="14 7 21 7 21 14" /></svg>
);
const FundamentalIcon = ({ size = 20 }) => (
    <svg width={size} height={size} {...ICON_PROPS}><line x1="12" y1="2" x2="12" y2="22" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
);
const MacroNewsIcon = ({ size = 20 }) => (
    <svg width={size} height={size} {...ICON_PROPS}>
        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
        <path d="M18 14h-8" /><path d="M15 18h-5" /><path d="M10 6h8v4h-8z" />
    </svg>
);

const ArrowIcon = ({ horizontal }) => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={horizontal ? 'M5 12h14M12 5l7 7-7 7' : 'm9 18 6-6-6-6'} />
    </svg>
);

/** Options shown when the "Fundamental & Macro Analysis" welcome card is clicked. */
export const ANALYSIS_TYPE_OPTIONS = [
    {
        id: 'technical',
        Icon: TechnicalIcon,
        titleKey: 'aiAssistant.analysisChoice.technical',
        title: 'Technical Analysis',
        descKey: 'aiAssistant.analysisChoice.technicalDesc',
        desc: 'Trends, indicators & key levels',
        buildPrompt: (pair) => `Give me a technical analysis of ${pair}`,
    },
    {
        id: 'fundamental',
        Icon: FundamentalIcon,
        titleKey: 'aiAssistant.analysisChoice.fundamental',
        title: 'Fundamental',
        descKey: 'aiAssistant.analysisChoice.fundamentalDesc',
        desc: 'Central banks, rates & economic drivers',
        buildPrompt: (pair) => `Give me a fundamental analysis of ${pair}`,
    },
    {
        id: 'macro_news',
        Icon: MacroNewsIcon,
        titleKey: 'aiAssistant.analysisChoice.macroNews',
        title: 'Macro and News',
        descKey: 'aiAssistant.analysisChoice.macroNewsDesc',
        desc: 'Latest news, economic events & sentiment',
        buildPrompt: (pair) => `Show the latest macro news and economic events affecting ${pair}`,
    },
];

/**
 * Replaces the welcome card row with 3 analysis-type cards in the same style.
 * Selecting one pre-writes a prompt into the input field (no analysis tag) and restores the row.
 */
export default function AnalysisTypeCardRow({ t, isHorizontal, selectedPair, onSelectPrompt, onBack }) {
    const tr = (key, fallback) => (t ? t(key, fallback) : fallback);
    const pair = !selectedPair || String(selectedPair).toUpperCase() === 'ALL' ? 'the market' : selectedPair;

    return (
        <>
            <button type="button" className={styles.analysisChoiceBackBtn} onClick={onBack}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
                <span>{tr('aiAssistant.analysisChoice.back', 'Back')}</span>
                <span className={styles.analysisChoiceBackTitle}>
                    {tr('aiAssistant.macroNews', 'Fundamental & Macro Analysis')}
                </span>
            </button>

            <div className={`${styles.welcomeActionCards} ${isHorizontal ? styles.cardsHorizontalGrid : styles.cardsVerticalStack}`}>
                {ANALYSIS_TYPE_OPTIONS.map(({ id, Icon, titleKey, title, descKey, desc, buildPrompt }) => {
                    const select = () => onSelectPrompt && onSelectPrompt(buildPrompt(pair));
                    const text = (
                        <div className={styles.cardTextContent}>
                            <span className={styles.cardMainTitle}>{tr(titleKey, title)}</span>
                            <span className={styles.cardSubTitle}>{tr(descKey, desc)}</span>
                        </div>
                    );
                    const icon = (
                        <div className={`${styles.cardIconWrapper} ${styles.iconBadgeGreen}`}>
                            <Icon size={isHorizontal ? 20 : 22} />
                        </div>
                    );

                    return (
                        <button
                            key={id}
                            type="button"
                            className={`${styles.welcomeActionCard} ${isHorizontal ? styles.cardHorizontal : ''}`.trim()}
                            onClick={select}
                        >
                            {isHorizontal ? (
                                <>
                                    <div className={styles.cardTopRow}>{icon}</div>
                                    <div className={styles.cardBottomRow}>
                                        {text}
                                        <div className={styles.cardArrow}><ArrowIcon horizontal /></div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    {icon}
                                    {text}
                                    <div className={styles.cardArrow}><ArrowIcon /></div>
                                </>
                            )}
                        </button>
                    );
                })}
            </div>
        </>
    );
}
