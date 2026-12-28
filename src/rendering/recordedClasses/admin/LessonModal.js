'use client';
import React, { useCallback, useState } from 'react';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { readVideoDuration } from '@/services/recordedClasses/uploadService';
import { MAX_RESOURCES } from '../constants';
import { Field, TextArea, TextInput, Toggle } from '../shared/fields';
import { PlusIcon } from '../shared/icons';
import Modal from '../shared/Modal';
import { RcButton } from '../shared/ui';
import { formatDuration } from '../utils/format';
import { toCreateLessonBody, toLessonChanges, toLessonForm } from '../utils/payloads';
import { cleanOptional } from '../utils/displayText';
import { validateLesson } from '../utils/validation';
import FileUpload from './FileUpload';
import styles from '../styles/admin.module.scss';

let nextResourceKey = 0;
const withKey = (resource) => ({ ...resource, key: ++nextResourceKey });

function ResourceEditor({ resources, errors, onChange, onBusyChange }) {
    const { t } = useLanguage();
    const update = (key, changes) => onChange((list) => list.map((item) => (item.key === key ? { ...item, ...changes } : item)));

    return (
        <fieldset className={styles.fieldset}>
            <legend>{t('recordedClasses.admin.resources', 'Downloads (up to 5)')}</legend>
            {resources.map((resource, index) => (
                <div key={resource.key} className={styles.resourceRow}>
                    <Field label={t('recordedClasses.admin.resourceTitle', 'File title')} error={errors[`resources.${index}.title`]} isRequired>
                        <TextInput value={resource.title} onChange={(title) => update(resource.key, { title })} maxLength={80} />
                    </Field>
                    <FileUpload
                        kind="resource"
                        label={t('recordedClasses.admin.resourceFile', 'File')}
                        hasFile={Boolean(resource.path)}
                        error={errors[`resources.${index}.path`]}
                        isRequired
                        onUploaded={({ path }) => update(resource.key, { path })}
                        onBusyChange={(isBusy) => onBusyChange(`resource-${resource.key}`, isBusy)}
                    />
                    <RcButton variant="ghost" size="small" onClick={() => onChange((list) => list.filter((item) => item.key !== resource.key))}>
                        {t('recordedClasses.remove', 'Remove')}
                    </RcButton>
                </div>
            ))}
            {resources.length < MAX_RESOURCES && (
                <RcButton variant="secondary" size="small" onClick={() => onChange((list) => [...list, withKey({ title: '', path: '' })])}>
                    <PlusIcon size={14} />{t('recordedClasses.admin.addResource', 'Add download')}
                </RcButton>
            )}
        </fieldset>
    );
}

