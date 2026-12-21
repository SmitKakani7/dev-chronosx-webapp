'use client';
import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { ArrowDownIcon, ArrowUpIcon, GripIcon } from '../shared/icons';
import sharedStyles from '../styles/shared.module.scss';
import styles from '../styles/admin.module.scss';

export default function ReorderControls({ reorder, index, count, name, isDisabled }) {
    const { t } = useLanguage();
    return (
        <span className={styles.reorder}>
            <span className={styles.grip} title={t('recordedClasses.admin.drag', 'Drag to reorder')} {...reorder.getHandleProps(index)}>
                <GripIcon size={16} />
            </span>
            <button
                type="button"
                className={sharedStyles.iconButton}
                disabled={isDisabled || index === 0}
                onClick={() => reorder.move(index, index - 1)}
                aria-label={t('recordedClasses.admin.moveUp', 'Move {{name}} up', { name })}
            >
                <ArrowUpIcon size={14} />
            </button>
            <button
                type="button"
                className={sharedStyles.iconButton}
                disabled={isDisabled || index === count - 1}
                onClick={() => reorder.move(index, index + 1)}
                aria-label={t('recordedClasses.admin.moveDown', 'Move {{name}} down', { name })}
            >
                <ArrowDownIcon size={14} />
            </button>
        </span>
    );
}
