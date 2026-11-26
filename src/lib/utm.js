/**
 * Utility to capture, persist, and build UTM links.
 */

const UTM_PARAMS = [
    'utm_source',
    'utm_medium',
    'utm_campaign',
    'utm_id',
    'utm_term',
    'utm_content'
];

/**
 * Capture UTM parameters from the current URL query string and store them in sessionStorage & localStorage.
 */
export function captureUtmParameters() {
    if (typeof window === 'undefined') return;

    try {
        const urlParams = new URLSearchParams(window.location.search);
        let hasUtm = false;
        let utmData = {};

        // Merge with already saved parameters in case user navigated across pages or opened in a new tab
        try {
            const existing = sessionStorage.getItem('tg_utm_parameters') ||
                sessionStorage.getItem('tg_utm_parameter') ||
                localStorage.getItem('tg_utm_parameters') ||
                localStorage.getItem('tg_utm_parameter');
            if (existing) {
                utmData = JSON.parse(existing) || {};
            }
        } catch (_) {}

        UTM_PARAMS.forEach(param => {
            const val = urlParams.get(param);
            if (val) {
                utmData[param] = val;
                hasUtm = true;
            }
        });

        if (hasUtm) {
            const json = JSON.stringify(utmData);
            sessionStorage.setItem('tg_utm_parameters', json);
            sessionStorage.setItem('tg_utm_parameter', json);
            localStorage.setItem('tg_utm_parameters', json);
            localStorage.setItem('tg_utm_parameter', json);
        }
    } catch (e) {
        console.error('Error capturing UTM parameters:', e);
    }
}

/**
 * Retrieve saved UTM parameters from sessionStorage/localStorage and current URL, merging them with defaults.
 */
export function getUtmParameters(defaults = {}) {
    if (typeof window === 'undefined') return defaults;

    const merged = { ...defaults };

    try {
        // 1. Get from sessionStorage or localStorage fallback (support singular and plural keys)
        const saved = sessionStorage.getItem('tg_utm_parameters') ||
            sessionStorage.getItem('tg_utm_parameter') ||
            localStorage.getItem('tg_utm_parameters') ||
            localStorage.getItem('tg_utm_parameter');
        if (saved) {
            const parsed = JSON.parse(saved);
            Object.assign(merged, parsed);
        }

        // 2. Override with current URL if present
        const urlParams = new URLSearchParams(window.location.search);
        UTM_PARAMS.forEach(param => {
            const val = urlParams.get(param);
            if (val) {
                merged[param] = val;
            }
        });
    } catch (e) {
        console.error('Error retrieving UTM parameters:', e);
    }

    return merged;
}

/**
 * Append UTM parameters to a given URL.
 */
export function appendUtmParameters(url, defaults = {}) {
    try {
        const utmParams = getUtmParameters(defaults);
        const urlObj = new URL(url);

        Object.keys(utmParams).forEach(key => {
            if (utmParams[key]) {
                urlObj.searchParams.set(key, utmParams[key]);
            }
        });

        return urlObj.toString();
    } catch (e) {
        console.error('Error appending UTM parameters to URL:', e);
        return url;
    }
}
