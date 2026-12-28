'use client';
import React, { useEffect, useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { NEXT_LESSON_COUNTDOWN_SECONDS } from '../constants';
import { useClassRoutes } from '../hooks/useClassRoutes';
import { useLessonPlayback } from '../hooks/useLessonPlayback';
import { useWatchTracker } from '../hooks/useWatchTracker';
import { FilterSelect } from '../shared/fields';
import { CheckIcon, DownloadIcon, LockIcon } from '../shared/icons';
import { RcButton, StateMessage } from '../shared/ui';
import { flattenLessons, getNextLesson } from '../utils/curriculum';
import { formatDuration, formatFileSize } from '../utils/format';
import { EnrollAction } from './EnrollAction';
import { cleanOptional, lessonTitle } from '../utils/displayText';
import { useLearn } from './LearnShell';
import VideoStage from './VideoStage';
import styles from '../styles/player.module.scss';

const SPEEDS = ['0.75', '1', '1.25', '1.5', '1.75', '2'];

function NextLessonCountdown({ lesson, onNext, onCancel }) {
    const { cls } = useLearn();
    const { t } = useLanguage();
    const [seconds, setSeconds] = useState(NEXT_LESSON_COUNTDOWN_SECONDS);
    const onNextRef = useRef(onNext);
    onNextRef.current = onNext;

    useEffect(() => {
        if (seconds <= 0) {
            onNextRef.current();
            return undefined;
        }
        const timer = setTimeout(() => setSeconds((value) => value - 1), 1000);
        return () => clearTimeout(timer);
    }, [seconds]);

    return (
        <div className={styles.overlay}>
            <div className={styles.nextCard}>
                <p>{t('recordedClasses.player.nextIn', 'Next lesson in {{seconds}}', { seconds: Math.max(0, seconds) })}</p>
                <strong>{lessonTitle(lesson, cls.sections)}</strong>
                <div>
                    <RcButton onClick={onNext}>{t('recordedClasses.player.playNow', 'Play now')}</RcButton>
                    <RcButton variant="secondary" onClick={onCancel}>{t('common.cancel', 'Cancel')}</RcButton>
                </div>
            </div>
        </div>
    );
}

function ResourceList({ playback }) {
    const { t } = useLanguage();
    const { resources, areResourcesFresh, renewResourceUrl } = playback;
    if (!resources.length) return null;

    const download = async (event, index) => {
        if (areResourcesFresh()) return;
        event.preventDefault();
        try {
            const url = await renewResourceUrl(index);
            if (url) window.location.assign(url);
        } catch (error) {
            toast.error(error.message);
        }
    };

    return (
        <section className={styles.resources}>
            <h2>{t('recordedClasses.player.resources', 'Resources')}</h2>
            <ul>
                {resources.map((resource, index) => (
                    <li key={`${resource.title}-${index}`}>
                        <a href={resource.url} target="_blank" rel="noopener noreferrer" onClick={(event) => download(event, index)}>
                            <DownloadIcon size={16} />
                            <span>{resource.title}</span>
                            <small>{[resource.file_type?.toUpperCase(), formatFileSize(resource.file_size_bytes)].filter(Boolean).join(' · ')}</small>
                        </a>
                    </li>
                ))}
            </ul>
        </section>
    );
}

function ActiveLesson({ lesson }) {
    const { t } = useLanguage();
    const routes = useClassRoutes();
    const { cls, enroll, applyProgress, openLesson, shouldAutoPlayRef } = useLearn();
    const videoRef = useRef(null);
    const [speed, setSpeed] = useState('1');
    const [isCountingDown, setIsCountingDown] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const isEnrolled = cls.enrollment_status === 'active';
    const isCompleted = Boolean(lesson.progress?.is_completed);
    const nextLesson = getNextLesson(cls.sections, lesson.id);

    const playback = useLessonPlayback({ classId: cls.id, lessonId: lesson.id, videoRef, autoPlay: shouldAutoPlayRef.current });
    const tracker = useWatchTracker({
        videoRef,
        classId: cls.id,
        lessonId: lesson.id,
        durationSeconds: lesson.duration_seconds,
        enabled: isEnrolled,
        onProgress: applyProgress,
    });

    // A newly loaded video goes back to normal speed, so set it again.
    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        video.defaultPlaybackRate = Number(speed);
        video.playbackRate = Number(speed);
    }, [speed, playback.source]);

    const toggleComplete = async () => {
        setIsSaving(true);
        try {
            const { data } = await studentClassesApi.setComplete(cls.id, lesson.id, !isCompleted);
            if (isCompleted) tracker.reset();
            applyProgress(lesson.id, data);
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <>
            <VideoStage
                videoRef={videoRef}
                playback={playback}
                title={lessonTitle(lesson, cls.sections)}
                enrollAction={isEnrolled
                    ? <RcButton variant="secondary" href={routes.classPage(cls.slug)}>{t('recordedClasses.player.backToClass', 'Back to class')}</RcButton>
                    : <EnrollAction cls={cls} enroll={enroll} />}
                onEnded={() => { if (nextLesson) setIsCountingDown(true); }}
            >
                {isCountingDown && nextLesson && (
                    <NextLessonCountdown
                        lesson={nextLesson}
                        onNext={() => { setIsCountingDown(false); openLesson(nextLesson); }}
                        onCancel={() => setIsCountingDown(false)}
                    />
                )}
            </VideoStage>

            <div className={styles.lessonHeader}>
                <div>
                    <h1>{lessonTitle(lesson, cls.sections)}</h1>
                    <p>{formatDuration(lesson.duration_seconds)}</p>
                </div>
                <div className={styles.lessonActions}>
                    <FilterSelect
                        label={t('recordedClasses.player.speed', 'Playback speed')}
                        value={speed}
                        options={SPEEDS.map((value) => ({ value, label: `${value}×` }))}
                        onChange={setSpeed}
                    />
                    {isEnrolled && (
                        <RcButton variant="secondary" isLoading={isSaving} onClick={toggleComplete}>
                            {isCompleted && <CheckIcon size={16} />}
                            {isCompleted
                                ? t('recordedClasses.player.markIncomplete', 'Mark incomplete')
                                : t('recordedClasses.player.markComplete', 'Mark complete')}
                        </RcButton>
                    )}
                    {nextLesson && (
                        <RcButton onClick={() => openLesson(nextLesson)}>{t('recordedClasses.player.next', 'Next lesson')}</RcButton>
                    )}
                </div>
            </div>
            {cleanOptional(lesson.description) && <p className={styles.lessonDescription}>{lesson.description}</p>}
            <ResourceList playback={playback} />
        </>
    );
}

export default function LessonPlayer({ lessonId }) {
    const { t } = useLanguage();
    const routes = useClassRoutes();
    const { cls, enroll } = useLearn();
    const lesson = flattenLessons(cls.sections).find((item) => item.id === lessonId);

    if (!lesson) {
        return (
            <StateMessage title={t('recordedClasses.player.notFound', 'Lesson not found')}>
                <RcButton href={routes.classPage(cls.slug)}>{t('recordedClasses.player.backToClass', 'Back to class')}</RcButton>
            </StateMessage>
        );
    }
    if (lesson.is_locked) {
        return (
            <StateMessage
                icon={<LockIcon size={24} />}
                title={t('recordedClasses.enroll.lockedTitle', 'This lesson is locked')}
                text={t('recordedClasses.enroll.lockedText', 'Get access to “{{title}}” to watch every lesson.', { title: cls.title })}
            >
                <EnrollAction cls={cls} enroll={enroll} />
            </StateMessage>
        );
    }
    return <ActiveLesson key={lesson.id} lesson={lesson} />;
}
