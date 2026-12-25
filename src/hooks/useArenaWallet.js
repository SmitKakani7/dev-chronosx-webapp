'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { walletApi } from '@/services/tournamentApi';
import { DEFAULT_MIN_WITHDRAWAL, hasNumber } from '@/lib/tournamentHelpers';

const INITIAL_STATE = {
  available: null,
  pending_withdrawal: 0,
  currency: 'USDT',
  min_withdrawal: DEFAULT_MIN_WITHDRAWAL,
  loading: false,
  loaded: false,
  error: null,
  updatedAt: 0,
};

let state = INITIAL_STATE;
let inFlight = null;
let listenersBound = false;
const listeners = new Set();

function emit() {
  listeners.forEach((listener) => listener());
}

function setState(patch) {
  state = { ...state, ...patch };
  emit();
}

function hasAccessToken() {
  if (typeof window === 'undefined') return false;
  return Boolean(localStorage.getItem('access_token'));
}

function bindGlobalListeners() {
  if (listenersBound || typeof window === 'undefined') return;
  listenersBound = true;

  const reset = () => {
    inFlight = null;
    state = INITIAL_STATE;
    emit();
  };

  window.addEventListener('auth:logout', reset);
  window.addEventListener('auth:unauthorized', reset);
  window.addEventListener('arena:wallet:refresh', () => {
    fetchArenaWallet({ force: true });
  });
}

export async function fetchArenaWallet({ force = false } = {}) {
  if (!hasAccessToken()) return null;
  if (inFlight && !force) return inFlight;

  setState({ loading: !state.loaded, error: null });

  const promise = walletApi
    .getWallet()
    .then((data) => {
      const available = hasNumber(data?.available)
        ? Number(data.available)
        : 0;
      const pending = hasNumber(data?.pending_withdrawal)
        ? Number(data.pending_withdrawal)
        : 0;
      const currency = data?.currency || 'USDT';
      const minWithdrawal = hasNumber(data?.min_withdrawal)
        ? Number(data.min_withdrawal)
        : DEFAULT_MIN_WITHDRAWAL;
      setState({
        available,
        pending_withdrawal: pending,
        currency,
        min_withdrawal: minWithdrawal,
        loading: false,
        loaded: true,
        error: null,
        updatedAt: Date.now(),
      });
      return {
        available,
        pending_withdrawal: pending,
        currency,
        min_withdrawal: minWithdrawal,
      };
    })
    .catch((err) => {
      setState({
        loading: false,
        loaded: state.loaded,
        error: err?.data?.message || err?.message || 'Unable to load wallet balance.',
      });
      return null;
    })
    .finally(() => {
      if (inFlight === promise) inFlight = null;
    });

  inFlight = promise;
  return promise;
}

/** Update cached available balance immediately from API mutation responses (enter/unblock). */
export function setArenaWalletAvailable(available) {
  if (!hasNumber(available)) return;
  setState({
    available: Number(available),
    loaded: true,
    error: null,
    updatedAt: Date.now(),
  });
}

function subscribe(listener) {
  listeners.add(listener);
  bindGlobalListeners();
  return () => listeners.delete(listener);
}

export function refetchArenaWallet() {
  return fetchArenaWallet({ force: true });
}

export function useArenaWallet({ autoFetch = true } = {}) {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => INITIAL_STATE);

  useEffect(() => {
    if (!autoFetch || !hasAccessToken()) return;
    if (!state.loaded && !inFlight) {
      fetchArenaWallet();
    }
  }, [autoFetch]);

  return {
    ...snapshot,
    refetch: refetchArenaWallet,
  };
}
