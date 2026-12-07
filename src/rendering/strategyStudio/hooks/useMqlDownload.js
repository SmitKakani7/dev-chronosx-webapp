'use client';

import { useState, useCallback } from 'react';
import { openCreditsModal, refreshCreditsFromServer } from '@/lib/credits';
import { downloadMql, triggerMq5FileDownload } from '../utils/strategyApi';

/**
 * Shared hook for downloading MQL5 (.mq5) Expert Advisor code with credit and error handling.
 */
export function useMqlDownload({ sessionId = null, strategyId = null, strategy = null, isHistorical = false }) {
    const [downloadingMql, setDownloadingMql] = useState(false);
    const [mqlError, setMqlError] = useState('');
    const [isInsufficientCredits, setIsInsufficientCredits] = useState(false);
    const [requiredCreditsOverride, setRequiredCreditsOverride] = useState(null);

    const handleDownloadMql = useCallback(async () => {
        if (downloadingMql) return;
        setDownloadingMql(true);
        setMqlError('');
        setIsInsufficientCredits(false);
        try {
            const data = await downloadMql({
                sessionId,
                strategyId: strategyId || strategy?.strategy_id || strategy?.id || null,
                strategy,
                isHistorical,
            });
            if (!data?.mql_code) {
                throw new Error('MQL5 code was not returned by the server');
            }
            triggerMq5FileDownload(data.mql_code, data.filename || 'Strategy_EA.mq5');
            refreshCreditsFromServer();
        } catch (err) {
            if (err?.status === 402 || err?.code === 'INSUFFICIENT_CREDITS') {
                setIsInsufficientCredits(true);
                if (err?.requiredCredits != null && !Number.isNaN(Number(err.requiredCredits))) {
                    setRequiredCreditsOverride(Number(err.requiredCredits));
                }
                setMqlError(err?.message || 'Insufficient credits to download MQL5 code.');
                openCreditsModal();
            } else {
                setMqlError(err?.message || 'Failed to download MQL5 code');
            }
        } finally {
            setDownloadingMql(false);
        }
    }, [downloadingMql, sessionId, strategyId, strategy, isHistorical]);

    return {
        downloadingMql,
        mqlError,
        isInsufficientCredits,
        requiredCreditsOverride,
        handleDownloadMql,
    };
}
