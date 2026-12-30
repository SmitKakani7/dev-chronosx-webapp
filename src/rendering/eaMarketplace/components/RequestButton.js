'use client';

import React from 'react';
import styles from '../styles/requestButton.module.scss';

/**
 * Shared Request Now / Requested button used across StrategyCard and StrategyDetail.
 */
export default function RequestButton({
    isRequested = false,
    onClick,
    variant = 'default',
    className = '',
    disabled = false,
}) {
    const classes = [
        styles.requestButton,
        variant === 'pill' ? styles.pill : '',
        isRequested ? styles.requested : '',
        className,
    ]
        .filter(Boolean)
        .join(' ');

    return (
        <button
            type="button"
            className={classes}
            disabled={isRequested || disabled}
            onClick={onClick}
        >
            {isRequested ? (
                <>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                    </svg>
                    Requested
                </>
            ) : (
                <>
                    Request Now
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="7" y1="17" x2="17" y2="7" />
                        <polyline points="7 7 17 7 17 17" />
                    </svg>
                </>
            )}
        </button>
    );
}
