'use client';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
    getAuth,
    RecaptchaVerifier,
    signInWithPhoneNumber
} from 'firebase/auth';
import { tr } from '@/lib/i18n';

const cleanEnv = (val, fallback = '') => {
    if (!val) return fallback;
    return String(val).replace(/^["']|["']$/g, '').trim() || fallback;
};

const firebaseConfig = {
    apiKey: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_API_KEY, 'AIzaSyAAYITwyxc7YfPqn5dHbpiOaNnb1kmex6E'),
    authDomain: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, 'algomaticbot-f9485.firebaseapp.com'),
    projectId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID, 'algomaticbot-f9485'),
    storageBucket: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, 'algomaticbot-f9485.firebasestorage.app'),
    messagingSenderId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, '574801388116'),
    appId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_APP_ID, '1:574801388116:web:57fb943e782b340732c3c1'),
    measurementId: cleanEnv(process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID, 'G-9S87RWPNSB'),
};

export function getFirebaseApp() {
    if (getApps().length > 0) {
        return getApp();
    }
    return initializeApp(firebaseConfig);
}

export function getFirebaseAuth() {
    const app = getFirebaseApp();
    return getAuth(app);
}

/**
 * Setup RecaptchaVerifier on a DOM element (containerId e.g. "recaptcha-container").
 */
export function initRecaptcha(containerId = 'recaptcha-container', options = {}) {
    if (typeof window === 'undefined') return null;

    const auth = getFirebaseAuth();

    if (window.recaptchaVerifier) {
        try {
            window.recaptchaVerifier.clear();
        } catch (_) {}
    }

    const verifier = new RecaptchaVerifier(auth, containerId, {
        size: options.size || 'invisible',
        callback: (response) => {
            if (options.onSuccess) options.onSuccess(response);
        },
        'expired-callback': () => {
            if (options.onExpired) options.onExpired();
        },
        ...options,
    });

    window.recaptchaVerifier = verifier;
    return verifier;
}

/**
 * Step 1: Send SMS OTP via Firebase signInWithPhoneNumber.
 * @param {string} phoneNumber E.164 formatted phone string (e.g. "+14155552671")
 * @param {object} recaptchaVerifier RecaptchaVerifier instance
 */
export async function sendFirebaseSmsOtp(phoneNumber, recaptchaVerifier) {
    const auth = getFirebaseAuth();
    const verifier = recaptchaVerifier || window.recaptchaVerifier;

    if (!verifier) {
        throw new Error(tr('lib.firebaseClient.recaptchaNotInit', 'reCAPTCHA verifier is not initialized.'));
    }

    const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, verifier);
    window.confirmationResult = confirmationResult;
    return confirmationResult;
}

/**
 * Step 2: Verify 6-digit OTP code using confirmationResult.confirm(otpCode).
 * @param {object} confirmationResult Result object from signInWithPhoneNumber
 * @param {string} otpCode 6-digit OTP code string
 * @returns {Promise<{ idToken: string, phoneNumber: string, user: object }>}
 */
export async function verifyFirebaseSmsOtp(confirmationResult, otpCode) {
    const result = confirmationResult || window.confirmationResult;
    if (!result) {
        throw new Error(tr('lib.firebaseClient.noSession', 'No active SMS verification session found. Please request a new code.'));
    }

    const cleanCode = String(otpCode || '').replace(/\D/g, '').trim();
    if (cleanCode.length !== 6) {
        throw new Error(tr('lib.firebaseClient.enter6', 'Please enter all 6 digits of your SMS verification code.'));
    }

    try {
        const userCredential = await result.confirm(cleanCode);
        const user = userCredential.user;
        const idToken = await user.getIdToken(true);

        return {
            idToken,
            phoneNumber: user.phoneNumber || '',
            user,
        };
    } catch (err) {
        if (err.code === 'auth/invalid-verification-code') {
            throw new Error(tr('lib.firebaseClient.invalidCode', 'Invalid verification code. Please check the 6-digit code sent to your mobile phone.'));
        }
        if (err.code === 'auth/code-expired') {
            throw new Error(tr('lib.firebaseClient.codeExpired', 'This verification code has expired. Please click "Resend SMS OTP" to get a new code.'));
        }
        throw err;
    }
}
