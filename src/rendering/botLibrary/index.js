'use client';

import { getStoredValue } from '@/lib/lunarWolfStorage';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './botLibrary.module.scss';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import { BotLibraryIcon } from '@/icons/sidebarIcons';
import { useLanguage } from '@/context/LanguageContext';
import { toast } from '@/components/toast';
import { useCommunityGateContext, INTELLIGENCE_CHANNEL_SLUG } from '@/context/CommunityGateContext';

const BOT_TEMPLATES = [
    {
        id: 'lib_gold_scalper',
        name: 'Gold Donchian Momentum Scalper',
        nameCopy: { key: 'botLibrary.index.goldScalperName', fallback: 'Gold Donchian Momentum Scalper' },
        category: 'Gold Scalping',
        symbol: 'XAUUSD',
        timeframe: '5m',
        winRate: '68.4%',
        profitFactor: '2.14',
        maxDrawdown: '4.8%',
        tradesCount: '342',
        description: 'High-frequency Donchian breakout model targeting volatility expansions during London & NY overlaps.',
        descCopy: { key: 'botLibrary.index.goldScalperDesc', fallback: 'High-frequency Donchian breakout model targeting volatility expansions during London & NY overlaps.' },
        badge: 'TOP PERFORMER',
        badgeCopy: { key: 'botLibrary.index.goldScalperBadge', fallback: 'TOP PERFORMER' }
    },
    {
        id: 'lib_btc_trend',
        name: 'BTC Multi-EMA Dynamic Trend Rider',
        nameCopy: { key: 'botLibrary.index.btcTrendName', fallback: 'BTC Multi-EMA Dynamic Trend Rider' },
        category: 'Crypto Trend',
        symbol: 'BTCUSD',
        timeframe: '1h',
        winRate: '61.2%',
        profitFactor: '1.92',
        maxDrawdown: '6.2%',
        tradesCount: '188',
        description: 'Follows medium-term momentum trends using EMA 20/50/200 cloud with dynamic ATR trailing stops.',
        descCopy: { key: 'botLibrary.index.btcTrendDesc', fallback: 'Follows medium-term momentum trends using EMA 20/50/200 cloud with dynamic ATR trailing stops.' },
        badge: 'TREND FOLLOWING',
        badgeCopy: { key: 'botLibrary.index.btcTrendBadge', fallback: 'TREND FOLLOWING' }
    },
    {
        id: 'lib_ict_sweep',
        name: 'ICT Liquidity Sweep & Order Block EA',
        nameCopy: { key: 'botLibrary.index.ictSweepName', fallback: 'ICT Liquidity Sweep & Order Block EA' },
        category: 'ICT Models',
        symbol: 'EURUSD',
        timeframe: '15m',
        winRate: '71.0%',
        profitFactor: '2.35',
        maxDrawdown: '3.9%',
        tradesCount: '215',
        description: 'Detects liquidity sweeps at previous session highs/lows and enters on fair value gap retracements.',
        descCopy: { key: 'botLibrary.index.ictSweepDesc', fallback: 'Detects liquidity sweeps at previous session highs/lows and enters on fair value gap retracements.' },
        badge: 'INSTITUTIONAL',
        badgeCopy: { key: 'botLibrary.index.ictSweepBadge', fallback: 'INSTITUTIONAL' }
    },
    {
        id: 'lib_fx_mean_rev',
        name: 'Forex Mean Reversion Bollinger Scalper',
        nameCopy: { key: 'botLibrary.index.fxMeanRevName', fallback: 'Forex Mean Reversion Bollinger Scalper' },
        category: 'Mean Reversion',
        symbol: 'GBPUSD',
        timeframe: '15m',
        winRate: '65.8%',
        profitFactor: '1.81',
        maxDrawdown: '5.1%',
        tradesCount: '410',
        description: 'Fades statistical extremes when price deviates 2.5 standard deviations outside Bollinger Bands with RSI confirmation.',
        descCopy: { key: 'botLibrary.index.fxMeanRevDesc', fallback: 'Fades statistical extremes when price deviates 2.5 standard deviations outside Bollinger Bands with RSI confirmation.' },
        badge: 'POPULAR',
        badgeCopy: { key: 'botLibrary.index.fxMeanRevBadge', fallback: 'POPULAR' }
    },
    {
        id: 'lib_us30_breakout',
        name: 'US30 Opening Bell Breakout Bot',
        nameCopy: { key: 'botLibrary.index.us30BreakoutName', fallback: 'US30 Opening Bell Breakout Bot' },
        category: 'Indices',
        symbol: 'US30',
        timeframe: '5m',
        winRate: '63.5%',
        profitFactor: '2.05',
        maxDrawdown: '5.8%',
        tradesCount: '156',
        description: 'Captures Wall Street opening momentum breakouts using volume spikes and 15-minute opening range boundaries.',
        descCopy: { key: 'botLibrary.index.us30BreakoutDesc', fallback: 'Captures Wall Street opening momentum breakouts using volume spikes and 15-minute opening range boundaries.' },
        badge: 'VOLATILITY',
        badgeCopy: { key: 'botLibrary.index.us30BreakoutBadge', fallback: 'VOLATILITY' }
    },
    {
        id: 'lib_eth_momentum',
        name: 'ETH MACD Squeeze & Volume Surge',
        nameCopy: { key: 'botLibrary.index.ethMomentumName', fallback: 'ETH MACD Squeeze & Volume Surge' },
        category: 'Crypto Trend',
        symbol: 'ETHUSD',
        timeframe: '15m',
        winRate: '62.0%',
        profitFactor: '1.88',
        maxDrawdown: '5.5%',
        tradesCount: '230',
        description: 'Triggers algorithmic long/short positions on MACD histogram zero-line crossovers confirmed by OBV surges.',
        descCopy: { key: 'botLibrary.index.ethMomentumDesc', fallback: 'Triggers algorithmic long/short positions on MACD histogram zero-line crossovers confirmed by OBV surges.' },
        badge: 'ALGO SCALPER',
        badgeCopy: { key: 'botLibrary.index.ethMomentumBadge', fallback: 'ALGO SCALPER' }
    }
];

