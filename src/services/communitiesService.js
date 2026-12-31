import { safeFetchJson } from '@/lib/serverFetch';
import { request, getAuthHeaders } from '@/lib/apiClient';
import {
  normalizeTelegramLoginChallenge,
  isTelegramChallengeValid,
} from '@/lib/telegramLoginSdk';

const CACHE_TTL_MS = 60 * 1000;
const STATUS_CACHE_TTL_MS = 30 * 1000;

let cachedCommunities = null;
let cachedAt = 0;
let inflightRequest = null;

let cachedStatus = null;
let cachedStatusAt = 0;
let cachedStatusToken = null;
let inflightStatusRequest = null;
let inflightIncludesChallenge = false;

if (typeof window !== 'undefined') {
  window.addEventListener('auth:logout', () => {
    clearCommunityStatusCache();
  });
}

/** Read the current website bearer token from localStorage. */
export function getCurrentAccessToken() {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('access_token') || null;
  } catch {
    return null;
  }
}

/** Extract a backend error code from apiClient error shapes. */
export function getApiErrorCode(err) {
  return (
    err?.data?.error_code ||
    err?.data?.code ||
    err?.data?.detail?.error_code ||
    err?.detail?.error_code ||
    null
  );
}

/** Build the public landing-page communities endpoint without a trailing slash. */
export function getCommunitiesUrl() {
  const baseUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
  return baseUrl ? `${baseUrl}/api/v1/communities` : '';
}

function normalizeCommunities(payload) {
  const items = Array.isArray(payload?.data) ? payload.data : [];
  return items.filter((item) => item && item.is_active !== false);
}

/**
 * Server-side cached fetch for active landing-page community cards.
 * Uses a 60s in-memory TTL + in-flight deduplication + Next.js revalidate
 * to stay well within the backend's 100 req/min per-IP limit.
 */
export async function fetchActiveCommunities() {
  const url = getCommunitiesUrl();
  if (!url) return [];

  const now = Date.now();
  if (cachedCommunities !== null && now - cachedAt < CACHE_TTL_MS) {
    return cachedCommunities;
  }

  if (inflightRequest) {
    return inflightRequest;
  }

  inflightRequest = safeFetchJson(url, {
    timeoutMs: 4500,
    headers: {
      'ngrok-skip-browser-warning': 'true',
    },
    next: { revalidate: 60 },
  })
    .then((result) => {
      if (result.ok) {
        const list = normalizeCommunities(result.data);
        cachedCommunities = list;
        cachedAt = Date.now();
        return list;
      }
      return cachedCommunities ?? [];
    })
    .catch(() => cachedCommunities ?? [])
    .finally(() => {
      inflightRequest = null;
    });

  return inflightRequest;
}

/** Refresh the community cards on the client. A failed refresh returns null. */
export async function fetchActiveCommunitiesClient() {
  const url = getCommunitiesUrl();
  if (!url) return null;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
      },
    });
    if (!res.ok) return null;
    const json = await res.json();
    return Array.isArray(json?.data) ? normalizeCommunities(json) : null;
  } catch {
    return null;
  }
}

/**
 * Fetch the logged-in user's Telegram linking & channel membership status.
 * - Gate open / challenge refresh: `GET /api/v1/communities/status?telegram_login=true`
 * - Membership check / post-link refetch: `GET /api/v1/communities/status`
 *
 * Scoped strictly to the current website bearer token and coalesces concurrent calls.
 */
