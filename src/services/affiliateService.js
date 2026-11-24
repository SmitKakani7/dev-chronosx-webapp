/**
 * ChronosX Affiliate Service
 * Integration client for connecting to FastAPI / Next.js backend affiliate endpoints.
 */

const getApiBaseUrl = () => {
    const backendUrl = (process.env.NEXT_PUBLIC_BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
    if (!backendUrl) return '/api/v1';
    return backendUrl.endsWith('/api/v1') ? backendUrl : `${backendUrl}/api/v1`;
};

const getAuthHeaders = () => {
    const headers = {
        'Content-Type': 'application/json',
        accept: 'application/json',
        'ngrok-skip-browser-warning': 'true',
    };

    if (typeof window !== 'undefined') {
        let token = localStorage.getItem('access_token') || localStorage.getItem('token');
        if (!token && typeof document !== 'undefined') {
            const match = document.cookie.match(/(?:^|;\s*)(?:auth_token|access_token)=([^;]*)/);
            if (match) token = decodeURIComponent(match[1]);
        }
        if (token) {
            headers.Authorization = `Bearer ${token}`;
        }
    }
    return headers;
};

const handleResponse = async (res) => {
    const contentType = res.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
        const detailMsg = (typeof data?.detail === 'string')
            ? data.detail
            : (Array.isArray(data?.detail) ? data.detail.map((d) => d.msg || JSON.stringify(d)).join(', ') : null);
        const message = detailMsg || data?.message || data?.error || (typeof data === 'string' ? data : `HTTP error ${res.status}`);
        const err = new Error(message);
        err.status = res.status;
        err.detail = detailMsg || message;
        throw err;
    }
    return data;
};

const toNum = (val, def = 0) => {
    if (val === undefined || val === null || val === '') return def;
    const n = Number(val);
    return isNaN(n) ? def : n;
};

/**
 * Client-side crypto wallet address validator per network
 */
export const validateWalletAddress = (address, network = 'TRC20') => {
    if (!address || typeof address !== 'string' || !address.trim()) {
        return { valid: false, error: 'Wallet address is required.' };
    }
    const clean = address.trim();
    const net = String(network || 'TRC20').toUpperCase();

    if (net === 'TRC20') {
        // Tron addresses start with T and are 34 base58 characters
        const trcRegex = /^T[1-9A-HJ-NP-za-km-z]{33}$/;
        if (!trcRegex.test(clean)) {
            return {
                valid: false,
                error: 'Invalid TRC20 address. Tron addresses must start with "T" and be exactly 34 characters long.'
            };
        }
    } else if (net === 'ERC20' || net === 'BEP20') {
        // EVM hex address format: 0x followed by 40 hex characters
        const evmRegex = /^0x[a-fA-F0-9]{40}$/;
        if (!evmRegex.test(clean)) {
            return {
                valid: false,
                error: `Invalid ${net} address. Must be a valid 42-character hex address starting with "0x".`
            };
        }
    } else if (net === 'SOLANA' || net === 'SOL') {
        // Solana public key: Base58 string of 32 to 44 characters
        const solRegex = /^[1-9A-HJ-NP-za-km-z]{32,44}$/;
        if (!solRegex.test(clean)) {
            return {
                valid: false,
                error: 'Invalid Solana address. Must be a valid base58 string between 32 and 44 characters.'
            };
        }
    } else {
        if (clean.length < 26 || clean.length > 64) {
            return { valid: false, error: 'Invalid wallet address length.' };
        }
    }

    return { valid: true, error: null };
};

