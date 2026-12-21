'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useAdminAccess } from '../hooks/useAdminAccess';
import { LockIcon } from '../shared/icons';
import { ErrorState, RcButton, StateMessage, TableSkeleton } from '../shared/ui';

/** Shows admin screens only after the server has confirmed the user's role. */
export default function AdminGate({ children }) {
    const { t } = useLanguage();
    const { status, error, retry } = useAdminAccess({ fresh: true });

    if (status === 'loading') return <TableSkeleton />;
    if (status === 'error') return <ErrorState error={error} onRetry={retry} />;
    if (status === 'denied') {
        return (
            <StateMessage
                icon={<LockIcon size={24} />}
                title={t('recordedClasses.admin.denied', 'Admins only')}
                text={t('recordedClasses.admin.deniedText', 'Your account cannot manage recorded classes.')}
            >
                <RcButton variant="secondary" href="/dashboard">{t('recordedClasses.admin.toDashboard', 'Go to dashboard')}</RcButton>
            </StateMessage>
        );
    }
    return children;
}
