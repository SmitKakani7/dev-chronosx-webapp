'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import styles from './instrumentSelectDropdown.module.scss';
import TradingViewSymbolIcon, { SymbolIcon } from './TradingViewSymbolIcon';
import { useLanguage } from '@/context/LanguageContext';

export function formatInstrument(inst) {
    if (!inst) return { symbol: '', description: '' };
    const sym = inst.symbol || '';
    let rawName = inst.display_name || inst.name || '';

    // Strip duplicated symbol occurrences e.g. "EUR/USD - EUR/USD (Euro / US Dollar)"
    let cleaned = rawName
        .replace(new RegExp(`^${sym.replace('/', '[/\\-_]?')}\\s*[-—–:]\\s*`, 'i'), '')
        .replace(new RegExp(`^${sym.replace('/', '[/\\-_]?')}\\s*`, 'i'), '')
        .trim();

    cleaned = cleaned.replace(new RegExp(`^${sym.replace('/', '[/\\-_]?')}\\s*`, 'i'), '').trim();

    if (cleaned.startsWith('(') && cleaned.endsWith(')')) {
        cleaned = cleaned.slice(1, -1).trim();
    }

    if (!cleaned) cleaned = sym;

    return {
        symbol: sym,
        description: cleaned
    };
}

export default function InstrumentSelectDropdown({
    selectedSymbol,
    onSelectSymbol,
    byCategory = {},
    instruments = []
}) {
    const { t } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const dropdownRef = useRef(null);
    const searchInputRef = useRef(null);

    // Close on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('keydown', handleKeyDown);
            if (searchInputRef.current) {
                searchInputRef.current.focus();
            }
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen]);

    // Find currently selected instrument details
    const currentInstrument = useMemo(() => {
        let found = instruments.find(i => i.symbol === selectedSymbol);
        if (!found) {
            for (const list of Object.values(byCategory)) {
                found = list.find(i => i.symbol === selectedSymbol);
                if (found) break;
            }
        }
        return found ? formatInstrument(found) : { symbol: selectedSymbol || 'XAUUSD', description: '' };
    }, [selectedSymbol, instruments, byCategory]);

    // Filter categories and symbols based on search
    const filteredCategories = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        const cleanQuery = query.replace(/[^a-z0-9]/g, '');

        if (!query) return byCategory;

        const result = {};
        for (const [catName, list] of Object.entries(byCategory)) {
            const matchedList = list.filter(inst => {
                const { symbol, description } = formatInstrument(inst);
                const s = symbol.toLowerCase();
                const d = description.toLowerCase();
                const cs = s.replace(/[^a-z0-9]/g, '');
                const cd = d.replace(/[^a-z0-9]/g, '');

                return s.includes(query) || d.includes(query) ||
                    (cleanQuery && (cs.includes(cleanQuery) || cd.includes(cleanQuery)));
            });

            if (matchedList.length > 0) {
                result[catName] = matchedList;
            }
        }
        return result;
    }, [byCategory, searchQuery]);

    const handleSelect = (symbol) => {
        onSelectSymbol(symbol);
        setIsOpen(false);
        setSearchQuery('');
    };

    const hasResults = Object.keys(filteredCategories).length > 0;

    return (
        <div className={styles.dropdownContainer} ref={dropdownRef}>
            {/* Custom Themed Trigger Button */}
            <button
                type="button"
                className={`${styles.triggerBtn} ${isOpen ? styles.isOpen : ''}`}
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
            >
                <div className={styles.triggerLeft}>
                    <div className={styles.iconWrap}>
                        <TradingViewSymbolIcon symbol={currentInstrument.symbol} size={22} />
                    </div>
                    <div className={styles.triggerText}>
                        <span className={styles.symbolText}>{currentInstrument.symbol}</span>
                        {currentInstrument.description && currentInstrument.description !== currentInstrument.symbol && (
                            <span className={styles.descText}>— {currentInstrument.description}</span>
                        )}
                    </div>
                </div>
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`${styles.chevronIcon} ${isOpen ? styles.rotated : ''}`}
                >
                    <polyline points="6 9 12 15 18 9" />
                </svg>
            </button>

            {/* Themed Popup Menu */}
            {isOpen && (
                <div
                    className={styles.menuPopup}
                    onClick={(e) => e.stopPropagation()}
                    onWheel={(e) => e.stopPropagation()}
                >
                    {/* Search Input Box */}
                    <div className={styles.searchArea}>
                        <svg
                            width="14"
                            height="14"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className={styles.searchIcon}
                        >
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            ref={searchInputRef}
                            type="text"
                            placeholder={t('riskManagement.instrumentSelectDropdown.searchPlaceholder', 'Search asset or instrument...')}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className={styles.searchInput}
                        />
                    </div>

                    {/* Categorized Options List */}
                    <div
                        className={styles.optionsList}
                        onWheel={(e) => e.stopPropagation()}
                    >
                        {hasResults ? (
                            Object.entries(filteredCategories).map(([catName, list]) => (
                                <div key={catName} className={styles.categoryGroup}>
                                    <div className={styles.categoryHeader}>{catName}</div>
                                    {list.map((inst) => {
                                        const { symbol, description } = formatInstrument(inst);
                                        const isSelected = symbol === selectedSymbol;

                                        return (
                                            <button
                                                key={symbol}
                                                type="button"
                                                className={`${styles.optionItem} ${isSelected ? styles.isSelected : ''}`}
                                                onClick={() => handleSelect(symbol)}
                                            >
                                                <div className={styles.optionLeft}>
                                                    <div className={styles.iconWrap}>
                                                        <TradingViewSymbolIcon symbol={symbol} size={20} />
                                                    </div>
                                                    <div className={styles.optionInfo}>
                                                        <span className={styles.optionSymbol}>{symbol}</span>
                                                        {description && description !== symbol && (
                                                            <span className={styles.optionDesc}>{description}</span>
                                                        )}
                                                    </div>
                                                </div>
                                                {isSelected && (
                                                    <svg
                                                        width="14"
                                                        height="14"
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.5"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        className={styles.checkIcon}
                                                    >
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            ))
                        ) : (
                            <div className={styles.emptyState}>{t('riskManagement.instrumentSelectDropdown.noResults', 'No instruments found matching “{{query}}”', { query: searchQuery })}</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
