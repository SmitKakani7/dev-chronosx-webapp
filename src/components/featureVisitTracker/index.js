'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { resolveFeatureFromPath, trackFeatureVisit } from '@/lib/featureTracking';

const SESSION_KEY_PREFIX = 'cx_visited_feature_';

export default function FeatureVisitTracker() {
    const pathname = usePathname();
    const lastTrackedRef = useRef(null);

    useEffect(() => {
        const feature = resolveFeatureFromPath(pathname);
        if (!feature) return;

        // Avoid double-firing in React StrictMode on mount
        const routeKey = `${pathname}:${feature}`;
        if (lastTrackedRef.current === routeKey) return;

        // Deduplicate per session
        try {
            const storageKey = `${SESSION_KEY_PREFIX}${feature}`;
            if (sessionStorage.getItem(storageKey) === '1') {
                lastTrackedRef.current = routeKey;
                return;
            }
            sessionStorage.setItem(storageKey, '1');
        } catch {
            // Ignore sessionStorage errors
        }

        lastTrackedRef.current = routeKey;
        trackFeatureVisit(feature, 'visit');
    }, [pathname]);

    return null;
}
