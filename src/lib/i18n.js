'use client';

/**
 * Shared i18n helpers for code that runs OUTSIDE React components
 * (exports, PDF/CSV generators, services, API helpers) plus locale-aware
 * formatting and client-side localization of backend / AI text.
 *
 * Components should keep using `const { t } = useLanguage()`.
 */
import { useEffect, useState } from 'react';
import { getTranslation, normalizeLocale, SUPPORTED_LOCALES } from '@/locales';
import { translateResponseText } from '@/lib/translateService';

/** BCP-47 locale used by Intl for each app language */
export const INTL_LOCALES = {
    en: 'en-US',
    ar: 'ar-AE',
    ary: 'ar-MA',
    es: 'es-ES',
    ru: 'ru-RU',
    zh: 'zh-CN',
    vi: 'vi-VN',
    id: 'id-ID',
    fil: 'fil-PH',
    th: 'th-TH',
    ms: 'ms-MY',
    km: 'km-KH',
};

/** Current app language, readable outside React (html[lang] → localStorage → 'en'). */
export function getCurrentLanguage() {
    if (typeof window === 'undefined') return 'en';
    try {
        const fromHtml = normalizeLocale(document.documentElement.getAttribute('lang') || '');
        if (fromHtml && SUPPORTED_LOCALES.includes(fromHtml)) return fromHtml;
        const stored = normalizeLocale(localStorage.getItem('app_language') || '');
        if (stored && SUPPORTED_LOCALES.includes(stored)) return stored;
    } catch (_) { /* storage blocked */ }
    return 'en';
}

/** Translate outside React: tr('section.key', 'English fallback', { vars }) */
export function tr(key, fallback = '', variables = null, lang = getCurrentLanguage()) {
    return getTranslation(lang, key, fallback, variables);
}

export function getIntlLocale(lang = getCurrentLanguage()) {
    return INTL_LOCALES[lang] || 'en-US';
}

/** Locale-aware date (pass Intl.DateTimeFormat options). */
export function formatDate(value, options = { year: 'numeric', month: 'short', day: 'numeric' }, lang) {
    if (value === null || value === undefined || value === '') return '';
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    try {
        return d.toLocaleDateString(getIntlLocale(lang), options);
    } catch (_) {
        return d.toLocaleDateString('en-US', options);
    }
}

/** Locale-aware date + time. */
export function formatDateTime(value, options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }, lang) {
    if (value === null || value === undefined || value === '') return '';
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    try {
        return d.toLocaleString(getIntlLocale(lang), options);
    } catch (_) {
        return d.toLocaleString('en-US', options);
    }
}

/** Locale-aware time. */
export function formatTime(value, options = { hour: '2-digit', minute: '2-digit' }, lang) {
    if (value === null || value === undefined || value === '') return '';
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    try {
        return d.toLocaleTimeString(getIntlLocale(lang), options);
    } catch (_) {
        return d.toLocaleTimeString('en-US', options);
    }
}

/**
 * Locale-aware number. Trading figures keep Latin digits (numberingSystem 'latn')
 * so prices/lots stay readable and copyable in every language.
 */
export function formatNumber(value, options = {}, lang) {
    const n = Number(value);
    if (!Number.isFinite(n)) return value === null || value === undefined ? '' : String(value);
    try {
        return n.toLocaleString(getIntlLocale(lang), { numberingSystem: 'latn', ...options });
    } catch (_) {
        return n.toLocaleString('en-US', options);
    }
}

export function formatCurrency(value, currency = 'USD', options = {}, lang) {
    return formatNumber(value, { style: 'currency', currency, ...options }, lang);
}

/**
 * Translate backend / AI / notification text (which arrives in English) into the
 * current language. Returns the original text for English or on any failure.
 * API contracts are untouched — translation happens client-side only.
 */
export async function localizeServerText(text, lang = getCurrentLanguage()) {
    if (!text || typeof text !== 'string' || lang === 'en') return text;
    try {
        const out = await translateResponseText(text, lang);
        return out || text;
    } catch (_) {
        return text;
    }
}

/** React hook variant: renders the original text immediately, swaps in the translation when ready. */
export function useServerText(text, lang) {
    const activeLang = lang || getCurrentLanguage();
    const [value, setValue] = useState(text);
    useEffect(() => {
        let alive = true;
        setValue(text);
        if (text && activeLang !== 'en') {
            localizeServerText(text, activeLang).then((out) => {
                if (alive && out) setValue(out);
            });
        }
        return () => { alive = false; };
    }, [text, activeLang]);
    return value;
}
