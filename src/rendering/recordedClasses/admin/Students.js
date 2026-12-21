'use client';
import React, { useState } from 'react';
import ConfirmModal from '@/components/confirmModal';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { adminClassesApi } from '@/services/recordedClasses/adminApi';
import { ADMIN_PAGE_SIZE } from '../constants';
import { useApiData } from '../hooks/useApiData';
import { useQueryFilters } from '../hooks/useQueryFilters';
import { DebouncedInput } from '../shared/fields';
import { PlusIcon, UserIcon } from '../shared/icons';
import { Badge, ErrorState, getStatusTone, Pagination, ProgressBar, RcButton, StateMessage, TableSkeleton } from '../shared/ui';
import { formatDate, formatPercent, formatStatus } from '../utils/format';
import { useAdminClass } from './AdminClassShell';
import GrantAccessModal from './GrantAccessModal';
import StudentDrawer from './StudentDrawer';
import styles from '../styles/admin.module.scss';

function StudentRow({ student, onOpen, onRevoke, onGrant }) {
    const { t } = useLanguage();
    const enrollmentTypes = {
        paid: t('recordedClasses.paid', 'Paid'),
        free: t('recordedClasses.free', 'Free'),
        admin_assigned: t('recordedClasses.admin.assigned', 'Given by admin'),
    };
    return (
        <tr>
            <td>
                <button type="button" className={styles.linkButton} onClick={() => onOpen(student)}>{student.name || student.email}</button>
                <small>{student.email}</small>
            </td>
            <td>
                <Badge tone={getStatusTone(student.access_status)}>{formatStatus(student.access_status)}</Badge>
                <small>
                    {enrollmentTypes[student.enrollment_type] || student.enrollment_type}
                    {student.access_expires_at && ` · ${formatDate(student.access_expires_at)}`}
                </small>
            </td>
            <td className={styles.progressCell}>
                <ProgressBar value={student.completion_percentage} label={t('recordedClasses.progress', 'Class progress')} />
                <small>{formatPercent(student.completion_percentage)}</small>
            </td>
            <td>
                {student.last_lesson?.title || (typeof student.last_lesson === 'string' && student.last_lesson) || '—'}
                {student.last_accessed_at && <small>{formatDate(student.last_accessed_at)}</small>}
            </td>
            <td>
                <div className={styles.rowActions}>
                    <RcButton size="small" variant="secondary" onClick={() => onOpen(student)}>{t('recordedClasses.admin.viewProgress', 'Progress')}</RcButton>
                    {student.access_status === 'active' ? (
                        <RcButton size="small" variant="danger" onClick={() => onRevoke(student)}>{t('recordedClasses.admin.revoke', 'Revoke')}</RcButton>
                    ) : (
                        <RcButton size="small" variant="secondary" onClick={() => onGrant(student)}>{t('recordedClasses.admin.grantAccess', 'Grant access')}</RcButton>
                    )}
                </div>
            </td>
        </tr>
    );
}

export default function Students() {
    const { t } = useLanguage();
    const { cls } = useAdminClass();
    const { filters, setFilters } = useQueryFilters(['search']);
    const params = { ...filters, limit: ADMIN_PAGE_SIZE };
    const { data: students, meta, error, loading, reload, refresh } = useApiData(
        `students-${cls.id}-${JSON.stringify(params)}`,
        () => adminClassesApi.students(cls.id, params)
    );
    const [opened, setOpened] = useState(null);
    const [granting, setGranting] = useState(null);
    const [revoking, setRevoking] = useState(null);

    const revoke = async () => {
        setRevoking((prev) => ({ ...prev, isBusy: true, error: '' }));
        try {
            await adminClassesApi.revokeAccess(cls.id, revoking.student.user_id);
            toast.success(t('recordedClasses.admin.accessRevoked', 'Access revoked'));
            setRevoking(null);
            refresh();
        } catch (failure) {
            setRevoking((prev) => ({ ...prev, isBusy: false, error: failure.message }));
        }
    };

    return (
        <div className={styles.sections}>
            <div className={styles.filters}>
                <DebouncedInput
                    isSearch
                    value={filters.search}
                    label={t('recordedClasses.admin.searchStudents', 'Search name or email')}
                    onChange={(search) => setFilters({ search })}
                />
                <RcButton onClick={() => setGranting({})}><PlusIcon size={16} />{t('recordedClasses.admin.grantAccess', 'Grant access')}</RcButton>
            </div>

            {loading && <TableSkeleton />}
            {error && <ErrorState error={error} onRetry={reload} />}
            {students?.length === 0 && (
                <StateMessage
                    icon={<UserIcon size={24} />}
                    title={filters.search
                        ? t('recordedClasses.admin.noStudentMatch', 'No students match your search')
                        : t('recordedClasses.admin.noStudents', 'No students yet')}
                />
            )}
            {students?.length > 0 && (
                <div className={styles.tableWrap}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>{t('recordedClasses.admin.student', 'Student')}</th>
                                <th>{t('recordedClasses.admin.access', 'Access')}</th>
                                <th>{t('recordedClasses.progress', 'Class progress')}</th>
                                <th>{t('recordedClasses.admin.lastLesson', 'Last lesson')}</th>
                                <th className={styles.alignEnd}>{t('recordedClasses.admin.actions', 'Actions')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {students.map((student) => (
                                <StudentRow
                                    key={student.user_id}
                                    student={student}
                                    onOpen={setOpened}
                                    onRevoke={(target) => setRevoking({ student: target })}
                                    onGrant={(target) => setGranting({ student: target })}
                                />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            <Pagination meta={meta} onPage={(page) => setFilters({ page })} />

            {opened && <StudentDrawer classId={cls.id} student={opened} onClose={() => setOpened(null)} />}
            {granting && (
                <GrantAccessModal
                    classId={cls.id}
                    student={granting.student}
                    onClose={() => setGranting(null)}
                    onGranted={() => { setGranting(null); refresh(); }}
                />
            )}
            <ConfirmModal
                isOpen={Boolean(revoking)}
                onClose={() => setRevoking(null)}
                onConfirm={revoke}
                isLoading={Boolean(revoking?.isBusy)}
                title={t('recordedClasses.admin.revokeTitle', 'Revoke access?')}
                description={t('recordedClasses.admin.revokeText', 'The student can no longer watch this class and cannot enroll again on their own.')}
                itemLabel={revoking?.student.email}
                errorMessage={revoking?.error}
                confirmText={t('recordedClasses.admin.revoke', 'Revoke')}
                loadingText={t('recordedClasses.working', 'Working…')}
                cancelText={t('common.cancel', 'Cancel')}
            />
        </div>
    );
}
