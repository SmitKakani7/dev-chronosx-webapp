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
                    mtf_supported: data.mtf_supported ?? FALLBACK_ANALYSIS_OPTIONS.mtf_supported,
                    mtf_limits: data.mtf_limits || FALLBACK_ANALYSIS_OPTIONS.mtf_limits,
                    dynamic_mode: data.dynamic_mode ?? FALLBACK_ANALYSIS_OPTIONS.dynamic_mode,
                    multi_horizon_supported: data.multi_horizon_supported ?? FALLBACK_ANALYSIS_OPTIONS.multi_horizon_supported,
                    max_fundamental_horizons: data.max_fundamental_horizons ?? FALLBACK_ANALYSIS_OPTIONS.max_fundamental_horizons,
                    role_assignment_modes: Array.isArray(data.role_assignment_modes) ? data.role_assignment_modes : FALLBACK_ANALYSIS_OPTIONS.role_assignment_modes,
                    timeframe_role_vocabulary: Array.isArray(data.timeframe_role_vocabulary) ? data.timeframe_role_vocabulary : FALLBACK_ANALYSIS_OPTIONS.timeframe_role_vocabulary,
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
