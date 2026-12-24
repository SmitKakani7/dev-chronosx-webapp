let cachedStatus = null;
let lastFetchTime = 0;
let inFlightPromise = null;
const CACHE_TTL_MS = 30000; // 30 seconds cache to prevent connection thrashing
const FETCH_TIMEOUT_MS = 1500;

async function fetchMaintenanceFromBackend() {
  const isEnvActive =
    process.env.MAINTENANCE_MODE === 'true' ||
    process.env.NEXT_PUBLIC_MAINTENANCE_MODE === 'true';

  let isBackendMaintenance = false;

  try {
    const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
    if (backendUrl) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
      try {
        const res = await fetch(`${backendUrl}/api/v1/system/maintenance`, {
          cache: 'no-store',
          signal: controller.signal,
          headers: {
            accept: 'application/json',
            'ngrok-skip-browser-warning': 'true',
          },
        });
        if (!res.ok) {
          // Preserve previous known state on upstream HTTP failure (e.g. 500/502/503)
          if (cachedStatus) {
            lastFetchTime = Date.now();
            return cachedStatus;
          }
        } else {
          const json = await res.json().catch(() => null);
          const payload = json?.data ?? json;
          if (payload && typeof payload.is_maintenance === 'boolean') {
            isBackendMaintenance = payload.is_maintenance;
          } else if (typeof json?.is_maintenance === 'boolean') {
            isBackendMaintenance = json.is_maintenance;
          }
        }
      } finally {
        clearTimeout(timeoutId);
      }
    }
  } catch (err) {
    console.warn('[MaintenanceService] Error checking backend maintenance status:', err?.message || err);
    // Preserve previous known state if available on transient failure
    if (cachedStatus) {
      lastFetchTime = Date.now();
      return cachedStatus;
    }
  }

  const now = Date.now();
  const status = {
    isActive: isEnvActive || isBackendMaintenance,
    isEnvActive,
    isBackendMaintenance,
    timestamp: now,
  };

  cachedStatus = status;
  lastFetchTime = now;
  return status;
}

/**
 * Checks if the platform is currently under maintenance.
 * Uses stale-while-revalidate caching so page navigation is never blocked
 * by slow or unreachable backend checks.
 */
export async function getMaintenanceStatus(force = false) {
  const now = Date.now();

  if (!force && cachedStatus) {
    if (now - lastFetchTime >= CACHE_TTL_MS && !inFlightPromise) {
      // Refresh in background without blocking the incoming navigation request
      inFlightPromise = fetchMaintenanceFromBackend().finally(() => {
        inFlightPromise = null;
      });
    }
    return cachedStatus;
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  inFlightPromise = fetchMaintenanceFromBackend().finally(() => {
    inFlightPromise = null;
  });

  return inFlightPromise;
}

