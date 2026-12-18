export const MARKET_STATUS_COLORS = {
    bullish: 'var(--color-bullish)',
    bearish: 'var(--color-status-bearish)',
    neutral: 'var(--color-status-neutral)',
};

const BADGE_COLOR_CHANNELS = {
    [MARKET_STATUS_COLORS.bullish]: '--color-bullish-rgb',
    [MARKET_STATUS_COLORS.bearish]: '--color-status-bearish-rgb',
    [MARKET_STATUS_COLORS.neutral]: '--color-status-neutral-rgb',
    'var(--color-accent)': '--color-accent-rgb',
    'var(--color-info)': '--color-info-rgb',
    'var(--color-primary)': '--color-primary-rgb',
    'var(--color-warning)': '--color-warning-rgb',
    'var(--text-muted)': '--text-muted-rgb',
};

export function getMarketStatusColor(label, fallback) {
    const status = String(label ?? '').replaceAll('_', ' ');
    if (/\bbearish\b/i.test(status)) return MARKET_STATUS_COLORS.bearish;
    if (/\bneutral\b/i.test(status)) return MARKET_STATUS_COLORS.neutral;
    return fallback;
}

export function getMarketSignalColor(label) {
    const statusColor = getMarketStatusColor(label);
    if (statusColor) return statusColor;

    const signal = String(label ?? '').replaceAll('_', ' ');
    if (/\bsell\b/i.test(signal)) return MARKET_STATUS_COLORS.bearish;
    if (/\b(?:buy|bullish)\b/i.test(signal)) return MARKET_STATUS_COLORS.bullish;
    return MARKET_STATUS_COLORS.neutral;
}

export function getMarketStatusBadgeStyle(color) {
    if (!color) return undefined;
    const channels = BADGE_COLOR_CHANNELS[color];
    if (!channels) return { color };

    return {
        color,
        backgroundColor: `rgba(var(${channels}), var(--status-badge-background-strength))`,
        borderColor: `rgba(var(${channels}), var(--status-badge-border-strength))`,
    };
}
