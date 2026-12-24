/**
 * High-resolution embedded brand logos for PDF export.
 * Uses synchronous in-memory Base64 data URLs to guarantee 100% immediate rendering
 * without CORS security restrictions, canvas taint errors, or network latency.
 */
import logoDataRaw from './pdfLogoBase64.json';
import { LOGO_DARK, LOGO_LIGHT } from './pdfLogoBase64';

const jsonFallback = logoDataRaw?.default || logoDataRaw || {};

export function getPdfLogoDataUrl(isDarkBackground = false) {
    if (isDarkBackground) {
        return LOGO_LIGHT || jsonFallback.light || jsonFallback.dark || '';
    }
    return LOGO_DARK || jsonFallback.dark || jsonFallback.light || '';
}

export async function loadPdfLogoDataUrl(isDarkBackground = false) {
    const direct = getPdfLogoDataUrl(isDarkBackground);
    if (direct) return direct;

    if (typeof window !== 'undefined') {
        try {
            const path = isDarkBackground ? '/assets/logo/logo.png' : '/assets/logo/darklogo.png';
            const res = await fetch(path);
            const blob = await res.blob();
            return await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onloadend = () => resolve(reader.result || '');
                reader.onerror = () => resolve('');
                reader.readAsDataURL(blob);
            });
        } catch (_) {
            return '';
        }
    }
    return '';
}
