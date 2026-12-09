'use client';

import React, { useState, useRef, useEffect } from 'react';
import DownIcon from '@/icons/downIcon';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';

export const TERMS = ['Short Term', 'Mid Term', 'Long Term'];

const TERM_LABELS = {
    'Short Term': { key: 'aiAssistant.termSelector.shortTerm', fallback: 'Short Term' },
    'Mid Term': { key: 'aiAssistant.termSelector.midTerm', fallback: 'Mid Term' },
    'Long Term': { key: 'aiAssistant.termSelector.longTerm', fallback: 'Long Term' }
};

export default function TermSelector({
    selected = 'Short Term',
    onSelect,
    disabled = false
}) {
    const { t } = useLanguage();
    const termLabel = (term) => (TERM_LABELS[term] ? t(TERM_LABELS[term].key, TERM_LABELS[term].fallback) : term);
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
                title={t('aiAssistant.termSelector.selectedHorizon', 'Selected Horizon: {{term}}', { term: termLabel(selected) })}
                aria-label={t('aiAssistant.termSelector.selectTermHorizon', 'Select term horizon')}
                style={{ minWidth: '95px' }}
            >
                <span className={styles.timeframeTriggerLabel}>{termLabel(selected)}</span>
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
                                {termLabel(term)}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
