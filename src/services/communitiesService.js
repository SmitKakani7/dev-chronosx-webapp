import { safeFetchJson } from '@/lib/serverFetch';

const CACHE_TTL_MS = 60 * 1000;

let cachedCommunities = null;
let cachedAt = 0;
let inflightRequest = null;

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
