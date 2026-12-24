import { request, getAuthHeaders, unwrapApiResponse } from '@/lib/apiClient';

/** Public system endpoints (maintenance status, dashboard tab permissions). */
export const systemApi = {
    getMaintenance: async () => {
        const res = await request('/system/maintenance', {
            skipAuth: true,
            skipAuthRedirect: true,
            cache: 'no-store',
        });
        return unwrapApiResponse(res);
    },

    getDashboardTabs: async () => {
        const res = await request('/system/dashboard-tabs', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },
};

/** Public site configuration & lead submission endpoints. */
export const publicApi = {
    getSocialLinks: async () => {
        const res = await request('/public/social-links', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },

    getContactInfo: async () => {
        const res = await request('/public/contact-info', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },

    submitContact: (payload) =>
        request('/contact', {
            method: 'POST',
            skipAuth: true,
            skipAuthRedirect: true,
            body: JSON.stringify(payload),
        }),

    submitWhiteLabelInquiry: (payload) =>
        request('/white-label-inquiry', {
            method: 'POST',
            skipAuth: true,
            skipAuthRedirect: true,
            body: JSON.stringify(payload),
        }),
};

/** Authenticated user onboarding, risk acceptance, and phone verification endpoints. */
export const userApi = {
    getOnboardingStatus: async () => {
        const res = await request('/users/me/onboarding', {
            headers: getAuthHeaders(),
        });
        return unwrapApiResponse(res);
    },

    saveOnboarding: async (payload) => {
        const res = await request('/users/me/onboarding', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify(payload),
        });
        return unwrapApiResponse(res);
    },

    acceptRiskDisclosure: async (acceptedAt = null) => {
        const res = await request('/users/me/risk-acceptance', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify(acceptedAt ? { accepted_at: acceptedAt } : {}),
        });
        return unwrapApiResponse(res);
    },

    updatePhone: async ({ phone_number, firebase_id_token }) => {
        const res = await request('/users/me/phone', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ phone_number, firebase_id_token }),
        });
        return unwrapApiResponse(res);
    },

    savePhone: async ({ userId, phone_number, is_phone_verified = false }) => {
        const res = await request('/users/phone', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                userId,
                phone_number,
                is_phone_verified: Boolean(is_phone_verified),
            }),
        });
        return unwrapApiResponse(res);
    },
};

/** Public predefined strategies endpoint. */
export const strategiesApi = {
    getPredefined: async ({ symbol = '', timeframe = '' } = {}) => {
        const params = new URLSearchParams();
        if (symbol) params.set('symbol', symbol);
        if (timeframe) params.set('timeframe', timeframe);
        const qs = params.toString();
        const res = await request(`/strategies/predefined${qs ? `?${qs}` : ''}`, {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },
};

/** Credits balance, history, tool costs, and subscription plans endpoints. */
export const creditsApi = {
    getBalance: async () => {
        const res = await request('/credits/balance', {
            headers: getAuthHeaders(),
        });
        return unwrapApiResponse(res);
    },

    getHistory: async ({ page = 1, limit = 50 } = {}) => {
        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
        });
        const res = await request(`/credits/history?${params.toString()}`, {
            headers: getAuthHeaders(),
        });
        return unwrapApiResponse(res);
    },

    getToolCosts: async () => {
        const res = await request('/credits/tool-costs', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },

    getSubscriptionPlans: async () => {
        const res = await request('/subscription-plans', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },
};

/** Public brokers directory & credit config endpoints. */
export const brokersApi = {
    getAll: async () => {
        const res = await request('/brokers', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },

    getById: async (id) => {
        const res = await request(`/brokers/${encodeURIComponent(id)}`, {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },

    getCreditsConfig: async () => {
        const res = await request('/brokers/credits-config', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },
};

/** Public bot indicators endpoint. */
export const indicatorsApi = {
    getAll: async () => {
        const res = await request('/indicators', {
            skipAuth: true,
            skipAuthRedirect: true,
        });
        return unwrapApiResponse(res);
    },
};
