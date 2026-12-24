'use client';

import React, { useState, useEffect } from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const QUOTE_COUNT = 5;

export default function QuoteTicker() {
    const { t } = useLanguage();
    const TRADING_QUOTES = [
        t('strategyStudio.quoteTicker.quote1', 'The market rewards patience, not prediction.'),
        t('strategyStudio.quoteTicker.quote2', 'Trade the setup, not the emotion.'),
        t('strategyStudio.quoteTicker.quote3', 'Risk management comes before profit.'),
        t('strategyStudio.quoteTicker.quote4', 'Clarity comes from waiting for confirmation.'),
        t('strategyStudio.quoteTicker.quote5', 'Every trade is a decision, not a guarantee.')
    ];
    const [currentIndex, setCurrentIndex] = useState(0);
    const [fadeState, setFadeState] = useState('visible'); // 'visible' | 'fading'
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        if (isPaused) return;

        const interval = setInterval(() => {
            setFadeState('fading');
            setTimeout(() => {
                setCurrentIndex((prev) => (prev + 1) % QUOTE_COUNT);
                setFadeState('visible');
            }, 380);
        }, 5000);

        return () => clearInterval(interval);
    }, [isPaused]);

    const handleNext = () => {
        setFadeState('fading');
        setTimeout(() => {
            setCurrentIndex((prev) => (prev + 1) % QUOTE_COUNT);
            setFadeState('visible');
        }, 250);
    };

    return (
        <div 
            className={styles.quoteTickerBanner}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onClick={handleNext}
            title={t('strategyStudio.quoteTicker.clickNext', 'Click to view next quote')}
        >
            <div className={`${styles.quoteTextContainer} ${fadeState === 'fading' ? styles.fadingOut : styles.fadingIn}`}>
                <span className={styles.quoteText}>
                    {TRADING_QUOTES[currentIndex]}
                </span>
            </div>
        </div>
    );
}
