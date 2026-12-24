/**
 * Bidi & Language Detection Utilities
 * Handles mixed Arabic and English content directionality.
 */

import React from 'react';

/**
 * Detects whether text is primarily Arabic or English/Latin.
 * @param {string} text - The input string to evaluate.
 * @return {'ar' | 'en'} Language code.
 */
export function detectLanguage(text) {
    if (!text || typeof text !== 'string') return 'en';

    // Strip HTML tags and markdown symbols for accurate character counting
    const cleanText = text
        .replace(/<[^>]*>/g, '')
        .replace(/[*_#`~\[\]()]+/g, ' ')
        .trim();

    if (!cleanText) return 'en';

    // Regex for Arabic character ranges (including Extended Arabic, Supplement, Presentation Forms)
    const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g;
    // Regex for Latin character ranges
    const latinPattern = /[a-zA-Z]/g;

    const arabicMatches = cleanText.match(arabicPattern) || [];
    const latinMatches = cleanText.match(latinPattern) || [];

    if (arabicMatches.length > latinMatches.length) {
        return 'ar';
    }
    if (latinMatches.length > 0) {
        return 'en';
    }

    return 'en';
}

/**
 * Gets the text direction ('rtl' or 'ltr') based on detected language.
 * @param {string} text - Input text.
 * @return {'rtl' | 'ltr'}
 */
export function getContentDirection(text) {
    return detectLanguage(text) === 'ar' ? 'rtl' : 'ltr';
}

/**
 * Generates props for HTML elements rendering dynamic text.
 * @param {string} text - Input text to evaluate.
 * @param {string} [extraClass=''] - Additional CSS class names.
 * @return {{ dir: string, 'data-lang': string, 'data-dir': string, className: string }}
 */
export function getBidiProps(text, extraClass = '') {
    const lang = detectLanguage(text);
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    const classes = `bidi-auto bidi-${dir} ${extraClass}`.trim();
    return {
        dir: 'auto',
        'data-lang': lang,
        'data-dir': dir,
        className: classes,
    };
}

/**
 * Standard ReactMarkdown custom components to enforce dir="auto" and bidi-auto on rendered blocks.
 */
const BULLISH_KEYWORD_REGEX = /\b(bullish|strong buy|buy|long|call)\b/i;
const BEARISH_KEYWORD_REGEX = /\b(bearish|strong sell|sell|short|put)\b/i;
const WARNING_KEYWORD_REGEX = /\b(do not|not recommend|avoid|warning)\b/i;

function renderStyledContent(text) {
    if (typeof text !== 'string') return text;
    const trimmed = text.trim();
    const words = trimmed.split(/\s+/);
    const lower = trimmed.toLowerCase();

    // 1. Invalidation / warning check (e.g. "DO NOT SELL")
    if (WARNING_KEYWORD_REGEX.test(lower)) {
        return React.createElement('span', { className: 'signalWarningText', style: { color: '#F59E0B', fontWeight: 700 } }, text);
    }

    // 2. Short phrase (<= 3 words) matching bullish (e.g. "Bullish", "Bullish Alignment", "Bullish Momentum", "BUY")
    if (words.length <= 3 && BULLISH_KEYWORD_REGEX.test(lower)) {
        return React.createElement('span', { className: 'signalBullishText', style: { color: '#10B981', fontWeight: 700 } }, text);
    }

    // 3. Short phrase (<= 3 words) matching bearish (e.g. "Bearish", "Bearish Alignment", "Bearish Momentum", "SELL")
    if (words.length <= 3 && BEARISH_KEYWORD_REGEX.test(lower)) {
        return React.createElement('span', { className: 'signalBearishText', style: { color: '#EF4444', fontWeight: 700 } }, text);
    }

    // 4. Longer phrase: highlight individual directional keywords inside the bold block
    const parts = text.split(/(\b(?:bullish|bearish|strong buy|strong sell|buy|sell|long|short)\b)/gi);
    if (parts.length > 1) {
        return parts.map((part, i) => {
            if (BULLISH_KEYWORD_REGEX.test(part)) {
                return React.createElement('span', { key: i, className: 'signalBullishText', style: { color: '#10B981', fontWeight: 800 } }, part);
            }
            if (BEARISH_KEYWORD_REGEX.test(part)) {
                return React.createElement('span', { key: i, className: 'signalBearishText', style: { color: '#EF4444', fontWeight: 800 } }, part);
            }
            return part;
        });
    }

    return text;
}

export const bidiMarkdownComponents = {
    strong: ({ node, children, className = '', ...props }) => {
        let styledChildren = children;
        if (typeof children === 'string') {
            styledChildren = renderStyledContent(children);
        } else if (Array.isArray(children)) {
            styledChildren = children.map((c, idx) => (typeof c === 'string' ? renderStyledContent(c) : c));
        }
        return React.createElement(
            'strong',
            { className: `bidi-auto ${className}`.trim(), ...props },
            styledChildren
        );
    },
    b: ({ node, children, className = '', ...props }) => {
        let styledChildren = children;
        if (typeof children === 'string') {
            styledChildren = renderStyledContent(children);
        } else if (Array.isArray(children)) {
            styledChildren = children.map((c, idx) => (typeof c === 'string' ? renderStyledContent(c) : c));
        }
        return React.createElement(
            'b',
            { className: `bidi-auto ${className}`.trim(), ...props },
            styledChildren
        );
    },
    p: ({ children, ...props }) => (
        <p dir="auto" className="bidi-auto" {...props}>
            {children}
        </p>
    ),
    h1: ({ children, ...props }) => (
        <h1 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h1>
    ),
    h2: ({ children, ...props }) => (
        <h2 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h2>
    ),
    h3: ({ children, ...props }) => (
        <h3 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h3>
    ),
    h4: ({ children, ...props }) => (
        <h4 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h4>
    ),
    h5: ({ children, ...props }) => (
        <h5 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h5>
    ),
    h6: ({ children, ...props }) => (
        <h6 dir="auto" className="bidi-auto" {...props}>
            {children}
        </h6>
    ),
    li: ({ children, ...props }) => {
        if (!children) return null;
        if (typeof children === 'string' && !children.trim()) return null;
        if (Array.isArray(children) && children.every(c => c === null || c === undefined || (typeof c === 'string' && !c.trim()))) return null;
        return (
            <li dir="auto" className="bidi-auto" {...props}>
                {children}
            </li>
        );
    },
    blockquote: ({ children, ...props }) => (
        <blockquote dir="auto" className="bidi-auto" {...props}>
            {children}
        </blockquote>
    ),
    td: ({ children, ...props }) => (
        <td dir="auto" className="bidi-auto" {...props}>
            {children}
        </td>
    ),
    th: ({ children, ...props }) => (
        <th dir="auto" className="bidi-auto" {...props}>
            {children}
        </th>
    ),
};
