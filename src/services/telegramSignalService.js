import { telegramSignalApi } from '@/lib/api';

const DEFAULT_TELEGRAM_URL = 'https://t.me/lunarwolfai';

/**
 * Fetch the public Telegram bot config from the backend API.
 * Returns { enabled, bot_username, general_channel_id, channel_url }.
 */
export async function fetchTelegramConfig() {
    let channelUrl = DEFAULT_TELEGRAM_URL;
    let botUsername = 'LunarWolfSignalBot';
    let generalChannelId = null;
    let enabled = true;

    try {
        const res = await telegramSignalApi.getConfig();
        const cfg = res?.data ?? res;
        if (cfg) {
            enabled = cfg.enabled !== false;
            if (cfg.bot_username) botUsername = cfg.bot_username;
            if (cfg.channel_url) channelUrl = String(cfg.channel_url).trim();
            if (cfg.general_channel_id !== undefined) generalChannelId = cfg.general_channel_id;
        }
    } catch {
        // Fall back gracefully to default values
    }

    return {
        enabled,
        bot_username: botUsername,
        general_channel_id: generalChannelId,
        channel_url: channelUrl
    };
}

/**
 * Fetch the authed user's connection status + subscribed symbols.
 * Returns a normalised status object.
 */
export async function fetchTelegramStatus() {
    try {
        const res = await telegramSignalApi.getStatus();
        const d = res?.data ?? {};
        return {
            is_connected: Boolean(d.is_connected),
            telegram_chat_id: d.telegram_chat_id ?? null,
            telegram_username: d.telegram_username ?? null,
            auth_method: d.auth_method ?? null,
            subscribed_symbols: Array.isArray(d.subscribed_symbols) ? d.subscribed_symbols : [],
            subscribed_strategies: Array.isArray(d.subscribed_strategies) ? d.subscribed_strategies : [],
        };
    } catch {
        return {
            is_connected: false,
            telegram_chat_id: null,
            telegram_username: null,
            auth_method: null,
            subscribed_symbols: [],
            subscribed_strategies: [],
        };
    }
}

/**
 * Toggle a symbol/strategy subscription.
 *
 * Returns:
 *   { ok: true, data } on success
 *   { ok: false, requireConnection: true, symbol, strategy_id } when the user hasn't connected Telegram yet
 *   { ok: false, error: string } on any other failure
 */
export async function toggleNotifyMe({ symbol, strategy_id, is_active }) {
    try {
        const res = await telegramSignalApi.toggle({ symbol, strategy_id, is_active });
        return { ok: true, data: res?.data ?? {} };
    } catch (err) {
        // 400 with require_connection flag
        const detail = err?.detail ?? err?.data?.detail ?? {};
        if (detail?.require_connection) {
            return {
                ok: false,
                requireConnection: true,
                symbol: detail.symbol ?? symbol,
                strategy_id: detail.strategy_id ?? strategy_id,
            };
        }
        return { ok: false, error: err?.message ?? 'Failed to toggle notification.' };
    }
}

/**
 * Generate a fresh deep-link + OTP token for the Connect Telegram modal.
 * Returns the `data` payload on success, or throws.
 */
export async function generateConnectToken({ symbol, strategy_id }) {
    const res = await telegramSignalApi.connectToken({ symbol, strategy_id });
    return res?.data ?? {};
}

/**
 * Manual OTP fallback verification.
 */
export async function manualVerifyOtp({ otp_code, chat_id, telegram_username }) {
    const res = await telegramSignalApi.manualVerify({ otp_code, chat_id, telegram_username });
    return res;
}

/**
 * Disconnect / unlink the Telegram account.
 */
export async function disconnectTelegram() {
    const res = await telegramSignalApi.disconnect();
    return res;
}
