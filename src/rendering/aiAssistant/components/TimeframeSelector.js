'use client';

import React, { useState, useRef, useEffect } from 'react';
import DownIcon from '@/icons/downIcon';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';

export const TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];

export default function TimeframeSelector({
    selected = '15m',
    onSelect,
    onResetAuto,
    hasUserPicked = false,
    disabled = false,
    options = TIMEFRAMES
}) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    const list = Array.isArray(options) && options.length > 0 ? options : TIMEFRAMES;

    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        if (open) {
            document.addEventListener('mousedown', handleOutsideClick);
            document.addEventListener('touchstart', handleOutsideClick);
        }
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
        };
    }, [open]);

    return (
        <div className={styles.timeframeDropdownContainer} ref={dropdownRef}>
            <button
                type="button"
                className={styles.timeframeDropdownTrigger}
                onClick={() => !disabled && setOpen(!open)}
                disabled={disabled}
                title={t('aiAssistant.timeframeSelector.selectedTimeframe', 'Selected Timeframe: {{tf}}', { tf: selected })}
                aria-label={t('aiAssistant.timeframeSelector.selectTimeframe', 'Select timeframe')}
            >
                <span className={styles.timeframeTriggerLabel}>{hasUserPicked ? selected : 'Auto'}</span>
                <span className={`${styles.timeframeChevron} ${open ? styles.rotated : ''}`}>
                    <DownIcon />
                </span>
            </button>

            {open && (
                <div className={styles.timeframeDropdownMenu}>
                    {onResetAuto && (
                        <button
                            type="button"
                            className={`${styles.timeframeDropdownOption} ${!hasUserPicked ? styles.timeframeOptionActive : ''}`}
                            onClick={() => {
                                onResetAuto();
                                setOpen(false);
                            }}
                        >
                            <span>Auto</span>
                            {!hasUserPicked && (
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12" />
                                </svg>
                            )}
                        </button>
                    )}
                    {list.map((tf) => {
                        const isCurrent = hasUserPicked && (selected || '').toLowerCase() === tf.toLowerCase();
                        return (
                            <button
                                key={tf}
                                type="button"
                                className={`${styles.timeframeDropdownOption} ${isCurrent ? styles.timeframeOptionActive : ''}`}
                                onClick={() => {
                                    onSelect && onSelect(tf);
                                    setOpen(false);
                                }}
                            >
                                <span>{tf}</span>
                                {isCurrent && (
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="20 6 9 17 4 12" />
                                    </svg>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
