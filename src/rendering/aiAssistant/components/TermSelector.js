'use client';

import React, { useState, useRef, useEffect } from 'react';
import DownIcon from '@/icons/downIcon';
import styles from '../aiAssistant.module.scss';

export const TERMS = ['Short Term', 'Mid Term', 'Long Term'];

export default function TermSelector({
    selected = 'Short Term',
    onSelect,
    disabled = false
}) {
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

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
                title={`Selected Horizon: ${selected}`}
                aria-label="Select term horizon"
                style={{ minWidth: '95px' }}
            >
                <span className={styles.timeframeTriggerLabel}>{selected}</span>
                <span className={`${styles.timeframeChevron} ${open ? styles.rotated : ''}`}>
                    <DownIcon />
                </span>
            </button>

            {open && (
                <div className={styles.timeframeDropdownMenu} style={{ minWidth: '105px' }}>
                    {TERMS.map((term) => {
                        const isCurrent = (selected || '').toLowerCase() === term.toLowerCase();
                        return (
                            <button
                                key={term}
                                type="button"
                                className={`${styles.timeframeDropdownOption} ${isCurrent ? styles.timeframeOptionActive : ''}`}
                                onClick={() => {
                                    onSelect && onSelect(term);
                                    setOpen(false);
                                }}
                            >
                                {term}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
