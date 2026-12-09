import { FALLBACK_ANALYSIS_OPTIONS } from '../types/chatContracts';

/**
 * Return local analysis options configuration (backend /analysis/options removed).
 */
export async function fetchAnalysisOptions() {
    return FALLBACK_ANALYSIS_OPTIONS;
}

/**
 * Get synchronously cached options or fallback.
 */
export function getCachedAnalysisOptions() {
    return FALLBACK_ANALYSIS_OPTIONS;
}
