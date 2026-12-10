/**
 * Chat Contracts & Options Type Definitions
 * Source of truth verified against backend /api/v1/chat & /api/v1/analysis/options
 */

export const CHAT_MODES = {
    NORMAL: 'normal_chat',
    DEEP_RESEARCH: 'deep_research',
};

export const DEEP_RESEARCH_ENGINES = {
    FUNDAMENTAL: 'fundamental',
    MACRO: 'macro',
    TECHNICAL: 'technical',
};

export const ANALYSIS_PERIODS = [
    { value: 'short_term', label: 'Short Term' },
    { value: 'mid_term', label: 'Medium Term' },
    { value: 'long_term', label: 'Long Term' },
];

export const DR_TIMEFRAMES = ['M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1'];

export const DR_DEFAULT_INSTRUMENTS = [
    'XAU/USD',
    'EUR/USD',
    'GBP/USD',
    'GBP/JPY',
    'EUR/JPY',
    'USD/CAD',
];

export const FALLBACK_ANALYSIS_OPTIONS = {
    instruments: DR_DEFAULT_INSTRUMENTS,
    analysis_periods: ANALYSIS_PERIODS,
    timeframes: DR_TIMEFRAMES,
    mtf_supported: true,
    mtf_limits: { auto_max: 3, explicit_max: 3 },
    dynamic_mode: true,
    multi_horizon_supported: true,
    max_fundamental_horizons: 3,
    role_assignment_modes: ['auto', 'explicit_positional', 'user_defined', 'comparison'],
    timeframe_role_vocabulary: ['higher_trend', 'intermediate_context', 'primary', 'entry_confirmation'],
    engines: {
        fundamental: { requires: ['pair', 'analysis_period'] },
        macro: { requires: ['pair', 'analysis_period'], supports_all_pairs: true },
        technical: { requires: ['pair', 'timeframe'] },
    },
};
