import { fxApi } from '@/lib/api';
import { FALLBACK_ANALYSIS_OPTIONS } from '../types/chatContracts';

let cachedOptions = null;
let inFlightPromise = null;

/**
 * Fetch and cache analysis options from GET /api/v1/analysis/options
 */
export async function fetchAnalysisOptions(forceRefresh = false) {
    if (cachedOptions && !forceRefresh) {
        return cachedOptions;
    }

    if (inFlightPromise && !forceRefresh) {
        return inFlightPromise;
    }

    inFlightPromise = fxApi.getAnalysisOptions()
        .then((res) => {
            const data = res?.data || res;
            if (data && Array.isArray(data.instruments) && data.instruments.length > 0) {
                cachedOptions = {
                    instruments: data.instruments,
                    analysis_periods: Array.isArray(data.analysis_periods) ? data.analysis_periods : FALLBACK_ANALYSIS_OPTIONS.analysis_periods,
                    timeframes: Array.isArray(data.timeframes) ? data.timeframes : FALLBACK_ANALYSIS_OPTIONS.timeframes,
                    engines: data.engines || FALLBACK_ANALYSIS_OPTIONS.engines,
                };
            } else {
                cachedOptions = FALLBACK_ANALYSIS_OPTIONS;
            }
            return cachedOptions;
        })
        .catch((err) => {
            console.warn('[AnalysisOptions] Failed to load options, using fallback:', err?.message);
            cachedOptions = cachedOptions || FALLBACK_ANALYSIS_OPTIONS;
            return cachedOptions;
        })
        .finally(() => {
            inFlightPromise = null;
        });

    return inFlightPromise;
}

/**
 * Get synchronously cached options or fallback
 */
export function getCachedAnalysisOptions() {
    return cachedOptions || FALLBACK_ANALYSIS_OPTIONS;
}

/**
 * Clear the cache (e.g. on logout)
 */
export function clearAnalysisOptionsCache() {
    cachedOptions = null;
    inFlightPromise = null;
}
