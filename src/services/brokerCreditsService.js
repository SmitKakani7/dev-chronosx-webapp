import { apiRequest, getAuthHeaders } from '@/lib/api';
import { supabase } from '@/lib/supabaseClient';

export const BROKER_STATUS_REFRESH_EVENT = 'broker:status:refresh';

const API_BROKER_PATTERN = /^new\s*era(\s|$|365)/i;

/**
 * Returns true if the broker uses automatic API sync (e.g. Newera),
 * false for manual admin-verified brokers (e.g. Tickmill, AvaTrade, etc.).
 */
export function isApiBroker(brokerName) {
    if (!brokerName) return false;
    const normalized = String(brokerName).trim();
    return API_BROKER_PATTERN.test(normalized) || normalized.toLowerCase() === 'newera';
}

/**
 * Returns true if the broker is FIFO Markets (email-only linking, instant auto-verified lot credits).
 */
export function isFifoBroker(brokerName) {
    if (!brokerName) return false;
    const raw = String(brokerName).trim().toLowerCase();
    if (!raw) return false;
    const tokens = raw.split(/[\s_-]+/).filter(Boolean);
    return tokens.includes('fifo') || raw === 'fifomarket' || raw === 'fifomarkets';
}

/**
 * Format lot-to-credit copy using system_settings (FIFO uses fifo_lot_unit / fifo_lot_credits).
 */
export function formatLotCreditCopy(settings, brokerName, isFifo = false) {
    if (isFifo && settings?.fifoLotCredits) {
        const unitRaw = settings?.fifoLotUnit || '1';
        const unitNum = Number(unitRaw);
        const unitLabel = unitNum === 1 ? '1 closed live lot' : `${unitRaw} closed live lots`;
        return `Earn ${settings.fifoLotCredits} credits per ${unitLabel} on ${brokerName}.`;
    }
    if (settings?.tradeCreditsPerLot) {
        return `Submit a request to earn ${settings.tradeCreditsPerLot} credits per closed lot traded on ${brokerName}.`;
    }
    return `Submit a request to claim credits for your closed trading lots on ${brokerName}.`;
}

/**
 * Resolve the canonical broker_name string to send to backend endpoints.
 */
export function resolveBrokerName(brokerOrName) {
    if (!brokerOrName) return '';
    if (typeof brokerOrName === 'string') return brokerOrName.trim();
    return String(brokerOrName.broker_name || brokerOrName.name || brokerOrName.id || '').trim();
}

/**
 * Extract user-facing `detail` as-is from backend error responses.
 */
export function extractBrokerError(err, fallback = 'Something went wrong. Please try again.') {
    if (!err) return { message: fallback, status: null };
    const status = err.status || err?.data?.status || null;
    const rawDetail =
        (typeof err.detail === 'string' && err.detail.trim()) ||
        (typeof err?.data?.detail === 'string' && err.data.detail.trim()) ||
        (typeof err?.data?.detail?.message === 'string' && err.data.detail.message.trim()) ||
        (typeof err.message === 'string' && err.message.trim()) ||
        fallback;
    return { message: rawDetail, status };
}

/**
 * Emit a refresh signal so any mounted broker credit card reloads `/broker/status`.
 */
export function dispatchBrokerStatusRefresh(detail = {}) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(BROKER_STATUS_REFRESH_EVENT, { detail }));
}

