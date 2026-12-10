export const MAX_CHART_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MiB
export const MAX_CHART_IMAGE_MB = 5;
export const MAX_CHART_IMAGE_PIXELS = 24_000_000; // 24 megapixels

export const ACCEPTED_CHART_MIME_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
]);

/**
 * Normalize image MIME type (e.g. image/jpg -> image/jpeg).
 */
export function normalizeImageMimeType(mimeType) {
    const raw = String(mimeType || '').trim().toLowerCase();
    if (raw === 'image/jpg') return 'image/jpeg';
    return raw;
}

/**
 * Validate a browser File before reading its bytes.
 */
export function validateChartFileMetadata(file) {
    if (!file) {
        return { ok: false, error: 'No image file provided.' };
    }
    const mimeType = normalizeImageMimeType(file.type);
    if (!ACCEPTED_CHART_MIME_TYPES.has(mimeType)) {
        return {
            ok: false,
            error: 'Unsupported image format. Please upload a static PNG, JPEG, or WebP screenshot.',
        };
    }
    if (typeof file.size === 'number' && file.size > MAX_CHART_IMAGE_BYTES) {
        return {
            ok: false,
            error: `Image size must be 5 MB or less (selected file is ${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
        };
    }
    return { ok: true, mimeType, error: null };
}

/**
 * Estimate decoded byte length of a base64 data URL.
 */
export function estimateDataUrlDecodedBytes(dataUrl) {
    if (typeof dataUrl !== 'string') return 0;
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) return 0;
    const b64 = dataUrl.slice(commaIdx + 1).replace(/\s+/g, '');
    if (!b64) return 0;
    const padding = b64.endsWith('==') ? 2 : (b64.endsWith('=') ? 1 : 0);
    return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}

/**
 * Validate a base64 image data URL and optional pixel dimensions against backend limits.
 */
export function validateDataUrlChart(dataUrl, width = null, height = null) {
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        return { ok: false, error: 'Invalid image data.' };
    }
    const headerMatch = dataUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,/i);
    if (!headerMatch) {
        return { ok: false, error: 'Image must be base64-encoded PNG, JPEG, or WebP.' };
    }
    const mimeType = normalizeImageMimeType(headerMatch[1]);
    if (!ACCEPTED_CHART_MIME_TYPES.has(mimeType)) {
        return {
            ok: false,
            error: 'Unsupported image format. Please upload a static PNG, JPEG, or WebP screenshot.',
        };
    }
    const decodedBytes = estimateDataUrlDecodedBytes(dataUrl);
    if (decodedBytes > MAX_CHART_IMAGE_BYTES) {
        return {
            ok: false,
            error: `Decoded image exceeds the 5 MB limit (${(decodedBytes / (1024 * 1024)).toFixed(1)} MB).`,
        };
    }
    if (typeof width === 'number' && typeof height === 'number' && width > 0 && height > 0) {
        const pixels = width * height;
        if (pixels > MAX_CHART_IMAGE_PIXELS) {
            return {
                ok: false,
                error: `Image resolution (${width}x${height}) exceeds the 24 megapixel limit.`,
            };
        }
    }
    return { ok: true, mimeType, decodedBytes, error: null };
}

/**
 * Resolve exactly one supported backend image field from a prepared attachment.
 * Never returns both imageBase64 and imageUrl, and never leaks blob: URLs.
 */
export function resolveAttachmentTransportFields(attachment) {
    if (!attachment) {
        return { hasAttachment: false, ready: true, imageBase64: null, imageUrl: null, error: null };
    }

    const status = attachment.status || 'ready';
    if (status === 'preparing') {
        return {
            hasAttachment: true,
            ready: false,
            imageBase64: null,
            imageUrl: null,
            error: 'Chart image is still preparing. Please wait a moment.',
        };
    }
    if (status === 'failed') {
        return {
            hasAttachment: true,
            ready: false,
            imageBase64: null,
            imageUrl: null,
            error: attachment.error || 'Chart image failed to load. Remove or replace it before sending.',
        };
    }

    const rawUrl = typeof attachment === 'string'
        ? attachment
        : (attachment.dataUrl || attachment.url || '');

    if (typeof rawUrl === 'string' && rawUrl.startsWith('data:image/')) {
        return { hasAttachment: true, ready: true, imageBase64: rawUrl, imageUrl: null, error: null };
    }

    if (typeof rawUrl === 'string' && /^https:\/\//i.test(rawUrl)) {
        return { hasAttachment: true, ready: true, imageBase64: null, imageUrl: rawUrl, error: null };
    }

    return {
        hasAttachment: true,
        ready: false,
        imageBase64: null,
        imageUrl: null,
        error: 'Attachment is not a valid image payload. Please re-attach the chart.',
    };
}

/**
 * Returns true if an attachment draft is present and blocks sending (preparing or failed).
 */
export function isAttachmentBlockingSend(attachment) {
    if (!attachment) return false;
    return !resolveAttachmentTransportFields(attachment).ready;
}

