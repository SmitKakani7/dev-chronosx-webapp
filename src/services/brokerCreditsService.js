import { apiRequest, getAuthHeaders, brokersApi } from '@/lib/api';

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
 * Read active_broker and credit amount settings from backend `GET /brokers/credits-config`.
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

    try {
        const data = await brokersApi.getCreditsConfig();
        if (data && typeof data === 'object') {
            const pick = (...vals) => {
                for (const v of vals) {
                    if (v !== undefined && v !== null && String(v).trim() !== '') {
                        return String(v).trim();
                    }
                }
                return null;
            };

            result.activeBroker = pick(data.active_broker, data.activeBroker);
            result.welcomeCredits = pick(
                data.welcome_credits,
                data.welcomeCredits,
                data.credits_for_linking_account,
                data.broker_welcome_credits,
                data.newera_welcome_credits
            );
            result.depositThreshold = pick(
                data.deposit_threshold,
                data.depositThreshold,
                data.credits_deposit_threshold,
                data.broker_deposit_threshold,
                data.newera_deposit_threshold
            );
            result.depositCredits = pick(
                data.deposit_credits,
                data.depositCredits,
                data.credits_by_deposits,
                data.broker_deposit_credits,
                data.newera_deposit_credits
            );
            result.tradeCreditsPerLot = pick(
                data.trade_credits_per_lot,
                data.tradeCreditsPerLot,
                data.credits_per_lot,
                data.broker_trade_credits_per_lot,
                data.newera_trade_credits_per_lot
            );
            result.fifoLotUnit = pick(data.fifo_lot_unit, data.fifoLotUnit);
            result.fifoLotCredits = pick(data.fifo_lot_credits, data.fifoLotCredits);
        }

        cachedSettings = result;
        settingsLoadedAt = now;
    } catch (err) {
        console.warn('Failed to fetch broker credit settings:', err);
    }

    return result;
}
