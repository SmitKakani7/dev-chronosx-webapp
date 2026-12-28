'use client';
import { useEffect, useRef } from 'react';
import { BUY_INTENT_PARAM, hasSession } from '@/services/recordedClasses/client';

/** Remove one query parameter from the address bar without a navigation. */
export function removeQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    if (!params.has(name)) return false;
    params.delete(name);
    const query = params.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`);
    return true;
}

/**
 * A visitor who pressed Buy while logged out comes back from login with `?buy=1`.
 * Calls `onBuy` once so the purchase popup opens again without a second click.
 * The parameter is removed straight away, so only the first buy button on the page reacts.
 */
export function useBuyIntent(isEnabled, onBuy) {
    // onBuy is a fresh function each render; keep the latest without re-running the effect.
    const onBuyRef = useRef(onBuy);
    useEffect(() => { onBuyRef.current = onBuy; });

    useEffect(() => {
        if (!isEnabled || !hasSession()) return;
        if (removeQueryParam(BUY_INTENT_PARAM)) onBuyRef.current();
    }, [isEnabled]);
}
