'use client';

import React, { useState, useRef, useEffect } from 'react';
import DownIcon from '@/icons/downIcon';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiAssistant.module.scss';

export const TERMS = [
    { value: 'short_term', label: 'Short Term' },
    { value: 'mid_term', label: 'Medium Term' },
    { value: 'long_term', label: 'Long Term' },
];

const TERM_LABELS = {
    'Short Term': { key: 'aiAssistant.termSelector.shortTerm', fallback: 'Short Term' },
    'Mid Term': { key: 'aiAssistant.termSelector.midTerm', fallback: 'Mid Term' },
    'Long Term': { key: 'aiAssistant.termSelector.longTerm', fallback: 'Long Term' }
};

export default function TermSelector({
    selected = 'short_term',
    onSelect,
    disabled = false,
    options = TERMS,
}) {
    const { t } = useLanguage();
    const termLabel = (term) => (TERM_LABELS[term] ? t(TERM_LABELS[term].key, TERM_LABELS[term].fallback) : term);
    const [open, setOpen] = useState(false);
    const dropdownRef = useRef(null);

    const list = Array.isArray(options) && options.length > 0 ? options : TERMS;

    const getSelectedLabel = () => {
        if (!selected) return 'Short Term';
        const found = list.find((item) =>
            typeof item === 'object'
                ? item.value === selected || item.label.toLowerCase() === String(selected).toLowerCase()
                : String(item).toLowerCase() === String(selected).toLowerCase()
        );
        if (found) {
            return typeof found === 'object' ? found.label : found;
        }
        return selected;
    };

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
                <div className={styles.timeframeDropdownMenu} style={{ minWidth: '115px' }}>
                    {list.map((item) => {
                        const val = typeof item === 'object' ? item.value : item;
                        const label = typeof item === 'object' ? item.label : item;
                        const isCurrent =
                            String(selected).toLowerCase() === String(val).toLowerCase() ||
                            String(selected).toLowerCase() === String(label).toLowerCase();
                        return (
                            <button
                                key={val}
                                type="button"
                                className={`${styles.timeframeDropdownOption} ${isCurrent ? styles.timeframeOptionActive : ''}`}
                                onClick={() => {
                                    onSelect && onSelect(val);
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
