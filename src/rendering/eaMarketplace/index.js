'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { EA_STRATEGIES_CHANNEL_SLUG, useCommunityGateContext } from '@/context/CommunityGateContext';
import FilterSidebar from './components/FilterSidebar';
import MarketplaceStreaks from './components/MarketplaceStreaks';
import StrategyCard from './components/StrategyCard';
import RequestModal from './components/RequestModal';
import MyRequestsTable from './components/MyRequestsTable';
import {
    getMarketplaceCategories,
    getMarketplaceErrorMessage,
    getMarketplaceStrategies,
} from '@/services/marketplaceService';
import {
    getActiveSortedPlans,
    isMarketplaceUserLoggedIn,
    matchesPlanDuration,
    matchesPriceRange,
    normalizePaginatedResponse,
} from '@/utils/marketplaceHelpers';
import styles from './styles/eaMarketplace.module.scss';

const PAGE_LIMIT = 12;

export default function EaMarketplace({ isWorkspace = false }) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { requireCommunityAccess } = useCommunityGateContext();
    const basePath = isWorkspace ? '/marketplace' : '/ea-marketplace';
    const initialTab = searchParams?.get('tab') === 'my-requests' ? 'my-requests' : 'browse';

    const [activeTab, setActiveTab] = useState(initialTab);

    // Categories & strategies state
    const [categories, setCategories] = useState([]);
    const [strategies, setStrategies] = useState([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Filters
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedCategoryId, setSelectedCategoryId] = useState('');
    const [selectedDuration, setSelectedDuration] = useState('all');
    const [selectedPriceRange, setSelectedPriceRange] = useState('all');
    const [metaFilter, setMetaFilter] = useState('all');
    const [sortBy, setSortBy] = useState('newest');

    // Request modal & refresh state
    const [modalState, setModalState] = useState({
        isOpen: false,
        strategy: null,
        plan: null,
    });
    const [myRequestsRefreshKey, setMyRequestsRefreshKey] = useState(0);

    useEffect(() => {
        if (searchParams?.get('tab') === 'my-requests') {
            setActiveTab('my-requests');
        }
    }, [searchParams]);

    // Debounce search input (300ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Fetch public categories once
    useEffect(() => {
        let mounted = true;
        getMarketplaceCategories()
            .then((raw) => {
                if (!mounted) return;
                const { items } = normalizePaginatedResponse(raw, 100);
                setCategories(items.filter((cat) => cat && cat.is_active !== false));
            })
            .catch(() => {
                if (mounted) setCategories([]);
            });
        return () => {
            mounted = false;
        };
    }, []);

    // Track auth changes so `is_requested` re-fetches on login/logout
    const [authTick, setAuthTick] = useState(0);
    useEffect(() => {
        const onAuthChange = () => setAuthTick((n) => n + 1);
        window.addEventListener('user:updated', onAuthChange);
        window.addEventListener('auth:logout', onAuthChange);
        return () => {
            window.removeEventListener('user:updated', onAuthChange);
            window.removeEventListener('auth:logout', onAuthChange);
        };
    }, []);

    const reqCounterRef = useRef(0);

    const fetchStrategies = useCallback(async () => {
        const requestId = ++reqCounterRef.current;
        setLoading(true);
        setError('');
        try {
            const raw = await getMarketplaceStrategies({
                category_id: selectedCategoryId || undefined,
                search: debouncedSearch || undefined,
                meta_no_required:
                    metaFilter === 'required'
                        ? true
                        : metaFilter === 'optional'
                            ? false
                            : undefined,
                sort: sortBy || 'newest',
                page,
                limit: PAGE_LIMIT,
            });
            if (requestId !== reqCounterRef.current) return;
            const normalized = normalizePaginatedResponse(raw, PAGE_LIMIT);
            setStrategies(normalized.items);
            setTotal(normalized.total);
        } catch (err) {
            if (requestId !== reqCounterRef.current) return;
            setError(getMarketplaceErrorMessage(err, 'Failed to load marketplace strategies.'));
            setStrategies([]);
            setTotal(0);
        } finally {
            if (requestId === reqCounterRef.current) {
                setLoading(false);
            }
        }
    }, [selectedCategoryId, debouncedSearch, metaFilter, sortBy, page, authTick]);

    useEffect(() => {
        if (activeTab !== 'browse') return;
        fetchStrategies();
    }, [activeTab, fetchStrategies]);

    // Dynamic plan durations derived from actual API response
    const availableDurations = useMemo(() => {
        const seen = new Set();
        const list = [];
        strategies.forEach((strategy) => {
            getActiveSortedPlans(strategy).forEach((plan) => {
                const name = String(plan?.plan_name || '').trim();
                const key = name.toLowerCase();
                if (name && !seen.has(key)) {
                    seen.add(key);
                    list.push(name);
                }
            });
        });
        return list;
    }, [strategies]);

    // Category counts from loaded strategies when all results fit on one page
    const categoryCounts = useMemo(() => {
        if (total > strategies.length) return {};
        const counts = {};
        strategies.forEach((strategy) => {
            const catId = strategy?.category_id || strategy?.category?.id;
            if (catId) counts[catId] = (counts[catId] || 0) + 1;
        });
        return counts;
    }, [strategies, total]);

    // Client-side refinement for Plan Duration and Price Range chips
    const displayedStrategies = useMemo(() => {
        return strategies.filter((strategy) => {
            if (!matchesPlanDuration(strategy, selectedDuration)) return false;
            if (!matchesPriceRange(strategy, selectedPriceRange)) return false;
            return true;
        });
    }, [strategies, selectedDuration, selectedPriceRange]);

    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (searchInput.trim()) count += 1;
        if (selectedCategoryId) count += 1;
        if (selectedDuration !== 'all') count += 1;
        if (selectedPriceRange !== 'all') count += 1;
        if (metaFilter !== 'all') count += 1;
        return count;
    }, [searchInput, selectedCategoryId, selectedDuration, selectedPriceRange, metaFilter]);

    const handleClearFilters = () => {
        setSearchInput('');
        setDebouncedSearch('');
        setSelectedCategoryId('');
        setSelectedDuration('all');
        setSelectedPriceRange('all');
        setMetaFilter('all');
        setSortBy('newest');
        setPage(1);
    };

    const handleRequest = (strategy, plan) => {
        if (!isMarketplaceUserLoggedIn()) {
            const returnUrl = `${basePath}/${encodeURIComponent(strategy.slug || strategy.id)}`;
            router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
            return;
        }
        void requireCommunityAccess(
            () => {
                setModalState({
                    isOpen: true,
                    strategy,
                    plan: plan || null,
                });
            },
            {
                requiredSlug: EA_STRATEGIES_CHANNEL_SLUG,
                featureName: 'Lunar EA Strategies',
            }
        );
    };

    const markPlanRequestedLocally = useCallback((strategyId, planId) => {
        const updateStrategy = (strategy) => {
            if (strategy.id !== strategyId) return strategy;
            return {
                ...strategy,
                is_requested: true,
                plans: (strategy.plans || []).map((plan) =>
                    planId && plan.id === planId ? { ...plan, is_requested: true } : plan
                ),
            };
        };

        setStrategies((prev) => prev.map(updateStrategy));
        setModalState((prev) =>
            prev.strategy ? { ...prev, strategy: updateStrategy(prev.strategy) } : prev
        );
    }, []);

    const handleRequestSuccess = ({ strategyId, planId }) => {
        markPlanRequestedLocally(strategyId, planId);
        setMyRequestsRefreshKey((k) => k + 1);
        fetchStrategies();
    };

    const totalPages = Math.max(1, Math.ceil(total / PAGE_LIMIT));

    const viewTabsMarkup = (
        <div className={`${styles.viewTabs} ${isWorkspace ? styles.workspaceTabs : ''}`} role="tablist" aria-label="Marketplace view">
            <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'browse'}
                className={`${styles.viewTab} ${activeTab === 'browse' ? styles.viewTabActive : ''}`}
                onClick={() => setActiveTab('browse')}
            >
                {activeTab === 'browse' && (
                    <motion.span
                        layoutId={isWorkspace ? 'eaWorkspaceViewTab' : 'eaMainViewTab'}
                        className={styles.viewTabIndicator}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                )}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                </svg>
                All Strategies
            </button>
            <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'my-requests'}
                className={`${styles.viewTab} ${activeTab === 'my-requests' ? styles.viewTabActive : ''}`}
                onClick={() => setActiveTab('my-requests')}
            >
                {activeTab === 'my-requests' && (
                    <motion.span
                        layoutId={isWorkspace ? 'eaWorkspaceViewTab' : 'eaMainViewTab'}
                        className={styles.viewTabIndicator}
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    />
                )}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                </svg>
                My Requests
            </button>
        </div>
    );

    return (
        <section className={`${styles.marketplacePage} ${isWorkspace ? styles.workspacePage : ''}`}>
            {!isWorkspace && (
                <div className={styles.ambientBackdrop} aria-hidden="true">
                    <div className={styles.ambientGrid} />
                    <MarketplaceStreaks />
                    <div className={styles.ambientOrbPrimary} />
                    <div className={styles.ambientOrbSecondary} />
                </div>
            )}

            <div className={`${styles.inner} ${isWorkspace ? styles.workspaceInner : ''}`}>
                {isWorkspace ? (
                    <>
                        {/* Workspace Masthead (matches Lunar Arena layout) */}
                        <header className={styles.workspaceMasthead}>
                            <div className={styles.workspaceMastheadBrand}>
                                <span className={styles.workspaceIconBox} aria-hidden="true">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M3 9l1.5-5h15L21 9" />
                                        <path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
                                        <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
                                        <path d="M9 21v-5h6v5" />
                                    </svg>
                                </span>
                                <div>
                                    <h1>EA Marketplace</h1>
                                    <p>Browse automated Expert Advisors, review setup tutorials, and track your strategy requests.</p>
                                </div>
                            </div>
                        </header>

                        <div className={styles.workspaceNavRow}>
                            {viewTabsMarkup}
                        </div>
                    </>
                ) : (
                    <motion.header
                        className={styles.pageHeader}
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                    >
                        <div className={styles.headerEyebrow}>
                            <span className={styles.eyebrowPulse} aria-hidden="true" />
                            Automated Trading Desk
                        </div>

                        <div className={styles.headerCopy}>
                            <h1>
                                EA <span>Marketplace</span>
                            </h1>
                            <p>
                                Browse automated Expert Advisors engineered with transparent plan pricing,
                                structured risk management, and multilingual setup tutorials.
                            </p>
                        </div>

                        {viewTabsMarkup}
                    </motion.header>
                )}

                {activeTab === 'my-requests' ? (
                    <MyRequestsTable refreshKey={myRequestsRefreshKey} basePath={basePath} />
                ) : (
                    <>
                        {/* Single-Row Clean Toolbar + Collapsible Filters Drawer */}
                        <FilterSidebar
                            categories={categories}
                            categoryCounts={categoryCounts}
                            totalStrategies={total}
                            availableDurations={availableDurations}
                            searchValue={searchInput}
                            onSearchChange={setSearchInput}
                            selectedCategoryId={selectedCategoryId}
                            onCategoryChange={(id) => {
                                setSelectedCategoryId(id);
                                setPage(1);
                            }}
                            selectedDuration={selectedDuration}
                            onDurationChange={setSelectedDuration}
                            selectedPriceRange={selectedPriceRange}
                            onPriceRangeChange={setSelectedPriceRange}
                            metaFilter={metaFilter}
                            onMetaFilterChange={(val) => {
                                setMetaFilter(val);
                                setPage(1);
                            }}
                            sortBy={sortBy}
                            onSortChange={(val) => {
                                setSortBy(val);
                                setPage(1);
                            }}
                            hasActiveFilters={activeFilterCount > 0 || sortBy !== 'newest'}
                            onClearFilters={handleClearFilters}
                        />

                        <div className={styles.catalogMain}>
                            {loading ? (
                                <div className={styles.strategyGrid}>
                                    {[1, 2, 3].map((idx) => (
                                        <div key={idx} className={styles.skeletonCard}>
                                            <div className={styles.skeletonBlock} style={{ aspectRatio: '16 / 10', width: '100%', borderRadius: 0 }} />
                                            <div className={styles.skeletonBody}>
                                                <div className={styles.skeletonBlock} style={{ height: '20px', width: '68%' }} />
                                                <div className={styles.skeletonBlock} style={{ height: '14px', width: '92%' }} />
                                                <div className={styles.skeletonBlock} style={{ height: '78px', width: '100%', marginTop: '6px' }} />
                                                <div className={styles.skeletonBlock} style={{ height: '42px', width: '100%' }} />
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : error ? (
                                <div className={styles.stateCard}>
                                    <h3>Unable to load marketplace</h3>
                                    <p>{error}</p>
                                    <button type="button" className={styles.primaryActionBtn} onClick={fetchStrategies}>
                                        Try Again
                                    </button>
                                </div>
                            ) : displayedStrategies.length === 0 ? (
                                <div className={styles.stateCard}>
                                    <div className={styles.stateIcon}>
                                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                            <circle cx="11" cy="11" r="8" />
                                            <line x1="21" y1="21" x2="16.65" y2="16.65" />
                                        </svg>
                                    </div>
                                    <h3>No strategies found</h3>
                                    <p>
                                        {activeFilterCount > 0
                                            ? 'No strategies match your active filters. Try clearing or adjusting your selection.'
                                            : 'New automated trading strategies will appear here once published.'}
                                    </p>
                                    {activeFilterCount > 0 && (
                                        <button type="button" className={styles.primaryActionBtn} onClick={handleClearFilters}>
                                            Reset Filters
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <>
                                    <div className={styles.strategyGrid}>
                                        {displayedStrategies.map((strategy, idx) => (
                                            <motion.div
                                                key={strategy.id || strategy.slug}
                                                initial={{ opacity: 0, y: 20 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{
                                                    duration: 0.42,
                                                    delay: Math.min(idx * 0.06, 0.36),
                                                    ease: [0.22, 1, 0.36, 1],
                                                }}
                                                style={{ height: '100%' }}
                                            >
                                                <StrategyCard
                                                    strategy={strategy}
                                                    basePath={basePath}
                                                    onRequest={handleRequest}
                                                />
                                            </motion.div>
                                        ))}
                                    </div>

                                    {totalPages > 1 && (
                                        <nav className={styles.pagination} aria-label="Marketplace pagination">
                                            <button
                                                type="button"
                                                className={styles.pageBtn}
                                                disabled={page <= 1}
                                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                            >
                                                Previous
                                            </button>

                                            {Array.from({ length: totalPages }, (_, i) => i + 1)
                                                .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                                                .map((p, idx, arr) => {
                                                    const prev = arr[idx - 1];
                                                    return (
                                                        <React.Fragment key={p}>
                                                            {prev && p - prev > 1 && (
                                                                <span className={styles.resultsCount}>…</span>
                                                            )}
                                                            <button
                                                                type="button"
                                                                className={`${styles.pageBtn} ${p === page ? styles.pageBtnActive : ''}`}
                                                                onClick={() => setPage(p)}
                                                                aria-current={p === page ? 'page' : undefined}
                                                            >
                                                                {p}
                                                            </button>
                                                        </React.Fragment>
                                                    );
                                                })}

                                            <button
                                                type="button"
                                                className={styles.pageBtn}
                                                disabled={page >= totalPages}
                                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                            >
                                                Next
                                            </button>
                                        </nav>
                                    )}
                                </>
                            )}
                        </div>
                    </>
                )}
            </div>

            <RequestModal
                isOpen={modalState.isOpen}
                strategy={modalState.strategy}
                selectedPlan={modalState.plan}
                onClose={() => setModalState({ isOpen: false, strategy: null, plan: null })}
                onRequestSuccess={handleRequestSuccess}
                onDuplicateDetected={({ strategyId, planId }) => markPlanRequestedLocally(strategyId, planId)}
            />
        </section>
    );
}
