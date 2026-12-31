'use client';

const TELEGRAM_LOGIN_SDK_URL = 'https://oauth.telegram.org/js/telegram-login.js';
const SCRIPT_ID = 'telegram-login-sdk-script';
const EXPIRY_SAFETY_BUFFER_MS = 5000;

let sdkLoadPromise = null;

function hasTelegramAuthMethod() {
  return typeof window !== 'undefined' && typeof window.Telegram?.Login?.auth === 'function';
}

/**
 * Load the official Telegram Login SDK script once and resolve when
 * `window.Telegram.Login.auth` is ready to be called.
 */
export function loadTelegramLoginSdk() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Telegram Login SDK can only be loaded in the browser.'));
  }

  if (hasTelegramAuthMethod()) {
    return Promise.resolve(window.Telegram.Login);
  }

  if (sdkLoadPromise) {
    return sdkLoadPromise;
  }

  sdkLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);
    const script = existing || document.createElement('script');

    const cleanupListeners = () => {
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const onLoad = () => {
      cleanupListeners();
      if (hasTelegramAuthMethod()) {
        resolve(window.Telegram.Login);
        return;
      }
      sdkLoadPromise = null;
      reject(new Error('Telegram Login SDK loaded without auth support.'));
    };

    const onError = () => {
      cleanupListeners();
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
      sdkLoadPromise = null;
      reject(new Error('Failed to load the Telegram Login SDK. Please retry.'));
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);

    if (!existing) {
      script.id = SCRIPT_ID;
      script.src = TELEGRAM_LOGIN_SDK_URL;
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return sdkLoadPromise;
}

/**
 * Normalize backend `telegram_login` challenge object and attach a local `expiresAt` timestamp
 * with a small safety buffer so popups are never opened on the brink of expiration.
 */
export function normalizeTelegramLoginChallenge(rawChallenge) {
  if (!rawChallenge || typeof rawChallenge !== 'object') return null;

  const clientIdRaw = rawChallenge.client_id;
  const clientIdNum = Number(clientIdRaw);
  const nonce = typeof rawChallenge.nonce === 'string' ? rawChallenge.nonce.trim() : '';
  const expiresInSec = Number(rawChallenge.expires_in);

  if (!Number.isFinite(clientIdNum) || clientIdNum <= 0 || !nonce) {
    return null;
  }

  const ttlMs =
    Number.isFinite(expiresInSec) && expiresInSec > 0
      ? Math.max(0, expiresInSec * 1000 - EXPIRY_SAFETY_BUFFER_MS)
      : 0;

  return {
    client_id: String(clientIdRaw).trim(),
    nonce,
    expires_in: Number.isFinite(expiresInSec) && expiresInSec > 0 ? expiresInSec : 0,
    expiresAt: Date.now() + ttlMs,
  };
}

/**
 * Return true when a prepared Telegram Login challenge is present and has not expired.
 */
export function isTelegramChallengeValid(challenge, now = Date.now()) {
  if (!challenge || typeof challenge !== 'object') return false;
  const clientIdNum = Number(challenge.client_id);
  const nonce = typeof challenge.nonce === 'string' ? challenge.nonce.trim() : '';
  if (!Number.isFinite(clientIdNum) || clientIdNum <= 0 || !nonce) return false;
  if (!Number.isFinite(challenge.expiresAt)) return false;
  return now < challenge.expiresAt;
}

/**
 * Open the official Telegram Login popup synchronously from a user click handler.
 * Never logs `nonce` or `id_token`.
 */
export function openTelegramLoginPopup(challenge, onResult) {
  if (!hasTelegramAuthMethod()) {
    throw new Error('Telegram Login SDK is not ready yet.');
  }
  if (!isTelegramChallengeValid(challenge)) {
    throw new Error('Telegram verification challenge has expired.');
  }

  window.Telegram.Login.auth(
    {
      client_id: Number(challenge.client_id),
      scope: ['profile'],
      nonce: challenge.nonce,
    },
    (result) => {
      if (typeof onResult === 'function') {
        onResult(result);
      }
    }
  );
}
