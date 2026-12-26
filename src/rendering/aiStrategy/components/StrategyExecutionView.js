'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../aiStrategy.module.scss';
import StrategyGridSkeleton from './StrategyGridSkeleton';
import SymbolIcon from '@/components/SymbolIcon';
import { useStrategyStream, formatDisplayValue } from '../hooks/useStrategyStream';
import { useTelegramSignal } from '../hooks/useTelegramSignal';
import NotifyMeButton from './NotifyMeButton';
import TelegramConnectModal from './TelegramConnectModal';
import { useTabPermission } from '@/lib/useTabPermission';
import { useCommunityGateContext, INTELLIGENCE_CHANNEL_SLUG } from '@/context/CommunityGateContext';

// Helper to guarantee a dollar symbol prefix on all price levels
const ensureDollarPrice = (val, shortPair = '') => {
    if (val === undefined || val === null || val === '') return '-';
    let s = String(val).trim();
    if (s.startsWith('$')) return s;
    const num = Number(s.replace(/[^0-9.-]/g, ''));
    if (!isNaN(num)) {
        return formatDisplayValue(num, shortPair);
    }
    return `$${s}`;
};

// Compute risk/reward bar split and labels
const parseRiskReward = (rrString) => {
    if (!rrString) return { riskRatio: 1, rewardRatio: 3, riskPercent: 25, rewardPercent: 75 };
    const clean = String(rrString).replace(/[^0-9.:]/g, '');
    const parts = clean.split(':');
    const risk = parseFloat(parts[0]) || 1;
    const reward = parseFloat(parts[1]) || 3;
    const total = risk + reward;
    const riskPercent = Math.max(12, Math.min(88, Math.round((risk / total) * 100)));
    const rewardPercent = 100 - riskPercent;
    const rewardDisplay = Number.isInteger(reward) ? reward : parseFloat(reward.toFixed(1));
    const riskDisplay = Number.isInteger(risk) ? risk : parseFloat(risk.toFixed(1));
    return {
        riskRatio: riskDisplay,
        rewardRatio: rewardDisplay,
        riskPercent,
        rewardPercent,
    };
};

