'use client';
import React, { useState } from 'react';
import classNames from 'classnames';
import { useLanguage } from '@/context/LanguageContext';
import { CheckIcon, ChevronDownIcon, LockIcon, PlayIcon } from '../shared/icons';
import { ProgressBar } from '../shared/ui';
import { cleanOptional, lessonTitle, sectionTitle } from '../utils/displayText';
import { formatDuration, formatLessonCount } from '../utils/format';
import styles from '../styles/student.module.scss';

function LessonRow({ lesson, sections, isCurrent, showPreview, onSelect }) {
    const { t } = useLanguage();
    const { progress } = lesson;
    const isDone = Boolean(progress?.is_completed);
    const stateLabel = lesson.is_locked
        ? t('recordedClasses.lesson.locked', 'Locked')
        : isDone ? t('recordedClasses.lesson.completed', 'Completed') : '';
    const Icon = lesson.is_locked ? LockIcon : isDone ? CheckIcon : PlayIcon;

    return (
        <li>
            <button
                type="button"
                className={classNames(styles.lesson, isCurrent && styles.lessonCurrent, isDone && styles.lessonDone)}
                aria-current={isCurrent ? 'true' : undefined}
                onClick={() => onSelect(lesson)}
            >
                <span className={styles.lessonIcon} role={stateLabel ? 'img' : undefined} aria-label={stateLabel || undefined}>
                    <Icon size={14} />
                </span>
                <span className={styles.lessonText}>
                    <span>{lessonTitle(lesson, sections)}</span>
                    {progress && !isDone && progress.watch_percentage > 0 && (
                        <ProgressBar isThin value={progress.watch_percentage} label={t('recordedClasses.lesson.watched', 'Watched')} />
                    )}
                </span>
                {showPreview && lesson.is_free_preview && (
                    <span className={styles.previewTag}>{t('recordedClasses.lesson.preview', 'Preview')}</span>
                )}
                <span className={styles.lessonDuration}>{formatDuration(lesson.duration_seconds)}</span>
            </button>
        </li>
    );
}

/** Sections as an accordion. The section with the current lesson (or the first) starts open. */
export default function CurriculumList({ sections, currentLessonId, showPreview = false, onSelect }) {
    const [toggled, setToggled] = useState({});
    const currentSection = sections.find((section) => section.lessons?.some((lesson) => lesson.id === currentLessonId)) || sections[0];

    return (
        <div className={styles.curriculum}>
            {sections.map((section, sectionIndex) => {
                const isOpen = toggled[section.id] ?? section.id === currentSection?.id;
                const description = cleanOptional(section.description);
                return (
                    <section key={section.id} className={styles.curriculumSection}>
                        <button
                            type="button"
                            className={styles.sectionToggle}
                            aria-expanded={isOpen}
                            onClick={() => setToggled((prev) => ({ ...prev, [section.id]: !isOpen }))}
                        >
                            <span>
                                <strong>{sectionTitle(section, sectionIndex)}</strong>
                                <small>{formatLessonCount(section.lessons?.length)}</small>
                            </span>
                            <ChevronDownIcon className={isOpen ? styles.chevronOpen : undefined} />
                        </button>
                        {isOpen && (
                            <>
                                {description && <p className={styles.sectionText}>{description}</p>}
                                <ul>
                                    {(section.lessons || []).map((lesson) => (
                                        <LessonRow
                                            key={lesson.id}
                                            lesson={lesson}
                                            sections={sections}
                                            isCurrent={lesson.id === currentLessonId}
                                            showPreview={showPreview}
                                            onSelect={onSelect}
                                        />
                                    ))}
                                </ul>
                            </>
                        )}
                    </section>
                );
            })}
        </div>
    );
}
