'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './emailOtpVerification.module.scss';
import Button from '@/components/button';
import { authApi } from '@/lib/api';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

const DarkLogo = '/assets/logo/logo.png';
const LightLogo = '/assets/logo/darklogo.png';
const ArrowIcon = '/assets/icons/arrow.svg';

export default function EmailOtpVerification({
    email = '',
    title,
    subtitle,
    onSuccess,
    onBack,
    backText,
    redirectToOnSuccess = '/login',
    otpType = 'registration',
    showLogo = true,
    variant = 'card'
}) {
    const router = useRouter();
    const { t } = useLanguage();
    const { theme } = useTheme();
    const Logo = theme === 'light' ? LightLogo : DarkLogo;

    const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
    const [loading, setLoading] = useState(false);
    const [resending, setResending] = useState(false);
    const [error, setError] = useState('');
    const [timer, setTimer] = useState(300);

    const inputRefs = useRef([]);

    // Focus first input on mount
    useEffect(() => {
        if (inputRefs.current[0]) {
            inputRefs.current[0].focus();
        }
    }, []);

    // 5-minute (300-second) countdown timer for resend
    useEffect(() => {
        if (timer <= 0) return;
        const interval = setInterval(() => {
            setTimer((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(interval);
    }, [timer]);

    const handleOtpChange = (index, value) => {
        // Handle Paste (e.g. user pasted full 6 digits)
        if (value.length > 1) {
            const digits = value.replace(/\D/g, '').slice(0, 6).split('');
            const newOtp = [...otpValues];
            digits.forEach((d, i) => {
                newOtp[i] = d;
            });
            setOtpValues(newOtp);
            setError('');

            const nextFocus = Math.min(digits.length, 5);
            if (inputRefs.current[nextFocus]) {
                inputRefs.current[nextFocus].focus();
            }

            if (digits.length === 6) {
                executeVerification(newOtp.join(''));
            }
            return;
        }

        const digit = value.replace(/\D/g, '');
        const newOtp = [...otpValues];
        newOtp[index] = digit;
        setOtpValues(newOtp);
        setError('');

        // Move to next box if digit entered
        if (digit && index < 5 && inputRefs.current[index + 1]) {
            inputRefs.current[index + 1].focus();
        }

        // Auto submit if last digit entered
        if (digit && index === 5) {
            const fullCode = newOtp.join('');
            if (fullCode.length === 6) {
                executeVerification(fullCode);
            }
        }
    };

    const handleKeyDown = (index, e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            const fullCode = otpValues.join('');
            if (fullCode.length === 6 && !loading) {
                executeVerification(fullCode);
            }
            return;
        }

        if (e.key === 'Backspace') {
            if (!otpValues[index] && index > 0 && inputRefs.current[index - 1]) {
                inputRefs.current[index - 1].focus();
            }
        } else if (e.key === 'ArrowLeft' && index > 0 && inputRefs.current[index - 1]) {
            inputRefs.current[index - 1].focus();
        } else if (e.key === 'ArrowRight' && index < 5 && inputRefs.current[index + 1]) {
            inputRefs.current[index + 1].focus();
        }
    };

    const executeVerification = async (codeToVerify) => {
        const otpCode = codeToVerify || otpValues.join('');
        if (!email) {
            setError(t('auth.emailRequired', 'Email address is missing.'));
            return;
        }
        if (otpCode.length < 6) {
            setError(t('auth.enterCompleteCode', 'Please enter the complete 6-digit verification code.'));
            return;
        }

        setLoading(true);
        setError('');

        try {
            const res = await authApi.verifyOtp(email, otpCode);
            const successMsg = res?.message || t('auth.emailVerifiedSuccess', 'Email verified successfully! You can now sign in.');
            toast.success(successMsg);

            if (onSuccess) {
                onSuccess(res, otpCode);
            } else if (redirectToOnSuccess) {
                router.push(redirectToOnSuccess);
            }
        } catch (err) {
            const msg = typeof err.message === 'string'
                ? err.message
                : t('auth.invalidOtp', 'Invalid verification code. Please check and try again.');
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    const handleResend = async () => {
        if (timer > 0 || resending || !email) return;

        setResending(true);
        setError('');

        try {
            const res = await authApi.resendOtp(email);
            const msg = res?.message || t('auth.otpResentSuccess', 'A fresh verification code has been sent to your email.');
            toast.success(msg);
            setTimer(300);
            setOtpValues(['', '', '', '', '', '']);
            if (inputRefs.current[0]) {
                inputRefs.current[0].focus();
            }
        } catch (err) {
            const msg = typeof err.message === 'string'
                ? err.message
                : t('auth.resendFailed', 'Failed to resend verification code. Please try again.');
            setError(msg);
            toast.error(msg);
        } finally {
            setResending(false);
        }
    };

    const isCodeComplete = otpValues.join('').length === 6;

    const formattedMinutes = Math.floor(timer / 60);
    const formattedSeconds = String(timer % 60).padStart(2, '0');

    const isInline = variant === 'inline';

    const cardInner = (
        <div className={isInline ? styles.inlineOtpWrapper : styles.authCard}>
            {showLogo && !isInline && (
                <div className={styles.logoWrapper}>
                        <Link href="/" className={styles.logoLink} title="ChronosX Home">
                            <img src={Logo} alt="ChronosX Logo" className={styles.logoImg} />
                        </Link>
                    </div>
                )}

                <div className={styles.iconBadge} aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                    </svg>
                </div>

                <div className={styles.headerText}>
                    <h2>{title || t('auth.verifyEmailTitle', 'Check Your Email')}</h2>
                    <p>
                        {subtitle || (
                            <>
                                {t('auth.enterOtpDesc', 'We sent a 6-digit verification code to')}{' '}
                                <strong>{email || 'your email'}</strong>
                                {onBack && (
                                    <button
                                        type="button"
                                        className={styles.editEmailBtn}
                                        onClick={onBack}
                                        title={t('auth.editEmail', 'Edit email')}
                                    >
                                        ({t('common.edit', 'Edit')})
                                    </button>
                                )}
                            </>
                        )}
                    </p>
                    <p className={styles.spamNotice}>
                        {t('auth.spamNoticeOtp', "Can't find the code? Please check your spam folder.")}
                    </p>
                </div>

                <form
                    method="post"
                    action="javascript:void(0);"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!loading && isCodeComplete) {
                            executeVerification();
                        }
                    }}
                    className={styles.otpForm}
                >
                    <div className={styles.otpInputsRow}>
                        {otpValues.map((digit, idx) => (
                            <input
                                key={idx}
                                ref={(el) => (inputRefs.current[idx] = el)}
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={6}
                                value={digit}
                                onChange={(e) => handleOtpChange(idx, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(idx, e)}
                                className={`${styles.otpBox} ${digit ? styles.filled : ''}`}
                                disabled={loading}
                                aria-label={`Digit ${idx + 1}`}
                                autoFocus={idx === 0}
                            />
                        ))}
                    </div>

                    {error && <div className={styles.errorBanner}>{error}</div>}

                    <div className={styles.actionButton}>
                        <Button
                            type="submit"
                            text={loading ? t('auth.verifying', 'Verifying...') : t('auth.verifyCode', 'Verify & Continue')}
                            disabled={loading || !isCodeComplete}
                            fullWidth
                            icon={ArrowIcon}
                        />
                    </div>

                    <div className={styles.resendRow}>
                        <span>{t('auth.didntReceiveCode', "Didn't receive code?")}</span>
                        {timer > 0 ? (
                            <span className={styles.timerBadge}>
                                {t('auth.resendIn', 'Resend in')} {formattedMinutes}:{formattedSeconds}
                            </span>
                        ) : (
                            <button
                                type="button"
                                className={styles.resendBtn}
                                onClick={handleResend}
                                disabled={resending}
                            >
                                {resending ? t('auth.sending', 'Sending...') : t('auth.resendCode', 'Resend Code')}
                            </button>
                        )}
                    </div>

                    <div className={styles.backRow}>
                        <p>
                            {onBack ? (
                                <button type="button" onClick={onBack}>
                                    ← {backText || t('auth.back', 'Back')}
                                </button>
                            ) : (
                                <Link href="/login">
                                    ← {t('auth.backToLogin', 'Back to Log in')}
                                </Link>
                            )}
                        </p>
                    </div>
                </form>
        </div>
    );

    if (isInline) {
        return cardInner;
    }

    return (
        <div className={styles.otpCardWrapper}>
            {cardInner}
        </div>
    );
}

