'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { hasSession } from '@/services/recordedClasses/client';
import { PAYMENT_POLL_LIMIT_MS, PAYMENT_POLL_MS } from '../constants';

/**
 * Handle the return from checkout (?payment_status=success|failed&order_id=...).
 * Payment is only trusted once the server reports the enrollment as active.
 *
 * @param {() => Promise<object|null>} refreshClass Reloads the class page data.
 * @param {(cls: object) => void} [onConfirmed] Called once the enrollment is active.
 * @returns state: null | 'login' | 'confirming' | 'confirmed' | 'delayed' | 'failed'
 */
export function usePaymentReturn(refreshClass, onConfirmed) {
    const searchParams = useSearchParams();
    const paymentStatus = searchParams.get('payment_status');
    const [orderId] = useState(() => searchParams.get('order_id') || '');
    const [state, setState] = useState(null);
    const onConfirmedRef = useRef(onConfirmed);
    useEffect(() => { onConfirmedRef.current = onConfirmed; });

    const clearQuery = useCallback(() => {
        const params = new URLSearchParams(window.location.search);
        params.delete('payment_status');
        params.delete('order_id');
        const query = params.toString();
        window.history.replaceState(null, '', query ? `?${query}` : window.location.pathname);
    }, []);

    useEffect(() => {
        if (paymentStatus === 'failed') {
            setState('failed');
            return undefined;
        }
        if (paymentStatus !== 'success') return undefined;
        if (!hasSession()) {
            setState('login');
            return undefined;
        }

        setState('confirming');
        const startedAt = Date.now();
        let timer = null;
        let stopped = false;

        const poll = async () => {
            const cls = await refreshClass();
            if (stopped) return;
            if (cls?.enrollment_status === 'active') {
                setState('confirmed');
                clearQuery();
                onConfirmedRef.current?.(cls);
            } else if (Date.now() - startedAt >= PAYMENT_POLL_LIMIT_MS) {
                setState('delayed');
            } else {
                timer = setTimeout(poll, PAYMENT_POLL_MS);
            }
        };
        poll();

        return () => {
            stopped = true;
            clearTimeout(timer);
        };
    }, [paymentStatus, refreshClass, clearQuery]);

    const dismiss = useCallback(() => {
        setState(null);
        clearQuery();
    }, [clearQuery]);

    return { state, orderId, dismiss };
}
