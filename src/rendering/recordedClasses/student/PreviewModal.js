'use client';
import React, { useRef } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useLessonPlayback } from '../hooks/useLessonPlayback';
import Modal from '../shared/Modal';
import { lessonTitle } from '../utils/displayText';
import { EnrollAction } from './EnrollAction';
import VideoStage from './VideoStage';
import styles from '../styles/student.module.scss';

/** Plays a free-preview lesson on the class page, for guests too. */
export default function PreviewModal({ cls, lesson, enroll, onClose }) {
    const { t } = useLanguage();
    const videoRef = useRef(null);
    const playback = useLessonPlayback({ classId: cls.id, lessonId: lesson.id, videoRef, autoPlay: true });

    return (
        <Modal
            isWide
            title={t('recordedClasses.preview.title', 'Preview: {{title}}', { title: lessonTitle(lesson, cls.sections) })}
            onClose={onClose}
            footer={<div className={styles.previewFooter}><EnrollAction cls={cls} enroll={enroll} /></div>}
        >
            <VideoStage videoRef={videoRef} playback={playback} title={lessonTitle(lesson, cls.sections)} />
        </Modal>
    );
}
