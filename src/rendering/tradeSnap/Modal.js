'use client';
import React, { useEffect } from 'react';
import styles from './tradeSnap.module.scss';
import { getBidiProps } from '@/lib/bidi';
import { useLanguage } from '@/context/LanguageContext';

export default function Modal({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    headerActions,
    size = 'default',
    zIndex,
    noDividers = false
}) {
    const { t } = useLanguage();
    useEffect(() => {
        if (!open) return;
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        if (typeof window !== 'undefined' && window.lenis) {
            window.lenis.stop();
        }

        const onKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKey);
        return () => {
            const remainingModals = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
            if (remainingModals.length <= 1) {
                document.body.style.overflow = originalOverflow;
                if (typeof window !== 'undefined' && window.lenis) {
                    window.lenis.start();
                }
            }
            document.removeEventListener('keydown', onKey);
        };
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className={styles.modalOverlay}
            role="dialog"
            aria-modal="true"
            onClick={onClose}
            data-lenis-prevent="true"
            style={zIndex ? { zIndex } : undefined}
        >
            <div
                className={`${styles.modalBox} ${size === 'large' ? styles.modalLarge : ''} ${size === 'small' ? styles.modalSmall : ''} ${noDividers ? styles.noDividers : ''}`}
                onClick={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                data-lenis-prevent="true"
            >
                <div className={styles.modalHeader}>
                    <div className={styles.modalHeaderContent}>
                        {title && <h2 {...getBidiProps(title)}>{title}</h2>}
                        {description && <p {...getBidiProps(description)}>{description}</p>}
                    </div>
                    <div className={styles.modalHeaderRight}>
                        {headerActions}
                        <button type="button" className={styles.modalClose} onClick={onClose} aria-label={t('tradeSnap.modal.close', 'Close')}>
                            ✕
                        </button>
                    </div>
                </div>
                <div className={styles.modalBody}>{children}</div>
                {footer && <div className={styles.modalFooter}>{footer}</div>}
            </div>
        </div>
    );
}
