'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import styles from './forgotPassword.module.scss';
import Input from '@/components/input';
import Button from '@/components/button';
import EmailOtpVerification from '@/components/emailOtpVerification';
import { authApi } from '@/lib/api';
import { validateForgotPassword, validateResetPassword } from '@/lib/validation';
import { toast } from '@/components/toast';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { localizeServerText } from '@/lib/i18n';

const DarkLogo = '/assets/logo/logo.png';
const LightLogo = '/assets/logo/darklogo.png';
const EmailIcon = '/assets/icons/sms.svg';
const Lock = '/assets/icons/lock.svg';
const ArrowIcon = '/assets/icons/arrow.svg';

const ForgotPassword = () => {
    const router = useRouter();
    const { t } = useLanguage();
    const { theme } = useTheme();
    const Logo = theme === 'light' ? LightLogo : DarkLogo;

    // Steps: 'email' | 'otp' | 'new-password'
    const [step, setStep] = useState('email');
    const [email, setEmail] = useState('');
    const [emailError, setEmailError] = useState('');
    const [loading, setLoading] = useState(false);

    // After OTP verification:
    const [resetToken, setResetToken] = useState('');
    const [verifiedOtp, setVerifiedOtp] = useState('');

    // New password form:
    const [passwordForm, setPasswordForm] = useState({ new_password: '', confirm_password: '' });
    const [passwordErrors, setPasswordErrors] = useState({});

    const handleEmailChange = (e) => {
        const val = e.target.value.trimStart();
        setEmail(val);
        if (emailError) setEmailError('');
    };

    const handlePasswordChange = (field) => (e) => {
        setPasswordForm((prev) => ({ ...prev, [field]: e.target.value }));
        if (passwordErrors[field]) {
            setPasswordErrors((prev) => ({ ...prev, [field]: '' }));
        }
    };

    // Step 1: Submit email
    const handleEmailSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;

        const fieldError = validateForgotPassword(email);
        if (fieldError) {
            setEmailError(fieldError);
            return;
        }

        setLoading(true);
        try {
            const res = await authApi.forgotPassword(email);
            if (res?.message) {
                localizeServerText(res.message).then((m) => toast.success(m));
            } else {
                toast.success(t('auth.forgotPasswordIndex.codeSent', 'Verification code sent to your email.'));
            }
            setStep('otp');
        } catch (err) {
            toast.dismiss();
            if (typeof err.message === 'string') {
                localizeServerText(err.message).then((m) => toast.error(m));
            } else {
                toast.error(t('auth.forgotPasswordIndex.somethingWrong', 'Something went wrong. Please try again.'));
            }
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Handle OTP Verified
    const handleOtpSuccess = (res, otpCode) => {
        const token = res?.data?.reset_token || res?.reset_token || '';
        setResetToken(token);
        setVerifiedOtp(otpCode);
        setStep('new-password');
    };

    // Step 3: Submit New Password
    const handlePasswordSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;

        const errors = validateResetPassword(passwordForm);
        if (Object.keys(errors).length > 0) {
            setPasswordErrors(errors);
            return;
        }

        setLoading(true);
        try {
            const res = await authApi.resetPassword({
                token: resetToken,
                email,
                otp: verifiedOtp,
                new_password: passwordForm.new_password
            });
            if (res?.message) {
                localizeServerText(res.message).then((m) => toast.success(m));
            } else {
                toast.success(t('auth.forgotPasswordIndex.resetSuccess', 'Password reset successfully! You can now log in.'));
            }
            router.push('/login');
        } catch (err) {
            if (typeof err.message === 'string') {
                localizeServerText(err.message).then((m) => toast.error(m));
            } else {
                toast.error(t('auth.forgotPasswordIndex.resetFailed', 'Failed to reset password. Please try again.'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.page}>
            <div className={styles.authContainer}>
                {step === 'otp' ? (
                    <EmailOtpVerification
                        email={email}
                        title={t('auth.resetPasswordOtpTitle', 'Reset Password Code')}
                        subtitle={t('auth.resetPasswordOtpDesc', 'Enter the 6-digit verification code sent to {{email}} to reset your password.', { email })}
                        onSuccess={handleOtpSuccess}
                        onBack={() => setStep('email')}
                        backText={t('auth.backToEmail', 'Change Email')}
                        otpType="password_reset"
                    />
                ) : (
                    <div className={styles.authCard}>
                        <div className={styles.logoWrapper}>
                            <Link href="/" className={styles.logoLink} title={t('auth.forgotPasswordIndex.homeTitle', 'Lunar Wolf Home')}>
                                <img src={Logo} alt={t('auth.forgotPasswordIndex.logoAlt', 'Lunar Wolf Logo')} className={styles.logoImg} />
                            </Link>
                        </div>

                        {step === 'email' && (
                            <>
                                <div className={styles.text}>
                                    <h2>{t('auth.forgotPasswordTitle', 'Forgot Password')}</h2>
                                    <p>{t('auth.forgotPasswordDesc', "Enter your email and we'll send you a 6-digit verification code to reset your password.")}</p>
                                </div>

                                <form
                                    method="post"
                                    action="javascript:void(0);"
                                    onSubmit={handleEmailSubmit}
                                    noValidate
                                >
                                    <div className={styles.spacingGrid}>
                                        <Input
                                            label={t('auth.emailLabel', 'EMAIL')}
                                            icon={EmailIcon}
                                            placeholder={t('auth.emailPlaceholder', 'Enter your email')}
                                            type="email"
                                            name="email"
                                            value={email}
                                            onChange={handleEmailChange}
                                            error={emailError}
                                            maxLength={100}
                                            autoComplete="email"
                                        />
                                        <button
                                            type="submit"
                                            className={styles.submitBtn}
                                            disabled={loading}
                                        >
                                            <span>{loading ? t('auth.sending', 'Sending...') : t('auth.sendResetCode', 'Send Reset Code')}</span>
                                            {!loading && (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </form>
                                <div className={styles.accountText}>
                                    <p><Link href="/login">{t('auth.backToLogin', 'Back to Log in')}</Link></p>
                                </div>
                            </>
                        )}

                        {step === 'new-password' && (
                            <>
                                <div className={styles.text}>
                                    <h2>{t('auth.setNewPassword', 'Set New Password')}</h2>
                                    <p>{t('auth.newPasswordDesc', 'Create a strong new password for your account.')}</p>
                                </div>

                                <form
                                    method="post"
                                    action="javascript:void(0);"
                                    onSubmit={handlePasswordSubmit}
                                    noValidate
                                >
                                    <div className={styles.spacingGrid}>
                                        <Input
                                            label={t('auth.newPasswordLabel', 'NEW PASSWORD')}
                                            icon={Lock}
                                            placeholder={t('auth.newPasswordPlaceholder', 'Enter new password')}
                                            type="password"
                                            name="new_password"
                                            value={passwordForm.new_password}
                                            onChange={handlePasswordChange('new_password')}
                                            error={passwordErrors.new_password}
                                            autoComplete="new-password"
                                        />
                                        <Input
                                            label={t('auth.confirmPasswordLabel', 'CONFIRM PASSWORD')}
                                            icon={Lock}
                                            placeholder={t('auth.confirmPasswordPlaceholder', 'Confirm new password')}
                                            type="password"
                                            name="confirm_password"
                                            value={passwordForm.confirm_password}
                                            onChange={handlePasswordChange('confirm_password')}
                                            error={passwordErrors.confirm_password}
                                            autoComplete="new-password"
                                        />
                                        <button
                                            type="submit"
                                            className={styles.submitBtn}
                                            disabled={loading}
                                        >
                                            <span>{loading ? t('auth.resetting', 'Resetting...') : t('auth.updatePasswordBtn', 'Update Password')}</span>
                                            {!loading && (
                                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                                    <path d="M5 12h14M12 5l7 7-7 7" />
                                                </svg>
                                            )}
                                        </button>
                                    </div>
                                </form>
                                <div className={styles.accountText}>
                                    <p><Link href="/login">{t('auth.backToLogin', 'Back to Log in')}</Link></p>
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ForgotPassword;
