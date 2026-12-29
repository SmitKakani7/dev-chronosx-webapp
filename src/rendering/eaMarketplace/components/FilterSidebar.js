'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSpotlight } from '@/rendering/education/views/Overview/useSpotlight';
import { MARKETPLACE_SORT_OPTIONS } from '@/services/marketplaceService';
import { PRICE_RANGE_OPTIONS } from '@/utils/marketplaceHelpers';
import styles from '../styles/eaMarketplace.module.scss';

const PILL_SPRING = { type: 'spring', stiffness: 420, damping: 34 };

/**
 * Refined glass dock toolbar with Education-style pointer spotlight,
 * sliding `layoutId` active category pill, and animated collapsible Filters drawer.
 */
export default function FilterSidebar({
    categories = [],
    categoryCounts = {},
    totalStrategies = 0,
    availableDurations = [],
    searchValue,
    onSearchChange,
    selectedCategoryId,
    onCategoryChange,
    selectedDuration,
    onDurationChange,
    selectedPriceRange,
    onPriceRangeChange,
    metaFilter,
    onMetaFilterChange,
    sortBy,
    onSortChange,
    hasActiveFilters,
    onClearFilters,
}) {
    const [filtersOpen, setFiltersOpen] = useState(false);
    const dockRef = useSpotlight();

    const secondaryFilterCount =
        (selectedDuration !== 'all' ? 1 : 0) +
        (selectedPriceRange !== 'all' ? 1 : 0) +
        (metaFilter !== 'all' ? 1 : 0);

    return (
        <motion.div
            className={styles.toolbarWrap}
            role="region"
            aria-label="Marketplace Filters"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.2, 0.7, 0.1, 1] }}
        >
            {/* Glass Dock Single Row */}
            <div ref={dockRef} className={styles.toolbarDock}>
                <div className={styles.categoryStrip} role="tablist" aria-label="Categories">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={!selectedCategoryId}
                        className={`${styles.catTab} ${!selectedCategoryId ? styles.catTabActive : ''}`}
                        onClick={() => onCategoryChange('')}
                    >
                        {!selectedCategoryId && (
                            <motion.span
                                layoutId="eaCategoryActivePill"
                                className={styles.catTabIndicator}
                                transition={PILL_SPRING}
                            />
                        )}
                        All
                        <span className={styles.catTabCount}>{totalStrategies}</span>
                    </button>

                    {categories.map((cat) => {
                        const isActive = selectedCategoryId === cat.id;
                        const count =
                            cat.strategy_count !== undefined
                                ? cat.strategy_count
                                : (categoryCounts[cat.id] ?? null);

                        return (
                            <button
                                key={cat.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                className={`${styles.catTab} ${isActive ? styles.catTabActive : ''}`}
                                onClick={() => onCategoryChange(cat.id)}
                            >
                                {isActive && (
                                    <motion.span
                                        layoutId="eaCategoryActivePill"
                                        className={styles.catTabIndicator}
                                        transition={PILL_SPRING}
                                    />
                                )}
                                {cat.name}
                                {count !== null && (
                                    <span className={styles.catTabCount}>{count}</span>
                                )}
                            </button>
                        );
                    })}
                </div>

                <div className={styles.controlsRight}>
                    <div className={styles.searchWrap}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <circle cx="11" cy="11" r="8" />
                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                        </svg>
                        <input
                            type="text"
                            value={searchValue}
                            onChange={(e) => onSearchChange(e.target.value)}
                            placeholder="Search strategies..."
                            aria-label="Search strategies"
                        />
                        {searchValue && (
                            <button
                                type="button"
                                className={styles.searchClearBtn}
                                onClick={() => onSearchChange('')}
                                aria-label="Clear search"
                            >
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        )}
                    </div>

                    <select
                        className={styles.sortSelect}
                        value={sortBy}
                        onChange={(e) => onSortChange(e.target.value)}
                        aria-label="Sort strategies"
                    >
                        {MARKETPLACE_SORT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    <button
                        type="button"
                        className={`${styles.filtersToggleBtn} ${filtersOpen || secondaryFilterCount > 0 ? styles.filtersToggleActive : ''}`}
                        onClick={() => setFiltersOpen((prev) => !prev)}
                        aria-expanded={filtersOpen}
                    >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                        </svg>
                        Filters
                        {secondaryFilterCount > 0 && (
                            <span className={styles.filterCountBadge}>{secondaryFilterCount}</span>
                        )}
                        <svg
                            width="13"
                            height="13"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className={`${styles.chevronIcon} ${filtersOpen ? styles.chevronOpen : ''}`}
                            aria-hidden="true"
                        >
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>
                </div>
            </div>

            {/* Collapsible Secondary Filters Drawer */}
            <AnimatePresence initial={false}>
                {filtersOpen && (
                    <motion.div
                        className={styles.facetsDrawer}
                        initial={{ opacity: 0, y: -10, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.99 }}
                        transition={{ duration: 0.24, ease: [0.2, 0.7, 0.1, 1] }}
                    >
                        <div className={styles.facetsGrid}>
                            {availableDurations.length > 0 && (
                                <div className={styles.facetColumn}>
                                    <span className={styles.facetLabel}>Duration</span>
                                    <div className={styles.facetChips}>
                                        <button
                                            type="button"
                                            className={`${styles.filterChip} ${selectedDuration === 'all' ? styles.filterChipActive : ''}`}
                                            onClick={() => onDurationChange('all')}
                                        >
                                            All
                                        </button>
                                        {availableDurations.map((duration) => (
                                            <button
                                                key={duration}
                                                type="button"
                                                className={`${styles.filterChip} ${selectedDuration === duration ? styles.filterChipActive : ''}`}
                                                onClick={() => onDurationChange(duration)}
                                            >
                                                {duration}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className={styles.facetColumn}>
                                <span className={styles.facetLabel}>Price Range</span>
                                <div className={styles.facetChips}>
                                    {PRICE_RANGE_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`${styles.filterChip} ${selectedPriceRange === opt.value ? styles.filterChipActive : ''}`}
                                            onClick={() => onPriceRangeChange(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className={styles.facetColumn}>
                                <span className={styles.facetLabel}>Meta Account</span>
                                <div className={styles.facetChips}>
                                    {[
                                        { value: 'all', label: 'All' },
                                        { value: 'required', label: 'Required' },
                                        { value: 'optional', label: 'Optional' },
                                    ].map((opt) => (
                                        <button
                                            key={opt.value}
                                            type="button"
                                            className={`${styles.filterChip} ${metaFilter === opt.value ? styles.filterChipActive : ''}`}
                                            onClick={() => onMetaFilterChange(opt.value)}
                                        >
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <div className={styles.facetsFooter}>
                                <button type="button" className={styles.clearBtn} onClick={onClearFilters}>
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <line x1="18" y1="6" x2="6" y2="18" />
                                        <line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                    Reset All Filters
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
