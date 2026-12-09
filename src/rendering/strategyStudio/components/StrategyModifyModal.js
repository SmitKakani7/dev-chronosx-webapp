'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import StrategyModifyForm from './StrategyModifyForm';
import { EditPencilIcon, CloseXIcon } from './StudioIcons';

/**
 * Centered modal overlay for editing strategy parameters.
 */
export default function StrategyModifyModal({
    isOpen,
    strategy,
    strategyTitle,
    metadata,
    indIndex,
    formErrors,
    busy,
    onClose,
    onSave,
}) {
    const { t } = useLanguage();
    if (!isOpen || typeof document === 'undefined') return null;

    return createPortal(
        <div
            className={styles.strategyModalOverlay}
            data-lenis-prevent="true"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose?.();
            }}
        >
            <div className={styles.strategyModalDialog}>
                <div className={styles.strategyModalHeader}>
                    <div className={styles.sidePanelHeaderLeft}>
                        <div className={styles.headerIconWrap}>
                            <EditPencilIcon size={16} color="#18c98b" />
                        </div>
                        <div>
                            <div className={styles.title}>{t('strategyStudio.strategyModifyModal.modifyStrategy', 'Modify Strategy')}</div>
                            <div className={styles.statusPillSmall}>
                                <span className={styles.statusDot} />
                                <span>{strategyTitle || t('strategyStudio.strategyModifyModal.dynamicConfig', 'Dynamic Strategy Configuration')}</span>
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        className={styles.sidePanelCloseBtn}
                        onClick={onClose}
                        title={t('strategyStudio.strategyModifyModal.closeForm', 'Close strategy form')}
                    >
                        <CloseXIcon size={14} />
                    </button>
                </div>
                <div className={styles.strategyModalBody} data-lenis-prevent="true">
                    <StrategyModifyForm
                        initialStrategy={strategy}
                        metadata={metadata}
                        indIndex={indIndex}
                        formErrors={formErrors}
                        busy={busy}
                        hideTitle={true}
                        onSave={onSave}
                        onCancel={onClose}
                    />
                </div>
            </div>
        </div>,
        document.body
    );
}
