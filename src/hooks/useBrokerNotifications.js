'use client';

import { useEffect, useRef } from 'react';
import { dispatchBrokerStatusRefresh } from '@/services/brokerCreditsService';
import { notifyCreditsUpdated, refreshCreditsFromServer } from '@/lib/credits';
import { toast } from '@/components/toast';

function buildNotificationsWsUrl(token) {
    const rawBase = (process.env.NEXT_PUBLIC_BACKEND_URL || '').trim().replace(/\/+$/, '');
    if (!rawBase || !token) return null;
    try {
        const parsed = new URL(rawBase);
        const wsProtocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${wsProtocol}//${parsed.host}/api/v1/ws/notifications?token=${encodeURIComponent(token)}`;
    } catch (_) {
        const wsBase = rawBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
        return `${wsBase}/api/v1/ws/notifications?token=${encodeURIComponent(token)}`;
    }
}

function normalizeNotificationPayload(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const item = raw.notification || raw.payload || raw;
    if (!item || typeof item !== 'object') return null;

    let dataObj = item.data;
    if (typeof dataObj === 'string') {
        try {
            dataObj = JSON.parse(dataObj);
        } catch (_) {
            dataObj = {};
        }
    }

    return {
        id: item.id || raw.id || null,
        category: String(item.category || '').toLowerCase().trim(),
        event_type: String(item.event_type || item.type || raw.event_type || '').toLowerCase().trim(),
        message: item.message || item.body || raw.message || '',
        data: (dataObj && typeof dataObj === 'object') ? dataObj : {},
        isOfflineReplay: Boolean(raw.is_offline_replay || item.is_offline_replay || raw.type === 'offline_notifications'),
    };
}

function isBrokerCreditEvent(notif) {
    if (!notif) return false;
    const { category, event_type } = notif;
    if (category === 'broker') return true;
    if (event_type === 'broker_account_linked' || event_type === 'broker_request_rejected') return true;
    if (category === 'account_system' && event_type === 'credit_added') return true;
    if (event_type === 'credit_added') return true;
    return false;
}

/**
 * Connects to `/api/v1/ws/notifications` while the user is signed in.
 * Refreshes broker status cards and available credits immediately on broker/credit events.
 */
export function useBrokerNotifications(userId) {
    const wsRef = useRef(null);
    const reconnectTimerRef = useRef(null);
    const reconnectAttemptRef = useRef(0);
    const seenEventsRef = useRef(new Set());

    useEffect(() => {
        if (typeof window === 'undefined' || !userId) return;

        let isUnmounted = false;

        const clearReconnectTimer = () => {
            if (reconnectTimerRef.current) {
                clearTimeout(reconnectTimerRef.current);
                reconnectTimerRef.current = null;
            }
        };

        const closeSocket = () => {
            clearReconnectTimer();
            if (wsRef.current) {
                try {
                    wsRef.current.onclose = null;
                    wsRef.current.onerror = null;
                    wsRef.current.onmessage = null;
                    wsRef.current.close();
                } catch (_) {}
                wsRef.current = null;
            }
        };

        const connect = () => {
            if (isUnmounted) return;
            const token = localStorage.getItem('access_token');
            const wsUrl = buildNotificationsWsUrl(token);
            if (!wsUrl) return;

            try {
                const ws = new WebSocket(wsUrl);
                wsRef.current = ws;

                ws.onopen = () => {
                    reconnectAttemptRef.current = 0;
                };

                ws.onmessage = (event) => {
                    try {
                        const parsed = typeof event.data === 'string' ? JSON.parse(event.data) : null;
                        if (!parsed || parsed.type === 'ping' || parsed.type === 'pong') return;

                        if (parsed.type === 'offline_notifications') {
                            window.dispatchEvent(new CustomEvent('notification:updated', { detail: parsed }));
                            return;
                        }

                        const notif = normalizeNotificationPayload(parsed);
                        if (!notif) return;

                        if (notif.isOfflineReplay) {
                            // Offline/login replays are old unread items; update badge/lists only, never pop login toasts.
                            return;
                        }

                        window.dispatchEvent(new CustomEvent('notification:updated', { detail: notif }));

                        if (notif.event_type === 'credits_updated') {
                            const updatedCredits = notif.data?.available_credits;
                            if (updatedCredits !== undefined && updatedCredits !== null) {
                                notifyCreditsUpdated(updatedCredits);
                            } else {
                                refreshCreditsFromServer(true);
                            }
                            return;
                        }

                        if (!isBrokerCreditEvent(notif)) return;

                        const dedupeKey = notif.id || `${notif.category}:${notif.event_type}:${notif.data?.request_id || ''}:${notif.message}`;
                        const alreadySeen = seenEventsRef.current.has(dedupeKey);
                        if (!alreadySeen) {
                            seenEventsRef.current.add(dedupeKey);
                            if (seenEventsRef.current.size > 50) {
                                const first = seenEventsRef.current.values().next().value;
                                seenEventsRef.current.delete(first);
                            }
                        }

                        dispatchBrokerStatusRefresh({
                            broker_name: notif.data?.broker_name || null,
                            request_id: notif.data?.request_id || null,
                            category: notif.category,
                            event_type: notif.event_type,
                            message: notif.message,
                        });

                        if (notif.event_type === 'credit_added' || notif.event_type === 'broker_account_linked') {
                            refreshCreditsFromServer(true);
                        }

                        // Instant auto-verified flows (e.g. FIFO Markets) already show their toast in the submit response.
                        if (!alreadySeen && !notif.data?.auto_verified && notif.message) {
                            if (notif.event_type === 'broker_request_rejected') {
                                toast.error(notif.message);
                            } else {
                                toast.success(notif.message);
                            }
                        }
                    } catch (_) {
                        /* ignore malformed websocket frames */
                    }
                };

                ws.onerror = () => {
                    /* onclose will handle reconnect */
                };

                ws.onclose = (evt) => {
                    wsRef.current = null;
                    if (isUnmounted) return;
                    // Do not spam reconnect if auth rejected (4001/4003/1008)
                    if (evt && (evt.code === 1008 || evt.code === 4001 || evt.code === 4003)) {
                        return;
                    }
                    const delay = Math.min(30000, 2000 * Math.pow(2, reconnectAttemptRef.current));
                    reconnectAttemptRef.current = Math.min(reconnectAttemptRef.current + 1, 5);
                    clearReconnectTimer();
                    reconnectTimerRef.current = setTimeout(connect, delay);
                };
            } catch (_) {
                /* ignore websocket init failure */
            }
        };

        connect();

        const handleAuthCleared = () => closeSocket();
        window.addEventListener('auth:logout', handleAuthCleared);
        window.addEventListener('auth:unauthorized', handleAuthCleared);

        return () => {
            isUnmounted = true;
            window.removeEventListener('auth:logout', handleAuthCleared);
            window.removeEventListener('auth:unauthorized', handleAuthCleared);
            closeSocket();
        };
    }, [userId]);
}
