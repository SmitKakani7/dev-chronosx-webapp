import { request, unwrapApiResponse } from '@/lib/apiClient';

/**
 * Allowed sort keys for GET /api/v1/marketplace/strategies
 */
export const MARKETPLACE_SORT_OPTIONS = [
    { value: 'newest', label: 'Featured / Newest' },
    { value: 'name_asc', label: 'Name: A to Z' },
    { value: 'price_asc', label: 'Price: Low to High' },
    { value: 'price_desc', label: 'Price: High to Low' },
];

/**
 * Build a URL query string from a params object, omitting empty values.
 */
function buildQueryString(params = {}) {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            search.set(key, String(value));
        }
    });
    const qs = search.toString();
    return qs ? `?${qs}` : '';
}

/**
 * Extract backend error_code from an error thrown by apiClient.request().
 */
export function getMarketplaceErrorCode(err) {
    return (
        err?.data?.error_code ||
        err?.data?.detail?.error_code ||
        err?.detail?.error_code ||
        null
    );
}

/**
 * Extract human-readable validation / API error message.
 */
export function getMarketplaceErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
    const data = err?.data;
    if (data?.details && typeof data.details === 'object' && !Array.isArray(data.details)) {
        const entries = Object.values(data.details)
            .flat()
            .filter((v) => typeof v === 'string' && v.trim());
        if (entries.length > 0) return entries.join(' ');
    }
    return err?.message || data?.message || fallback;
}

/**
 * 1. GET /api/v1/marketplace/categories
 * Public endpoint returning active categories ordered by sort_order.
 */
export async function getMarketplaceCategories() {
    const res = await request('/marketplace/categories', {
        method: 'GET',
        skipAuth: true,
        skipAuthRedirect: true,
    });
    return unwrapApiResponse(res);
}

/**
 * 2. GET /api/v1/marketplace/strategies
 * Optional Bearer auth: attaches token when logged in so `is_requested` and
 * `my_requests` populate automatically.
 * When `only_my_requests` is true, Bearer auth is required (allows token refresh).
 *
 * Supported params:
 * - slug
 * - category_id
 * - search
 * - meta_no_required (boolean)
 * - sort ('newest' | 'name_asc' | 'price_asc' | 'price_desc')
 * - only_my_requests (boolean)
 * - page (number)
 * - limit (number)
 */
export async function getMarketplaceStrategies(params = {}) {
    const {
        slug,
        category_id,
        search,
        meta_no_required,
        sort,
        only_my_requests,
        page,
        limit,
    } = params;

    const query = buildQueryString({
        slug,
        category_id,
        search: typeof search === 'string' ? search.trim() : undefined,
        meta_no_required: typeof meta_no_required === 'boolean' ? meta_no_required : undefined,
        sort,
        only_my_requests: only_my_requests ? true : undefined,
        page,
        limit,
    });

    const isProtectedQuery = Boolean(only_my_requests);
    const res = await request(`/marketplace/strategies${query}`, {
        method: 'GET',
        skipAuthRedirect: !isProtectedQuery,
    });
    return unwrapApiResponse(res);
}

/**
 * Fetch a single strategy by slug using GET /api/v1/marketplace/strategies?slug=...
 * Handles array, paginated object, or direct object responses cleanly.
 */
export async function getMarketplaceStrategyBySlug(slug) {
    if (!slug) return null;
    const data = await getMarketplaceStrategies({ slug: String(slug).trim() });
    if (!data) return null;
    if (Array.isArray(data)) {
        return data.find((item) => item?.slug === slug) || data[0] || null;
    }
    if (Array.isArray(data.items)) {
        return data.items.find((item) => item?.slug === slug) || data.items[0] || null;
    }
    if (typeof data === 'object' && (data.id || data.slug)) {
        return data;
    }
    return null;
}

/**
 * 3. POST /api/v1/marketplace/requests?strategy_id={strategy_id}
 * Requires Bearer auth.
 * Query: strategy_id (required UUID)
 * JSON body: ONLY { email } matching the signed-in account.
 */
export async function submitMarketplaceRequest({ strategy_id, email }) {
    const trimmedEmail = typeof email === 'string' ? email.trim() : '';
    const query = buildQueryString({ strategy_id });
    const res = await request(`/marketplace/requests${query}`, {
        method: 'POST',
        body: JSON.stringify({ email: trimmedEmail }),
    });
    return unwrapApiResponse(res);
}
