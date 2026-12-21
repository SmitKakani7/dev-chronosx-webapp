'use client';
import React, { useState } from 'react';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi, findUserByEmail } from '@/services/recordedClasses/adminApi';
import { Field, TextInput, Toggle } from '../shared/fields';
import Modal from '../shared/Modal';
import { RcButton } from '../shared/ui';
import { validateAccessDays } from '../utils/validation';
import styles from '../styles/admin.module.scss';

/** Find a user by email, then give access for a number of days or for life. */
export default function GrantAccessModal({ classId, student, onClose, onGranted }) {
    const { t } = useLanguage();
    const [email, setEmail] = useState('');
    const [user, setUser] = useState(student || null);
    const [isLifetime, setIsLifetime] = useState(true);
    const [days, setDays] = useState('');
    const [errors, setErrors] = useState({});
    const [busy, setBusy] = useState('');

    const findUser = async () => {
        if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
            setErrors({ email: t('recordedClasses.admin.badEmail', 'Enter a full email address.') });
            return;
        }
        setErrors({});
        setBusy('find');
        try {
            const found = await findUserByEmail(email);
            if (found) {
                setUser({
                    user_id: found.id,
                    email: found.email,
                    name: [found.first_name, found.last_name].filter(Boolean).join(' '),
                });
            } else {
                setErrors({ email: t('recordedClasses.admin.userNotFound', 'No account uses this email.') });
            }
        } catch (failure) {
            setErrors({ email: failure.message });
        } finally {
            setBusy('');
        }
    };

    const grant = async () => {
        const daysError = isLifetime ? '' : validateAccessDays(days);
        setErrors({ access_days: daysError });
        if (daysError) return;
        setBusy('grant');
        try {
            await adminClassesApi.grantAccess(classId, user.user_id, isLifetime ? null : Number(days));
            toast.success(t('recordedClasses.admin.accessGranted', 'Access granted'));
            onGranted();
        } catch (failure) {
            setErrors({ ...failure.fieldErrors, form: failure.message });
            setBusy('');
        }
    };

    const submit = (event) => {
        event.preventDefault();
        if (user) grant();
        else findUser();
    };

    return (
        <Modal
            title={t('recordedClasses.admin.grantAccess', 'Grant access')}
            onClose={onClose}
            isLocked={busy === 'grant'}
            footer={(
                <>
                    <RcButton variant="secondary" onClick={onClose} disabled={busy === 'grant'}>{t('common.cancel', 'Cancel')}</RcButton>
                    <RcButton type="submit" form="grant-form" isLoading={Boolean(busy)}>
                        {user ? t('recordedClasses.admin.grantAccess', 'Grant access') : t('recordedClasses.admin.findUser', 'Find user')}
                    </RcButton>
                </>
            )}
        >
            <form id="grant-form" className={styles.modalForm} onSubmit={submit} noValidate>
                {user ? (
                    <>
                        <div className={styles.pickedUser}>
                            <span>{user.name && <strong>{user.name}</strong>}<small>{user.email}</small></span>
                            {!student && (
                                <RcButton variant="ghost" size="small" onClick={() => setUser(null)}>{t('recordedClasses.admin.changeUser', 'Change')}</RcButton>
                            )}
                        </div>
                        <Toggle label={t('recordedClasses.access.lifetime', 'Lifetime access')} checked={isLifetime} onChange={setIsLifetime} />
                        {!isLifetime && (
                            <Field label={t('recordedClasses.admin.accessDays', 'Days of access')} error={errors.access_days} isRequired>
                                <TextInput value={days} onChange={setDays} inputMode="numeric" autoFocus />
                            </Field>
                        )}
                    </>
                ) : (
                    <Field
                        label={t('recordedClasses.admin.userEmail', 'User email')}
                        error={errors.email}
                        hint={t('recordedClasses.admin.userEmailHint', 'Enter the full email of the account.')}
                        isRequired
                    >
                        <TextInput type="email" value={email} onChange={setEmail} autoFocus autoComplete="off" />
                    </Field>
                )}
                {errors.form && <p className={styles.formError} role="alert">{errors.form}</p>}
            </form>
        </Modal>
    );
}
