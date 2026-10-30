'use client';

import React from 'react';
import {
    USFlag,
    UAEFlag,
    MoroccoFlag,
    SpainFlag,
    RussiaFlag,
    ChinaFlag,
    VietnamFlag,
    IndonesiaFlag,
    PHFlag
} from '@/icons/countryFlags';

export const TRANSLATE_OPTIONS = [
    { code: 'ru', label: 'Russian', native: 'Русский', Flag: RussiaFlag },
    { code: 'ar', label: 'Arabic', native: 'العربية', Flag: UAEFlag },
    { code: 'ary', label: 'Moroccan Darija', native: 'الدارجة المغربية', Flag: MoroccoFlag },
    { code: 'es', label: 'Spanish', native: 'Español', Flag: SpainFlag },
    { code: 'zh', label: 'Chinese', native: '中文（普通话）', Flag: ChinaFlag },
    { code: 'vi', label: 'Vietnamese', native: 'Tiếng Việt', Flag: VietnamFlag },
    { code: 'id', label: 'Indonesian', native: 'Bahasa Indonesia', Flag: IndonesiaFlag },
    { code: 'fil', label: 'Filipino', native: 'Filipino', Flag: PHFlag },
    { code: 'en', label: 'English', native: 'English', Flag: USFlag },
];

/**
 * TranslateResponseButton - Hidden everywhere per user request.
 * Returns null to safely omit from UI across all views without any errors.
 */
export function TranslateResponseButton() {
    return null;
}

export default TranslateResponseButton;
