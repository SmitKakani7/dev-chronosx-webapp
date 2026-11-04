'use client';
import React, { useEffect, useState } from 'react';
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

    useEffect(() => {
        if (!token) {
            setStatus(STATUS.OTP);
            return;
        }

        authApi.verifyEmail(token)
            .then(() => setStatus(STATUS.SUCCESS))
            .catch((err) => {
                setErrorMsg(typeof err.message === 'string' ? err.message : 'Verification failed.');
                setStatus(STATUS.ERROR);
            });
    }, [token]);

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
                        <Link href="/" className={styles.logoLink} title="ChronosX Home">
                            <img src={Logo} alt="ChronosX Logo" className={styles.logoImg} />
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
                            <div className={styles.errorIcon} aria-hidden="true">✕</div>
                            <h2>{t('auth.verificationFailedHeader', 'Verification failed')}</h2>
                            <p>{errorMsg}</p>
                            <button
                                type="button"
                                className={styles.cta}
                                onClick={() => setStatus(STATUS.OTP)}
                                style={{ border: 'none', cursor: 'pointer' }}
                            >
                                {t('auth.enterOtpCode', 'Enter 6-digit Code')}
                            </button>
                            <div style={{ marginTop: '16px' }}>
                                <Link href="/signup" style={{ color: '#18C98B', fontSize: '14px', textDecoration: 'none' }}>
                                    ← {t('auth.backToSignUp', 'Back to Sign Up')}
                                </Link>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
