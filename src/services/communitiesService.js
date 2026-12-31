import { safeFetchJson } from '@/lib/serverFetch';
import { request, getAuthHeaders } from '@/lib/apiClient';

const CACHE_TTL_MS = 60 * 1000;
const STATUS_CACHE_TTL_MS = 30 * 1000;

let cachedCommunities = null;
let cachedAt = 0;
let inflightRequest = null;

let cachedStatus = null;
let cachedStatusAt = 0;
let cachedStatusToken = null;

function getCurrentAccessToken() {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem('access_token') || null;
  } catch {
    return null;
  }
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
 * Fetch the logged-in user's Telegram community linking & membership status.
 * Endpoint: GET /api/v1/communities/status?refresh=false|true
 *
 * @param {boolean} refresh - When true, bypasses cache and checks Telegram live.
 * @returns {Promise<{
 *   is_telegram_linked: boolean,
 *   telegram_chat_id: number | null,
 *   connect_deep_link: string | null,
 *   channels: Array<{ slug: string, channel_name: string, invite_url: string | null, joined: boolean, member_status: string }>,
 *   joined_channels: string[]
 * }>}
 */
export async function fetchCommunitiesStatus(refresh = false) {
  const now = Date.now();
  const currentToken = getCurrentAccessToken();
  const isSameUser = cachedStatusToken === currentToken;
  if (!refresh && cachedStatus && isSameUser && now - cachedStatusAt < STATUS_CACHE_TTL_MS) {
    return cachedStatus;
  }

  const query = refresh ? 'true' : 'false';
  const json = await request(`/communities/status?refresh=${query}`, {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  const raw = json?.data ?? json ?? {};
  const normalized = {
    is_telegram_linked: typeof raw.is_telegram_linked === 'boolean' ? raw.is_telegram_linked : null,
    telegram_chat_id: raw.telegram_chat_id ?? null,
    connect_deep_link: raw.connect_deep_link ?? null,
    channels: Array.isArray(raw.channels) ? raw.channels : [],
    joined_channels: Array.isArray(raw.joined_channels) ? raw.joined_channels : [],
  };

  cachedStatus = normalized;
  cachedStatusAt = Date.now();
  cachedStatusToken = currentToken;
  return normalized;
}

/** Clear the short-lived client-side community status cache. */
export function clearCommunityStatusCache() {
  cachedStatus = null;
  cachedStatusAt = 0;
  cachedStatusToken = null;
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
 * Return true if any required channel has `joined === null` (verification inconclusive / failed).
 */
export function hasUnverifiedChannels(status, requiredSlugs) {
  const requiredChannels = filterRequiredChannels(status, requiredSlugs);
  return requiredChannels.some((c) => c?.joined === null);
}

/**
 * Single source of truth for whether the user meets the Telegram community requirement.
 * Strict 3-state handling:
 * - `joined === true`  -> allowed
 * - `joined === false` -> blocked (show Join popup)
 * - `joined === null`  -> blocked (show Retry verification)
 */
export function hasChannelAccess(status, requiredSlugs) {
  if (!status || status.is_telegram_linked === false) return false;
  const requiredChannels = filterRequiredChannels(status, requiredSlugs);
  const slugs = normalizeRequiredSlugs(requiredSlugs);

  if (slugs.length > 0) {
    const joinedSet = new Set(Array.isArray(status.joined_channels) ? status.joined_channels : []);
    return slugs.every((slug) => {
      const target = requiredChannels.find((c) => c?.slug === slug);
      if (target) {
        return target.joined === true;
      }
      return joinedSet.has(slug);
    });
  }

  if (requiredChannels.length === 0) return false;
  return requiredChannels.every((c) => c?.joined === true);
}
