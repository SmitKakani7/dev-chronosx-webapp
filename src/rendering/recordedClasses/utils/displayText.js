/**
 * Guards against admin-entered text that is not meant for students:
 * form labels or hints typed as values ("Description (optional)") and raw video file names
 * ("7579945-uhd_4096_2160_25fps").
 */
import { tr } from '@/lib/i18n';

const PLACEHOLDER_PATTERNS = [
    /^(short\s+)?(description|title|name|section( title)?|lesson( title)?|instructor( name)?|summary|notes?)\s*\((optional|required)\)\s*$/i,
    /\(\s*\d+\s*(to|-)\s*\d+\s*characters?\s*\)/i,
    /^(your|enter|type|add)\s+(real\s+)?(a\s+|the\s+)?(title|name|description|instructor)/i,
    /^(title|name|description|section|lesson|instructor)(\s+name|\s+title)?\s*$/i,
    /^(lorem ipsum|placeholder|test|untitled)\b/i,
];

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm|mkv|avi|m3u8)$/i;
const VIDEO_TOKENS = /(\b\d{3,4}p\b|\d+\s?fps\b|\buhd\b|\b\d{3,4}x\d{3,4}\b)/i;

/** Text that is really a form label, hint or dummy value. */
export function isPlaceholderText(value) {
    const text = String(value || '').trim();
    return Boolean(text) && PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(text));
}

/** Text that looks like a file name instead of a title: no spaces, joined by _ or -, with digits or video tags. */
export function isFileLikeName(value) {
    const text = String(value || '').trim();
    if (!text) return false;
    if (VIDEO_EXTENSION.test(text)) return true;
    if (VIDEO_TOKENS.test(text)) return true;
    return !/\s/.test(text) && /[_-]/.test(text) && /\d{3,}/.test(text);
}

/** True when the text is fit to show to students as a title or name. */
export function isCleanText(value) {
    const text = String(value || '').trim();
    return Boolean(text) && !isPlaceholderText(text) && !isFileLikeName(text);
}

/** The title, or a friendly fallback when it is missing, a placeholder or a file name. */
export function cleanTitle(value, fallback) {
    return isCleanText(value) ? String(value).trim() : fallback;
}

/** Optional text (descriptions, instructor names): hidden when it is not real content. */
export function cleanOptional(value) {
    return isCleanText(value) ? String(value).trim() : '';
}

export const sectionTitle = (section, index) => cleanTitle(
    section?.title,
    tr('recordedClasses.fallback.section', 'Section {{number}}', { number: index + 1 }),
);

/** Lesson title; the fallback is numbered by the lesson's place in the whole class when `sections` is given. */
export function lessonTitle(lesson, sections) {
    if (isCleanText(lesson?.title)) return String(lesson.title).trim();
    const ids = (sections || []).flatMap((section) => (section.lessons || []).map((item) => item.id));
    const position = ids.indexOf(lesson?.id);
    return position >= 0
        ? tr('recordedClasses.fallback.lesson', 'Lesson {{number}}', { number: position + 1 })
        : tr('recordedClasses.fallback.lessonPlain', 'Lesson');
}

/** Validation message when an admin enters a label, hint or file name instead of real text. */
export function textQualityError(value) {
    const text = String(value || '').trim();
    if (!text) return '';
    if (isPlaceholderText(text)) {
        return tr('recordedClasses.validation.placeholder', 'This looks like a form hint, not real text. Write what students should see.');
    }
    if (isFileLikeName(text)) {
        return tr('recordedClasses.validation.fileName', 'This looks like a file name. Write a clear title students will understand.');
    }
    return '';
}
