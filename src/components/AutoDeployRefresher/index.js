'use client';

import { useEffect, useRef } from 'react';

/**
 * AutoDeployRefresher
 * 
 * Automatically detects when a new deployment goes live and reloads
 * the browser for all active users so they immediately receive the latest build
 * and never run outdated cached code or encounter ChunkLoadErrors.
 */
export default function AutoDeployRefresher() {
    const initialVersionRef = useRef(null);
    const isReloadingRef = useRef(false);

    useEffect(() => {
        if (process.env.NODE_ENV !== 'production') return;

        const CHECK_INTERVAL_MS = 30000; // Check every 30 seconds
        let isMounted = true;
        let checkingVersion = false;

        const performHardReload = (reason = '') => {
            if (isReloadingRef.current) return;
            isReloadingRef.current = true;

            console.log(`[AutoDeploy] ${reason} -> refreshing to latest deployment...`);

            // Clear CacheStorage to ensure no stale SW/browser caches survive
            if ('caches' in window) {
                try {
                    caches.keys().then((keys) => {
                        return Promise.all(keys.map((k) => caches.delete(k)));
                    }).catch(() => {});
                } catch (_) {}
            }

            // Signal Service Worker to update/skip waiting
            if ('serviceWorker' in navigator) {
                try {
                    navigator.serviceWorker.getRegistrations().then((regs) => {
                        regs.forEach((r) => {
                            if (r.waiting) r.waiting.postMessage({ type: 'SKIP_WAITING' });
                            r.update().catch(() => {});
                        });
                    }).catch(() => {});
                } catch (_) {}
            }

            // Hard reload after brief async cache cleanup
            setTimeout(() => {
                window.location.reload();
            }, 300);
        };

        const checkDeploymentVersion = async () => {
            if (checkingVersion || isReloadingRef.current || !navigator.onLine) return;

            checkingVersion = true;
            try {
                const res = await fetch(`/api/version?_t=${Date.now()}`, {
                    method: 'GET',
                    cache: 'no-store',
                    headers: {
                        'Pragma': 'no-cache',
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                    },
                });

                if (!res.ok) return;
                const data = await res.json();
                const remoteVersion = data?.version;

                if (!remoteVersion || !isMounted) return;

                if (!initialVersionRef.current) {
                    // First check on mount: record the current deployment baseline
                    initialVersionRef.current = remoteVersion;
                } else if (initialVersionRef.current !== remoteVersion) {
                    // New deployment detected!
                    performHardReload(`New version detected (${initialVersionRef.current} -> ${remoteVersion})`);
                }
            } catch (_) {
                // Silently ignore network hiccups
            } finally {
                checkingVersion = false;
            }
        };

        // 1. Initial check baseline
        checkDeploymentVersion();

        // 2. Periodic background polling
        const timer = setInterval(checkDeploymentVersion, CHECK_INTERVAL_MS);

        // 3. Instant check when user switches back to this tab
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                checkDeploymentVersion();
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('focus', checkDeploymentVersion);

        // 4. ChunkLoadError recovery (when new build replaces chunk hashes on server)
        const handleError = (e) => {
            const msg = (e?.message || '').toLowerCase();
            if (msg.includes('chunkloaderror') || msg.includes('loading chunk') || msg.includes('failed to fetch dynamically imported module')) {
                performHardReload('Chunk hash mismatch after deployment');
            }
        };

        const handleUnhandledRejection = (e) => {
            const reasonMsg = (e?.reason?.message || e?.reason?.name || '').toLowerCase();
            if (reasonMsg.includes('chunkloaderror') || reasonMsg.includes('loading chunk') || reasonMsg.includes('failed to fetch dynamically imported module')) {
                performHardReload('ChunkLoadError promise rejection');
            }
        };

        window.addEventListener('error', handleError);
        window.addEventListener('unhandledrejection', handleUnhandledRejection);

        // 5. Service Worker controllerchange listener
        // Track controller state dynamically so the first-time SW claim does not
        // trigger a mid-navigation reload, while later genuine replacements still do.
        const serviceWorker = navigator.serviceWorker;
        let hasController = Boolean(serviceWorker?.controller);
        const handleControllerChange = () => {
            if (!hasController) {
                hasController = true;
                return;
            }
            performHardReload('Service worker updated');
        };
        serviceWorker?.addEventListener('controllerchange', handleControllerChange);

        return () => {
            isMounted = false;
            clearInterval(timer);
            serviceWorker?.removeEventListener('controllerchange', handleControllerChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('focus', checkDeploymentVersion);
            window.removeEventListener('error', handleError);
            window.removeEventListener('unhandledrejection', handleUnhandledRejection);
        };
    }, []);

    return null;
}
