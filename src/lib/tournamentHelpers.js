export const ARENA = '/lunar-arena';
export const ARENA_MY_TOURNAMENTS = `${ARENA}/my-tournaments`;
export const ARENA_LEADERBOARD = `${ARENA}/leaderboard`;
export const ARENA_WALLET = '/profile?tab=wallet';
export const tournamentPath = (id) => `${ARENA}/tournaments/${encodeURIComponent(id)}`;

export const LIVE_POLL_MS = 15_000;
export const PROVISIONING_POLL_DELAYS_MS = [5_000, 10_000, 15_000];
export const ZERO_COUNTDOWN_POLL_MS = 3_000;
export const CREDENTIALS_UNLOCK_BEFORE_START_MS = 5 * 60_000;
export const DEPOSIT_POLL_MS = 5_000;
export const STALE_EQUITY_SECONDS = 60;
export const LEADERBOARD_PAGE_SIZE = 50;
export const TRADES_PAGE_SIZE = 20;

export const MIN_DEPOSIT = 1;
export const DEFAULT_MIN_WITHDRAWAL = 10;

export const DEPOSIT_CHAINS = [
  { value: 'TRON', label: 'USDT · TRON (TRC20)' },
  { value: 'ETH', label: 'USDT · Ethereum (ERC20)' },
  { value: 'BSC', label: 'USDT · BNB Smart Chain (BEP20)' },
];

export const WITHDRAW_CURRENCIES = ['USDT', 'USDC'];
export const WITHDRAW_NETWORKS = ['TRC20', 'ERC20', 'BEP20', 'SOLANA'];

export const WALLET_TX_TYPES = [
  'DEPOSIT',
  'PRIZE',
  'REFUND',
  'WITHDRAWAL_REFUND',
  'AFFILIATE_COMMISSION',
  'ENTRY_FEE',
  'UNBLOCK_FEE',
  'CLASS_PURCHASE',
  'WITHDRAWAL',
];

export const WALLET_TX_LABELS = {
  DEPOSIT: 'Deposit',
  PRIZE: 'Tournament prize',
  REFUND: 'Refund',
  WITHDRAWAL_REFUND: 'Withdrawal returned',
  AFFILIATE_COMMISSION: 'Affiliate commission',
  ENTRY_FEE: 'Tournament entry',
  UNBLOCK_FEE: 'Unblock fee',
  CLASS_PURCHASE: 'Class purchase',
  WITHDRAWAL: 'Withdrawal',
};

