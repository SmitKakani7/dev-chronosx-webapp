'use client';
import React, { useState } from 'react';
import classNames from 'classnames';
import ConfirmModal from '@/components/confirmModal';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { useClassStatus } from '../hooks/useClassStatus';
import { useReorder } from '../hooks/useReorder';
import { CheckIcon, PlusIcon, VideoIcon } from '../shared/icons';
import { RcButton, StateMessage } from '../shared/ui';
import { useAdminClass } from './AdminClassShell';
import { ClassStatusActions, PublishProblemsModal } from './ClassStatusActions';
import CurriculumSection from './CurriculumSection';
import LessonModal from './LessonModal';
import SectionModal from './SectionModal';
import styles from '../styles/admin.module.scss';

function PublishPanel({ cls, statusControl }) {
    const { t } = useLanguage();
    const problems = cls.publish_problems || [];
    return (
        <aside className={classNames(styles.panel, styles.publishPanel)}>
            <h2>{t('recordedClasses.admin.checklist', 'Publish checklist')}</h2>
            {problems.length > 0 ? (
                <ul className={styles.problemList}>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
            ) : (
                <p className={styles.ready}>
                    <CheckIcon size={16} />
                    {cls.status === 'published'
                        ? t('recordedClasses.admin.isPublished', 'This class is published.')
                        : t('recordedClasses.admin.isReady', 'Ready to publish.')}
                </p>
            )}
            <div className={styles.publishActions}>
                <ClassStatusActions cls={cls} statusControl={statusControl} canPublish={problems.length === 0} />
            </div>
        </aside>
    );
}

export default function Curriculum() {
    const { t } = useLanguage();
    const { cls, refresh, reload, setCls } = useAdminClass();
    const statusControl = useClassStatus(refresh);
    const [dialog, setDialog] = useState(null);
    const [isReordering, setIsReordering] = useState(false);
    const sections = cls.sections || [];

    const saveOrder = async (nextSections, request) => {
        setCls((prev) => ({ ...prev, sections: nextSections }));
        setIsReordering(true);
        try {
            await request();
        } catch (failure) {
            toast.error(failure.message);
            // The order on screen may be wrong now, so load the real one.
            await reload();
        } finally {
            setIsReordering(false);
        }
    };

    const reorderSections = (next) => saveOrder(
        next,
        () => adminClassesApi.reorderSections(cls.id, next.map((section) => section.id))
    );
    const reorderLessons = (section, next) => saveOrder(
        sections.map((item) => (item.id === section.id ? { ...item, lessons: next } : item)),
        () => adminClassesApi.reorderLessons(cls.id, section.id, next.map((lesson) => lesson.id))
    );
    const sectionReorder = useReorder(sections, reorderSections, isReordering);

    const closeAndRefresh = () => {
        setDialog(null);
        refresh();
    };

    const confirmDelete = async () => {
        const { section, lesson } = dialog;
        setDialog((prev) => ({ ...prev, isBusy: true, error: '' }));
        try {
            if (lesson) await adminClassesApi.deleteLesson(cls.id, section.id, lesson.id);
            else await adminClassesApi.deleteSection(cls.id, section.id);
            toast.success(lesson
                ? t('recordedClasses.admin.lessonDeleted', 'Lesson deleted')
                : t('recordedClasses.admin.sectionDeleted', 'Section deleted'));
            closeAndRefresh();
        } catch (failure) {
            const hint = failure.code === 'LAST_LESSON'
                ? ` ${t('recordedClasses.admin.archiveFirst', 'Archive the class first.')}`
                : '';
            setDialog((prev) => ({ ...prev, isBusy: false, error: `${failure.message}${hint}` }));
        }
    };

    const deleting = dialog?.type === 'delete' ? dialog : null;

    return (
        <div className={styles.curriculumLayout}>
            <div className={styles.sections}>
                {sections.length === 0 && (
                    <StateMessage
                        icon={<VideoIcon size={24} />}
                        title={t('recordedClasses.admin.noSections', 'No sections yet')}
                        text={t('recordedClasses.admin.noSectionsText', 'Add a section, then add lessons to it.')}
                    />
                )}
                {sections.map((section, index) => (
                    <CurriculumSection
                        key={section.id}
                        section={section}
                        index={index}
                        count={sections.length}
                        sectionReorder={sectionReorder}
                        isBusy={isReordering}
                        onReorderLessons={reorderLessons}
                        open={setDialog}
                    />
                ))}
                <RcButton variant={sections.length ? 'secondary' : 'primary'} onClick={() => setDialog({ type: 'section' })}>
                    <PlusIcon size={16} />{t('recordedClasses.admin.addSection', 'Add section')}
                </RcButton>
            </div>
            <PublishPanel cls={cls} statusControl={statusControl} />

            {dialog?.type === 'section' && (
                <SectionModal classId={cls.id} section={dialog.section} onClose={() => setDialog(null)} onSaved={closeAndRefresh} />
            )}
            {dialog?.type === 'lesson' && (
                <LessonModal
                    classId={cls.id}
                    sectionId={dialog.section.id}
                    lesson={dialog.lesson}
                    onClose={() => setDialog(null)}
                    onSaved={closeAndRefresh}
                />
            )}
            <PublishProblemsModal statusControl={statusControl} />
            <ConfirmModal
                isOpen={Boolean(deleting)}
                onClose={() => setDialog(null)}
                onConfirm={confirmDelete}
                isLoading={Boolean(deleting?.isBusy)}
                title={deleting?.lesson
                    ? t('recordedClasses.admin.deleteLesson', 'Delete lesson?')
                    : t('recordedClasses.admin.deleteSection', 'Delete section?')}
                description={deleting?.lesson
                    ? t('recordedClasses.admin.cannotUndo', 'This cannot be undone.')
                    : t('recordedClasses.admin.deleteSectionText', 'This also deletes the lessons in it. It cannot be undone.')}
                itemLabel={deleting?.lesson?.title || deleting?.section?.title}
                errorMessage={deleting?.error}
                confirmText={t('recordedClasses.delete', 'Delete')}
                loadingText={t('recordedClasses.working', 'Working…')}
                cancelText={t('common.cancel', 'Cancel')}
            />
        </div>
    );
}
