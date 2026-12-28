import { request, unwrapApiResponse } from '@/lib/apiClient';

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

async function apiGet(path, params) {
  const res = await request(`${path}${buildQuery(params)}`, { method: 'GET' });
  return unwrapApiResponse(res);
}

async function apiPost(path, body) {
  const options = { method: 'POST' };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }
  const res = await request(path, options);
  return unwrapApiResponse(res);
}

export const tournamentApi = {
  /** 4.1 GET /api/v1/tournament */
  listTournaments: (params = {}) => apiGet('/tournament', params),

  /** 4.2 GET /api/v1/tournament/{id} */
  getTournament: (id) => apiGet(`/tournament/${encodeURIComponent(id)}`),

  /** 4.3 POST /api/v1/tournament/{id}/enter */
  enterTournament: (id) => apiPost(`/tournament/${encodeURIComponent(id)}/enter`),

  /** 4.4 GET /api/v1/tournament/{id}/leaderboard?page=&limit=&search= */
  getLeaderboard: (id, { page = 1, limit = 50, search = '' } = {}) =>
    apiGet(`/tournament/${encodeURIComponent(id)}/leaderboard`, {
      page,
      limit,
      search: search.trim() || undefined,
    }),

  /** 4.5 GET /api/v1/tournament/my-entries?page=&limit= */
  getMyEntries: (params = {}) => apiGet('/tournament/my-entries', params),

  /** 4.6 GET /api/v1/tournament/my-entries/{entry_id} */
  getMyEntry: (entryId) =>
    apiGet(`/tournament/my-entries/${encodeURIComponent(entryId)}`),

  /**
   * 4.7 GET /api/v1/tournament/my-entries/{entry_id}/credentials
   * Sent with Cache-Control: no-store. Never persist in browser storage.
   */
  getEntryCredentials: (entryId) =>
    apiGet(`/tournament/my-entries/${encodeURIComponent(entryId)}/credentials`),

  /** 4.8 GET /api/v1/tournament/my-entries/{entry_id}/trades */
  getEntryTrades: (entryId, { status = 'ALL', page = 1, page_size = 50, from_time, to_time } = {}) =>
    apiGet(`/tournament/my-entries/${encodeURIComponent(entryId)}/trades`, {
      status,
      page,
      page_size,
      from_time,
      to_time,
    }),

  /** 4.9 POST /api/v1/tournament/my-entries/{entry_id}/unblock */
  unblockEntry: (entryId) =>
    apiPost(`/tournament/my-entries/${encodeURIComponent(entryId)}/unblock`),
};

export const walletApi = {
  /** 5.1 GET /api/v1/wallet */
  getWallet: () => apiGet('/wallet'),

  /** 5.2 GET /api/v1/wallet/transactions?type=&page=&limit= */
  getTransactions: (params = {}) => apiGet('/wallet/transactions', params),

  /** 5.3 GET /api/v1/wallet/deposits?purpose=&page=&limit= */
  getDeposits: (params = {}) => apiGet('/wallet/deposits', params),

  /**
   * 5.4 POST /api/v1/deposit/create with purpose: "wallet"
   * Do NOT send plan_id — without purpose: "wallet" it buys AI credits.
   */
  createDeposit: ({ amount, currency = 'USDT', chain = 'TRON' }) =>
    apiPost('/deposit/create', {
      amount: Number(amount),
      currency,
      chain,
      purpose: 'wallet',
    }),

  /**
   * 5.7 POST /api/v1/deposit/create for direct entry or unblock fee payment.
   * Do NOT send amount — backend derives the exact fee from the tournament.
   */
  createDirectFeeDeposit: ({ purpose, tournament_id, entry_id, currency = 'USDT', chain = 'TRON' }) => {
    const body = { purpose, currency, chain };
    if (purpose === 'tournament_entry') body.tournament_id = tournament_id;
    if (purpose === 'tournament_unblock') body.entry_id = entry_id;
    return apiPost('/deposit/create', body);
  },

  /** 5.8 GET /api/v1/deposit/{deposit_id}/status (accepts deposit_id or order_id) */
  getDepositStatus: (depositOrOrderId) =>
    apiGet(`/deposit/${encodeURIComponent(depositOrOrderId)}/status`),

  /** 5.5 POST /api/v1/affiliate/withdraw with source: "tournament" */
  createWithdrawal: ({ amount, crypto_currency = 'USDT', network, wallet_address }) =>
    apiPost('/affiliate/withdraw', {
      amount: Number(amount),
      crypto_currency,
      network,
      wallet_address,
      source: 'tournament',
    }),

  /** 5.6 GET /api/v1/affiliate/withdrawals?source=tournament&page=&limit= */
  getWithdrawals: (params = {}) =>
    apiGet('/affiliate/withdrawals', {
      source: 'tournament',
      page: params.page ?? 1,
      limit: params.limit ?? 20,
    }),
};
