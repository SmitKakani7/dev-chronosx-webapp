import { request } from '@/lib/apiClient';
import { notifyCreditsUpdated } from '@/lib/credits';

/**
 * Risk Management Service
 * Integrates with the 5 API pairs (10 endpoints) for institutional risk engine:
 * 1. Instruments & instant preview: GET /risk/instruments
 * 2. Deep pre-trade risk analysis: POST /risk/analyze (10 credits)
 * 3. User audit history: GET /risk/history
 * 4. Audit detail snapshot: GET /risk/history/:id
 * 5. Delete audit record: DELETE /risk/history/:id
 */
export const riskService = {
    /**
     * Fetch supported assets, categories, live ticks, and instant calculation preview.
     * @param {Object} params - { symbol, account_balance, risk_percent, direction, include_instruments }
     */
    getInstruments: async (params = {}) => {
        const searchParams = new URLSearchParams();
        if (params.symbol) searchParams.set('symbol', params.symbol);
        if (params.account_balance) searchParams.set('account_balance', params.account_balance);
        if (params.risk_percent) searchParams.set('risk_percent', params.risk_percent);
        if (params.direction) searchParams.set('direction', params.direction);
        if (params.include_instruments !== undefined) {
            searchParams.set('include_instruments', String(params.include_instruments));
        }

        const queryString = searchParams.toString();
        const path = `/risk/instruments${queryString ? `?${queryString}` : ''}`;
        return request(path, { method: 'GET' });
    },

    /**
     * Run full pre-trade multi-factor risk audit with Gemini AI.
     * Deducts 10 credits on backend upon completion.
     * @param {Object} payload - { symbol, account_balance, entry_price, stop_loss_pips, risk_percent, take_profit_pips, direction }
     */
    analyzeRisk: async (payload) => {
        const response = await request('/risk/analyze', {
            method: 'POST',
            body: JSON.stringify(payload),
        });

        // Notify client if updated credit balance was returned
        if (typeof response?.remaining_credits === 'number') {
            notifyCreditsUpdated(response.remaining_credits);
        }

        return response;
    },

    /**
     * Fetch user's historical risk audits with pagination and optional symbol filter.
     * @param {Object} params - { page, limit, symbol }
     */
    getHistory: async ({ page = 1, limit = 20, symbol = '' } = {}) => {
        const searchParams = new URLSearchParams();
        searchParams.set('page', String(page));
        searchParams.set('limit', String(limit));
        if (symbol) searchParams.set('symbol', symbol);

        return request(`/risk/history?${searchParams.toString()}`, {
            method: 'GET',
        });
    },

    /**
     * Fetch deep audit snapshot by record UUID.
     * @param {string} recordId
     */
    getHistoryDetail: async (recordId) => {
        if (!recordId) throw new Error('Record ID is required');
        return request(`/risk/history/${encodeURIComponent(recordId)}`, {
            method: 'GET',
        });
    },

    /**
     * Delete audit record from database.
     * @param {string} recordId
     */
    deleteHistory: async (recordId) => {
        if (!recordId) throw new Error('Record ID is required');
        return request(`/risk/history/${encodeURIComponent(recordId)}`, {
            method: 'DELETE',
        });
    },
};

export default riskService;
