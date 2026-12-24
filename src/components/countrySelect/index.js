'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import flags from 'react-phone-number-input/flags';
import styles from './countrySelect.module.scss';
import { STANDARD_COUNTRIES } from '@/lib/countries';
import { useLanguage } from '@/context/LanguageContext';

export default function CountrySelect({
    label,
    value = '',
    onChange,
    onCountryCodeChange,
    name = 'region',
    placeholder,
    error = '',
    disabled = false,
    className = ''
}) {
    const { t } = useLanguage();
    const resolvedPlaceholder = placeholder ?? t('countrySelect.placeholder', 'Select country / region...');
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const containerRef = useRef(null);
    const searchInputRef = useRef(null);
    const listRef = useRef(null);

    // Prevent global smoothScroll or page scroll interception when scrolling dropdown list
    const handleWheelScroll = useCallback((e) => {
        e.stopPropagation();
        if (listRef.current) {
            listRef.current.scrollTop += e.deltaY;
        }
    }, []);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (containerRef.current && !containerRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen) {
            setSearch('');
            setTimeout(() => {
                searchInputRef.current?.focus();
            }, 60);
        }
    }, [isOpen]);

    // Match currently selected country object by name or code
    const selectedCountry = useMemo(() => {
        if (!value) return null;
        const normalized = String(value).trim().toLowerCase();
        return STANDARD_COUNTRIES.find(
            (c) => c.name.toLowerCase() === normalized || c.code.toLowerCase() === normalized
        ) || null;
    }, [value]);

    const filteredCountries = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return STANDARD_COUNTRIES;
        return STANDARD_COUNTRIES.filter(
            (c) =>
                c.name.toLowerCase().includes(q) ||
                c.code.toLowerCase().includes(q) ||
                c.callingCode.includes(q)
        );
    }, [search]);

    const handleSelect = (countryItem) => {
        if (disabled) return;
        if (onChange) {
            onChange({ target: { name, value: countryItem.name } });
        }
        if (onCountryCodeChange) {
            onCountryCodeChange(countryItem.code);
        }
        setIsOpen(false);
    };

    // Render flag component if available
    const SelectedFlagComponent = selectedCountry ? flags[selectedCountry.code] : null;

    return (
        <div className={`${styles.countrySelectContainer} ${className}`} ref={containerRef}>
            {label && <label className={styles.label}>{label}</label>}

            <button
                type="button"
                className={`${styles.trigger} ${isOpen ? styles.open : ''} ${error ? styles.hasError : ''} ${disabled ? styles.disabled : ''}`}
                onClick={() => !disabled && setIsOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                disabled={disabled}
            >
                <div className={styles.triggerLeft}>
                    {SelectedFlagComponent ? (
                        <div className={styles.triggerFlag}>
                            <SelectedFlagComponent title={selectedCountry.name} />
                        </div>
                    ) : (
                        <span className={styles.defaultIcon} aria-hidden="true">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="2" y1="12" x2="22" y2="12" />
                                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                            </svg>
                        </span>
                    )}

                    <span className={`${styles.selectedValue} ${!value ? styles.placeholder : ''}`}>
                        {selectedCountry ? selectedCountry.name : (value || resolvedPlaceholder)}
                    </span>
                </div>

                <span className={`${styles.chevron} ${isOpen ? styles.rotate : ''}`} aria-hidden="true">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </span>
            </button>

            {isOpen && (
                <div className={styles.dropdown} role="listbox" onWheel={handleWheelScroll}>
                    <div className={styles.searchBox}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder={t('countrySelect.searchPlaceholder', 'Search country or code...')}
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                        />
                        {search && (
                            <button
                                type="button"
                                className={styles.clearSearchBtn}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setSearch('');
                                    searchInputRef.current?.focus();
                                }}
                                title={t('countrySelect.clearSearch', 'Clear search')}
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    <div
                        className={styles.list}
                        ref={listRef}
                        onWheel={handleWheelScroll}
                    >
                        {filteredCountries.length > 0 ? (
                            filteredCountries.map((c) => {
                                const isSelected = selectedCountry?.code === c.code || value === c.name;
                                const FlagComp = flags[c.code];

                                return (
                                    <div
                                        key={c.code}
                                        className={`${styles.option} ${isSelected ? styles.selected : ''}`}
                                        onClick={() => handleSelect(c)}
                                        role="option"
                                        aria-selected={isSelected}
                                    >
                                        <div className={styles.itemFlag}>
                                            {FlagComp ? <FlagComp title={c.name} /> : null}
                                        </div>
                                        <span className={styles.countryName}>{c.name}</span>
                                    </div>
                                );
                            })
                        ) : (
                            <div className={styles.noResults}>
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <circle cx="11" cy="11" r="8" />
                                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                                <span>{t('countrySelect.noResults', 'No country found')}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {error && <p className={styles.errorText}>{error}</p>}
        </div>
    );
}