export default function LessonModal({ classId, sectionId, lesson, onClose, onSaved }) {
    const { t } = useLanguage();
    const [initialForm] = useState(() => toLessonForm(lesson));
    const [form, setForm] = useState(() => ({ ...initialForm, resources: initialForm.resources.map(withKey) }));
    const [errors, setErrors] = useState({});
    const [formError, setFormError] = useState('');
    const [uploads, setUploads] = useState({});
    const [isSaving, setIsSaving] = useState(false);
    const [isReadingLength, setIsReadingLength] = useState(false);

    const isUploading = Object.values(uploads).some(Boolean);
    const set = (field) => (value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: '' }));
    };
    const setBusy = useCallback((name, isBusy) => setUploads((prev) => ({ ...prev, [name]: isBusy })), []);

    const handleVideo = ({ path, durationSeconds, fileName }) => {
        setForm((prev) => ({
            ...prev,
            video_path: path,
            duration_seconds: durationSeconds ? String(durationSeconds) : '',
            // Use the file name as a title only when it reads like one (not "7579945-uhd_4096_2160_25fps").
            title: prev.title || cleanOptional(fileName.replace(/\.[^.]+$/, '')).slice(0, 120),
        }));
        setErrors((prev) => ({
            ...prev,
            video_path: '',
            duration_seconds: durationSeconds
                ? ''
                : t('recordedClasses.admin.lengthUnknown', 'The browser could not read the video length. Enter it here.'),
        }));
    };

    const readLinkLength = async () => {
        const link = form.video_url.trim();
        if (!/^https:\/\/.+\.mp4$/i.test(link) || form.duration_seconds) return;
        setIsReadingLength(true);
        const seconds = await readVideoDuration(link);
        setIsReadingLength(false);
        if (seconds) setForm((prev) => (prev.duration_seconds ? prev : { ...prev, duration_seconds: String(seconds) }));
    };

    const save = async (event) => {
        event.preventDefault();
        const problems = validateLesson(form);
        setErrors(problems);
        setFormError('');
        if (Object.keys(problems).length) {
            setFormError(t('recordedClasses.errors.checkForm', 'Please check the highlighted fields.'));
            return;
        }
        setIsSaving(true);
        try {
            if (lesson) {
                const changes = toLessonChanges(form, initialForm);
                if (Object.keys(changes).length) await adminClassesApi.updateLesson(classId, sectionId, lesson.id, changes);
            } else {
                await adminClassesApi.createLesson(classId, sectionId, toCreateLessonBody(form));
            }
            toast.success(t('recordedClasses.admin.lessonSaved', 'Lesson saved'));
            onSaved();
        } catch (failure) {
            setErrors(failure.fieldErrors || {});
            setFormError(failure.message);
            setIsSaving(false);
        }
    };

    const sources = [
        ['upload', t('recordedClasses.admin.uploadVideo', 'Upload a video')],
        ['link', t('recordedClasses.admin.linkVideo', 'Use a video link')],
    ];
    const lengthHint = Number(form.duration_seconds) > 0
        ? formatDuration(form.duration_seconds)
        : t('recordedClasses.admin.durationHint', 'Filled in from the video when possible.');

    return (
        <Modal
            isWide
            title={lesson ? t('recordedClasses.admin.editLesson', 'Edit lesson') : t('recordedClasses.admin.addLesson', 'Add lesson')}
            onClose={onClose}
            isLocked={isSaving || isUploading}
            footer={(
                <>
                    {isUploading && <span className={styles.footerNote}>{t('recordedClasses.upload.wait', 'Wait for the upload to finish.')}</span>}
                    <RcButton variant="secondary" onClick={onClose} disabled={isSaving || isUploading}>{t('common.cancel', 'Cancel')}</RcButton>
                    <RcButton type="submit" form="lesson-form" isLoading={isSaving} disabled={isUploading}>{t('recordedClasses.save', 'Save')}</RcButton>
                </>
            )}
        >
            <form id="lesson-form" className={styles.modalForm} onSubmit={save} noValidate>
                <fieldset className={styles.fieldset}>
                    <legend>{t('recordedClasses.admin.video', 'Video')}</legend>
                    <div className={styles.radioRow}>
                        {sources.map(([value, label]) => (
                            <label key={value}>
                                <input
                                    type="radio"
                                    name="video_source"
                                    checked={form.video_source === value}
                                    disabled={isUploading}
                                    onChange={() => set('video_source')(value)}
                                />
                                {label}
                            </label>
                        ))}
                    </div>
                    {form.video_source === 'upload' ? (
                        <FileUpload
                            kind="lesson-video"
                            label={t('recordedClasses.admin.videoFile', 'Video file')}
                            hasFile={Boolean(form.video_path)}
                            error={errors.video_path}
                            isRequired
                            onUploaded={handleVideo}
                            onBusyChange={(isBusy) => setBusy('video', isBusy)}
                        />
                    ) : (
                        <Field
                            label={t('recordedClasses.admin.videoLink', 'Video link')}
                            error={errors.video_url}
                            hint={t('recordedClasses.admin.videoLinkHint', 'An https link that ends in .mp4 or .m3u8')}
                            isRequired
                        >
                            <TextInput type="url" value={form.video_url} onChange={set('video_url')} onBlur={readLinkLength} />
                        </Field>
                    )}
                    <Field
                        label={t('recordedClasses.admin.duration', 'Length in seconds')}
                        error={errors.duration_seconds}
                        hint={isReadingLength ? t('recordedClasses.admin.readingLength', 'Reading the video length…') : lengthHint}
                        isRequired
                    >
                        <TextInput value={form.duration_seconds} onChange={set('duration_seconds')} inputMode="numeric" />
                    </Field>
                </fieldset>

                <Field label={t('recordedClasses.admin.title', 'Title')} error={errors.title} isRequired>
                    <TextInput value={form.title} onChange={set('title')} maxLength={120} />
                </Field>
                <Field label={t('recordedClasses.admin.descriptionOptional', 'Description (optional)')} error={errors.description}>
                    <TextArea value={form.description} onChange={set('description')} rows={3} maxLength={2000} />
                </Field>
                <Toggle
                    label={t('recordedClasses.admin.freePreview', 'Free preview')}
                    hint={t('recordedClasses.admin.freePreviewHint', 'Anyone can watch this lesson without buying.')}
                    checked={form.is_free_preview}
                    onChange={set('is_free_preview')}
                />
                <Toggle
                    label={t('recordedClasses.status.active', 'Active')}
                    hint={t('recordedClasses.admin.activeHint', 'Students only see active items.')}
                    checked={form.is_active}
                    onChange={set('is_active')}
                />
                <ResourceEditor
                    resources={form.resources}
                    errors={errors}
                    onChange={(update) => setForm((prev) => ({ ...prev, resources: update(prev.resources) }))}
                    onBusyChange={setBusy}
                />
                {formError && <p className={styles.formError} role="alert">{formError}</p>}
            </form>
        </Modal>
    );
}
