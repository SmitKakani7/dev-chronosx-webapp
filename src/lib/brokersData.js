import { brokersApi } from '@/lib/api';

export const brokerList = [];

function safeArrayParse(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
        try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) return parsed;
        } catch (_) {
            return val.split(',').map((s) => s.trim()).filter(Boolean);
        }
    }
    return [];
}

export function formatBroker(item) {
    if (!item) return null;
    return {
        id: item.id,
        is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
        name: item.name,
        name_ar: item.name_ar || item.name,
        name_ph: item.name_ph || item.name,
        subtitle: item.subtitle || '',
        subtitle_ar: item.subtitle_ar || item.subtitle || '',
        subtitle_ph: item.subtitle_ph || item.subtitle || '',
        logo: item.logo || '',
        isDarkLogo: Boolean(item.is_dark_logo || item.isDarkLogo || item.dark_logo || item.darkLogo || (item.id && ['avatrade', 'blueberry', 'blueberrymarkets', 'multibank', 'multibankfx'].includes(String(item.id).toLowerCase()))),
        category: item.category || 'Brokers',
        description: item.description || '',
        description_ar: item.description_ar || item.description || '',
        description_ph: item.description_ph || item.description || '',
        features: safeArrayParse(item.features),
        features_ar: safeArrayParse(item.features_ar || item.features),
        features_ph: safeArrayParse(item.features_ph || item.features),
        highlights: safeArrayParse(item.highlights),
        websiteUrl: item.website_url || item.websiteUrl || '',
        website_url: item.website_url || item.websiteUrl || '',
        createdAt: item.created_at || item.createdAt || '',
        created_at: item.created_at || item.createdAt || ''
    };
}

let cachedBrokers = null;
let brokersFetchPromise = null;

export async function fetchBrokers() {
    if (cachedBrokers && cachedBrokers.length > 0) {
        return cachedBrokers;
    }
    if (brokersFetchPromise) {
        return brokersFetchPromise;
    }

    brokersFetchPromise = (async () => {
        try {
            const res = await brokersApi.getAll();
            const data = Array.isArray(res) ? res : (Array.isArray(res?.items) ? res.items : []);
            if (data.length === 0) {
                cachedBrokers = [];
                return [];
            }
            const formatted = data.map(formatBroker).filter((b) => b && b.is_active !== false);
            cachedBrokers = formatted;
            return formatted;
        } catch (err) {
            console.error('Error fetching brokers from backend API:', err);
            return [];
        } finally {
            brokersFetchPromise = null;
        }
    })();

    return brokersFetchPromise;
}

export async function fetchBrokerById(id) {
    if (!id) return null;
    try {
        const data = await brokersApi.getById(id);
        if (!data) {
            return null;
        }
        const formatted = formatBroker(data);
        return (formatted && formatted.is_active !== false) ? formatted : null;
    } catch (err) {
        return null;
    }
}

export function getBrokerById() {
    return null;
}
