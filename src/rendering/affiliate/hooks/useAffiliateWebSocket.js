'use client';

import { useEffect, useRef, useCallback } from 'react';
import { toast } from '@/components/toast';
import { normalizeWsBase } from '@/lib/socketHelpers';
import { useTabPermission } from '@/lib/useTabPermission';

/**
 * Custom hook to handle real-time affiliate WebSocket events
 * Endpoint: /api/v1/ws/notifications?token=<JWT> (category: "affiliate")
 */
export function useAffiliateWebSocket({
    onReferralJoined,
    onPlanPurchased,
    onFirstDeposit,
    onCommissionReceived,
    onCommissionReleased,
    onWithdrawalApproved,
    onWithdrawalRejected,
    onRefreshAll
} = {}) {
    const hasNotificationsPermission = useTabPermission('notifications');
    const wsRef = useRef(null);
    const reconnectTimerRef = useRef(null);
    const isUnmountedRef = useRef(false);
    const processedEventsRef = useRef(new Set());

    const getWsUrl = useCallback(() => {
        let token = '';
        if (typeof window !== 'undefined') {
            token = localStorage.getItem('access_token') || localStorage.getItem('token') || '';
            if (!token && typeof document !== 'undefined') {
                const match = document.cookie.match(/(?:^|;\s*)(?:auth_token|access_token)=([^;]*)/);
                if (match) token = decodeURIComponent(match[1]);
            }
        }

        const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
        const proto = isHttps ? 'wss:' : 'ws:';
        const envWs = process.env.NEXT_PUBLIC_WS_URL || process.env.NEXT_PUBLIC_WS_LIVE_URL;
        let base = '';

        if (envWs) {
            base = normalizeWsBase(envWs);
            if (isHttps && base.startsWith('ws://')) {
                base = base.replace(/^ws:\/\//, 'wss://');
            }
        } else if (process.env.NEXT_PUBLIC_BACKEND_URL) {
            const host = process.env.NEXT_PUBLIC_BACKEND_URL.replace(/^https?:\/\//, '').replace(/\/+$/, '');
            base = `${proto}//${host}/api/v1/ws`;
        } else if (typeof window !== 'undefined') {
            base = `${proto}//${window.location.host}/api/v1/ws`;
        }

        const cleanBase = base.replace(/\/+$/, '');
        const endpoint = cleanBase.endsWith('/notifications') ? cleanBase : `${cleanBase}/notifications`;
        return token ? `${endpoint}?token=${encodeURIComponent(token)}` : endpoint;
    }, []);

    const handleAffiliateEvent = useCallback((eventData) => {
        if (!eventData || typeof eventData !== 'object') return;
        const category = String(eventData.category || '').toLowerCase();
        if (category !== 'affiliate') return;

        const eventType = String(eventData.event_type || eventData.type || '').toLowerCase();
        const payload = eventData.data || eventData.payload || {};

        // Unique signature to avoid duplicate toasts on reconnect/replays
        const eventId = eventData.id || eventData.notification_id || payload.id;
        const eventSig = eventId 
            ? `${eventType}_${eventId}` 
            : `${eventType}_${payload.email || payload.user_id || payload.amount || ''}_${payload.created_at || payload.joined_at || ''}`;

        if (processedEventsRef.current.has(eventSig)) {
            return;
        }
        processedEventsRef.current.add(eventSig);

        // Keep set bounded
        if (processedEventsRef.current.size > 200) {
            const firstKey = processedEventsRef.current.values().next().value;
            processedEventsRef.current.delete(firstKey);
        }

        // Only show toast notifications if notifications are ENABLED in the admin panel
        const shouldShowToast = hasNotificationsPermission !== false;

        switch (eventType) {
            case 'referral_joined':
                if (shouldShowToast) {
                    toast.info(`🎉 New Referral: ${payload.email || 'A new trader'} joined through your link!`);
                }
                onReferralJoined?.(payload);
                break;

            case 'plan_purchased':
                if (shouldShowToast) {
                    toast.success(`✨ Plan Purchased: A referred trader bought ${payload.plan_name || 'a subscription'}!`);
                }
                onPlanPurchased?.(payload);
                break;

            case 'first_deposit':
                if (shouldShowToast) {
                    toast.success(`💎 First Deposit: A referred trader funded their account!`);
                }
                onFirstDeposit?.(payload);
                break;

            case 'commission_received':
                {
                    const amt = Number(payload.commission_amount ?? payload.amount ?? 0).toFixed(2);
                    if (shouldShowToast) {
                        toast.success(`💰 Commission Credited: +$${amt} has been added to your balance!`);
                    }
                    onCommissionReceived?.(payload);
                }
                break;

            case 'commission_released':
                {
                    const totalReleased = Number(payload.total_released ?? payload.amount ?? 0).toFixed(2);
                    const count = payload.count ? `${payload.count} ` : '';
                    if (shouldShowToast) {
                        toast.success(`🚀 Congratulations! ${count}held commissions totalling $${totalReleased} are now released!`);
                    }
                    onCommissionReleased?.(payload);
                    onRefreshAll?.();
                }
                break;

            case 'withdrawal_approved':
                {
                    const amt = Number(payload.amount ?? 0).toFixed(2);
                    const coin = payload.crypto_currency || payload.asset || 'USDT';
                    if (shouldShowToast) {
                        toast.success(`✅ Withdrawal Approved: $${amt} ${coin} has been processed.`);
                    }
                    onWithdrawalApproved?.(payload);
                }
                break;

            case 'withdrawal_rejected':
                {
                    const reason = payload.rejection_reason || payload.reason || 'Withdrawal rejected';
                    if (shouldShowToast) {
                        toast.error(`❌ Withdrawal Rejected: ${reason}`);
                    }
                    onWithdrawalRejected?.(payload);
                }
                break;

            default:
                break;
        }
    }, [
        hasNotificationsPermission,
        onReferralJoined,
        onPlanPurchased,
        onFirstDeposit,
        onCommissionReceived,
        onCommissionReleased,
        onWithdrawalApproved,
        onWithdrawalRejected,
        onRefreshAll
    ]);

    useEffect(() => {
        isUnmountedRef.current = false;

        const connect = () => {
            if (isUnmountedRef.current) return;
            const url = getWsUrl();
            if (!url) return;

            try {
                const ws = new WebSocket(url);
                wsRef.current = ws;

                ws.onmessage = (event) => {
                    try {
                        const parsed = JSON.parse(event.data);
                        handleAffiliateEvent(parsed);
                    } catch (_) {}
                };

                ws.onclose = () => {
                    if (!isUnmountedRef.current) {
                        reconnectTimerRef.current = setTimeout(connect, 5000);
                    }
                };

                ws.onerror = () => {
                    try { ws.close(); } catch (_) {}
                };
            } catch (_) {}
        };

        connect();

        return () => {
            isUnmountedRef.current = true;
            if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
            if (wsRef.current) {
                try { wsRef.current.close(); } catch (_) {}
            }
        };
    }, [getWsUrl, handleAffiliateEvent]);
}

