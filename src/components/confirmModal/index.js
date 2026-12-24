'use client';

import React, { useEffect, useId } from 'react';
import styles from './confirmModal.module.scss';

const DefaultTrashIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        <line x1="10" y1="11" x2="10" y2="17" />
        <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
);

const DefaultInfoIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
    </svg>
);

/**
 * Reusable Confirmation Modal component across the application.
 */
export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title = 'Confirm Action',
    description = 'Are you sure you want to continue?',
    itemLabel = '',
    confirmText = 'Confirm',
    loadingText = 'Processing...',
    cancelText = 'Cancel',
    isLoading = false,
    variant = 'danger',
    icon = null,
    errorMessage = '',
    closeOnOverlayClick = true,
}) {
    const titleId = useId();

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && !isLoading) {
                onClose?.();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, isLoading, onClose]);

    if (!isOpen) return null;

    const isDanger = variant === 'danger';

    return (
        <div
            className={styles.modalOverlay}
            onClick={() => {
                if (closeOnOverlayClick && !isLoading) {
                    onClose?.();
                }
            }}
            data-lenis-prevent="true"
            onWheel={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
        >
            <div
                className={`${styles.modalCard} ${isDanger ? styles.danger : ''}`}
                onClick={(e) => e.stopPropagation()}
                data-lenis-prevent="true"
                onWheel={(e) => e.stopPropagation()}
            >
                <div className={styles.iconCircle}>
                    {icon || (isDanger ? <DefaultTrashIcon /> : <DefaultInfoIcon />)}
                </div>

                <h3 id={titleId} className={styles.title}>{title}</h3>

                {(description || itemLabel) && (
                    <p className={styles.description}>
                        {description}
                        {itemLabel && (
                            <>
                                <br />
                                <span className={styles.itemTag}>{itemLabel}</span>
                            </>
                        )}
                    </p>
                )}

                {errorMessage && (
                    <div className={styles.errorBanner} role="alert">
                        {errorMessage}
                    </div>
                )}

                <div className={styles.actionsRow}>
                    <button
                        type="button"
                        className={styles.cancelBtn}
                        onClick={() => {
                            if (!isLoading) onClose?.();
                        }}
                        disabled={isLoading}
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        className={`${styles.confirmBtn} ${isDanger ? styles.dangerConfirm : ''}`}
                        onClick={onConfirm}
                        disabled={isLoading}
                    >
                        {isLoading ? loadingText : confirmText}
                    </button>
                </div>
            </div>
        </div>
    );
}
