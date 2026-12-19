'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
    brokerCreditsApi,
    fetchBrokerCreditSettings,
    isApiBroker,
    isFifoBroker,
    resolveBrokerName,
    extractBrokerError,
    BROKER_STATUS_REFRESH_EVENT,
    dispatchBrokerStatusRefresh,
} from '@/services/brokerCreditsService';
import { getStoredUser } from '@/lib/authSession';
import { notifyCreditsUpdated, refreshCreditsFromServer } from '@/lib/credits';
import { toast } from '@/components/toast';

function getDefaultUserEmail() {
    const user = getStoredUser();
    return user?.email ? String(user.email).trim() : '';
}

function getStageRequestTypes(stage) {
    if (stage === 'account_not_linked') return ['welcome', 'link'];
    if (stage === 'deposit') return ['deposit'];
    if (stage === 'lot') return ['lot'];
    return [];
}

export function useBrokerCredits({
    broker,
    enabled = true,
    autoSyncApiOnFocus = false,
    onCreditsEarned = null,
} = {}) {
    const brokerName = resolveBrokerName(broker);
    const isApi = isApiBroker(brokerName);
    const isFifo = isFifoBroker(brokerName);

    const [status, setStatus] = useState(null);
    const [allRequests, setAllRequests] = useState([]);
    const [settings, setSettings] = useState({
        activeBroker: null,
        welcomeCredits: null,
        depositThreshold: null,
        depositCredits: null,
        tradeCreditsPerLot: null,
        fifoLotUnit: null,
        fifoLotCredits: null,
    });
    const [email, setEmailState] = useState(() => getDefaultUserEmail());
    const userEditedEmailRef = useRef(false);
    const setEmail = useCallback((val) => {
        userEditedEmailRef.current = true;
        setEmailState(val);
    }, []);
    const [accountNumber, setAccountNumber] = useState('');
    const [loading, setLoading] = useState(() => Boolean(enabled && brokerName));
    const [requestsLoading, setRequestsLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [lastNotice, setLastNotice] = useState('');
    const [apiSyncResult, setApiSyncResult] = useState(null);
    // Latest FIFO /check/lot summary (account_count, total_lots, accounts, ...)
    const [fifoResult, setFifoResult] = useState(null);

    const submittingRef = useRef(false);
    const mountedRef = useRef(true);
    const loadingStatusRef = useRef(false);
    const lastStatusTimeRef = useRef(0);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
        };
    }, []);

    // Keep email synced if user session hydrates after initial render
    useEffect(() => {
        if (!email) {
            const storedEmail = getDefaultUserEmail();
            if (storedEmail) setEmailState(storedEmail);
        }
        const onUserUpdated = () => {
            const storedEmail = getDefaultUserEmail();
            if (storedEmail) {
                setEmailState((prev) => prev || storedEmail);
            }
        };
        window.addEventListener('user:updated', onUserUpdated);
        return () => window.removeEventListener('user:updated', onUserUpdated);
    }, [email]);

    const applyStatus = useCallback((nextStatus) => {
        if (!nextStatus || !mountedRef.current) return;
        setStatus(nextStatus);
        if (nextStatus.account_number) {
            setAccountNumber((prev) => prev || String(nextStatus.account_number));
        }
        if (nextStatus.email) {
            setEmailState(String(nextStatus.email).trim());
        }
    }, []);

    const loadStatus = useCallback(async ({ silent = false } = {}) => {
        if (!enabled || !brokerName) {
            if (mountedRef.current) setLoading(false);
            return null;
        }
        const now = Date.now();
        if (loadingStatusRef.current || (silent && now - lastStatusTimeRef.current < 3000)) {
            return null;
        }
        loadingStatusRef.current = true;
        lastStatusTimeRef.current = now;
        if (!silent && mountedRef.current) setLoading(true);
        try {
            const data = await brokerCreditsApi.getStatus(brokerName);
            if (mountedRef.current && data) {
                applyStatus(data);
                setError('');
            }
            return data;
        } catch (err) {
            if (mountedRef.current && !silent) {
                const { message } = extractBrokerError(err, 'Unable to load broker credit status.');
                // Don't block API broker fallback if /broker/status isn't available for it
                if (!isApi) {
                    setError(message);
                }
            }
            return null;
        } finally {
            loadingStatusRef.current = false;
            if (!silent && mountedRef.current) setLoading(false);
        }
    }, [enabled, brokerName, isApi, applyStatus]);

    const loadRequests = useCallback(async () => {
        if (!enabled) return [];
        if (mountedRef.current) setRequestsLoading(true);
        try {
            const list = await brokerCreditsApi.getMyRequests();
            if (mountedRef.current) {
                const sorted = [...list].sort(
                    (a, b) => new Date(b?.created_at || 0).getTime() - new Date(a?.created_at || 0).getTime()
                );
                setAllRequests(sorted);
            }
            return list;
        } catch (_) {
            return [];
        } finally {
            if (mountedRef.current) setRequestsLoading(false);
        }
    }, [enabled]);

    // Initial load: settings + status + my-requests
    useEffect(() => {
        userEditedEmailRef.current = false;
        if (!enabled || !brokerName) {
            setLoading(false);
            return;
        }
        setStatus(null);
        setError('');
        setLastNotice('');
        setApiSyncResult(null);
        setFifoResult(null);

        fetchBrokerCreditSettings().then((s) => {
            if (mountedRef.current && s) setSettings(s);
        });

        loadStatus({ silent: false });
        if (!isApi) {
            loadRequests();
        }
    }, [enabled, brokerName, isApi, loadStatus, loadRequests]);

    // Real-time refresh when WebSocket notification arrives (broker / credit_added)
    useEffect(() => {
        if (!enabled || !brokerName) return;

        const handleRefresh = (evt) => {
            if (evt?.detail?.source === 'submitManualRequest') return;
            const targetBroker = evt?.detail?.broker_name;
            if (
                !targetBroker ||
                String(targetBroker).trim().toLowerCase() === brokerName.toLowerCase()
            ) {
                loadStatus({ silent: true });
                if (!isApi) {
                    loadRequests();
                }
            }
        };

        window.addEventListener(BROKER_STATUS_REFRESH_EVENT, handleRefresh);
        return () => window.removeEventListener(BROKER_STATUS_REFRESH_EVENT, handleRefresh);
    }, [enabled, brokerName, isApi, loadStatus, loadRequests]);

    // Manual broker submission: POST /api/v1/broker/link-account (request_type left null)
    const submitManualRequest = useCallback(async ({
        emailOverride,
        accountNumberOverride,
        directLot = false,
    } = {}) => {
        if (submittingRef.current || !brokerName) return null;

        // direct_lot jumps straight to Step 3 (lot) — skip link-stage account validation
        const currentStage = directLot ? 'lot' : (status?.stage || 'account_not_linked');
        const targetEmail = String(emailOverride ?? email ?? '').trim().toLowerCase();
        const targetAccount = String(accountNumberOverride ?? accountNumber ?? status?.account_number ?? '').trim();

        if (!targetEmail || !targetEmail.includes('@')) {
            setError('Please enter a valid email address.');
            return null;
        }
        if (currentStage === 'account_not_linked') {
            if (!isFifo && !targetAccount) {
                setError('Please enter your broker account number.');
                return null;
            }
            if (targetAccount && (!/^\d+$/.test(targetAccount) || Number(targetAccount) <= 0)) {
                setError('Please enter a valid positive account number.');
                return null;
            }
        }

        submittingRef.current = true;
        setSubmitting(true);
        setError('');
        setLastNotice('');

        try {
            const res = await brokerCreditsApi.submitRequest({
                broker_name: brokerName,
                email: targetEmail,
                account_number: (!isFifo && currentStage === 'account_not_linked') ? targetAccount : (targetAccount || null),
                request_type: null,
                direct_lot: Boolean(directLot),
            });

            const payload = res?.data || res || {};
            if (isFifo && mountedRef.current && (payload?.accounts || payload?.account_count !== undefined || payload?.total_lots !== undefined)) {
                setFifoResult(payload);
            }
            const msg = res?.message || payload?.message || '';
            const reqStatus = payload?.status;
            const creditsAwarded = Number(payload?.credits_awarded || 0);

            // Always re-render directly from data.broker_status (no redundant /status call)
            if (payload?.broker_status) {
                applyStatus(payload.broker_status);
            } else {
                await loadStatus({ silent: true });
            }

            if (reqStatus === 'approved' && creditsAwarded > 0) {
                if (payload?.available_credits !== undefined && payload?.available_credits !== null) {
                    notifyCreditsUpdated(Number(payload.available_credits));
                }
                const refreshed = await refreshCreditsFromServer(true);
                if (refreshed === null && (payload?.available_credits === undefined || payload?.available_credits === null)) {
                    notifyCreditsUpdated();
                }
                onCreditsEarned?.(creditsAwarded, payload);
            }

            if (msg) {
                setLastNotice(msg);
                if (reqStatus === 'waiting' || reqStatus === 'no_new_lots' || reqStatus === 'insufficient_lots') {
                    toast(msg);
                } else {
                    toast.success(msg);
                }
            }

            // Refresh request history in background
            loadRequests();
            dispatchBrokerStatusRefresh({ broker_name: brokerName, source: 'submitManualRequest' });
            return res;
        } catch (err) {
            const { message, status: httpStatus } = extractBrokerError(
                err,
                'Unable to submit your request. Please try again.'
            );
            setError(message);
            toast.error(message);

            // On 409 (already linked / deposit already received) or 400 stage mismatch, sync latest status
            if (httpStatus === 409 || httpStatus === 400) {
                loadStatus({ silent: true });
                loadRequests();
            }
            return null;
        } finally {
            submittingRef.current = false;
            if (mountedRef.current) setSubmitting(false);
        }
    }, [brokerName, isFifo, status, email, accountNumber, applyStatus, loadStatus, loadRequests, onCreditsEarned]);

    // API broker sync (Newera): POST /api/v1/newera/credit (unwrapped response)
    const syncApiBroker = useCallback(async ({ emailOverride, login = null, silent = false } = {}) => {
        if (submittingRef.current || !brokerName) return null;

        const targetEmail = String(emailOverride ?? email ?? '').trim().toLowerCase();
        if (!targetEmail || !targetEmail.includes('@')) {
            if (!silent) setError('Please enter a valid email address.');
            return null;
        }

        submittingRef.current = true;
        setSubmitting(true);
        if (!silent) {
            setError('');
            setLastNotice('');
        }

        try {
            const res = await brokerCreditsApi.syncApiBroker({
                email: targetEmail,
                broker_name: brokerName,
                login,
            });

            if (mountedRef.current && res && typeof res === 'object') {
                setApiSyncResult(res);
                const msg = res.message || '';
                if (msg) setLastNotice(msg);

                const creditsGiven = Number(res.credits_given || 0);
                if (res.success === false) {
                    const failMsg = msg || 'Unable to sync broker credits.';
                    if (!silent) {
                        setError(failMsg);
                        toast.error(failMsg);
                    }
                } else if (creditsGiven > 0) {
                    toast.success(msg || `You have received ${creditsGiven} credits.`);
                    const refreshed = await refreshCreditsFromServer(true);
                    if (refreshed === null) {
                        notifyCreditsUpdated();
                    }
                    onCreditsEarned?.(creditsGiven, res);
                } else if (!silent && msg) {
                    toast(msg);
                }
            }

            // Keep status card in sync with backend state
            await loadStatus({ silent: true });
            return res;
        } catch (err) {
            const { message } = extractBrokerError(err, 'Failed to sync broker credits. Please try again.');
            if (mountedRef.current && !silent) {
                setError(message);
                toast.error(message);
            }
            return null;
        } finally {
            submittingRef.current = false;
            if (mountedRef.current) setSubmitting(false);
        }
    }, [brokerName, email, loadStatus, onCreditsEarned]);

    // Optional focus auto-sync for linked API brokers (Newera)
    useEffect(() => {
        if (!enabled || !isApi || !autoSyncApiOnFocus || loading) return;
        const isLinked = Boolean(status?.account_linked || status?.welcome_received || apiSyncResult?.welcome_credits_awarded);
        if (!isLinked || !email) return;

        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                syncApiBroker({ silent: true });
            }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        return () => document.removeEventListener('visibilitychange', handleVisibility);
    }, [enabled, isApi, autoSyncApiOnFocus, loading, status, apiSyncResult, email, syncApiBroker]);

    const brokerRequests = useMemo(() => {
        if (!brokerName) return allRequests;
        const lower = brokerName.toLowerCase();
        return allRequests.filter((r) => {
            const reqBroker = String(r?.broker_name || '').trim().toLowerCase();
            return reqBroker === lower || (isFifo && isFifoBroker(reqBroker));
        });
    }, [allRequests, brokerName, isFifo]);

    // Pre-fill linked FIFO email from approved welcome/link request in my-requests
    useEffect(() => {
        if (!isFifo || userEditedEmailRef.current || brokerRequests.length === 0) return;
        const linkedReq = brokerRequests.find((r) => {
            const reqStatus = String(r?.status || '').toLowerCase();
            const reqType = String(r?.request_type || '').toLowerCase();
            return (reqStatus === 'approved' || reqStatus === 'completed') &&
                (reqType === 'welcome' || reqType === 'link') &&
                Boolean(r?.email);
        }) || brokerRequests.find((r) => {
            const reqStatus = String(r?.status || '').toLowerCase();
            return (reqStatus === 'approved' || reqStatus === 'completed') && Boolean(r?.email);
        }) || brokerRequests.find((r) => Boolean(r?.email));
        if (linkedReq?.email) {
            setEmailState(String(linkedReq.email).trim());
        }
    }, [isFifo, brokerRequests]);

    // Latest rejected request matching the current actionable stage (so user sees the reason & can retry)
    const latestRejectedForStage = useMemo(() => {
        const stage = status?.stage;
        const matchTypes = getStageRequestTypes(stage);
        if (matchTypes.length === 0 || brokerRequests.length === 0) return null;

        const latestMatching = brokerRequests.find((r) =>
            matchTypes.includes(String(r?.request_type || '').toLowerCase())
        );
        if (latestMatching && String(latestMatching.status || '').toLowerCase() === 'rejected') {
            return latestMatching;
        }
        return null;
    }, [status?.stage, brokerRequests]);

    return {
        brokerName,
        isApiBroker: isApi,
        isFifoBroker: isFifo,
        status,
        settings,
        email,
        setEmail,
        accountNumber,
        setAccountNumber,
        loading,
        requestsLoading,
        submitting,
        error,
        setError,
        lastNotice,
        apiSyncResult,
        fifoResult,
        brokerRequests,
        allRequests,
        latestRejectedForStage,
        refreshStatus: () => loadStatus({ silent: false }),
        refreshRequests: loadRequests,
        submitManualRequest,
        syncApiBroker,
    };
}
