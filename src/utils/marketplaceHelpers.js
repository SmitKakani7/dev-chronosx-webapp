import DOMPurify from 'dompurify';

/**
 * Clean fallback cover SVG (Lunar Wolf Obsidian + Ice Cyan theme) when image_url is null or fails to load.
 */
export const STRATEGY_FALLBACK_IMAGE =
    "data:image/svg+xml;charset=UTF-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 450'%3E%3Cdefs%3E%3ClinearGradient id='bg' x1='0%25' y1='0%25' x2='100%25' y2='100%25'%3E%3Cstop offset='0%25' stop-color='%230a111a'/%3E%3Cstop offset='50%25' stop-color='%230f203b'/%3E%3Cstop offset='100%25' stop-color='%23040709'/%3E%3C/linearGradient%3E%3CradialGradient id='glow' cx='50%25' cy='45%25' r='50%25'%3E%3Cstop offset='0%25' stop-color='%2300b7ff' stop-opacity='0.22'/%3E%3Cstop offset='100%25' stop-color='%2300b7ff' stop-opacity='0'/%3E%3C/radialGradient%3E%3C/defs%3E%3Crect width='800' height='450' fill='url(%23bg)'/%3E%3Crect width='800' height='450' fill='url(%23glow)'/%3E%3Cg fill='none' stroke='%2300b7ff' stroke-opacity='0.35' stroke-width='2'%3E%3Crect x='330' y='140' width='140' height='140' rx='24'/%3E%3Crect x='362' y='172' width='76' height='76' rx='12' stroke-opacity='0.65'/%3E%3Cpath d='M382 210h12l8-18 8 36 8-18h10' stroke='%236bc5e0' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/g%3E%3Ctext x='400' y='325' text-anchor='middle' fill='%2397d5ff' fill-opacity='0.75' font-family='Roboto,Arial,sans-serif' font-size='18' font-weight='500' letter-spacing='3'%3ELUNAR WOLF EA%3C/text%3E%3C/svg%3E";

/**
 * Price range filter presets (used alongside real plan final_price values).
 */
export const PRICE_RANGE_OPTIONS = [
    { value: 'all', label: 'All Prices' },
    { value: 'under_200', label: 'Under $200' },
    { value: '200_300', label: '$200 - $300' },
    { value: 'over_300', label: '$300+' },
];

/**
 * Escape HTML characters as a safe SSR fallback before client DOMPurify runs.
 */
function escapeHtml(raw) {
    return String(raw || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Strictly sanitize rich-text HTML descriptions via DOMPurify before rendering.
 */
export function sanitizeStrategyHtml(html) {
    if (!html || typeof html !== 'string') return '';
    if (typeof window === 'undefined') {
        return escapeHtml(html);
    }

    return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [
            'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
            'p', 'br', 'hr',
            'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark', 'small', 'sub', 'sup',
            'ul', 'ol', 'li',
            'blockquote', 'pre', 'code',
            'a', 'span', 'div',
            'table', 'thead', 'tbody', 'tr', 'th', 'td',
            'img',
        ],
        ALLOWED_ATTR: [
            'href', 'target', 'rel', 'title',
            'src', 'alt', 'width', 'height',
            'colspan', 'rowspan',
        ],
        ALLOW_DATA_ATTR: false,
        FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form', 'input'],
        FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'style'],
    });
}

/**
 * Format numeric price cleanly (e.g. $200 or $199.50).
 */
export function formatMarketplacePrice(value, { forceDecimals = false } = {}) {
    const num = Number(value);
    if (!Number.isFinite(num)) return '$0';
    const hasFraction = Math.abs(num % 1) > 0.001;
    const formatted = num.toLocaleString('en-US', {
        minimumFractionDigits: forceDecimals || hasFraction ? 2 : 0,
        maximumFractionDigits: 2,
    });
    return `$${formatted}`;
}

/**
 * Safely compute MRP for a plan (mrp alias or price).
 */
export function getPlanMrp(plan) {
    const mrp = Number(plan?.mrp ?? plan?.price ?? 0);
    return Number.isFinite(mrp) ? mrp : 0;
}

/**
 * Safely compute discount percentage (0..100).
 */
export function getPlanDiscount(plan) {
    const discount = Number(plan?.discount_percent ?? 0);
    if (!Number.isFinite(discount) || discount < 0) return 0;
    return Math.min(100, discount);
}

/**
 * Return DB-computed final_price or compute from MRP and discount_percent.
 */
export function getPlanFinalPrice(plan) {
    if (plan?.final_price !== undefined && plan?.final_price !== null) {
        const num = Number(plan.final_price);
        if (Number.isFinite(num)) return num;
    }
    const mrp = getPlanMrp(plan);
    const discount = getPlanDiscount(plan);
    return Math.max(0, Number((mrp * (1 - discount / 100)).toFixed(2)));
}

/**
 * Sort active plans by sort_order ascending, then by final price ascending.
 */
