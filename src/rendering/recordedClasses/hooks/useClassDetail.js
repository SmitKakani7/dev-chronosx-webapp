'use client';
import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { ROUTES } from '../constants';
import { useApiData } from './useApiData';
import { useClassRoutes } from './useClassRoutes';
import { useEnroll } from './useEnroll';
import { usePaymentReturn } from './usePaymentReturn';

/** Data and actions of one class page: loading, payment return, enrolling and opening lessons. */
export function useClassDetail(slug) {
    const { language } = useLanguage();
    const router = useRouter();
    const routes = useClassRoutes();
    const { data: cls, error, loading, reload, refresh } = useApiData(slug, () => studentClassesApi.get(slug));
    // Once the class is theirs, take the student to My classes in the dashboard with it highlighted.
    const goToMyClasses = useCallback((item) => {
        router.push(getLocalizedHref(ROUTES.myClassesWith(item?.slug || slug), language));
    }, [router, slug, language]);
    const payment = usePaymentReturn(refresh, goToMyClasses);
    const onEnrolled = useCallback(async () => goToMyClasses(await refresh()), [refresh, goToMyClasses]);
    const enroll = useEnroll(onEnrolled);
    const [previewLesson, setPreviewLesson] = useState(null);
    const [isPromptOpen, setIsPromptOpen] = useState(false);

    const openLesson = useCallback((lesson) => {
        if (lesson.is_locked) setIsPromptOpen(true);
        else if (cls.enrollment_status === 'active') router.push(getLocalizedHref(routes.lesson(cls.slug, lesson.id), language));
        else setPreviewLesson(lesson);
    }, [cls, router, routes, language]);

    const closeDialogs = useCallback(() => {
        setPreviewLesson(null);
        setIsPromptOpen(false);
    }, []);

    return { cls, error, loading, reload, payment, enroll, openLesson, previewLesson, isPromptOpen, closeDialogs };
}
