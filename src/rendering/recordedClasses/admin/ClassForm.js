'use client';
import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { LEVELS, ROUTES } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { Field, SelectInput, TextArea, TextInput, Toggle } from '../shared/fields';
import { PageHeader, RcButton, RcLink } from '../shared/ui';
import { formatLevel, formatPrice } from '../utils/format';
import { EMPTY_CLASS_FORM, toClassChanges, toClassForm, toCreateClassBody } from '../utils/payloads';
import { validateClass } from '../utils/validation';
import { useAdminClass } from './AdminClassShell';
import FileUpload from './FileUpload';
import styles from '../styles/admin.module.scss';

const parseTags = (text) => [...new Set(text.split(',').map((tag) => tag.trim()).filter(Boolean))];

/** Server field names that differ from the form's own. */
function toFormErrors(error) {
    const errors = {};
    Object.entries(error.fieldErrors || {}).forEach(([field, message]) => { errors[field.split('.')[0]] = message; });
    if (error.code === 'DUPLICATE_SLUG') errors.slug = error.message;
    return errors;
}

function PricePreview({ form }) {
    const { t } = useLanguage();
    const finalPrice = String(form.discount_price).trim() !== '' ? form.discount_price : form.price;
    if (String(finalPrice).trim() === '' || Number.isNaN(Number(finalPrice))) return null;
    return (
        <p className={styles.pricePreview}>
            {t('recordedClasses.admin.studentPays', 'Students pay {{price}} USD', { price: formatPrice(finalPrice) })}
        </p>
    );
}