const CATEGORIES = [
    { id: 'All', key: 'botLibrary.index.catAll', fallback: 'All' },
    { id: 'Gold Scalping', key: 'botLibrary.index.catGold', fallback: 'Gold Scalping' },
    { id: 'Crypto Trend', key: 'botLibrary.index.catCrypto', fallback: 'Crypto Trend' },
    { id: 'ICT Models', key: 'botLibrary.index.catIct', fallback: 'ICT Models' },
    { id: 'Mean Reversion', key: 'botLibrary.index.catMeanRev', fallback: 'Mean Reversion' },
    { id: 'Indices', key: 'botLibrary.index.catIndices', fallback: 'Indices' },
];


export default function BotLibraryView() {
    const router = useRouter();
    const { t } = useLanguage();
    const { requireCommunityAccess } = useCommunityGateContext();

    const [selectedCategory, setSelectedCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');

    const handleCloneBot = (template) => {
        return requireCommunityAccess(() => {
            const cloned = {
                id: 'bot_' + Date.now(),
                name: `${template.name} (Copy)`,
                symbol: template.symbol,
                timeframe: template.timeframe,
                type: 'Cloned Template',
                status: 'paused',
                winRate: template.winRate,
                profitFactor: template.profitFactor,
                totalPnl: '+$0.00',
                createdAt: new Date().toISOString()
            };

            try {
                const current = JSON.parse(getStoredValue(localStorage, 'lunarwolf_user_bots') || '[]');
                current.unshift(cloned);
                localStorage.setItem('lunarwolf_user_bots', JSON.stringify(current));
                toast.success(t('botLibrary.index.cloned', '"{{name}}" cloned to My Bots!', { name: t(template.nameCopy.key, template.nameCopy.fallback) }));
                if (typeof window !== 'undefined') {
                    window.dispatchEvent(new CustomEvent('page:loading:start'));
                }
                router.push('/my-bots');
            } catch (e) {
                console.error('Clone error:', e);
            }
        }, { requiredSlug: INTELLIGENCE_CHANNEL_SLUG, featureName: 'Bot Library' });
    };

    const handleBacktest = (template) => {
        return requireCommunityAccess(() => {
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('page:loading:start'));
            }
            router.push('/ai-bot-builder');
        }, { requiredSlug: INTELLIGENCE_CHANNEL_SLUG, featureName: 'Bot Library' });
    };

    const filteredTemplates = BOT_TEMPLATES.filter((tpl) => {
        const matchCat = selectedCategory === 'All' || tpl.category === selectedCategory;
        const matchSearch = tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            tpl.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            tpl.description.toLowerCase().includes(searchQuery.toLowerCase());
        return matchCat && matchSearch;
    });

    return (
        <div className={styles.libraryContainer}>
            {/* Common Section Header */}
            <CommonSectionHeader
                badge={t('botLibrary.index.headerBadge', 'LUNAR WOLF AI TRADING BOT SUITE')}
                icon={<BotLibraryIcon width={28} height={28} />}
                title={t('nav.botLibrary', 'Browse Bots Library')}
                subtitle={t('botLibrary.index.headerSubtitle', 'Explore, backtest, and clone verified algorithmic trading bot templates across forex, crypto, and commodities.')}
            />

            {/* Filter & Search Bar */}
            <div className={styles.filterRow}>
                <div className={styles.categoriesTrack}>
                    {CATEGORIES.map((c) => { const cat = c.id; return (
                        <button
                            key={cat}
                            type="button"
                            className={`${styles.catBtn} ${selectedCategory === cat ? styles.catActive : ''}`}
                            onClick={() => setSelectedCategory(cat)}
                        >
                            {t(c.key, c.fallback)}
                        </button>
                    ); })}
                </div>

                <div className={styles.searchBox}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        type="text"
                        placeholder={t('botLibrary.index.searchPlaceholder', 'Search templates, indicators, pairs...')}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
            </div>

            {/* Templates Grid */}
            <div className={styles.templatesGrid}>
                {filteredTemplates.map((tpl) => (
                    <div key={tpl.id} className={styles.templateCard}>
                        <div className={styles.cardTop}>
                            <div className={styles.tagGroup}>
                                <span className={styles.symbolTag}>{tpl.symbol}</span>
                                <span className={styles.timeframeTag}>{tpl.timeframe}</span>
                                {tpl.badge && <span className={styles.featureBadge}>{t(tpl.badgeCopy.key, tpl.badgeCopy.fallback)}</span>}
                            </div>
                        </div>

                        <h3 className={styles.tplName}>{t(tpl.nameCopy.key, tpl.nameCopy.fallback)}</h3>
                        <p className={styles.tplDesc}>{t(tpl.descCopy.key, tpl.descCopy.fallback)}</p>

                        <div className={styles.metricsGrid}>
                            <div className={styles.metricItem}>
                                <span className={styles.mLabel}>{t('botLibrary.index.winRate', 'Win Rate')}</span>
                                <span className={`${styles.mVal} ${styles.winRateColor}`}>{tpl.winRate}</span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.mLabel}>{t('botLibrary.index.profitFactor', 'Profit Factor')}</span>
                                <span className={styles.mVal}>{tpl.profitFactor}</span>
                            </div>
                            <div className={styles.metricItem}>
                                <span className={styles.mLabel}>{t('botLibrary.index.maxDrawdown', 'Max Drawdown')}</span>
                                <span className={styles.mVal}>{tpl.maxDrawdown}</span>
                            </div>
                        </div>

                        <div className={styles.cardActions}>
                            <button
                                type="button"
                                className={styles.cloneBtn}
                                onClick={() => handleCloneBot(tpl)}
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                </svg>
                                <span>{t('botLibrary.index.cloneToMyBots', 'Clone to My Bots')}</span>
                            </button>
                            <button
                                type="button"
                                className={styles.backtestBtn}
                                onClick={() => handleBacktest(tpl)}
                            >
                                {t('botLibrary.index.backtest', 'Backtest')}
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
