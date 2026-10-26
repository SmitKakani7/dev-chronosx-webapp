'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { translateResponseText } from '@/lib/translateService';
import { toast } from '@/components/toast';
import styles from './translateButton.module.scss';

export const TRANSLATE_OPTIONS = [
    { code: 'ar', label: 'Arabic', native: 'العربية' },
    { code: 'ary', label: 'Moroccan Darija', native: 'الدارجة' },
    { code: 'es', label: 'Spanish', native: 'Español' },
    { code: 'ru', label: 'Russian', native: 'Русский' },
    { code: 'zh', label: 'Chinese', native: '中文' },
    { code: 'vi', label: 'Vietnamese', native: 'Tiếng Việt' },
    { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia' },
    { code: 'fil', label: 'Filipino', native: 'Filipino' },
    { code: 'en', label: 'English', native: 'English' },
];

const TranslateGlobeIcon = ({ size = 14, color = 'currentColor', className = '' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
);

const ChevronDownMiniIcon = ({ size = 10, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="6 9 12 15 18 9" />
    </svg>
);

const UndoResetIcon = ({ size = 13, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 7v6h6" />
        <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
    </svg>
);

const SpinnerIcon = ({ size = 13, color = 'currentColor' }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={styles.spinAnimation}>
        <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
);

export function TranslateResponseButton({
    originalText,
    onTranslated,
    isTranslated = false,
    activeLang = null,
    className = '',
}) {
    const { language: appLanguage } = useLanguage();
    const [isLoading, setIsLoading] = useState(false);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef(null);

    // Resolve default target language: if app is set to non-English, use it; otherwise default to Spanish
    const defaultTargetCode = useMemo(() => {
        if (appLanguage && appLanguage !== 'en') {
            return appLanguage;
        }
        return 'es';
    }, [appLanguage]);

    const [selectedTargetLang, setSelectedTargetLang] = useState(defaultTargetCode);

    useEffect(() => {
        if (appLanguage && appLanguage !== 'en') {
            setSelectedTargetLang(appLanguage);
        }
    }, [appLanguage]);

    // Close menu on click outside
    useEffect(() => {
        if (!isMenuOpen) return;
        const handleClickOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isMenuOpen]);

    const activeOption = useMemo(() => {
        return TRANSLATE_OPTIONS.find((opt) => opt.code === (activeLang || selectedTargetLang)) || TRANSLATE_OPTIONS[2];
    }, [activeLang, selectedTargetLang]);

    const handleExecuteTranslation = async (targetCode = selectedTargetLang) => {
        if (!originalText || !originalText.trim()) return;

        // If already translated and user clicked the button again without changing lang -> revert to original
        if (isTranslated && targetCode === activeLang) {
            onTranslated?.(originalText, 'en', false);
            return;
        }

        setIsLoading(true);
        setIsMenuOpen(false);

        try {
            const translated = await translateResponseText(originalText, targetCode);
            setSelectedTargetLang(targetCode);
            onTranslated?.(translated, targetCode, true);
        } catch (err) {
            console.error('Translation failed:', err);
            toast.error(err?.message || 'Could not translate message.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSelectLanguageFromMenu = (langCode) => {
        setIsMenuOpen(false);
        setSelectedTargetLang(langCode);
        handleExecuteTranslation(langCode);
    };

    return (
        <div className={`${styles.translateButtonGroup} ${className}`} ref={menuRef}>
            <button
                type="button"
                onClick={() => handleExecuteTranslation(selectedTargetLang)}
                disabled={isLoading}
                className={`${styles.translateBtn} ${isTranslated ? styles.isActive : ''}`}
                title={isTranslated ? 'Show original English text' : `Translate to ${activeOption.native || activeOption.label}`}
                aria-label={isTranslated ? 'Show original response' : `Translate response to ${activeOption.label}`}
            >
                {isLoading ? (
                    <>
                        <SpinnerIcon size={13} />
                        <span>Translating…</span>
                    </>
                ) : isTranslated ? (
                    <>
                        <UndoResetIcon size={12} />
                        <span>Show Original</span>
                    </>
                ) : (
                    <>
                        <TranslateGlobeIcon size={13} />
                        <span>Translate ({activeOption.native || activeOption.label})</span>
                    </>
                )}
            </button>

            {/* Quick Language Selector Chevron */}
            <button
                type="button"
                className={styles.langSelectorToggle}
                onClick={() => setIsMenuOpen((prev) => !prev)}
                title="Select translation language"
                aria-haspopup="true"
                aria-expanded={isMenuOpen}
            >
                <ChevronDownMiniIcon size={10} />
            </button>

            {/* Floating Language Picker Dropdown */}
            {isMenuOpen && (
                <div className={styles.languageMenu} role="menu">
                    {TRANSLATE_OPTIONS.filter((opt) => opt.code !== 'en').map((opt) => {
                        const isCurrent = (activeLang || selectedTargetLang) === opt.code;
                        return (
                            <button
                                key={opt.code}
                                type="button"
                                className={`${styles.langMenuItem} ${isCurrent ? styles.isSelected : ''}`}
                                onClick={() => handleSelectLanguageFromMenu(opt.code)}
                                role="menuitem"
                            >
                                <span>{opt.label}</span>
                                <span className={styles.langNativeLabel}>{opt.native}</span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default TranslateResponseButton;
