'use client';

import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import {
    ChartTrendIcon,
    SlidersTuneIcon,
    LightningIcon,
    BotBrainIcon,
    SparklesMiniIcon
} from './StudioIcons';

const STRATEGY_STARTERS = [
    {
        id: 'donchian',
        title: 'Donchian Breakout Model',
        desc: 'Multi-timeframe channel high/low breakout with ATR trailing stoploss rules.',
        icon: <ChartTrendIcon size={16} color="#18C98B" />,
        prompt: 'Design a trend following Donchian channel breakout strategy on XAUUSD 15min with ATR risk management.'
    },
    {
        id: 'ema-cross',
        title: 'EMA 20/50 Trend Confluence',
        desc: 'Exponential moving average crossovers with RSI volume filter & pullback entries.',
        icon: <SlidersTuneIcon size={16} color="#18C98B" />,
        prompt: 'Create an EMA 20 and 50 crossover strategy on EURUSD with RSI confirmation and 1:2 risk reward.'
    },
    {
        id: 'bollinger',
        title: 'Bollinger Mean Reversion',
        desc: 'Standard deviation envelope rejection & oversold/overbought bounce signals.',
        icon: <LightningIcon size={16} color="#18C98B" />,
        prompt: 'Build a Bollinger Bands mean reversion setup for BTCUSD scalping with strict stop losses.'
    },
    {
        id: 'liquidity',
        title: 'Liquidity Sweep & ICT Scalp',
        desc: 'Institutional order block absorption & tight risk:reward session breakout setups.',
        icon: <BotBrainIcon size={16} color="#18C98B" />,
        prompt: 'Formulate an institutional liquidity sweep strategy with order blocks and breakout validation on GBPUSD.'
    }
];

const QUICK_SUGGESTION_PILLS = [
    { label: 'Trend Following', prompt: 'Create a trend-following momentum strategy using MACD and EMA crossovers on XAUUSD' },
    { label: 'Donchian Breakout', prompt: 'Build a Donchian 20-period breakout strategy with ATR trailing stoploss' },
    { label: 'EMA Crossover', prompt: 'Create an EMA 9 and 21 crossover strategy on 15min with RSI filter' },
    { label: 'Bollinger Bands', prompt: 'Design a Bollinger Bands mean-reversion strategy for forex pairs' },
    { label: 'Scalping Strategy', prompt: 'Formulate a high-frequency scalping setup on 5min chart with 1:2 R:R' },
    { label: 'Mean Reversion', prompt: 'Build an RSI oversold/overbought bounce strategy on 1h timeframe' }
];

export default function StudioStarterSuggestions({ onSelectSuggestion }) {
    return (
        <div className={styles.starterSuggestionsSection}>
            {/* Quick Suggestion Pills */}
            <div className={styles.suggestionPillsRow}>
                {QUICK_SUGGESTION_PILLS.map((pill, idx) => (
                    <button
                        key={idx}
                        type="button"
                        className={styles.suggestionPillBtn}
                        onClick={() => onSelectSuggestion(pill.prompt)}
                    >
                        <SparklesMiniIcon size={12} color="#18C98B" />
                        <span>{pill.label}</span>
                    </button>
                ))}
            </div>

            {/* 4 Archetype Cards Grid */}
            <div className={styles.starterCardsGrid}>
                {STRATEGY_STARTERS.map((starter) => (
                    <button
                        key={starter.id}
                        type="button"
                        className={styles.starterCard}
                        onClick={() => onSelectSuggestion(starter.prompt)}
                    >
                        <div className={styles.starterCardIconWrap}>
                            {starter.icon}
                        </div>
                        <div className={styles.starterCardTextWrap}>
                            <span className={styles.starterCardTitle}>{starter.title}</span>
                            <span className={styles.starterCardSubtitle}>{starter.desc}</span>
                        </div>
                        <div className={styles.starterCardArrow}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="m9 18 6-6-6-6" />
                            </svg>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
}