export async function fetchCommunitiesStatus(options = {}) {
  const { requestLoginChallenge = false, forceRefresh = false } =
    typeof options === 'boolean' ? { forceRefresh: options } : options;

  const now = Date.now();
  const currentToken = getCurrentAccessToken();
  const isSameUser = cachedStatusToken === currentToken;
  if (!isSameUser) {
    clearCommunityStatusCache();
  }

  const cachedChallengeOk =
    !requestLoginChallenge ||
    cachedStatus?.telegram_linked !== false ||
    isTelegramChallengeValid(cachedStatus?.telegram_login, now);

  if (
    !forceRefresh &&
    cachedStatus &&
    isSameUser &&
    cachedChallengeOk &&
    now - cachedStatusAt < STATUS_CACHE_TTL_MS
  ) {
    return cachedStatus;
  }

  if (
    inflightStatusRequest &&
    isSameUser &&
    (!requestLoginChallenge || inflightIncludesChallenge)
  ) {
    return inflightStatusRequest;
  }

  const endpoint = requestLoginChallenge
    ? '/communities/status?telegram_login=true'
    : '/communities/status';

  const requestToken = currentToken;
  inflightIncludesChallenge = Boolean(requestLoginChallenge);

  const nextPromise = request(endpoint, {
    method: 'GET',
    headers: getAuthHeaders(),
  })
    .then((json) => {
      const raw = json?.data ?? json ?? {};
      const normalized = {
        telegram_linked: typeof raw.telegram_linked === 'boolean' ? raw.telegram_linked : null,
        telegram_login: normalizeTelegramLoginChallenge(raw.telegram_login),
        channels: Array.isArray(raw.channels) ? raw.channels : [],
      };
      // Only cache if the website account has not switched while the request was in flight.
      if (getCurrentAccessToken() === requestToken) {
        cachedStatus = normalized;
        cachedStatusAt = Date.now();
        cachedStatusToken = requestToken;
      }
      return normalized;
    })
    .finally(() => {
      if (inflightStatusRequest === nextPromise) {
        inflightStatusRequest = null;
        inflightIncludesChallenge = false;
      }
    });

  inflightStatusRequest = nextPromise;
  return nextPromise;
}

/**
 * Link the signed-in website account to Telegram using the SDK's `id_token`.
 * Endpoint: POST /api/v1/communities/telegram/link
 * Body contains only `{ id_token }`. Never logs or puts `id_token` in URLs.
 */
export async function linkTelegramWithIdToken(idToken, expectedAccessToken) {
  const token = typeof expectedAccessToken === 'string' ? expectedAccessToken : getCurrentAccessToken();
  const headers = {
    ...getAuthHeaders(),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const json = await request('/communities/telegram/link', {
    method: 'POST',
    headers,
    body: JSON.stringify({ id_token: idToken }),
  });

  return json?.data ?? json ?? {};
}

/** Clear the short-lived client-side community status cache. */
export function clearCommunityStatusCache() {
  cachedStatus = null;
  cachedStatusAt = 0;
  cachedStatusToken = null;
  inflightStatusRequest = null;
  inflightIncludesChallenge = false;
}

/**
 * Normalize a single slug, array of slugs, or empty value into a clean slug array.
 */
function normalizeRequiredSlugs(requiredSlugs) {
  if (!requiredSlugs) return [];
  const list = Array.isArray(requiredSlugs) ? requiredSlugs : [requiredSlugs];
  return list.map((s) => String(s || '').trim()).filter(Boolean);
}

/**
 * Return the channel objects from API status that match `requiredSlugs`.
 * - Single slug (e.g. 'intelligence') -> [matchingChannel]
 * - Multiple slugs (e.g. ['academy', 'intelligence']) -> matching channels
 * - Empty / omitted -> all channels returned by backend
 */
export function filterRequiredChannels(status, requiredSlugs) {
  const channels = Array.isArray(status?.channels) ? status.channels : [];
  const slugs = normalizeRequiredSlugs(requiredSlugs);
  if (slugs.length === 0) return channels;
  return channels.filter((c) => slugs.includes(c?.slug));
}

/**
 * Return true if any explicitly required channel slug is missing from `status.channels`.
 */
export function hasMissingRequiredChannels(status, requiredSlugs) {
  const channels = Array.isArray(status?.channels) ? status.channels : [];
  const slugs = normalizeRequiredSlugs(requiredSlugs);
  if (slugs.length === 0) return channels.length === 0;
  return slugs.some((slug) => !channels.some((c) => c?.slug === slug));
}

/**
 * Single source of truth for whether the user meets the Telegram community requirement.
 * Strict rules per backend contract:
 * - `joined === true` (and `telegram_linked !== false`) -> allowed
 * - `joined === false`                                  -> blocked (Link Telegram or Join Channel)
 * - missing channel / loading / non-boolean `joined`    -> blocked (pending / retry)
 */
export function hasChannelAccess(status, requiredSlugs) {
  if (!status || status.telegram_linked === false) return false;
  if (hasMissingRequiredChannels(status, requiredSlugs)) return false;
  const requiredChannels = filterRequiredChannels(status, requiredSlugs);
  return requiredChannels.every((c) => c?.joined === true);
}
