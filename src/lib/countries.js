import { getCountries, getCountryCallingCode } from 'react-phone-number-input';
import en from 'react-phone-number-input/locale/en.json';

/**
 * Standard ISO country list sourced directly from react-phone-number-input.
 * Matches all standard countries and phone codes.
 */
export const STANDARD_COUNTRIES = getCountries().map((code) => {
    let callingCode = '';
    try {
        callingCode = getCountryCallingCode(code);
    } catch {
        callingCode = '';
    }
    return {
        code,
        name: en[code] || code,
        callingCode
    };
}).sort((a, b) => a.name.localeCompare(b.name));

export const COUNTRIES = STANDARD_COUNTRIES.map((c) => c.name);

export default STANDARD_COUNTRIES;
