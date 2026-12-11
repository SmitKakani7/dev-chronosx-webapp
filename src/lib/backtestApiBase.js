export const BACKTEST_API_PATH = '/api/v1/backtest';

export function resolveBacktestApiBase(
    backend = process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_BACKTEST_API_URL || ''
) {
    const base = backend.trim().replace(/\/+$/, '');
    const root = base.replace(/(?:\/api\/v1(?:\/backtest)?|\/backtest\/v1)$/, '');
    return `${root}${BACKTEST_API_PATH}`;
}
