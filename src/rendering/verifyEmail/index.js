'use client';
import { useServerText } from '@/lib/i18n';
import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { authApi } from '@/lib/api';
import styles from './verifyEmail.module.scss';
import Loader from '@/components/loader';
import EmailOtpVerification from '@/components/emailOtpVerification';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

const DarkLogo = '/assets/logo/logo.png';
const LightLogo = '/assets/logo/darklogo.png';

const STATUS = { LOADING: 'loading', SUCCESS: 'success', ERROR: 'error', OTP: 'otp' };

export default function VerifyEmail() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t } = useLanguage();
    const { theme } = useTheme();
    const Logo = theme === 'light' ? LightLogo : DarkLogo;

    const token = searchParams.get('token') || '';
    const emailParam = searchParams.get('email') || '';

    const [status, setStatus] = useState(() => (token ? STATUS.LOADING : STATUS.OTP));
    const [errorMsg, setErrorMsg] = useState('');
    const [email, setEmail] = useState(emailParam);
    const attemptedTokenRef = useRef(null);

    useEffect(() => {
        if (!token) {
            setStatus(STATUS.OTP);
            return;
        }

        // If this token was already verified in this session (e.g. page refresh), preserve success
        try {
            if (typeof window !== 'undefined' && sessionStorage.getItem(`cx_verified_${token}`)) {
                setStatus(STATUS.SUCCESS);
                return;
            }
        } catch (_) {}

        // Prevent StrictMode or duplicate re-renders from double-calling and burning the token
        if (attemptedTokenRef.current === token) {
            return;
        }
        attemptedTokenRef.current = token;

        authApi.verifyEmail(token)
            .then(() => {
                try {
                    if (typeof window !== 'undefined') {
                        sessionStorage.setItem(`cx_verified_${token}`, 'true');
                    }
                } catch (_) {}
                setStatus(STATUS.SUCCESS);
            })
            .catch((err) => {
                const message = typeof err.message === 'string' ? err.message : t('auth.verifyEmail.verificationFailedDefault', 'Verification failed.');
                setErrorMsg(message);
                setStatus(STATUS.ERROR);
            });
    }, [token]);

    const isAlreadyUsedOrExpired = Boolean(errorMsg) && /invalid|expired|already/i.test(errorMsg);
    const shownErrorMsg = useServerText(errorMsg);

    if (status === STATUS.OTP) {
        return (
            <div className={styles.page}>
                <div className={styles.ambientGlowTop} aria-hidden="true" />
                <div className={styles.ambientGlowBottom} aria-hidden="true" />
                <div className={styles.gridOverlay} aria-hidden="true" />

                <div className={styles.authContainer}>
                    <EmailOtpVerification
                        email={email}
                        onSuccess={() => {
                            router.push('/login');
                        }}
                        onBack={() => router.push('/signup')}
                        backText={t('auth.backToSignUp', 'Back to Sign Up')}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className={styles.page}>
            {/* Ambient Background Glows */}
            <div className={styles.ambientGlowTop} aria-hidden="true" />
            <div className={styles.ambientGlowBottom} aria-hidden="true" />
            <div className={styles.gridOverlay} aria-hidden="true" />

            <div className={styles.authContainer}>
                <div className={styles.authCard}>
                    {/* Redesigned Logo */}
                    <div className={styles.logoWrapper}>
                        <Link href="/" className={styles.logoLink} title="Lunar Wolf Home">
                            <img src={Logo} alt="Lunar Wolf Logo" className={styles.logoImg} />
                        </Link>
                    </div>

                    {status === STATUS.LOADING && (
                        <div className={styles.text}>
                            <h2>{t('auth.verifyingEmailHeader', 'Verifying your email')}</h2>
                            <p>{t('auth.verifyingWait', 'Please wait a moment...')}</p>
                            <Loader centered />
                        </div>
                    )}

                    {status === STATUS.SUCCESS && (
                        <div className={styles.text}>
                            <div className={styles.checkmark} aria-hidden="true">✓</div>
                            <h2>{t('auth.emailVerifiedHeader', 'Email verified')}</h2>
                            <p>{t('auth.emailVerifiedDesc', 'Your account is active. You can now log in.')}</p>
                            <Link href="/login" className={styles.cta}>{t('auth.goToLogin', 'Go to Log In')}</Link>
                        </div>
                    )}

                    {status === STATUS.ERROR && (
                        <div className={styles.text}>
                            {isAlreadyUsedOrExpired ? (
                                <>
                                    <div className={styles.errorIcon} style={{ background: 'rgba(245, 158, 11, 0.15)', borderColor: 'rgba(245, 158, 11, 0.4)', color: '#F59E0B' }} aria-hidden="true">!</div>
                                    <h2>{t('auth.tokenExpiredOrUsedHeader', 'Link Already Used or Expired')}</h2>
                                    <p>
                                        {t(
                                            'auth.tokenExpiredOrUsedDesc',
                                            "This verification link has already been used or has expired. If you've already verified your account, you can log in directly."
                                        )}
                                    </p>
                                    <Link href="/login" className={styles.cta}>
                                        {t('auth.goToLogin', 'Go to Log In')}
                                    </Link>
                                    <div style={{ marginTop: '16px', display: 'flex', gap: '16px', justifyContent: 'center' }}>
                                        <button
                                            type="button"
                                            onClick={() => setStatus(STATUS.OTP)}
                                            style={{ background: 'transparent', border: 'none', color: '#00B7FF', cursor: 'pointer', fontSize: '14px' }}
                                        >
                                            {t('auth.enterOtpCode', 'Enter 6-digit Code')}
                                        </button>
                                        <Link href="/signup" style={{ color: '#64748B', fontSize: '14px', textDecoration: 'none' }}>
                                            {t('auth.backToSignUp', 'Back to Sign Up')}
                                        </Link>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className={styles.errorIcon} aria-hidden="true">✕</div>
                                    <h2>{t('auth.verificationFailedHeader', 'Verification failed')}</h2>
                                    <p>{shownErrorMsg}</p>
                                    <button
                                        type="button"
                                        className={styles.cta}
                                        onClick={() => setStatus(STATUS.OTP)}
                                        style={{ border: 'none', cursor: 'pointer' }}
                                    >
                                        {t('auth.enterOtpCode', 'Enter 6-digit Code')}
                                    </button>
                                    <div style={{ marginTop: '16px' }}>
                                        <Link href="/signup" style={{ color: '#00B7FF', fontSize: '14px', textDecoration: 'none' }}>
                                            ← {t('auth.backToSignUp', 'Back to Sign Up')}
                                        </Link>
                                    </div>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
