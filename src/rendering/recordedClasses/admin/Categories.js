'use client';
import React, { useState } from 'react';
import ConfirmModal from '@/components/confirmModal';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { ROUTES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { Field, TextInput, Toggle } from '../shared/fields';
import { EditIcon, PlusIcon, TrashIcon } from '../shared/icons';
import Modal from '../shared/Modal';
import { ErrorState, PageHeader, RcButton, RcLink, StateMessage, TableSkeleton } from '../shared/ui';
import { validateCategoryName } from '../utils/validation';
import styles from '../styles/admin.module.scss';

function CategoryModal({ category, onClose, onSaved }) {
    const { t } = useLanguage();
    const [name, setName] = useState(category?.name || '');
    const [error, setError] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    const save = async (event) => {
        event.preventDefault();
        const problem = validateCategoryName(name);
        setError(problem);
        if (problem) return;
        setIsSaving(true);
        try {
            if (category) await adminClassesApi.updateCategory(category.id, { name: name.trim() });
            else await adminClassesApi.createCategory(name.trim());
            toast.success(t('recordedClasses.admin.categorySaved', 'Category saved'));
            onSaved();
        } catch (failure) {
            setError(failure.fieldErrors?.name || failure.message);
            setIsSaving(false);
        }
    };

    return (
        <Modal
            title={category ? t('recordedClasses.admin.editCategory', 'Edit category') : t('recordedClasses.admin.addCategory', 'Add category')}
            onClose={onClose}
            isLocked={isSaving}
            footer={(
                <>
                    <RcButton variant="secondary" onClick={onClose} disabled={isSaving}>{t('common.cancel', 'Cancel')}</RcButton>
                    <RcButton type="submit" form="category-form" isLoading={isSaving}>{t('recordedClasses.save', 'Save')}</RcButton>
                </>
            )}
        >
            <form id="category-form" onSubmit={save} noValidate>
                <Field label={t('recordedClasses.admin.categoryName', 'Name')} error={error} isRequired>
                    <TextInput value={name} onChange={setName} maxLength={60} autoFocus />
                </Field>
            </form>
        </Modal>
    );
}

export default function Categories() {
    const { t } = useLanguage();
    const { data, error, loading, reload, refresh, setData } = useApiData('admin-categories', adminClassesApi.listCategories);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [busyId, setBusyId] = useState(null);

    const setActive = async (category, isActive) => {
        setBusyId(category.id);
        try {
            await adminClassesApi.updateCategory(category.id, { is_active: isActive });
            setData((prev) => prev.map((item) => (item.id === category.id ? { ...item, is_active: isActive } : item)));
            return true;
        } catch (failure) {
            toast.error(failure.message);
            return false;
        } finally {
            setBusyId(null);
        }
    };

    const confirmDelete = async () => {
        const { category, isInUse } = deleting;
        setDeleting((prev) => ({ ...prev, isBusy: true, error: '' }));
        if (isInUse) {
            const done = await setActive(category, false);
            setDeleting((prev) => (done ? null : { ...prev, isBusy: false }));
            if (done) toast.success(t('recordedClasses.admin.categoryDeactivated', 'Category deactivated'));
            return;
        }
        try {
            await adminClassesApi.deleteCategory(category.id);
            setDeleting(null);
            toast.success(t('recordedClasses.admin.categoryDeleted', 'Category deleted'));
            refresh();
        } catch (failure) {
            setDeleting({ category, isInUse: failure.code === 'CATEGORY_IN_USE', error: failure.message, isBusy: false });
        }
    };

    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.admin.categories', 'Categories')}
                back={<RcLink href={ROUTES.admin} className={styles.backLink}>{t('recordedClasses.catalog.title', 'Recorded classes')}</RcLink>}
            >
                <RcButton onClick={() => setEditing({})}><PlusIcon size={16} />{t('recordedClasses.admin.addCategory', 'Add category')}</RcButton>
            </PageHeader>

            {loading && <TableSkeleton />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {data?.length === 0 && (
                <StateMessage
                    title={t('recordedClasses.admin.noCategories', 'No categories yet')}
                    text={t('recordedClasses.admin.noCategoriesText', 'Every class needs a category, so add one first.')}
                >
                    <RcButton onClick={() => setEditing({})}>{t('recordedClasses.admin.addCategory', 'Add category')}</RcButton>
                </StateMessage>
            )}
            {data?.length > 0 && (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>{t('recordedClasses.admin.categoryName', 'Name')}</th>
                                <th>{t('recordedClasses.status.active', 'Active')}</th>
                                <th className={styles.alignEnd}>{t('recordedClasses.admin.actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.map((category) => (
                                <tr key={category.id}>
                                    <td><strong>{category.name}</strong></td>
                                    <td>
                                        <Toggle
                                            isLabelHidden
                                            label={t('recordedClasses.admin.categoryActive', '{{name}} is active', { name: category.name })}
                                            checked={category.is_active}
                                            disabled={busyId === category.id}
                                            onChange={(isActive) => setActive(category, isActive)}
                                        />
                                    </td>
                                    <td>
                                        <div className={styles.rowActions}>
                                            <RcButton variant="secondary" size="small" onClick={() => setEditing({ category })}>
                                                <EditIcon size={14} />{t('recordedClasses.edit', 'Edit')}
                                            </RcButton>
                                            <RcButton variant="danger" size="small" onClick={() => setDeleting({ category })}>
                                                <TrashIcon size={14} />{t('recordedClasses.delete', 'Delete')}
                                            </RcButton>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {editing && (
                <CategoryModal
                    category={editing.category}
                    onClose={() => setEditing(null)}
                    onSaved={() => { setEditing(null); refresh(); }}
                />
            )}
            <ConfirmModal
                isOpen={Boolean(deleting)}
                onClose={() => setDeleting(null)}
                onConfirm={confirmDelete}
                isLoading={Boolean(deleting?.isBusy)}
                variant={deleting?.isInUse ? 'info' : 'danger'}
                title={deleting?.isInUse
                    ? t('recordedClasses.admin.deactivateCategory', 'Deactivate category instead?')
                    : t('recordedClasses.admin.deleteCategory', 'Delete category?')}
                description={deleting?.isInUse
                    ? t('recordedClasses.admin.categoryInUse', 'A class uses this category. Deactivating hides it from the filters.')
                    : t('recordedClasses.admin.cannotUndo', 'This cannot be undone.')}
                itemLabel={deleting?.category.name}
                errorMessage={deleting?.error}
                confirmText={deleting?.isInUse ? t('recordedClasses.admin.deactivate', 'Deactivate') : t('recordedClasses.delete', 'Delete')}
                loadingText={t('recordedClasses.working', 'Working…')}
                cancelText={t('common.cancel', 'Cancel')}
            />
        </div>
    );
}