export default function StrategyExecutionView({ selectedStrategyId, strategies = [] }) {
    const router = useRouter();
    const { t } = useLanguage();
    const { requireCommunityAccess } = useCommunityGateContext();
    const { setupsList, wsStatus, loading, initialLoaded } = useStrategyStream();

    // Telegram Notify Me (dynamically controlled by Admin Panel permissions via dashboard_tabs)
    const hasNotifyMePermission = useTabPermission('Notify Me');
    const {
        config: tgConfig,
        status: tgStatus,
        modalOpen, modalData, modalLoading, modalError,
        openConnectModal, closeConnectModal,
        handleToggle, handleDisconnect,
        isSymbolActive, isToggling,
    } = useTelegramSignal();

    const isNotifyMeVisible = hasNotifyMePermission;

    const selectedStrategy = Array.isArray(strategies) ? strategies.find(s => (s.id || s.strategy_id) === selectedStrategyId) : null;
    const finalSetups = setupsList;

    const handleViewDetail = (item) => {
        return requireCommunityAccess(() => {
            if (typeof window !== 'undefined') {
                const sym = item.meta?.short || item.symbol || 'EUR/USD';
                sessionStorage.setItem('selectedStrategySymbol', sym);
                if (item.pair_id) sessionStorage.setItem('selectedStrategyPairId', item.pair_id);
                if (item.strategy_id) sessionStorage.setItem('selectedStrategyId', item.strategy_id);
            }
            router.push('/signal-terminal');
        }, { requiredSlug: INTELLIGENCE_CHANNEL_SLUG, featureName: 'AI Trading Signal' });
    };

    return (
        <div className={styles.strategyAccordion}>
            {/* Telegram connect modal — rendered once, portal to <body> */}
            <TelegramConnectModal
                open={modalOpen}
                onClose={closeConnectModal}
                modalData={modalData}
                modalLoading={modalLoading}
                modalError={modalError}
                isConnected={tgStatus.is_connected}
                channelUrl={tgConfig.channel_url}
                onDisconnect={handleDisconnect}
            />
            {/* Top Control Bar with Live WS Indicator */}
            <div className={styles.strategyControlBar}>
                <div className={styles.controlTitleGroup}>
                    <span className={styles.strategyPulseDot}></span>
                    <h3>{t('aiStrategy.activeSetups', 'Active Strategy Setups')}</h3>
                </div>
                <div className={`${styles.wsStatusIndicator} ${styles[wsStatus]}`}>
                    <span>
                        {wsStatus === 'connected' ? t('aiStrategy.wsLive', '● Live') : wsStatus === 'connecting' ? t('aiStrategy.wsConnecting', '◌ Connecting...') : t('aiStrategy.wsOffline', '○ Offline')}
                    </span>
                </div>
            </div>

            {/* Strategy Cards Grid (2 Columns per Row) */}
            <div className={styles.pairsGrid}>
                {loading || (!initialLoaded && finalSetups.length < 2) ? (
                    <StrategyGridSkeleton count={6} />
                ) : finalSetups.length === 0 ? (
                    <div className={styles.emptySetupsState}>
                        <div className={styles.emptyIconWrapper}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="10" />
                                <line x1="12" y1="8" x2="12" y2="12" />
                                <line x1="12" y1="16" x2="12.01" y2="16" />
                            </svg>
                        </div>
                        <h4>{t('aiStrategy.noActiveSetups', 'No Active Setups')}</h4>
                        <p>{t('aiStrategy.noActiveSetupsDesc', 'There are currently no active setups for this strategy. Real-time setups will stream live as soon as market conditions trigger.')}</p>
                    </div>
                ) : (
                    finalSetups.map((item) => {
                        const meta = item.meta || { fullName: item.display_name || item.symbol, short: item.symbol, market: 'Forex' };
                        const sig = item.signal || {};
                        const isBuy = (sig.direction || 'BUY').toUpperCase() === 'BUY';
                        const strategyName = selectedStrategy?.name || item.strategy_name || 'EMA Pullback';
                        const volumeStrength = sig.confluence?.volume_strength || sig.volume_strength || t('aiStrategy.strategyExecutionView.moderate', 'MODERATE');
                        const riskReward = sig.risk_reward || '1:3.0';
                        const rrData = parseRiskReward(riskReward);

                        // Compute current price from latest candle close or entry
                        const candles = Array.isArray(sig.mini_candles) ? sig.mini_candles : [];
                        const lastCandle = candles[candles.length - 1];
                        const currentPriceNum = lastCandle ? lastCandle.close : (sig.entry || 1.3377);
                        const displayCurrentPrice = formatDisplayValue(currentPriceNum, meta.short);

                        // Compute 24h % change
                        const firstCandle = candles[0];
                        let diffPercent = 0.33;
                        if (firstCandle && lastCandle && firstCandle.open) {
                            diffPercent = ((lastCandle.close - firstCandle.open) / firstCandle.open) * 100;
                        } else if (!isBuy) {
                            diffPercent = -0.87;
                        }
                        const isPositive = diffPercent >= 0;
                        const changeSymbol = isPositive ? '▲' : '▼';

                        const tags = Array.isArray(sig.tags) && sig.tags.length > 0
                            ? sig.tags
                            : [strategyName, isBuy ? t('aiStrategy.strategyExecutionView.uptrendCaps', 'UPTREND') : t('aiStrategy.strategyExecutionView.downtrendCaps', 'DOWNTREND')];

                        const timeTag = sig.time_ago || sig.status_label || t('aiStrategy.strategyExecutionView.liveTrigger', 'Live Trigger');

                        // Format pair display name e.g. "Gold/USD"
                        const rawFullName = meta.fullName || item.display_name || item.symbol || 'Pair';
                        const pairDisplayName = rawFullName.replace(/US Dollar/gi, 'USD');

                        return (
                            <div
                                key={item.pair_id || meta.short || item.symbol}
                                className={`${styles.pairCard} ${isBuy ? styles.activeBuy : styles.activeSell}`}
                            >
                                {/* 1. Header: Asset Icon + Pair Name + Market (Left) | Price + 24h Change (Right) */}
                                <div className={styles.pairCardHead}>
                                    <div className={styles.cardHeaderLeft}>
                                        <div className={styles.assetIconWrapper}>
                                            <SymbolIcon symbol={meta.short || item.symbol} size={24} />
                                        </div>
                                        <h4 className={styles.cardPairTitle}>
                                            <span className={styles.pairMainName}>{pairDisplayName}</span>
                                            <span className={styles.pairTicker}> ({meta.short})</span>
                                            <span className={styles.marketSeparator}>|</span>
                                            <span className={styles.marketPill}>{meta.market}</span>
                                        </h4>
                                    </div>
                                    <div className={styles.cardHeaderRight}>
                                        <div className={styles.priceMetaBlock}>
                                            <span className={styles.pricePrimary}>{displayCurrentPrice}</span>
                                            <span className={`${styles.changeMeta} ${isPositive ? styles.changePositive : styles.changeNegative}`}>
                                                <span className={styles.arrowIcon}>{changeSymbol}</span> {t('aiStrategy.change24h', '24h change')} {isPositive ? '+' : '-'}{Math.abs(diffPercent).toFixed(2)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                {/* 2. Card Body: 2 Balanced Columns (Left Parameters & Boxes) */}
                                <div className={styles.cardBodyRow}>
                                    {/* Left Column: Metadata Parameters + Risk Reward Box */}
                                    <div className={styles.leftMetaColumn}>
                                        {/* Direction Row */}
                                        <div className={styles.metaItemRow}>
                                            <span className={styles.metaItemLabel}>{t('aiStrategy.direction', 'Direction')}</span>
                                            <span className={`${styles.directionBadgePill} ${isBuy ? styles.buyPill : styles.sellPill}`}>
                                                {isBuy ? t('aiStrategy.buy', 'BUY') : t('aiStrategy.sell', 'SELL')}
                                            </span>
                                        </div>

                                        {/* Strategy Row */}
                                        <div className={styles.metaItemRow}>
                                            <span className={styles.metaItemLabel}>{t('aiStrategy.strategy', 'Strategy')}</span>
                                            <span className={styles.strategyPill}>{strategyName}</span>
                                        </div>

                                        {/* Time Tag Row */}
                                        <div className={styles.metaItemRow}>
                                            <span className={styles.metaItemLabel}>{t('aiStrategy.timeTag', 'Time Tag')}</span>
                                            <span className={styles.timeTagValue}>{timeTag}</span>
                                        </div>

                                        {/* Volume Row */}
                                        <div className={styles.metaItemRow}>
                                            <span className={styles.metaItemLabel}>{t('aiStrategy.volume', 'Volume')}</span>
                                            <span className={styles.volumeBadgePill}>{volumeStrength}</span>
                                        </div>

                                        {/* Risk / Reward Box */}
                                        <div className={styles.riskRewardCardBox}>
                                            <div className={styles.boxHeaderRow}>
                                                <div className={styles.boxHeaderLeft}>
                                                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.2" className={styles.rrShieldIcon}>
                                                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                                                    </svg>
                                                    <span className={styles.boxTitle}>{t('aiStrategy.riskReward', 'Risk Reward')}</span>
                                                </div>
                                                <span className={styles.rrRatioValue}>{riskReward}</span>
                                            </div>
                                            <div className={styles.rrBarContainer}>
                                                <div className={styles.rrRiskBar} style={{ width: `${rrData.riskPercent}%` }} />
                                                <div className={styles.rrRewardBar} style={{ width: `${rrData.rewardPercent}%` }} />
                                            </div>
                                            <div className={styles.rrLabelsRow}>
                                                <span className={styles.rrRiskLabel}>{t('aiStrategy.strategyExecutionView.risk', 'Risk')} ({rrData.riskRatio})</span>
                                                <span className={styles.rrRewardLabel}>{t('aiStrategy.strategyExecutionView.reward', 'Reward')} ({rrData.rewardRatio})</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Trade Levels Box + Market Context Box */}
                                    <div className={styles.rightDetailsColumn}>
                                        {/* 1. Trade Levels Card Box */}
                                        <div className={styles.levelsCardBox}>
                                            <div className={styles.boxHeaderRow}>
                                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={styles.tradeLevelsHeaderIcon}>
                                                    <circle cx="12" cy="12" r="10" />
                                                    <line x1="22" y1="12" x2="18" y2="12" />
                                                    <line x1="6" y1="12" x2="2" y2="12" />
                                                    <line x1="12" y1="6" x2="12" y2="2" />
                                                    <line x1="12" y1="22" x2="12" y2="18" />
                                                </svg>
                                                <span className={styles.boxTitle}>{t('aiStrategy.tradeLevels', 'Trade Levels')}</span>
                                            </div>
                                            <div className={styles.boxDivider} />
                                            <div className={styles.levelsColsRow}>
                                                <div className={styles.levelCol}>
                                                    <span className={styles.levelColTitle}>{t('aiStrategy.entryPrice', 'Entry Price')}</span>
                                                    <span className={styles.levelColPrice}>{ensureDollarPrice(sig.entry_display || sig.entry, meta.short)}</span>
                                                </div>
                                                <div className={styles.levelColDivider} />
                                                <div className={styles.levelCol}>
                                                    <span className={styles.levelColTitle}>{t('aiStrategy.stopLoss', 'Stop Loss')}</span>
                                                    <span className={styles.levelColPrice}>{ensureDollarPrice(sig.sl_display || sig.sl, meta.short)}</span>
                                                </div>
                                                <div className={styles.levelColDivider} />
                                                <div className={styles.levelCol}>
                                                    <span className={styles.levelColTitle}>{t('aiStrategy.takeProfit1', 'Take Profit 1')}</span>
                                                    <span className={styles.levelColPrice}>{ensureDollarPrice(sig.tp_display || sig.tp, meta.short)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* 2. Market Context Card Box */}
                                        <div className={styles.marketContextCardBox}>
                                            <div className={styles.boxHeaderRow}>
                                                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={styles.contextHeaderIcon}>
                                                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                                                    <polyline points="17 6 23 6 23 12" />
                                                </svg>
                                                <span className={styles.boxTitle}>{t('aiStrategy.marketContext', 'Market Context')}</span>
                                            </div>
                                            <div className={styles.boxDivider} />
                                            <div className={styles.contextBadgesRow}>
                                                <div className={styles.contextCategoryBadge}>
                                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                                        <line x1="7" y1="7" x2="7.01" y2="7" />
                                                    </svg>
                                                    <span>{meta.market || 'Forex'}</span>
                                                </div>
                                                <div className={`${styles.contextTrendBadge} ${isBuy ? styles.uptrendBadge : styles.downtrendBadge}`}>
                                                    {isBuy ? (
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                            <line x1="12" y1="19" x2="12" y2="5" />
                                                            <polyline points="5 12 12 5 19 12" />
                                                        </svg>
                                                    ) : (
                                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                                            <line x1="12" y1="5" x2="12" y2="19" />
                                                            <polyline points="19 12 12 19 5 12" />
                                                        </svg>
                                                    )}
                                                    <span>{isBuy ? t('aiStrategy.uptrend', 'Uptrend') : t('aiStrategy.downtrend', 'Downtrend')}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* 3. Footer: Tags on Left + Buttons on Right */}
                                <div className={styles.pairCardFooter}>
                                    <div className={styles.tagsContainerRow}>
                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={styles.footerTagIcon}>
                                            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                                            <line x1="7" y1="7" x2="7.01" y2="7" />
                                        </svg>
                                        <span className={styles.tagsHeadingLabel}>{t('aiStrategy.tags', 'Tags:')}</span>
                                        <div className={styles.tagsPillsGroup}>
                                            {tags.map((tag, idx) => (
                                                <span key={idx} className={styles.tagPillBadge}>
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className={styles.cardFooterActions}>
                                        {/*
                                        {isNotifyMeVisible && (
                                            <NotifyMeButton
                                                symbol={(item.symbol || meta.short || '').replace('/', '').toUpperCase()}
                                                strategyId={item.strategy_id || selectedStrategyId || 'ema_pullback'}
                                                isActive={isSymbolActive(
                                                    (item.symbol || meta.short || '').replace('/', '').toUpperCase(),
                                                    item.strategy_id || selectedStrategyId || 'ema_pullback'
                                                )}
                                                isLoading={isToggling(
                                                    (item.symbol || meta.short || '').replace('/', '').toUpperCase(),
                                                    item.strategy_id || selectedStrategyId || 'ema_pullback'
                                                )}
                                                onClick={() => handleToggle(
                                                    (item.symbol || meta.short || '').replace('/', '').toUpperCase(),
                                                    item.strategy_id || selectedStrategyId || 'ema_pullback',
                                                    isSymbolActive(
                                                        (item.symbol || meta.short || '').replace('/', '').toUpperCase(),
                                                        item.strategy_id || selectedStrategyId || 'ema_pullback'
                                                    )
                                                )}
                                            />
                                        )}
                                        */}
                                        <button
                                            type="button"
                                            className={styles.viewTradeDetailBtn}
                                            onClick={() => handleViewDetail(item)}
                                            title={t('aiStrategy.strategyExecutionView.viewDetailTitle', 'View detailed chart and execution for {{symbol}}', { symbol: meta.short })}
                                        >
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                                <polyline points="15 3 21 3 21 9" />
                                                <line x1="10" y1="14" x2="21" y2="3" />
                                            </svg>
                                            <span>{t('aiStrategy.viewTradeDetail', 'View Trade Detail')}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
