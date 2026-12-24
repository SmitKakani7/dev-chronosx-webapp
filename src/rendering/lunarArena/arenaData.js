export const ARENA = '/lunar-arena';
export const ARENA_WALLET = ARENA + '/wallet';
export const tournamentPath = (id) => ARENA + '/tournaments/' + id;
export const DAY = 86_400_000;
export const HOUR = 3_600_000;
export const BLOCK_PERCENT = 20;
export const UNBLOCK_FEE = 5;
export const MAX_UNBLOCKS = 2;
export const MIN_WITHDRAWAL = 10;
export const NETWORKS = ['TRC20', 'ERC20'];
export const roundMoney = (value) => Math.round(value * 100) / 100;
export const blockLevel = (equity) => roundMoney(equity * (1 - BLOCK_PERCENT / 100));

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
const exactCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export const money = (value, exact = false) => (exact ? exactCurrency : currency).format(value);
export const signedMoney = (value) => (value > 0 ? '+' : '') + money(value, true);

const base = { fee: 10, demo: 1000, days: 3, joined: 54, prizes: [1000, 750, 500, 250, 100], start: DAY + 4.25 * HOUR, end: 5 * DAY + 4.25 * HOUR };
export const tournaments = [
  { ...base, id: 'december-cup', title: 'December Cup', status: 'open' },
  { ...base, id: 'new-year-challenge', title: 'New Year Challenge', status: 'open', fee: 25, demo: 5000, days: 5, joined: 12, prizes: [2500, 1250, 750, 350, 150], start: 20 * DAY + 2 * HOUR, end: 27 * DAY + 2 * HOUR },
  { ...base, id: 'winter-qualifier', title: 'Winter Qualifier', status: 'starting', start: 20 * 60_000, end: 4 * DAY },
  { ...base, id: 'orbit-sprint', title: 'Orbit Sprint', status: 'open', capacity: 54 },
  { ...base, id: 'lunar-sprint', title: 'Lunar Sprint', status: 'live', start: -DAY, end: 2 * DAY + 11.7 * HOUR },
  { ...base, id: 'eclipse-challenge', title: 'Eclipse Challenge', status: 'live', start: -DAY, end: 2 * DAY, marketClosed: true },
  { ...base, id: 'midnight-cup', title: 'Midnight Cup', status: 'live', start: -DAY, end: DAY },
  { ...base, id: 'weekend-sprint', title: 'Weekend Sprint', status: 'live', start: -DAY, end: DAY },
  { ...base, id: 'crescent-cup', title: 'Crescent Cup', status: 'live', start: -DAY, end: DAY, previewUnblockFailure: true },
  { ...base, id: 'starlight-sprint', title: 'Starlight Sprint', status: 'live', start: -DAY, end: DAY },
  { ...base, id: 'night-session', title: 'Night Session', status: 'live', start: -DAY, end: DAY },
  { ...base, id: 'november-cup', title: 'November Cup', status: 'completed', end: -12 * DAY },
  { ...base, id: 'autumn-cup', title: 'Autumn Cup', status: 'completed', end: -20 * DAY },
  { ...base, id: 'silver-cup', title: 'Silver Cup', status: 'settling', end: -HOUR },
  { ...base, id: 'dawn-cup', title: 'Dawn Cup', status: 'cancelled', reason: 'The minimum number of entries was not reached.' },
  { ...base, id: 'moonrise-qualifier', title: 'Moonrise Qualifier', status: 'open' },
];

export const initialEntries = {
  'lunar-sprint': { status: 'active', equity: 1084.2, rank: 12, unblocks: 0, block: 800 },
  'eclipse-challenge': { status: 'blocked', equity: 798.4, rank: 48, unblocks: 0, block: 800, initialQuoteAge: 72 },
  'midnight-cup': { status: 'blocked', equity: 510, rank: 53, unblocks: 2, block: 512 },
  'weekend-sprint': { status: 'blocking', equity: 798.1, rank: 48, unblocks: 0, block: 800 },
  'crescent-cup': { status: 'blocked', equity: 798.4, rank: 48, unblocks: 0, block: 800 },
  'starlight-sprint': { status: 'active', equity: 825, rank: 38, unblocks: 0, block: 800 },
  'november-cup': { status: 'finished', equity: 1151, rank: 4, prize: 250 },
  'autumn-cup': { status: 'finished', equity: 1084.2, rank: 12 },
  'dawn-cup': { status: 'refunded' },
  'moonrise-qualifier': { status: 'failed' },
};

export const statusLabels = {
  open: ['Open for entry', 'positive'], starting: ['Starting soon', 'info'], live: ['Live', 'negative'],
  completed: ['Completed', 'neutral'], settling: ['Calculating results', 'warning'], cancelled: ['Cancelled', 'neutral'],
  active: ['Active', 'positive'], blocked: ['Blocked', 'negative'], blocking: ['Blocked', 'negative'], unblocking: ['Blocked', 'negative'],
  finished: ['Finished', 'neutral'], refunded: ['Refunded', 'neutral'], disqualified: ['Disqualified', 'neutral'],
  provisioning: ['Creating account', 'info'], failed: ['Account creation failed', 'negative'],
  pending: ['Pending', 'warning'], approved: ['Approved', 'positive'], rejected: ['Rejected', 'negative'],
  confirming: ['Confirming your payment', 'info'], joined: ['Joined', 'info'],
};

export function statusOf(tournament, now, origin) {
  if (!now || !origin) return tournament.status;
  if (['open', 'starting'].includes(tournament.status)) {
    if (now >= origin + tournament.end) return 'settling';
    if (now >= origin + tournament.start) return 'live';
    if (now >= origin + tournament.start - HOUR / 2) return 'starting';
  }
  if (tournament.status === 'live' && now >= origin + tournament.end) return 'settling';
  return tournament.status;
}

export function scheduleDate(timestamp) {
  if (!timestamp) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  }).format(timestamp);
}

export function totalPrizes(tournament) {
  return tournament.prizes.reduce((total, prize) => total + prize, 0);
}

export function getStandings(tournament, entry) {
  const leaders = [
    { rank: 1, trader: 'Ra***l K.', profit: 240.5 },
    { rank: 2, trader: 'Am***a S.', profit: 198 },
    { rank: 3, trader: 'Jo***n D.', profit: 176.3 },
    { rank: 4, trader: 'Li***a H.', profit: 151 },
    { rank: 5, trader: 'Da***l R.', profit: 124.75 },
    { rank: 6, trader: 'Ma***a G.', profit: 119.4 },
    { rank: 7, trader: 'Ni***l B.', profit: 112.25 },
    { rank: 8, trader: 'Sa***a N.', profit: 105 },
    { rank: 9, trader: 'Al***x T.', profit: 101.2 },
    { rank: 10, trader: 'Ch***s W.', profit: 94.6 },
    { rank: 48, trader: 'Vi***y P.', profit: -201.9, status: 'blocked' },
  ].filter(({ rank }) => rank !== entry?.rank);
  const traders = entry?.rank ? [...leaders, { rank: entry.rank, trader: 'You', profit: roundMoney(entry.equity - tournament.demo), status: entry.status, mine: true }] : leaders;
  return traders.sort((a, b) => a.rank - b.rank).map((row) => {
    const ineligible = ['blocked', 'blocking', 'unblocking', 'disqualified'].includes(row.status);
    return {
      ...row,
      equity: roundMoney(tournament.demo + row.profit),
      prize: ineligible
        ? undefined
        : row.mine && tournament.status === 'completed'
          ? entry.prize
          : tournament.prizes[row.rank - 1],
    };
  });
}
