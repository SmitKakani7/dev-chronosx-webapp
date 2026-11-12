'use client';
import React, { useState } from 'react';
import styles from './phoneNumberModal.module.scss';
import PhoneInputLib from 'react-phone-number-input';
import { isValidPhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { profileApi } from '@/lib/api';
import { getStoredUser, getStoredUserId } from '@/lib/authSession';
import { toast } from '@/components/toast';
import { useTheme } from '@/context/ThemeContext';

const DarkLogo = '/assets/logo/logo.png';
const LightLogo = '/assets/logo/darklogo.png';

const PhoneNumberModal = ({ isOpen, phoneNumber: initialPhone = '', onSuccess, onClose, onSkip }) => {
    const { theme } = useTheme();
    const Logo = theme === 'light' ? LightLogo : DarkLogo;
    const [phone, setPhone] = useState(initialPhone || '');
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    if (!isOpen) return null;

    const isPhoneValid = phone && isValidPhoneNumber(phone);

    const handleContinue = async (e) => {
        if (e) e.preventDefault();

        if (!phone) {
            setError('Phone number is required.');
            return;
        }
        if (!isValidPhoneNumber(phone)) {
            setError('Please enter a valid phone number.');
            return;
        }

        setSaving(true);
        setError('');

        try {
            const uid = getStoredUserId();
            const storedUser = getStoredUser() || {};

            // 1. Update backend /profile API directly with phone_number (preserve first_name/last_name if available)
            const profilePayload = { phone_number: phone };
            if (storedUser.first_name && String(storedUser.first_name).trim()) {
                profilePayload.first_name = String(storedUser.first_name).trim();
            }
            if (storedUser.last_name && String(storedUser.last_name).trim()) {
                profilePayload.last_name = String(storedUser.last_name).trim();
            }
            await profileApi.updateProfile(profilePayload);

            // 2. Also save to Supabase DB via server endpoint (bypasses client RLS & sets is_phone_verified)
            if (uid) {
                try {
                    const phoneRes = await fetch('/api/v1/user/phone', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            userId: uid,
                            phone_number: phone,
                            is_phone_verified: true
                        })
                    });
                    if (!phoneRes.ok) {
                        const phoneData = await phoneRes.json().catch(() => ({}));
                        console.warn('Supabase phone route warning:', phoneData?.error);
                    }
                } catch (sbErr) {
                    console.warn('Supabase phone route error:', sbErr);
                }
            }

            // 3. Update localStorage
            if (typeof window !== 'undefined') {
                try {
                    const parsed = JSON.parse(localStorage.getItem('user') || '{}');
                    parsed.phone_number = phone;
                    parsed.is_phone_verified = true;
                    localStorage.setItem('user', JSON.stringify(parsed));
                    document.cookie = 'has_phone=true; path=/; SameSite=Lax';
                    window.dispatchEvent(new CustomEvent('user:updated'));
                } catch (_) {}
            }

            toast.success('Phone number saved successfully!');

            if (typeof onSuccess === 'function') {
                onSuccess(phone);
            }
        } catch (err) {
            console.error('Failed to save phone number:', err);
            const msg = String(err.message || '');
            let userMsg = 'Failed to save phone number.';
            if (msg.includes('unique constraint') || msg.includes('duplicate key') || msg.includes('already exists') || msg.includes('already in use')) {
                userMsg = 'This phone number is already in use.';
            } else if (msg) {
                userMsg = msg;
            }
            setError(userMsg);
            toast.error(userMsg);
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalCard}>
                <div className={styles.topGlowLayer} />

                <div className={styles.modalBody}>
                    <div className={styles.brandLogoHeader}>
                        <img src={Logo} alt="ChronosX" className={styles.brandLogoImg} />
                    </div>

                    <h3 className={styles.title}>Complete Your Profile</h3>
                    <p className={styles.subtitle}>
                        Please enter your phone number to continue.
                    </p>

                    <form
                        method="post"
                        action="javascript:void(0);"
                        onSubmit={handleContinue}
                        className={styles.phoneForm}
                    >
                        <div className={styles.phoneInputContainer}>
                            <div className={`${styles.customPhoneInput} ${error ? styles.isInvalid : ''} ${isPhoneValid ? styles.isValid : ''}`}>
                                <PhoneInputLib
                                    international
                                    defaultCountry="AE"
                                    value={phone}
                                    onChange={(val) => {
                                        setPhone(val || '');
                                        if (error) setError('');
                                    }}
                                    placeholder="Enter phone number"
                                />
                            </div>
                            {error && (
                                <div className={styles.phoneHintError}>
                                    <span>⚠</span> {error}
                                </div>
                            )}
                        </div>

                        <div className={styles.actionBtnWrapper}>
                            <button
                                type="submit"
                                className={styles.continueBtn}
                                disabled={saving || !isPhoneValid}
                            >
                                {saving ? 'Saving...' : 'Continue'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default PhoneNumberModal;