function ClassFormBody({ cls, onSaved }) {
    const { t } = useLanguage();
    const formRef = useRef(null);
    const [initialForm, setInitialForm] = useState(() => (cls ? toClassForm(cls) : EMPTY_CLASS_FORM));
    const [form, setForm] = useState(initialForm);
    const [tagsText, setTagsText] = useState(() => initialForm.tags.join(', '));
    const [errors, setErrors] = useState({});
    const [uploads, setUploads] = useState({});
    const [isSaving, setIsSaving] = useState(false);
    const categories = useApiData('admin-categories', adminClassesApi.listCategories);

    const isUploading = Object.values(uploads).some(Boolean);
    const set = (field) => (value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: '' }));
    };
    const setBusy = (kind) => (isBusy) => setUploads((prev) => ({ ...prev, [kind]: isBusy }));

    const showErrors = (nextErrors) => {
        setErrors(nextErrors);
        requestAnimationFrame(() => {
            const target = formRef.current?.querySelector('[aria-invalid="true"], [role="alert"]');
            target?.focus?.();
            target?.scrollIntoView?.({ block: 'center' });
        });
    };

    const save = async (event) => {
        event.preventDefault();
        const problems = validateClass(form);
        if (Object.keys(problems).length) {
            showErrors(problems);
            toast.error(t('recordedClasses.errors.checkForm', 'Please check the highlighted fields.'));
            return;
        }
        const changes = cls ? toClassChanges(form, initialForm) : null;
        if (changes && !Object.keys(changes).length) {
            toast.info(t('recordedClasses.admin.noChanges', 'There are no changes to save.'));
            return;
        }
        setIsSaving(true);
        try {
            const { data } = cls
                ? await adminClassesApi.update(cls.id, changes)
                : await adminClassesApi.create(toCreateClassBody(form));
            toast.success(cls ? t('recordedClasses.admin.classSaved', 'Class saved') : t('recordedClasses.admin.draftSaved', 'Draft saved'));
            setInitialForm(form);
            setErrors({});
            await onSaved(data);
        } catch (failure) {
            showErrors(toFormErrors(failure));
            toast.error(failure.message);
        } finally {
            setIsSaving(false);
        }
    };

    const categoryOptions = (categories.data || [])
        .filter(({ id, is_active: isActive }) => isActive || id === form.category_id)
        .map(({ id, name }) => ({ value: id, label: name }));
    const hasNoCategory = categories.data && !categoryOptions.length;

    return (
        <form ref={formRef} className={styles.form} onSubmit={save} noValidate>
            <section className={styles.panel}>
                <h2>{t('recordedClasses.admin.basics', 'Basics')}</h2>
                <Field label={t('recordedClasses.admin.title', 'Title')} error={errors.title} isRequired>
                    <TextInput value={form.title} onChange={set('title')} maxLength={120} />
                </Field>
                <Field
                    label={t('recordedClasses.admin.slug', 'Link name')}
                    error={errors.slug}
                    hint={t('recordedClasses.admin.slugHint', 'Used in the class link. Leave empty to make it from the title.')}
                >
                    <TextInput value={form.slug} onChange={set('slug')} maxLength={140} placeholder="forex-for-beginners" />
                </Field>
                <Field label={t('recordedClasses.admin.shortDescription', 'Short description')} error={errors.short_description} isRequired>
                    <TextInput value={form.short_description} onChange={set('short_description')} maxLength={250} />
                </Field>
                <Field label={t('recordedClasses.admin.description', 'Full description')} error={errors.description} isRequired>
                    <TextArea value={form.description} onChange={set('description')} rows={7} maxLength={10000} />
                </Field>
                <div className={styles.fieldRow}>
                    <Field
                        label={t('recordedClasses.filters.category', 'Category')}
                        error={errors.category_id || categories.error?.message}
                        isRequired
                    >
                        <SelectInput
                            value={form.category_id}
                            onChange={set('category_id')}
                            options={categoryOptions}
                            disabled={!categories.data}
                            placeholder={categories.loading ? t('recordedClasses.loading', 'Loading…') : t('recordedClasses.admin.choose', 'Choose')}
                        />
                    </Field>
                    <Field label={t('recordedClasses.filters.level', 'Level')} error={errors.level} isRequired>
                        <SelectInput
                            value={form.level}
                            onChange={set('level')}
                            options={LEVELS.map((level) => ({ value: level, label: formatLevel(level) }))}
                            placeholder={t('recordedClasses.admin.choose', 'Choose')}
                        />
                    </Field>
                </div>
                {categories.error && <RcButton size="small" variant="secondary" onClick={() => categories.reload()}>{t('recordedClasses.retry', 'Try again')}</RcButton>}
                {hasNoCategory && (
                    <p className={styles.inlineNote}>
                        {t('recordedClasses.admin.noCategoriesText', 'Every class needs a category, so add one first.')}{' '}
                        <RcLink href={ROUTES.adminCategories}>{t('recordedClasses.admin.categories', 'Categories')}</RcLink>
                    </p>
                )}
                <div className={styles.fieldRow}>
                    <Field label={t('recordedClasses.class.instructor', 'Instructor')} error={errors.instructor_name} isRequired>
                        <TextInput value={form.instructor_name} onChange={set('instructor_name')} maxLength={80} />
                    </Field>
                    <Field label={t('recordedClasses.filters.language', 'Language')} error={errors.language} isRequired>
                        <TextInput value={form.language} onChange={set('language')} maxLength={40} />
                    </Field>
                </div>
                <Field
                    label={t('recordedClasses.admin.tags', 'Tags')}
                    error={errors.tags}
                    hint={t('recordedClasses.admin.tagsHint', 'Separate tags with commas. Up to 10.')}
                >
                    <TextInput value={tagsText} onChange={(text) => { setTagsText(text); set('tags')(parseTags(text)); }} />
                </Field>
            </section>

            <section className={styles.panel}>
                <h2>{t('recordedClasses.admin.media', 'Cover and trailer')}</h2>
                <div className={styles.fieldRow}>
                    <FileUpload
                        kind="thumbnail"
                        label={t('recordedClasses.admin.thumbnail', 'Thumbnail')}
                        currentUrl={cls?.thumbnail_url}
                        hasFile={Boolean(form.thumbnail_path || (cls?.thumbnail_url && form.thumbnail_path === initialForm.thumbnail_path))}
                        error={errors.thumbnail_path}
                        onUploaded={({ path }) => set('thumbnail_path')(path)}
                        onBusyChange={setBusy('thumbnail')}
                    />
                    <FileUpload
                        kind="preview-video"
                        label={t('recordedClasses.admin.previewVideo', 'Preview video (optional)')}
                        currentUrl={cls?.preview_video_url}
                        hasFile={Boolean(form.preview_video_path)}
                        error={errors.preview_video_path}
                        onUploaded={({ path }) => set('preview_video_path')(path)}
                        onRemove={() => set('preview_video_path')('')}
                        onBusyChange={setBusy('preview')}
                    />
                </div>
            </section>

            <section className={styles.panel}>
                <h2>{t('recordedClasses.admin.priceAccess', 'Price and access')}</h2>
                <Toggle label={t('recordedClasses.admin.isFree', 'Free class')} checked={form.is_free} onChange={set('is_free')} />
                {!form.is_free && (
                    <>
                        <div className={styles.fieldRow}>
                            <Field label={t('recordedClasses.admin.price', 'Price (USD)')} error={errors.price} isRequired>
                                <TextInput value={form.price} onChange={set('price')} inputMode="decimal" />
                            </Field>
                            <Field label={t('recordedClasses.admin.discountPrice', 'Discount price (USD, optional)')} error={errors.discount_price}>
                                <TextInput value={form.discount_price} onChange={set('discount_price')} inputMode="decimal" />
                            </Field>
                        </div>
                        <PricePreview form={form} />
                    </>
                )}
                <Toggle label={t('recordedClasses.access.lifetime', 'Lifetime access')} checked={form.is_lifetime} onChange={set('is_lifetime')} />
                {!form.is_lifetime && (
                    <Field label={t('recordedClasses.admin.accessDays', 'Days of access')} error={errors.access_duration_days} isRequired>
                        <TextInput value={form.access_duration_days} onChange={set('access_duration_days')} inputMode="numeric" />
                    </Field>
                )}
                <Toggle
                    label={t('recordedClasses.admin.featured', 'Featured')}
                    hint={t('recordedClasses.admin.featuredHint', 'Shown at the top of the catalog.')}
                    checked={form.is_featured}
                    onChange={set('is_featured')}
                />
            </section>

            <div className={styles.formActions}>
                {isUploading && <span>{t('recordedClasses.upload.wait', 'Wait for the upload to finish.')}</span>}
                <RcButton type="submit" size="large" isLoading={isSaving} disabled={isUploading}>
                    {cls ? t('recordedClasses.admin.saveChanges', 'Save changes') : t('recordedClasses.admin.saveDraft', 'Save as draft')}
                </RcButton>
            </div>
        </form>
    );
}

export function CreateClass() {
    const { t, language } = useLanguage();
    const router = useRouter();
    return (
        <div className={styles.page}>
            <PageHeader
                title={t('recordedClasses.admin.newClass', 'New class')}
                back={<RcLink href={ROUTES.admin} className={styles.backLink}>{t('recordedClasses.admin.allClasses', 'All classes')}</RcLink>}
            />
            <ClassFormBody onSaved={(created) => router.push(getLocalizedHref(ROUTES.adminClass(created.id, 'curriculum'), language))} />
        </div>
    );
}

export function EditClass() {
    const { cls, refresh } = useAdminClass();
    return <ClassFormBody key={cls.id} cls={cls} onSaved={refresh} />;
}
