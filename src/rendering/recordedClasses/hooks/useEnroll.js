'use client';
import { useCallback, useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { getDashboardReturnPath, goToLogin, hasSession } from '@/services/recordedClasses/client';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';

function isSafeCheckoutUrl(value) {
    try {
        return new URL(value).protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Enroll in, buy or renew a class.
 * Free classes call `onEnrolled`; paid ones leave for the payment page.
 */
export function useEnroll(onEnrolled) {
    const { t } = useLanguage();
    const [enrollingId, setEnrollingId] = useState(null);
    const [unavailableMessage, setUnavailableMessage] = useState('');
    const busyRef = useRef(false);

    const enroll = useCallback(async (classId) => {
        if (busyRef.current) return;
        if (!hasSession()) {
            goToLogin(getDashboardReturnPath());
            return;
        }
        busyRef.current = true;
        setEnrollingId(classId);
        let isLeaving = false;
        try {
            const { data } = await studentClassesApi.enroll(classId);
            if (data?.enrolled) {
                toast.success(t('recordedClasses.enroll.done', 'You are enrolled. Start learning!'));
                await onEnrolled?.();
            } else if (isSafeCheckoutUrl(data?.checkout_url)) {
                isLeaving = true;
                window.location.href = data.checkout_url;
            } else {
                toast.error(t('recordedClasses.enroll.badCheckout', 'The payment page could not be opened. Please try again.'));
            }
        } catch (error) {
            if (error.code === 'PAYMENT_UNAVAILABLE') setUnavailableMessage(error.message);
            toast.error(error.message);
        } finally {
            // Keep the button busy while the browser moves to the payment page.
            if (!isLeaving) {
                busyRef.current = false;
                setEnrollingId(null);
            }
        }
    }, [onEnrolled, t]);

    return { enroll, enrollingId, unavailableMessage };
}