export function getActiveSortedPlans(strategy) {
    const plans = Array.isArray(strategy?.plans) ? strategy.plans : [];
    return plans
        .filter((p) => p && p.is_active !== false)
        .sort((a, b) => {
            const orderDiff = Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
            if (orderDiff !== 0) return orderDiff;
            return getPlanFinalPrice(a) - getPlanFinalPrice(b);
        });
}

/**
 * Check whether a strategy matches the selected price range chip.
 */
export function matchesPriceRange(strategy, range) {
    if (!range || range === 'all') return true;
    const plans = getActiveSortedPlans(strategy);
    if (plans.length === 0) return false;
    return plans.some((plan) => {
        const price = getPlanFinalPrice(plan);
        if (range === 'under_200') return price < 200;
        if (range === '200_300') return price >= 200 && price <= 300;
        if (range === 'over_300') return price > 300;
        return true;
    });
}

/**
 * Check whether a strategy includes a plan matching the selected duration name.
 */
export function matchesPlanDuration(strategy, durationName) {
    if (!durationName || durationName === 'all') return true;
    const target = durationName.trim().toLowerCase();
    return getActiveSortedPlans(strategy).some(
        (plan) => String(plan.plan_name || '').trim().toLowerCase() === target
    );
}

/**
 * Validate safe http(s) URL.
 */
export function isSafeHttpUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
        const parsed = new URL(rawUrl.trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch (_) {
        return false;
    }
}

/**
 * Convert YouTube URLs (youtu.be, watch?v=, embed/, shorts/) into a safe embed URL.
 * Returns null if URL is not a recognized YouTube link.
 */
export function getYoutubeEmbedUrl(rawUrl) {
    if (!isSafeHttpUrl(rawUrl)) return null;
    try {
        const parsed = new URL(rawUrl.trim());
        const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
        let videoId = '';

        if (host === 'youtu.be') {
            videoId = parsed.pathname.split('/').filter(Boolean)[0] || '';
        } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
            if (parsed.pathname === '/watch') {
                videoId = parsed.searchParams.get('v') || '';
            } else if (parsed.pathname.startsWith('/embed/')) {
                videoId = parsed.pathname.split('/embed/')[1]?.split('/')[0] || '';
            } else if (parsed.pathname.startsWith('/shorts/')) {
                videoId = parsed.pathname.split('/shorts/')[1]?.split('/')[0] || '';
            } else if (parsed.pathname.startsWith('/live/')) {
                videoId = parsed.pathname.split('/live/')[1]?.split('/')[0] || '';
            }
        }

        if (!videoId || !/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) return null;
        return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
    } catch (_) {
        return null;
    }
}

/**
 * Normalize API list / paginated payloads into `{ items, total, page, limit }`.
 */
export function normalizePaginatedResponse(data, defaultLimit = 12) {
    if (Array.isArray(data)) {
        return {
            items: data,
            total: data.length,
            page: 1,
            limit: defaultLimit,
        };
    }
    if (data && typeof data === 'object') {
        const items = Array.isArray(data.items)
            ? data.items
            : Array.isArray(data.strategies)
                ? data.strategies
                : Array.isArray(data.categories)
                    ? data.categories
                    : [];
        return {
            items,
            total: Number.isFinite(Number(data.total)) ? Number(data.total) : items.length,
            page: Number.isFinite(Number(data.page)) ? Number(data.page) : 1,
            limit: Number.isFinite(Number(data.limit)) ? Number(data.limit) : defaultLimit,
        };
    }
    return { items: [], total: 0, page: 1, limit: defaultLimit };
}

/**
 * Flatten `my_requests` across strategies returned by `?only_my_requests=true`.
 * Also supports direct request rows if backend returns flat requests.
 */
export function flattenMyRequests(strategiesOrItems = []) {
    const rows = [];
    const seenIds = new Set();

    strategiesOrItems.forEach((item) => {
        if (!item || typeof item !== 'object') return;
        if (Array.isArray(item.my_requests) && item.my_requests.length > 0) {
            item.my_requests.forEach((req) => {
                const key = req?.id || req?.request_number;
                if (!key || seenIds.has(key)) return;
                seenIds.add(key);
                rows.push({
                    ...req,
                    strategy_name_snapshot: req.strategy_name_snapshot || item.strategy_name || '—',
                    strategy_slug: item.slug || req.strategy?.slug || '',
                    strategy_image: item.image_url || req.strategy?.image_url || null,
                });
            });
        } else if (item.request_number) {
            const key = item.id || item.request_number;
            if (!seenIds.has(key)) {
                seenIds.add(key);
                rows.push({
                    ...item,
                    strategy_slug: item.strategy?.slug || '',
                    strategy_image: item.strategy?.image_url || null,
                });
            }
        }
    });

    return rows.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
}

/**
 * Check if the current browser session has a Bearer access token.
 */
export function isMarketplaceUserLoggedIn() {
    if (typeof window === 'undefined') return false;
    return Boolean(localStorage.getItem('access_token'));
}

/**
 * Format ISO timestamp cleanly for read-only tables.
 */
export function formatMarketplaceDate(isoString) {
    if (!isoString) return '—';
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '—';
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}