export const affiliateService = {
    /**
     * Fetch paginated referrals list
     * GET /api/v1/affiliate/referrals?page=1&limit=20
     */
    getReferralsList: async ({ page = 1, limit = 20 } = {}) => {
        try {
            const url = `${getApiBaseUrl()}/affiliate/referrals?page=${page}&limit=${limit}`;
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
            const result = await handleResponse(res);
            const dataObj = result?.data || result || {};
            const referrals = Array.isArray(dataObj.referrals)
                ? dataObj.referrals
                : (Array.isArray(dataObj) ? dataObj : []);

            return {
                status: 'success',
                page: toNum(dataObj.page, page),
                limit: toNum(dataObj.limit, limit),
                total_pages: toNum(dataObj.total_pages, Math.max(1, Math.ceil((dataObj.total_referrals || referrals.length || 1) / limit))),
                total_referrals: toNum(dataObj.total_referrals, referrals.length),
                total_purchased_plan: toNum(dataObj.total_purchased_plan, referrals.filter(r => r.purchased_plan).length),
                total_added_broker_credit: toNum(dataObj.total_added_broker_credit, referrals.filter(r => r.added_broker_credit).length),
                referrals: referrals.map((ref, idx) => ({
                    user_id: ref.user_id || ref.id || `ref_${idx + 1}`,
                    email: ref.email || '',
                    first_name: ref.first_name || '',
                    last_name: ref.last_name || '',
                    joined_at: ref.joined_at || ref.created_at || '',
                    purchased_plan: Boolean(ref.purchased_plan),
                    plan_name: ref.plan_name || null,
                    plan_status: ref.plan_status || null,
                    plan_purchased_at: ref.plan_purchased_at || null,
                    added_broker_credit: Boolean(ref.added_broker_credit),
                    broker_deposit_amount: toNum(ref.broker_deposit_amount, 0),
                    referred_count: toNum(ref.referred_count, 0),
                    referral_code: ref.referral_code || null,
                    phone_number: ref.phone_number || ref.phone || ref.contact || ref.phone_no || ''
                }))
            };
        } catch (err) {
            console.warn('[affiliateService] getReferralsList error:', err?.message);
            return {
                status: 'error',
                message: err?.message || 'Failed to load referrals list',
                page,
                limit,
                total_pages: 1,
                total_referrals: 0,
                total_purchased_plan: 0,
                total_added_broker_credit: 0,
                referrals: []
            };
        }
    },

    /**
     * Fetch nested / sub referrals for a specific referee user via Backend API
     * @param {string} userId - User ID whose referrals are to be loaded
     */
    getNestedReferrals: async (userId) => {
        if (!userId) return [];

        try {
            const url = `${getApiBaseUrl()}/affiliate/referrals?id=${encodeURIComponent(userId)}&limit=50`;
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
            if (res.ok) {
                const result = await handleResponse(res);
                const dataObj = result?.data || result || {};
                let list = [];

                // 1. Direct referred_users at root or inside data
                if (Array.isArray(dataObj.referred_users)) {
                    list = dataObj.referred_users;
                }
                // 2. Check if referrals array has referred_users inside the target user object
                else if (Array.isArray(dataObj.referrals)) {
                    const targetUser = dataObj.referrals.find(r => (r.user_id || r.id) === userId);
                    if (targetUser && Array.isArray(targetUser.referred_users)) {
                        list = targetUser.referred_users;
                    } else if (dataObj.referrals.length > 0 && Array.isArray(dataObj.referrals[0]?.referred_users)) {
                        list = dataObj.referrals[0].referred_users;
                    } else {
                        // Check if backend returned the children directly (doesn't contain userId itself)
                        const hasSelf = dataObj.referrals.some(r => (r.user_id || r.id) === userId);
                        if (!hasSelf) {
                            list = dataObj.referrals;
                        }
                    }
                }
                // 3. Check data array
                else if (Array.isArray(dataObj)) {
                    const targetUser = dataObj.find(r => (r.user_id || r.id) === userId);
                    if (targetUser && Array.isArray(targetUser.referred_users)) {
                        list = targetUser.referred_users;
                    } else if (dataObj.length > 0 && Array.isArray(dataObj[0]?.referred_users)) {
                        list = dataObj[0].referred_users;
                    } else {
                        const hasSelf = dataObj.some(r => (r.user_id || r.id) === userId);
                        if (!hasSelf) {
                            list = dataObj;
                        }
                    }
                } else if (Array.isArray(dataObj.users)) {
                    list = dataObj.users;
                } else if (Array.isArray(dataObj.items)) {
                    list = dataObj.items;
                }

                console.log('[affiliateService] getNestedReferrals for userId:', userId, 'result:', result, 'extracted list:', list);

                return list.map((ref, idx) => ({
                    user_id: ref.user_id || ref.id || `sub_${idx + 1}`,
                    email: ref.email || '',
                    first_name: ref.first_name || '',
                    last_name: ref.last_name || '',
                    joined_at: ref.joined_at || ref.created_at || '',
                    purchased_plan: Boolean(ref.purchased_plan),
                    plan_name: ref.plan_name || null,
                    plan_status: ref.plan_status || null,
                    plan_purchased_at: ref.plan_purchased_at || null,
                    added_broker_credit: Boolean(ref.added_broker_credit),
                    broker_deposit_amount: toNum(ref.broker_deposit_amount, 0),
                    referred_count: toNum(ref.referred_count, 0),
                    referral_code: ref.referral_code || null,
                    phone_number: ref.phone_number || ref.phone || ref.contact || ref.phone_no || ''
                }));
            }
        } catch (err) {
            console.warn('[affiliateService] getNestedReferrals backend API error:', err?.message);
        }

        return [];
    },

    /**
     * Fetch aggregate dashboard metrics, slabs, qualification status, and balance
     * GET /api/v1/affiliate/dashboard
     */
    getDashboard: async () => {
        try {
            const url = `${getApiBaseUrl()}/affiliate/dashboard`;
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
            const result = await handleResponse(res);
            const raw = result?.data || result || {};

            // 1. Balance breakdown
            const bal = (typeof raw.balance === 'object' && raw.balance !== null) ? raw.balance : {};
            const totalEarned = toNum(raw.total_earned ?? bal.total_earned, 0);
            const withdrawableBalance = toNum(raw.withdrawable_balance ?? bal.withdrawable_balance, 0);
            const pendingWithdrawal = toNum(
                raw.pending_withdrawal ?? raw.pending_lock_balance ?? bal.pending_withdrawal ?? bal.pending_lock_balance ?? bal.pending,
                0
            );
            const totalWithdrawn = toNum(raw.total_withdrawn ?? bal.total_withdrawn, 0);

            // 2. Referral qualification metrics
            const totalReferrals = toNum(raw.total_referrals ?? raw.referral_count, 0);
            const qualifiedReferrals = toNum(raw.qualified_referrals ?? raw.active_traders ?? raw.active_referrals, 0);
            const minReferralsForCommission = toNum(
                raw.min_referrals_for_commission ?? raw.min_referrals ?? 11,
                11
            );
            const referralsNeeded = raw.referrals_needed !== undefined && raw.referrals_needed !== null
                ? toNum(raw.referrals_needed, Math.max(0, minReferralsForCommission - qualifiedReferrals))
                : Math.max(0, minReferralsForCommission - qualifiedReferrals);

            const commissionEligible = raw.commission_eligible !== undefined
                ? Boolean(raw.commission_eligible)
                : qualifiedReferrals >= minReferralsForCommission;

            const activeCommissionRate = toNum(raw.active_commission_rate ?? raw.commission_rate ?? raw.rate, 10);

            // 3. Slabs array & Next Slab
            const rawSlabs = Array.isArray(raw.slabs) ? raw.slabs : [];
            const slabs = rawSlabs.map(s => ({
                min_referrals: toNum(s.min_referrals, 0),
                max_referrals: (s.max_referrals !== null && s.max_referrals !== undefined) ? toNum(s.max_referrals) : null,
                rate: toNum(s.rate ?? s.commission_rate, 10)
            }));

            let nextSlab = null;
            if (raw.next_slab && typeof raw.next_slab === 'object') {
                nextSlab = {
                    min_referrals: toNum(raw.next_slab.min_referrals, 0),
                    rate: toNum(raw.next_slab.rate, 0),
                    referrals_needed: toNum(raw.next_slab.referrals_needed, 0)
                };
            }

            // Minimum withdrawal threshold
            const minWithdrawalAmount = toNum(
                raw.min_withdrawal_amount ?? raw.affiliate_min_withdrawal_amount ?? 50,
                50
            );

                        // Normalize current_tier for UI
            const tierRaw = raw.current_tier || raw.tier;
            let currentTier;
            if (typeof tierRaw === 'object' && tierRaw !== null) {
                currentTier = {
                    level: toNum(tierRaw.level, 1),
                    name: tierRaw.name || (tierRaw.level === 2 ? 'Tier 2 - Pro Partner' : 'Tier 1 - Standard Partner'),
                    rate_percentage: toNum(tierRaw.rate_percentage ?? tierRaw.rate ?? activeCommissionRate, activeCommissionRate || 10),
                    next_tier_name: tierRaw.next_tier_name || 'Tier 2 - Pro Partner (20%)',
                    next_tier_threshold: toNum(tierRaw.next_tier_threshold, 30),
                    progress_count: toNum(tierRaw.progress_count ?? qualifiedReferrals, qualifiedReferrals),
                    min_withdrawal: toNum(tierRaw.min_withdrawal ?? minWithdrawalAmount, minWithdrawalAmount)
                };
            } else {
                const isPro = activeCommissionRate >= 20;
                currentTier = {
                    level: isPro ? 2 : 1,
                    name: isPro ? 'Tier 2 - Pro Partner' : 'Tier 1 - Standard Partner',
                    rate_percentage: activeCommissionRate || 10,
                    next_tier_name: 'Tier 2 - Pro Partner (20%)',
                    next_tier_threshold: 30,
                    progress_count: qualifiedReferrals,
                    min_withdrawal: minWithdrawalAmount
                };
            }

            const referralCode = raw.referral_code || raw.code || '';
            const referralLink = raw.referral_link || raw.referral_url || raw.link || '';

            return {
                status: 'success',
                data: {
                    referral_code: referralCode,
                    referral_link: referralLink,
                    total_referrals: totalReferrals,
                    qualified_referrals: qualifiedReferrals,
                    min_referrals_for_commission: minReferralsForCommission,
                    referrals_needed: referralsNeeded,
                    commission_eligible: commissionEligible,
                    active_commission_rate: activeCommissionRate,
                    next_slab: nextSlab,
                    slabs: slabs,
                    min_withdrawal_amount: minWithdrawalAmount,
                    balance: {
                        total_earned: totalEarned,
                        withdrawable_balance: withdrawableBalance,
                        pending_withdrawal: pendingWithdrawal,
                        total_withdrawn: totalWithdrawn
                    },
                    // Backward-compatible fields
                    total_earned: totalEarned,
                    withdrawable_balance: withdrawableBalance,
                    pending_lock_balance: pendingWithdrawal,
                    total_withdrawn: totalWithdrawn,
                    referral_count: totalReferrals,
                    active_traders: qualifiedReferrals,
                    current_tier: currentTier
                }
            };
        } catch (err) {
            console.warn('[affiliateService] getDashboard error:', err?.message);
            return {
                status: 'error',
                message: err?.message || 'Failed to load affiliate dashboard',
                data: {
                    referral_code: '',
                    referral_link: '',
                    total_referrals: 0,
                    qualified_referrals: 0,
                    min_referrals_for_commission: 11,
                    referrals_needed: 11,
                    commission_eligible: false,
                    active_commission_rate: 10,
                    next_slab: null,
                    slabs: [],
                    min_withdrawal_amount: 50,
                    balance: {
                        total_earned: 0,
                        withdrawable_balance: 0,
                        pending_withdrawal: 0,
                        total_withdrawn: 0
                    },
                    total_earned: 0,
                    withdrawable_balance: 0,
                    pending_lock_balance: 0,
                    total_withdrawn: 0,
                    referral_count: 0,
                    active_traders: 0,
                    current_tier: {
                        level: 1,
                        name: 'Tier 1 - Standard Partner',
                        rate_percentage: 10,
                        next_tier_name: 'Tier 2 - Pro Partner (20%)',
                        next_tier_threshold: 30,
                        progress_count: 0,
                        min_withdrawal: 50.00
                    }
                }
            };
        }
    },

    /**
     * Fetch paginated commission ledger history
     * GET /api/v1/affiliate/history?page=1&limit=20
     */
    getCommissionHistory: async ({ page = 1, limit = 20 } = {}) => {
        try {
            const url = `${getApiBaseUrl()}/affiliate/history?page=${page}&limit=${limit}`;
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
            const result = await handleResponse(res);
            const rawData = result?.data || result?.items || result?.commissions || result?.history || result;
            const items = Array.isArray(rawData) ? rawData : (Array.isArray(rawData?.commissions) ? rawData.commissions : []);

            const normalizedItems = items.map((item, idx) => {
                const status = String(item.status || 'COMPLETED').toUpperCase();
                const isHold = status === 'HOLD' || status === 'PENDING_RELEASE';
                const rateNum = toNum(item.commission_rate ?? item.rate, 0);
                const amtNum = toNum(item.commission_amount ?? item.commission ?? item.earned_amount, 0);

                return {
                    id: item.id || item._id || item.commission_id || `comm_${idx + 1}`,
                    date: item.date || item.created_at || item.timestamp || new Date().toISOString(),
                    masked_referee_email: item.masked_referee_email || item.trader || item.referred_user_email || 'User',
                    trader: item.masked_referee_email || item.trader || item.referred_user_email || 'User',
                    plan_name: item.plan_name || 'Subscription',
                    order_amount: toNum(item.order_amount ?? item.deposit_volume ?? item.base_amount ?? item.amount, 0),
                    commission_rate: isHold && rateNum === 0 ? null : rateNum,
                    commission_amount: isHold && amtNum === 0 ? null : amtNum,
                    status: isHold ? 'HOLD' : status,
                    is_hold: isHold
                };
            });

            return {
                status: 'success',
                page,
                limit,
                total: toNum(result?.total ?? result?.count, normalizedItems.length),
                data: normalizedItems,
                commissions: normalizedItems
            };
        } catch (err) {
            console.warn('[affiliateService] getCommissionHistory error:', err?.message);
            return {
                status: 'error',
                message: err?.message || 'Failed to load commission history',
                page,
                limit,
                total: 0,
                data: [],
                commissions: []
            };
        }
    },

    /**
     * Fetch paginated crypto withdrawal history
     * GET /api/v1/affiliate/withdrawals?page=1&limit=20
     */
    getWithdrawalHistory: async ({ page = 1, limit = 20 } = {}) => {
        try {
            const url = `${getApiBaseUrl()}/affiliate/withdrawals?page=${page}&limit=${limit}`;
            const res = await fetch(url, {
                method: 'GET',
                headers: getAuthHeaders(),
            });
            const result = await handleResponse(res);
            const rawData = result?.data || result?.items || result?.withdrawals || result?.history || result;
            const items = Array.isArray(rawData) ? rawData : (Array.isArray(rawData?.withdrawals) ? rawData.withdrawals : []);

            const normalizedItems = items.map((item, idx) => {
                const coin = (item.crypto_currency || item.currency || item.asset || 'USDT').toUpperCase();
                return {
                    id: item.id || item.withdrawal_id || `WTH-${9000 + idx}`,
                    created_at: item.created_at || item.date || new Date().toISOString(),
                    asset: coin,
                    crypto_currency: coin,
                    network: String(item.network || 'TRC20').toUpperCase(),
                    amount: toNum(item.amount ?? item.usd_amount, 0),
                    wallet_address: item.wallet_address || item.destination_address || '',
                    status: String(item.status || 'PENDING').toUpperCase(),
                    tx_hash: item.tx_hash || item.transaction_hash || null,
                    rejection_reason: item.rejection_reason || item.reason || null
                };
            });

            return {
                status: 'success',
                page,
                limit,
                total: toNum(result?.total ?? result?.count, normalizedItems.length),
                data: normalizedItems,
                withdrawals: normalizedItems
            };
        } catch (err) {
            console.warn('[affiliateService] getWithdrawalHistory error:', err?.message);
            return {
                status: 'error',
                message: err?.message || 'Failed to load withdrawal history',
                page,
                limit,
                total: 0,
                data: [],
                withdrawals: []
            };
        }
    },

    /**
     * Submit new crypto withdrawal request
     * POST /api/v1/affiliate/withdraw
     * Body: { amount, crypto_currency: 'USDT' | 'USDC', network: 'TRC20' | 'ERC20' | 'BEP20' | 'SOLANA', wallet_address }
     */
    requestWithdrawal: async ({ amount, crypto_currency, asset, network, wallet_address }) => {
        const coin = (crypto_currency || asset || 'USDT').toUpperCase();
        const net = String(network || 'TRC20').toUpperCase();
        const address = String(wallet_address || '').trim();

        // 1. Client-side network validation
        const validation = validateWalletAddress(address, net);
        if (!validation.valid) {
            throw new Error(validation.error);
        }

        const url = `${getApiBaseUrl()}/affiliate/withdraw`;
        const res = await fetch(url, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                amount: Number(amount),
                crypto_currency: coin,
                network: net,
                wallet_address: address
            }),
        });
        const result = await handleResponse(res);
        return result;
    },

    /**
     * Simulate Purchase Commission Webhook (Testing & Webhook trigger)
     * POST /api/v1/affiliate/purchase-webhook
     */
    simulatePurchaseWebhook: async ({ referred_user_id, plan_name, order_reference, order_amount }) => {
        const url = `${getApiBaseUrl()}/affiliate/purchase-webhook`;
        const res = await fetch(url, {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({
                referred_user_id,
                plan_name: plan_name || 'Pro',
                order_reference: order_reference || `ORD-${Date.now()}`,
                order_amount: Number(order_amount || 0)
            }),
        });
        const result = await handleResponse(res);
        return result;
    }
};
