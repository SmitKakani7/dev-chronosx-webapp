'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/toast';
import { getStoredUser } from '@/lib/authSession';
import {
    getMarketplaceErrorCode,
    getMarketplaceErrorMessage,
    submitMarketplaceRequest,
} from '@/services/marketplaceService';
import styles from '../styles/requestModal.module.scss';

/**
 * Confirmation modal for POST /api/v1/marketplace/requests.
 * Displays the logged-in user's email and sends only `{ email }`.
 */
export default function RequestModal({
    isOpen,
    strategy,
    selectedPlan,
    onClose,
    onRequestSuccess,
    onDuplicateDetected,
}) {
    const router = useRouter();

    const [userEmail, setUserEmail] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [duplicateMsg, setDuplicateMsg] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        setUserEmail(getStoredUser()?.email || '');
        setSubmitting(false);
        setErrorMsg('');
        setDuplicateMsg('');
    }, [isOpen, strategy?.id, selectedPlan?.id]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !submitting) onClose?.();
        };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isOpen, submitting, onClose]);

    if (!isOpen || !strategy) return null;

    const isRequested = Boolean(strategy?.is_requested) || Boolean(selectedPlan?.is_requested);

    const handleConfirm = async () => {
        if (submitting || isRequested) return;

        setErrorMsg('');
        setDuplicateMsg('');

        if (!strategy?.id) {
            setErrorMsg('Invalid strategy selected.');
            return;
        }

        if (!userEmail.trim()) {
            setErrorMsg('No email address found for your account.');
            return;
        }

        setSubmitting(true);
        try {
            const result = await submitMarketplaceRequest({
                strategy_id: strategy.id,
                email: userEmail,
            });
            const reqNumber = result?.request_number ? ` (${result.request_number})` : '';
            toast.success(`Request submitted successfully${reqNumber}`);
            onRequestSuccess?.({
                strategyId: strategy.id,
                planId: selectedPlan?.id,
            });
            onClose?.();
        } catch (err) {
            const errorCode = getMarketplaceErrorCode(err);

            if (err?.status === 401 || errorCode === 'UNAUTHORIZED') {
                toast.error('Please log in to submit a request.');
                onClose?.();
                router.push(`/login?redirect=${encodeURIComponent(window.location.pathname || '/ea-marketplace')}`);
                return;
            }

            if (err?.status === 409 || errorCode === 'DUPLICATE_REQUEST') {
                setDuplicateMsg('You have already submitted a request.');
                onDuplicateDetected?.({ strategyId: strategy.id, planId: selectedPlan?.id });
                return;
            }

            setErrorMsg(getMarketplaceErrorMessage(err, 'Failed to submit request. Please try again.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className={styles.modalOverlay}
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketplace-confirm-modal-title"
            data-lenis-prevent="true"
            onClick={(e) => {
                if (e.target === e.currentTarget && !submitting) onClose?.();
            }}
        >
            <div
                className={styles.confirmDialog}
                data-lenis-prevent="true"
                onClick={(e) => e.stopPropagation()}
            >
                <div className={styles.confirmIconCircle} aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 2L11 13" />
                        <polygon points="22 2 15 22 11 13 2 9 22 2" />
                    </svg>
                </div>

                <h3 id="marketplace-confirm-modal-title" className={styles.confirmTitle}>
                    Confirm Request
                </h3>

                <p className={styles.confirmDesc}>
                    Are you sure you want to send a request for{' '}
                    <strong>{strategy.strategy_name}</strong>?
                </p>

                {userEmail && (
                    <div className={styles.confirmEmailBox}>
                        <span>Account Email</span>
                        <strong>{userEmail}</strong>
                    </div>
                )}

                {duplicateMsg && (
                    <div className={`${styles.inlineAlert} ${styles.inlineAlertWarn}`} role="alert">
                        {duplicateMsg}
                    </div>
                )}

                {errorMsg && (
                    <div className={styles.inlineAlert} role="alert">
                        {errorMsg}
                    </div>
                )}

                <div className={styles.confirmActions}>
                    <button
                        type="button"
                        className={styles.cancelBtn}
                        onClick={onClose}
                        disabled={submitting}
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        className={styles.submitBtn}
                        onClick={handleConfirm}
                        disabled={submitting || isRequested}
                    >
                        {submitting ? 'Sending...' : isRequested ? 'Requested' : 'Confirm Request'}
                    </button>
                </div>
            </div>
        </div>
    );
}