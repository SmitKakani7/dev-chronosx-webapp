'use client';
import { useCallback, useState } from 'react';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';

/** Change a class between draft, published and archived. Publish problems are kept for display. */
export function useClassStatus(onChanged) {
    const { t } = useLanguage();
    const [busy, setBusy] = useState(null);
    const [publishError, setPublishError] = useState(null);

    const changeStatus = useCallback(async (cls, status) => {
        setBusy({ classId: cls.id, status });
        try {
            await adminClassesApi.setStatus(cls.id, status);
            toast.success({
                published: t('recordedClasses.admin.published', 'Class published'),
                archived: t('recordedClasses.admin.archived', 'Class archived'),
                draft: t('recordedClasses.admin.drafted', 'Class moved to draft'),
            }[status]);
            await onChanged?.();
            return true;
        } catch (error) {
            if (error.problems.length) setPublishError({ cls, error });
            else toast.error(error.message);
            return false;
        } finally {
            setBusy(null);
        }
    }, [onChanged, t]);

    return { changeStatus, busy, publishError, clearPublishError: () => setPublishError(null) };
}
