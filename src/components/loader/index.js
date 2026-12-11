'use client';

import React from 'react';
import styles from './loader.module.scss';
import { useTheme } from '@/context/ThemeContext';

/**
 * Premium Candlestick Market Loader for Lunar Wolf
 * Features 5 distinct green & red financial candlestick bars
 * with smooth vertical scaling animation, staggered timing, and theme adaptation.
 *
 * @param {string} size - 'sm' | 'md' | 'lg' | 'xl' | '2xl'
 * @param {boolean} centered - Wraps in a flex container that fills available space
 * @param {string} className - Additional CSS class name
 * @param {string|React.ReactNode} text - Optional status text rendered underneath
 * @param {boolean} showLogo - Maintained for backwards compatibility
 */
export default function Loader({
    size = 'md',
    centered = false,
    className = '',
    showLogo = false,
    text = null
}) {
    let isLight = false;
    try {
        const themeCtx = useTheme();
        isLight = themeCtx?.theme === 'light';
    } catch (_) {}

    const sizeClass = size === '2xl' ? styles.size2xl : (styles[size] || styles.md);

    const candlesticks = (
        <div
            className={`${styles.loaderWrapper} ${sizeClass} ${isLight ? styles.themeLight : ''} ${className}`}
            aria-label="Loading"
            role="status"
        >
            {/* Candle 1: Bullish Green */}
            <div className={`${styles.candle} ${styles.candle1} ${styles.bullish}`}>
                <span className={styles.wickUpper} />
                <span className={styles.candleBody} />
                <span className={styles.wickLower} />
            </div>

            {/* Candle 2: Bearish Red */}
            <div className={`${styles.candle} ${styles.candle2} ${styles.bearish}`}>
                <span className={styles.wickUpper} />
                <span className={styles.candleBody} />
                <span className={styles.wickLower} />
            </div>

            {/* Candle 3: Bullish Green (Center & Tallest) */}
            <div className={`${styles.candle} ${styles.candle3} ${styles.bullish} ${styles.centerCandle}`}>
                <span className={styles.wickUpper} />
                <span className={styles.candleBody} />
                <span className={styles.wickLower} />
            </div>

            {/* Candle 4: Bearish Red */}
            <div className={`${styles.candle} ${styles.candle4} ${styles.bearish}`}>
                <span className={styles.wickUpper} />
                <span className={styles.candleBody} />
                <span className={styles.wickLower} />
            </div>

            {/* Candle 5: Bullish Green */}
            <div className={`${styles.candle} ${styles.candle5} ${styles.bullish}`}>
                <span className={styles.wickUpper} />
                <span className={styles.candleBody} />
                <span className={styles.wickLower} />
            </div>
        </div>
    );

    if (text) {
        const withText = (
            <div className={styles.loaderWithText}>
                {candlesticks}
                <span className={styles.loaderText}>{text}</span>
            </div>
        );
        return centered ? <div className={styles.centered}>{withText}</div> : withText;
    }

    if (centered) {
        return <div className={styles.centered}>{candlesticks}</div>;
    }

    return candlesticks;
}
