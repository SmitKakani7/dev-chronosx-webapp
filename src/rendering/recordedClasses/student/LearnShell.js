'use client';
import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { useApiData } from '../hooks/useApiData';
import { useClassRoutes } from '../hooks/useClassRoutes';
import { useEnroll } from '../hooks/useEnroll';
import { ErrorState, ProgressBar, RcLink } from '../shared/ui';
import { getLocalCompletion } from '../utils/curriculum';
import { formatPercent } from '../utils/format';
import { ClassNotFound, ClassPageSkeleton } from './ClassPage';
import CurriculumList from './CurriculumList';
import { EnrollPrompt } from './EnrollAction';
import styles from '../styles/player.module.scss';

const LearnContext = createContext(null);
export const useLearn = () => useContext(LearnContext);

/** Loads the class once and keeps it (and the lesson list) while the student moves between lessons. */
export default function LearnShell({ slug, children }) {
    const { t, language } = useLanguage();
    const router = useRouter();
    const routes = useClassRoutes();
    const params = useParams();
    const lessonId = params.lessonId || params.lesson;
    const { data: cls, error, loading, reload, refresh, setData } = useApiData(slug, () => studentClassesApi.get(slug));
    const [classProgress, setClassProgress] = useState(null);
    const [isPromptOpen, setIsPromptOpen] = useState(false);
    const enroll = useEnroll(refresh);
    const shouldAutoPlayRef = useRef(false);

    const applyProgress = useCallback((forLessonId, result) => {
        if (result?.class) setClassProgress(result.class);
        if (!result?.lesson) return;
        setData((prev) => prev && ({
            ...prev,
            sections: prev.sections.map((section) => ({
                ...section,
                lessons: section.lessons.map((lesson) => (
                    lesson.id === forLessonId ? { ...lesson, progress: { ...lesson.progress, ...result.lesson } } : lesson
                )),
            })),
        }));
    }, [setData]);

    const openLesson = useCallback((lesson, { autoPlay = true } = {}) => {
        if (lesson.is_locked) {
            setIsPromptOpen(true);
            return;
        }
        shouldAutoPlayRef.current = autoPlay;
        router.push(getLocalizedHref(routes.lesson(slug, lesson.id), language));
    }, [router, routes, slug, language]);

    const value = useMemo(
        () => ({ cls, enroll, applyProgress, openLesson, shouldAutoPlayRef }),
        [cls, enroll, applyProgress, openLesson]
    );

    if (loading) return <div className={styles.page}><ClassPageSkeleton /></div>;
    if (error) {
        return (
            <div className={styles.page}>
                {error.status === 404 ? <ClassNotFound /> : <ErrorState error={error} onRetry={reload} />}
            </div>
        );
    }

    const completion = classProgress?.completion_percentage ?? getLocalCompletion(cls.sections);

    return (
        <LearnContext.Provider value={value}>
            <div className={styles.page}>
                <header className={styles.learnHeader}>
                    <RcLink href={routes.classPage(cls.slug)} className={styles.classLink}>{cls.title}</RcLink>
                    {cls.enrollment_status === 'active' && (
                        <div className={styles.classProgress}>
                            <ProgressBar value={completion} label={t('recordedClasses.progress', 'Class progress')} />
                            <span>{formatPercent(completion)}</span>
                        </div>
                    )}
                </header>
                <div className={styles.learnLayout}>
                    <div className={styles.learnMain}>{children}</div>
                    <aside className={styles.learnSidebar} aria-label={t('recordedClasses.class.curriculum', 'Curriculum')}>
                        <CurriculumList
                            sections={cls.sections || []}
                            currentLessonId={lessonId}
                            showPreview={cls.enrollment_status !== 'active'}
                            onSelect={openLesson}
                        />
                    </aside>
                </div>
            </div>
            {isPromptOpen && <EnrollPrompt cls={cls} enroll={enroll} onClose={() => setIsPromptOpen(false)} />}
        </LearnContext.Provider>
    );
}
