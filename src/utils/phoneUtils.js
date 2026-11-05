'use client';

import { getCountryCallingCode } from 'react-phone-number-input';

/**
 * Strips standalone country calling codes or whitespace so that
 * inputs don't mistakenly display default prefixes like "+971" when
 * the user enters a space or clears national digits.
 */
export function cleanPhoneValue(val, country = 'AE') {
    if (!val) return '';
    const trimmed = String(val).trim();
    if (!trimmed || trimmed === '+') return '';

    let callingCode = '';
    try {
        callingCode = country ? getCountryCallingCode(country) : '';
    } catch {
        callingCode = '';
    }

    const digitsOnly = trimmed.replace(/\D/g, '');
    if (callingCode && digitsOnly === callingCode) {
        return '';
    }
    return trimmed;
}

/**
 * Check if the space key should be blocked to prevent auto-populating
 * the default country calling code (e.g. +971) in empty fields.
 */
export function shouldBlockSpaceKey(e, currentValue, country = 'AE') {
    if (e.key === ' ' || e.code === 'Space' || e.keyCode === 32) {
        const cleaned = cleanPhoneValue(currentValue, country);
        if (!cleaned) {
            e.preventDefault();
            return true;
        }
    }
    return false;
}

