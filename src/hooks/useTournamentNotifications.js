'use client';

import { useEffect, useRef } from 'react';

const DETAIL_AND_WALLET_EVENTS = new Set([
  'entry_confirmed',
  'entry_failed',
  'entry_refunded',
  'account_blocked',
  'account_unblocked',
  'unblock_failed',
]);

const DETAIL_ONLY_EVENTS = new Set([
  'trading_locked',
  'trading_unlocked',
]);

const DETAIL_AND_LEADERBOARD_EVENTS = new Set([
  'tournament_started',
  'tournament_ended_early',
  'tournament_completed',
  'tournament_cancelled',
  'entry_disqualified',
]);

const LIST_ONLY_EVENTS = new Set([
  'new_tournament',
]);

const WALLET_ONLY_EVENTS = new Set([
  'prize_credited',
  'withdrawal_approved',
  'withdrawal_rejected',
  'payment_kept_in_wallet',
  'affiliate_commission_credited',
]);

const ALL_TOURNAMENT_EVENTS = new Set([
  ...DETAIL_AND_WALLET_EVENTS,
  ...DETAIL_ONLY_EVENTS,
  ...DETAIL_AND_LEADERBOARD_EVENTS,
  ...LIST_ONLY_EVENTS,
  ...WALLET_ONLY_EVENTS,
]);

export function dispatchArenaWalletRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('arena:wallet:refresh'));
  }
}

export function dispatchArenaEntriesRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('arena:entries:refresh'));
  }
}

/**
 * Listens for live `notification:updated` events emitted by `useBrokerNotifications`
 * and refreshes tournaments/entries/wallet per API doc Section 12.
 */
export function useTournamentNotifications({
  tournamentId,
  onDetailRefresh,
  onLeaderboardRefresh,
  onWalletRefresh,
  onListRefresh,
} = {}) {
  const callbacksRef = useRef({
    tournamentId,
    onDetailRefresh,
    onLeaderboardRefresh,
    onWalletRefresh,
    onListRefresh,
  });

  useEffect(() => {
    callbacksRef.current = {
      tournamentId,
      onDetailRefresh,
      onLeaderboardRefresh,
      onWalletRefresh,
      onListRefresh,
    };
  }, [tournamentId, onDetailRefresh, onLeaderboardRefresh, onWalletRefresh, onListRefresh]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleNotification = (event) => {
      const detail = event?.detail;
      if (!detail || typeof detail !== 'object') return;
      if (detail.type === 'offline_notifications') return;

      const category = String(detail.category || '').toLowerCase().trim();
      const eventType = String(detail.event_type || detail.type || '').toLowerCase().trim();

      if (category !== 'tournament' && !ALL_TOURNAMENT_EVENTS.has(eventType)) {
        return;
      }

      const {
        tournamentId: activeId,
        onDetailRefresh: refreshDetail,
        onLeaderboardRefresh: refreshLeaderboard,
        onWalletRefresh: refreshWallet,
        onListRefresh: refreshList,
      } = callbacksRef.current;

      const eventTournamentId =
        detail.data?.tournament_id || detail.data?.tournamentId || null;
      const matchesTournament =
        !activeId || !eventTournamentId || String(eventTournamentId) === String(activeId);

      if (DETAIL_ONLY_EVENTS.has(eventType)) {
        if (matchesTournament) refreshDetail?.();
        refreshList?.();
        dispatchArenaEntriesRefresh();
        return;
      }

      if (DETAIL_AND_WALLET_EVENTS.has(eventType)) {
        if (matchesTournament) refreshDetail?.();
        refreshList?.();
        refreshWallet?.();
        dispatchArenaWalletRefresh();
        dispatchArenaEntriesRefresh();
        return;
      }

      if (DETAIL_AND_LEADERBOARD_EVENTS.has(eventType)) {
        if (matchesTournament) {
          refreshDetail?.();
          refreshLeaderboard?.();
        }
        refreshList?.();
        if (eventType === 'tournament_cancelled' || eventType === 'tournament_completed') {
          refreshWallet?.();
          dispatchArenaWalletRefresh();
        }
        dispatchArenaEntriesRefresh();
        return;
      }

      if (LIST_ONLY_EVENTS.has(eventType)) {
        refreshList?.();
        return;
      }

      if (WALLET_ONLY_EVENTS.has(eventType)) {
        refreshWallet?.();
        dispatchArenaWalletRefresh();
        return;
      }

      if (matchesTournament) {
        refreshDetail?.();
        refreshLeaderboard?.();
      }
      refreshList?.();
      refreshWallet?.();
      dispatchArenaWalletRefresh();
    };

    window.addEventListener('notification:updated', handleNotification);
    return () => window.removeEventListener('notification:updated', handleNotification);
  }, []);
}
