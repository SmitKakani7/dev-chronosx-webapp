import { getStoredUserId } from '@/lib/authSession';

export const CREDITS_UPDATED_EVENT = 'credits:updated';
export const OPEN_CREDITS_MODAL_EVENT = 'credits:openModal';
export const LOW_CREDITS_THRESHOLD = 10;

export function openCreditsModal(broker = null) {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent(OPEN_CREDITS_MODAL_EVENT, { detail: { broker } }));
}

/**
 * Read available credits from common API response shapes.
 */
export function extractAvailableCredits(payload) {
    if (!payload || typeof payload !== 'object') return null;

    const candidates = [
        payload?.available_credits,
        payload?.availableCredits,
        payload?.response?.available_credits,
        payload?.response?.availableCredits,
        payload?.data?.available_credits,
        payload?.data?.availableCredits,
        payload?.data?.credits_left,
        payload?.credits_left,
        payload?.data?.remaining_credits,
        payload?.remaining_credits,
        payload?.data?.credits?.available,
        payload?.credits?.available,
        payload?.data?.user?.available_credits,
        payload?.user?.available_credits,
        payload?.data?.user?.credits,
        payload?.user?.credits,
        typeof payload?.credits === 'number' ? payload.credits : null,
        typeof payload?.data?.credits === 'number' ? payload.data.credits : null,
    ];

    for (const val of candidates) {
        if (val !== undefined && val !== null && val !== '') {
            const num = Number(val);
            return Number.isNaN(num) ? val : num;
        }
    }
    return null;
}

export function notifyCreditsUpdated(availableCredits) {
    if (typeof window === 'undefined') return;

    window.dispatchEvent(
        new CustomEvent(CREDITS_UPDATED_EVENT, {
            detail: {
                available_credits: (availableCredits !== undefined && availableCredits !== null) ? availableCredits : null
            },
        })
    );
    
}

/** Sync credits from dashboard stats (when response body has no credit field). */
export async function refreshCreditsFromServer(forceRefresh = true) {
    const userId = getStoredUserId();
    if (!userId) return null;

    try {
        const { dashboardApi } = await import('@/lib/api');
        const res = await dashboardApi.getStats(userId, '7D', forceRefresh);
        let credits = extractAvailableCredits(res) ?? res?.data?.available_credits ?? null;

        // Fallback: directly query Supabase users row for latest updated available_credits
        if ((credits === null || credits === undefined) && typeof window !== 'undefined') {
            try {
                const { supabase } = await import('@/lib/supabaseClient');
                if (supabase) {
                    const { data } = await supabase
                        .from('users')
                        .select('available_credits')
                        .eq('id', userId)
                        .maybeSingle();
                    if (data?.available_credits !== undefined && data?.available_credits !== null) {
                        credits = Number(data.available_credits);
                    }
                }
            } catch (_) {}
        }

        if (credits !== null && credits !== undefined) {
            notifyCreditsUpdated(credits);
        }
        return credits;
    } catch {
        return null;
    }
}

/** Apply credits from an API payload, or refetch from server if missing. */
export async function syncCreditsAfterAction(payload) {
    const fromResponse = extractAvailableCredits(payload);
    if (fromResponse !== null) {
        notifyCreditsUpdated(fromResponse);
        return fromResponse;
    }
    return refreshCreditsFromServer(true);
}
