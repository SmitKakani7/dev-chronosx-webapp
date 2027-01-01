'use client';

const RETURN_ROUTE_STORAGE_KEY = 'telegram_link_return_route';
const POST_LINK_CHECK_KEY = 'telegram_link_post_check';

const KNOWN_LOCALES = new Set([
  'en', 'english',
  'ar', 'arabic',
  'ary', 'darija', 'moroccan', 'moroccan-arabic',
  'es', 'spanish', 'espanol',
  'ru', 'russian',
  'zh', 'chinese', 'mandarin',
  'vi', 'vietnamese',
  'id', 'indonesian',
  'fil', 'filipino', 'tagalog', 'ph',
  'th', 'thai',
  'ms', 'malay', 'melayu',
  'km', 'khmer', 'cambodian',
]);

// Known signed-in app route prefixes (matches proxy.js PROTECTED_PREFIXES minus onboarding/auth routes).
const KNOWN_APP_PREFIXES = [
  '/dashboard',
  '/lunar-arena',
  '/marketplace',
  '/ea-marketplace',
  '/risk-management',
  '/chart-scanner',
  '/trade-advisor',
  '/ai-trade-advisor',
  '/market-assistant',
  '/signal-terminal',
  '/strategy-core',
  '/trading-signal',
  '/ai-trading-signal',
  '/strategy-signal',
  '/predefined-strategies',
  '/strategy-studio',
  '/my-bots',
  '/bot-builder',
  '/manual-bot-builder',
  '/bot-library',
  '/browse-bots',
  '/backtest',
  '/calendar',
  '/calculator',
  '/news',
  '/credit-history',
  '/subscription-plans',
  '/brokers',
  '/affiliate',
  '/communities',
  '/support',
  '/technical-support',
  '/profile',
  '/settings',
  '/my-recorded-classes',
  '/admin',
];

const BLOCKED_RETURN_PREFIXES = [
  '/onboarding',
  '/steper',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

function hashString(input) {
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = ((hash << 5) + hash) ^ input.charCodeAt(i);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Derive a non-sensitive identifier scoped to the current signed-in website user.
 * Uses stored user id when available, or a short hash of the access token as fallback
 * so raw bearer tokens are never copied into extra storage keys.
 */
function getCurrentUserScopeKey() {
  if (typeof window === 'undefined') return null;
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser && rawUser !== 'undefined' && rawUser !== 'null') {
      const parsed = JSON.parse(rawUser);
      const id = parsed?.id || parsed?.user_id;
      if (id && id !== 'undefined' && id !== 'null') {
        return `uid:${String(id)}`;
      }
    }
    const standalone = localStorage.getItem('user_id');
    if (standalone && standalone !== 'undefined' && standalone !== 'null') {
      return `uid:${String(standalone)}`;
    }
    const token = localStorage.getItem('access_token');
    if (token) {
      return `tok:${hashString(token)}`;
    }
  } catch { /* ignore storage errors */ }
  return null;
}

function stripOptionalLocalePrefix(pathname) {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return '/';
  if (KNOWN_LOCALES.has(segments[0].toLowerCase())) {
    const rest = segments.slice(1);
    return rest.length > 0 ? `/${rest.join('/')}` : '/';
  }
  return pathname;
}

/**
 * Validate that a candidate return location is a same-origin, known signed-in app route
 * and cannot create a return loop back to onboarding or auth screens.
 */
export function validateSameOriginReturnRoute(candidate, fallback = '/dashboard') {
  if (typeof window === 'undefined') return fallback;
  if (typeof candidate !== 'string' || !candidate.startsWith('/') || candidate.startsWith('//')) {
    return fallback;
  }

  try {
    const parsed = new URL(candidate, window.location.origin);
    if (parsed.origin !== window.location.origin) {
      return fallback;
    }

    const cleanPath = stripOptionalLocalePrefix(parsed.pathname);
    const isBlocked = BLOCKED_RETURN_PREFIXES.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    );
    if (isBlocked) return fallback;

    const isKnownRoute = KNOWN_APP_PREFIXES.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    );
    if (!isKnownRoute) return fallback;

    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}

/**
 * Save the current same-origin app route in same-tab sessionStorage, scoped to the signed-in user.
 */
export function saveTelegramLinkReturnRoute(route) {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  const userKey = getCurrentUserScopeKey();
  if (!userKey) return;

  const candidate =
    typeof route === 'string'
      ? route
      : `${window.location.pathname}${window.location.search}`;
  const validatedRoute = validateSameOriginReturnRoute(candidate, '/dashboard');

  try {
    sessionStorage.setItem(
      RETURN_ROUTE_STORAGE_KEY,
      JSON.stringify({ route: validatedRoute, userKey, savedAt: Date.now() })
    );
  } catch { /* ignore storage errors */ }
}

/**
 * Read the saved return location without deleting it (so refreshes during linking preserve it).
 * If the signed-in user changed, clears the stale entry and returns the fallback.
 */
export function getTelegramLinkReturnRoute(fallback = '/dashboard') {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return fallback;
  try {
    const raw = sessionStorage.getItem(RETURN_ROUTE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const currentUserKey = getCurrentUserScopeKey();
    if (!currentUserKey || !parsed?.userKey || parsed.userKey !== currentUserKey) {
      sessionStorage.removeItem(RETURN_ROUTE_STORAGE_KEY);
      return fallback;
    }
    return validateSameOriginReturnRoute(parsed.route, fallback);
  } catch {
    clearTelegramLinkReturnRoute();
    return fallback;
  }
}

/** Clear the saved return location from same-tab sessionStorage. */
export function clearTelegramLinkReturnRoute() {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(RETURN_ROUTE_STORAGE_KEY);
  } catch { /* ignore */ }
}

/** Mark that the next page check after returning from Telegram linking should bypass cache. */
export function markTelegramPostLinkCheck() {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(POST_LINK_CHECK_KEY, '1');
  } catch { /* ignore */ }
}

/** Consume the post-link fresh-check flag. */
export function consumeTelegramPostLinkCheck() {
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return false;
  try {
    const flag = sessionStorage.getItem(POST_LINK_CHECK_KEY) === '1';
    if (flag) sessionStorage.removeItem(POST_LINK_CHECK_KEY);
    return flag;
  } catch {
    return false;
  }
}

export function clearTelegramLinkStorage() {
  clearTelegramLinkReturnRoute();
  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.removeItem(POST_LINK_CHECK_KEY);
  } catch { /* ignore */ }
}