export function formatWalletTxLabel(type) {
  const key = String(type || '').toUpperCase().trim();
  if (WALLET_TX_LABELS[key]) return WALLET_TX_LABELS[key];
  if (!type) return 'Transaction';
  return String(type)
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function formatWalletTxDescription(type, description) {
  if (!description) return '';
  const text = String(description).trim();
  if (String(type || '').toUpperCase().trim() === 'AFFILIATE_COMMISSION') {
    return text.replace(/^Affiliate commission:\s*/i, '');
  }
  return text;
}

export const DEPOSIT_PURPOSES = [
  { value: '', label: 'All payments' },
  { value: 'wallet', label: 'Wallet deposits' },
  { value: 'tournament_entry', label: 'Entry fees' },
  { value: 'tournament_unblock', label: 'Unblock fees' },
];

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const exactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function hasNumber(value) {
  return value !== null && value !== undefined && Number.isFinite(Number(value));
}

export function formatMoney(value, exact = false) {
  if (!hasNumber(value)) return '—';
  const num = Number(value);
  return (exact ? exactCurrencyFormatter : currencyFormatter).format(num);
}

export function isFreeFee(value) {
  return hasNumber(value) && Number(value) <= 0;
}

/** Whether the tournament enforces a block rule (defaults true on older API responses). */
export function isBlockRuleEnabled(tournament) {
  return tournament?.block_enabled !== false;
}

/** Whether prizes/places use organiser-selected top N mode (defaults false on older APIs). */
export function isAdminSelectedMode(tournament) {
  return tournament?.prize_selection_mode === 'ADMIN_SELECTED_TOP_N';
}

/** True when ADMIN_SELECTED_TOP_N has at least 1 reserved place to disclose before joining. */
export function hasReservedPositions(tournament) {
  return (
    isAdminSelectedMode(tournament) &&
    hasNumber(tournament?.reserved_positions) &&
    Number(tournament.reserved_positions) > 0
  );
}

/** True while final places and prizes are hidden until an ADMIN_SELECTED_TOP_N tournament completes. */
export function arePlacementsPending(tournament) {
  return isAdminSelectedMode(tournament) && Boolean(tournament?.placements_pending);
}

export function getReservedPlacesRule(reservedPositions) {
  const count = Number(reservedPositions);
  if (count === 1) {
    return 'The 1st final place of this tournament is reserved for a participant selected by the organiser. All other places follow the ranking by profit. Prizes are paid by final place.';
  }
  return `The first ${count} final places of this tournament are reserved for participants selected by the organiser, each for a set place. All other places follow the ranking by profit. Prizes are paid by final place.`;
}

export function formatFee(value, exact = false) {
  if (!hasNumber(value)) return '—';
  return Number(value) <= 0 ? 'Free' : formatMoney(value, exact);
}

export function formatSignedMoney(value) {
  if (!hasNumber(value)) return '—';
  const num = Number(value);
  if (num > 0) return `+${exactCurrencyFormatter.format(num)}`;
  return exactCurrencyFormatter.format(num);
}

/** Format API-provided pnl_percent verbatim with sign and two decimals (never recompute). */
export function formatSignedPercent(value) {
  if (!hasNumber(value)) return null;
  const num = Number(value);
  if (num === 0) return '0.00%';
  return `${num > 0 ? '+' : ''}${num.toFixed(2)}%`;
}

/** Format a UTC ISO string in the user's local time. */
export function formatLocalDate(isoValue) {
  if (!isoValue) return '—';
  const date = typeof isoValue === 'number' ? new Date(isoValue) : new Date(isoValue);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

/** Calculate initial block threshold for display in rules / preview (demo_balance * (1 - block_percent / 100)). */
export function previewBlockLevel(balance, blockPercent) {
  if (!hasNumber(balance) || !hasNumber(blockPercent)) return null;
  return Math.round(Number(balance) * (1 - Number(blockPercent) / 100) * 100) / 100;
}

export function sumPrizes(prizes) {
  if (!Array.isArray(prizes)) return 0;
  return prizes.reduce((acc, item) => {
    const val = typeof item === 'number' ? item : item?.amount;
    return acc + (hasNumber(val) ? Number(val) : 0);
  }, 0);
}

export function getPrizesTotal(tournament) {
  if (hasNumber(tournament?.prizes_total)) return Number(tournament.prizes_total);
  return sumPrizes(tournament?.prizes);
}

export function normalizePrizeAmount(item) {
  if (hasNumber(item)) return Number(item);
  if (item && typeof item === 'object' && hasNumber(item.amount)) return Number(item.amount);
  return 0;
}

/** Compute server-adjusted seconds elapsed since an ISO timestamp (e.g. equity_at). */
export function secondsSince(isoValue, serverOffsetMs = 0) {
  if (!isoValue) return null;
  const ts = Date.parse(isoValue);
  if (Number.isNaN(ts)) return null;
  const serverNow = Date.now() + serverOffsetMs;
  return Math.max(0, Math.floor((serverNow - ts) / 1000));
}

export function getServerOffsetMs(serverTimeIso) {
  if (!serverTimeIso) return 0;
  const parsed = Date.parse(serverTimeIso);
  return Number.isNaN(parsed) ? 0 : parsed - Date.now();
}

/**
 * Determine the active countdown phase from tournament status and UTC schedule fields:
 * 1. OPEN (before reg_start_at) -> Registration opens in
 * 2. OPEN (entry_open & before reg_end_at) -> Registration closes in
 * 3. OPEN (registration closed/paused/full) -> Starts in
 * 4. LIVE -> Ends in
 */
export function getTournamentCountdownPhase(tournament, serverOffsetMs = 0) {
  if (!tournament) return null;
  const status = normalizeStatus(tournament.status);
  const serverNow = Date.now() + serverOffsetMs;

  if (status === 'LIVE' && tournament.end_at) {
    return {
      phase: 'live',
      label: 'Ends in',
      zeroLabel: 'Finishing…',
      targetTime: tournament.end_at,
    };
  }

  if (status === 'OPEN') {
    const regStartMs = tournament.reg_start_at ? Date.parse(tournament.reg_start_at) : NaN;
    const regEndMs = tournament.reg_end_at ? Date.parse(tournament.reg_end_at) : NaN;

    if (Number.isFinite(regStartMs) && serverNow < regStartMs) {
      return {
        phase: 'reg_open',
        label: 'Registration opens in',
        zeroLabel: 'Opening registration…',
        targetTime: tournament.reg_start_at,
      };
    }

    if (tournament.entry_open === true && Number.isFinite(regEndMs) && serverNow < regEndMs) {
      return {
        phase: 'reg_close',
        label: 'Registration closes in',
        zeroLabel: 'Closing registration…',
        targetTime: tournament.reg_end_at,
      };
    }

    if (tournament.start_at) {
      return {
        phase: 'start',
        label: 'Starts in',
        zeroLabel: 'Starting…',
        targetTime: tournament.start_at,
      };
    }
  }

  return null;
}

export function normalizeStatus(status) {
  return String(status || '').toUpperCase().trim();
}

export const STATUS_META = {
  // Tournament statuses
  DRAFT: ['Draft', 'neutral'],
  OPEN: ['Open for entry', 'positive'],
  STARTING_SOON: ['Entries closed', 'info'],
  LIVE: ['Live', 'negative'],
  SETTLING: ['Calculating results', 'warning'],
  COMPLETED: ['Completed', 'neutral'],
  CANCELLED: ['Cancelled', 'neutral'],

  // Entry statuses
  PROVISIONING: ['Creating account', 'info'],
  ACTIVE: ['Active', 'positive'],
  BLOCKING: ['Blocked', 'negative'],
  BLOCKED: ['Blocked', 'negative'],
  DISQUALIFIED: ['Disqualified', 'neutral'],
  FAILED: ['Failed', 'negative'],
  REFUNDED: ['Refunded', 'neutral'],
  JOINED: ['Joined', 'info'],
  FINISHED: ['Finished', 'neutral'],
  TRADING_LOCKED: ['On hold', 'warning'],

  // Wallet & payment statuses
  PENDING: ['Pending', 'warning'],
  CREATED: ['Confirming your payment', 'info'],
  WAITING_PAYMENT: ['Waiting for payment', 'info'],
  CONFIRMING: ['Confirming your payment', 'info'],
  PROCESSING: ['Processing', 'info'],
  APPROVED: ['Approved', 'positive'],
  PAID: ['Paid', 'positive'],
  UNBLOCKED: ['Unblocked', 'positive'],
  KEPT_IN_WALLET: ['Kept in wallet', 'warning'],
  REJECTED: ['Rejected', 'negative'],
  EXPIRED: ['Expired', 'neutral'],
  BUY: ['Buy', 'positive'],
  SELL: ['Sell', 'negative'],
  CLOSED: ['Closed', 'neutral'],
};

export function getStatusMeta(status, entryOpen) {
  const key = normalizeStatus(status);
  if (key === 'OPEN' && entryOpen === false) {
    return STATUS_META.STARTING_SOON;
  }
  return STATUS_META[key] || [status || 'Unknown', 'neutral'];
}

export function isBlockedStatus(status) {
  const key = normalizeStatus(status);
  return key === 'BLOCKED' || key === 'BLOCKING';
}

export function isFinalTournamentStatus(status) {
  const key = normalizeStatus(status);
  return key === 'COMPLETED' || key === 'CANCELLED';
}

export function isTerminalDepositStatus(status) {
  const key = normalizeStatus(status);
  return ['COMPLETED', 'APPROVED', 'PAID', 'FAILED', 'REJECTED', 'CANCELLED', 'EXPIRED'].includes(key);
}

export function isCompletedDepositStatus(status) {
  const key = normalizeStatus(status);
  return ['COMPLETED', 'APPROVED', 'PAID', 'CONFIRMED', 'SUCCESS'].includes(key);
}

/** Extract an array from common API list envelope shapes (supports items, withdrawals, trades). */
export function extractList(
  payload,
  keys = ['items', 'withdrawals', 'trades', 'results', 'records', 'transactions', 'deposits', 'entries', 'tournaments']
) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

/** Extract error_code for logic and message for display per API doc Sections 1 & 11. */
export function resolveTournamentError(err) {
  const code = String(
    err?.data?.error_code ||
    err?.detail?.error_code ||
    err?.error_code ||
    ''
  ).toUpperCase().trim();

  const apiMessage =
    (typeof err?.data?.message === 'string' && err.data.message.trim()) ||
    (typeof err?.detail?.message === 'string' && err.detail.message.trim()) ||
    (typeof err?.detail === 'string' && err.detail.trim()) ||
    (typeof err?.message === 'string' && err.message.trim()) ||
    '';

  const field = err?.data?.details?.field || null;

  switch (code) {
    case 'INSUFFICIENT_BALANCE':
      return { code, message: apiMessage || 'You need more funds', action: 'add_funds', field };
    case 'ENTRY_CLOSED':
      return { code, message: apiMessage || 'Entries are closed for this tournament.', action: 'refetch', field };
    case 'REGISTRATION_PAUSED':
      return { code, message: apiMessage || 'Registration is temporarily paused.', action: 'refetch', field };
    case 'ALREADY_JOINED':
      return { code, message: apiMessage || 'You have already joined this tournament.', action: 'open_entry', field };
    case 'TOURNAMENT_FULL':
      return { code, message: apiMessage || 'This tournament is full.', action: 'refetch', field };
    case 'NOT_BLOCKED':
      return { code, message: apiMessage || 'Your account is not blocked.', action: 'refetch', field };
    case 'UNBLOCK_LIMIT_REACHED':
      return { code, message: apiMessage || 'You have used all your unblocks.', action: 'refetch', field };
    case 'ENTRY_TRADING_LOCKED':
      return { code, message: apiMessage || 'Your account is on hold and cannot be unblocked right now.', action: 'refetch', field };
    case 'TOURNAMENT_NOT_LIVE':
      return { code, message: apiMessage || 'The tournament is not live.', action: 'refetch', field };
    case 'CREDENTIALS_NOT_READY':
      return { code, message: apiMessage || 'Your demo account is still being created.', action: 'refetch', field };
    case 'ACCOUNT_NOT_READY':
      return { code, message: apiMessage || 'Your demo account is not ready yet.', action: 'refetch', field };
    case 'TOURNAMENT_NOT_FOUND':
      return { code, message: apiMessage || 'Tournament not found.', action: null, field };
    case 'ENTRY_NOT_FOUND':
      return { code, message: apiMessage || 'Entry not found.', action: null, field };
    case 'BROKER_UNAVAILABLE':
      return {
        code,
        message: apiMessage || 'The broker is temporarily unavailable. No funds were moved.',
        action: 'refetch',
        field,
      };
    default:
      return { code, message: apiMessage || 'Something went wrong. Please try again.', action: null, field };
  }
}

export function placementLabel(rank) {
  if (rank === 1) return '1st';
  if (rank === 2) return '2nd';
  if (rank === 3) return '3rd';
  return `${rank}th`;
}
