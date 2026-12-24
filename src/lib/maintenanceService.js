let cachedStatus = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 10000; // 10 seconds cache to prevent connection thrashing

/**
 * Checks if the platform is currently under maintenance.
 * Reads maintenance status from the backend API (`GET /api/v1/system/maintenance`).
 */
export async function getMaintenanceStatus(force = false) {
  const now = Date.now();
  if (!force && cachedStatus && now - lastFetchTime < CACHE_TTL_MS) {
    return cachedStatus;
  }

  const isEnvActive =
    process.env.MAINTENANCE_MODE === 'true' ||
    process.env.NEXT_PUBLIC_MAINTENANCE_MODE === 'true';

  let isBackendMaintenance = false;

  try {
    const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || '').replace(/\/+$/, '');
    if (backendUrl) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(`${backendUrl}/api/v1/system/maintenance`, {
          cache: 'no-store',
          signal: controller.signal,
          headers: {
            accept: 'application/json',
            'ngrok-skip-browser-warning': 'true',
          },
        });
        if (res.ok) {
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
  }

  const isActive = isEnvActive || isBackendMaintenance;

  cachedStatus = {
    isActive,
    isEnvActive,
    isBackendMaintenance,
    timestamp: now
  };

  lastFetchTime = now;
  return cachedStatus;
}

