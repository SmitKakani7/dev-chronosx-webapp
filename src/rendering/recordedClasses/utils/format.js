import { formatDate as formatLocaleDate, tr } from '@/lib/i18n';

const whole = (value) => Math.max(0, Math.round(Number(value) || 0));

/** 754 → "12m 34s" */
export function formatDuration(seconds) {
    const total = whole(seconds);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const rest = total % 60;
    return [hours && `${hours}h`, minutes && `${minutes}m`, (rest || !total) && `${rest}s`].filter(Boolean).join(' ');
}

/** 12000 → "3h 20m" */
export function formatTotalDuration(seconds) {
    const total = whole(seconds);
    if (total < 60) return formatDuration(total);
    const minutes = Math.round(total / 60);
    const hours = Math.floor(minutes / 60);
    return [hours && `${hours}h`, minutes % 60 && `${minutes % 60}m`].filter(Boolean).join(' ');
}

export function formatPrice(amount) {
    const value = Number(amount) || 0;
    return `$${value.toLocaleString('en-US', {
        minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
        maximumFractionDigits: 2,
    })}`;
}

export function getFinalPrice(cls) {
    return cls.final_price ?? cls.discount_price ?? cls.price;
}

export function formatLevel(level) {
    const labels = {
        beginner: tr('recordedClasses.level.beginner', 'Beginner'),
        intermediate: tr('recordedClasses.level.intermediate', 'Intermediate'),
        advanced: tr('recordedClasses.level.advanced', 'Advanced'),
        all_levels: tr('recordedClasses.level.allLevels', 'All levels'),
    };
    return labels[level] || level || '';
}

export function formatStatus(status) {
    const labels = {
        draft: tr('recordedClasses.status.draft', 'Draft'),
        published: tr('recordedClasses.status.published', 'Published'),
        archived: tr('recordedClasses.status.archived', 'Archived'),
        active: tr('recordedClasses.status.active', 'Active'),
        expired: tr('recordedClasses.status.expired', 'Expired'),
        revoked: tr('recordedClasses.status.revoked', 'Revoked'),
    };
    return labels[status] || status || '';
}

export function formatSort(sort) {
    return {
        newest: tr('recordedClasses.sort.newest', 'Newest'),
        most_enrolled: tr('recordedClasses.sort.mostEnrolled', 'Most enrolled'),
        price_low: tr('recordedClasses.sort.priceLow', 'Price: low to high'),
        price_high: tr('recordedClasses.sort.priceHigh', 'Price: high to low'),
    }[sort];
}

/** "18 Dec 2027" */
export function formatDate(value) {
    return formatLocaleDate(value, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatAccess(days) {
    if (days === null || days === undefined) return tr('recordedClasses.access.lifetime', 'Lifetime access');
    return tr('recordedClasses.access.days', '{{count}} days access', { count: days });
}

export function formatPercent(value) {
    return `${Math.round(Number(value) || 0)}%`;
}

export function formatFileSize(bytes) {
    const value = Number(bytes);
    if (!value) return '';
    if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
    return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function capitalize(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

export function formatLessonCount(count) {
    return Number(count) === 1
        ? tr('recordedClasses.lessonOne', '1 lesson')
        : tr('recordedClasses.lessonMany', '{{count}} lessons', { count: count || 0 });
}