export const brokerCreditsApi = {
    /**
     * GET /api/v1/broker/status?broker_name=<name>
     */
    async getStatus(brokerName) {
        const cleanName = resolveBrokerName(brokerName);
        if (!cleanName) {
            throw new Error('Broker name is required.');
        }
        const qs = new URLSearchParams({ broker_name: cleanName }).toString();
        const res = await apiRequest(`/broker/status?${qs}`, {
            method: 'GET',
            headers: getAuthHeaders(),
        });
        return res?.data ?? res ?? null;
    },

    /**
     * GET /api/v1/broker/fifo/mt5-data
     */
    async getFifoMt5Data() {
        const res = await apiRequest('/broker/fifo/mt5-data', {
            method: 'GET',
            headers: getAuthHeaders(),
        });
        return res?.data ?? res ?? null;
    },

    /**
     * POST /api/v1/broker/link-account
     * Leave request_type as null (recommended) so backend selects the next step.
     */
    async submitRequest({ broker_name, email, account_number = null, request_type = null, direct_lot = false }) {
        const cleanName = resolveBrokerName(broker_name);
        if (!cleanName) {
            throw new Error('Please select a broker first.');
        }
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanAccount = account_number !== undefined && account_number !== null && String(account_number).trim()
            ? String(account_number).trim()
            : null;

        const payload = {
            broker_name: cleanName,
            email: cleanEmail,
            account_number: cleanAccount,
            request_type: request_type ?? null,
            direct_lot: Boolean(direct_lot),
        };

        return apiRequest('/broker/link-account', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
        });
    },

    /**
     * GET /api/v1/broker/my-requests
     */
    async getMyRequests() {
        const res = await apiRequest('/broker/my-requests', {
            method: 'GET',
            headers: getAuthHeaders(),
        });
        if (Array.isArray(res?.data)) return res.data;
        if (Array.isArray(res?.data?.requests)) return res.data.requests;
        if (Array.isArray(res?.requests)) return res.requests;
        if (Array.isArray(res)) return res;
        return [];
    },

    /**
     * POST /api/v1/newera/credit (unwrapped response object)
     */
    async syncApiBroker({ email, broker_name = 'Newera', login = null }) {
        const cleanEmail = String(email || '').trim().toLowerCase();
        const cleanName = resolveBrokerName(broker_name) || 'Newera';

        if (login !== undefined && login !== null && String(login).trim()) {
            const qs = new URLSearchParams({
                email: cleanEmail,
                login: String(login).trim(),
                broker_name: cleanName,
            }).toString();
            return apiRequest(`/newera/credit?${qs}`, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
        }

        return apiRequest('/newera/credit', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                email: cleanEmail,
                broker_name: cleanName,
            }),
        });
    },
};

let cachedSettings = null;
let settingsLoadedAt = 0;
const SETTINGS_TTL_MS = 60000;

/**
 * Read active_broker and credit amount settings from Supabase `system_settings`.
 * Returns null for missing values so UI falls back to generic copy without hard-coding amounts.
 */
export async function fetchBrokerCreditSettings(force = false) {
    const now = Date.now();
    if (!force && cachedSettings && now - settingsLoadedAt < SETTINGS_TTL_MS) {
        return cachedSettings;
    }

    const result = {
        activeBroker: null,
        welcomeCredits: null,
        depositThreshold: null,
        depositCredits: null,
        tradeCreditsPerLot: null,
        fifoLotUnit: null,
        fifoLotCredits: null,
    };

    if (!supabase) return result;

    try {
        const { data } = await supabase
            .from('system_settings')
            .select('key, value')
            .in('key', [
                'active_broker',
                'credits_for_linking_account',
                'welcome_credits',
                'broker_welcome_credits',
                'newera_welcome_credits',
                'credits_deposit_threshold',
                'deposit_threshold',
                'broker_deposit_threshold',
                'newera_deposit_threshold',
                'credits_by_deposits',
                'deposit_credits',
                'broker_deposit_credits',
                'newera_deposit_credits',
                'trade_credits_per_lot',
                'broker_trade_credits_per_lot',
                'newera_trade_credits_per_lot',
                'credits_per_lot',
                'fifo_lot_unit',
                'fifo_lot_credits',
            ]);

        if (Array.isArray(data)) {
            const map = new Map();
            data.forEach((row) => {
                if (row?.key && row.value !== undefined && row.value !== null && String(row.value).trim() !== '') {
                    map.set(String(row.key).trim(), String(row.value).trim());
                }
            });

            result.activeBroker = map.get('active_broker') || null;
            result.welcomeCredits =
                map.get('credits_for_linking_account') ||
                map.get('welcome_credits') ||
                map.get('broker_welcome_credits') ||
                map.get('newera_welcome_credits') ||
                null;
            result.depositThreshold =
                map.get('credits_deposit_threshold') ||
                map.get('deposit_threshold') ||
                map.get('broker_deposit_threshold') ||
                map.get('newera_deposit_threshold') ||
                null;
            result.depositCredits =
                map.get('credits_by_deposits') ||
                map.get('deposit_credits') ||
                map.get('broker_deposit_credits') ||
                map.get('newera_deposit_credits') ||
                null;
            result.tradeCreditsPerLot =
                map.get('trade_credits_per_lot') ||
                map.get('credits_per_lot') ||
                map.get('broker_trade_credits_per_lot') ||
                map.get('newera_trade_credits_per_lot') ||
                null;
            result.fifoLotUnit = map.get('fifo_lot_unit') || null;
            result.fifoLotCredits = map.get('fifo_lot_credits') || null;
        }

        cachedSettings = result;
        settingsLoadedAt = now;
    } catch (err) {
        console.warn('Failed to fetch broker credit settings:', err);
    }

    return result;
}
