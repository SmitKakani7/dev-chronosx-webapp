'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { ROUTES, STATUS_ACTIONS } from '../constants';
import Modal from '../shared/Modal';
import { RcButton } from '../shared/ui';
import styles from '../styles/admin.module.scss';

/** Buttons for the status changes allowed from the current status. */
export function ClassStatusActions({ cls, statusControl, size, canPublish = true }) {
    const { t } = useLanguage();
    const { changeStatus, busy } = statusControl;
    const labels = {
        published: t('recordedClasses.admin.publish', 'Publish'),
        archived: t('recordedClasses.admin.archive', 'Archive'),
        draft: t('recordedClasses.admin.toDraft', 'Move to draft'),
    };
    return (STATUS_ACTIONS[cls.status] || []).map((status) => (
        <RcButton
            key={status}
            size={size}
            variant={status === 'published' ? 'primary' : 'secondary'}
            isLoading={busy?.classId === cls.id && busy.status === status}
            disabled={busy?.classId === cls.id || (status === 'published' && !canPublish)}
            onClick={() => changeStatus(cls, status)}
        >
            {labels[status]}
        </RcButton>
    ));
}

/** Lists what is missing when the server refuses to publish. */
export function PublishProblemsModal({ statusControl }) {
    const { t } = useLanguage();
    const { publishError, clearPublishError } = statusControl;
    if (!publishError) return null;
    return (
        <Modal
            title={t('recordedClasses.admin.notReady', 'This class is not ready to publish')}
            onClose={clearPublishError}
            footer={(
                <RcButton href={ROUTES.adminClass(publishError.cls.id, 'curriculum')} onClick={clearPublishError}>
                    {t('recordedClasses.admin.openCurriculum', 'Open curriculum')}
                </RcButton>
            )}
        >
            <p>{publishError.error.message}</p>
            <ul className={styles.problemList}>
                {publishError.error.problems.map((problem) => <li key={problem}>{problem}</li>)}
            </ul>
        </Modal>
    );
}
