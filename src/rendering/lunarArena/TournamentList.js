'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import { useServerCountdown } from '@/hooks/useServerCountdown';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA_MY_TOURNAMENTS,
  extractList,
  formatFee,
  formatMoney,
  getPrizesTotal,
  getReservedPlacesRule,
  getServerOffsetMs,
  getTournamentCountdownPhase,
  hasNumber,
  hasReservedPositions,
  isBlockedStatus,
  isBlockRuleEnabled,
  LIVE_POLL_MS,
  normalizeStatus,
  tournamentPath,
} from '@/lib/tournamentHelpers';
import {
  ArenaLink,
  Countdown,
  EmptyState,
  ErrorState,
  FilterBar,
  Icon,
  Money,
  PnlValue,
  ReconnectingBanner,
  StatusBadge,
} from './arenaUi';
import styles from './lunarArena.module.scss';

const GROUPS = [
  {
    id: 'upcoming',
    title: 'Upcoming',
    states: ['OPEN'],
    icon: 'calendar',
    empty: 'No upcoming tournaments right now',
    emptyDesc: 'New competitions will appear here as soon as registration opens.',
  },
  {
    id: 'live',
    title: 'Live',
    states: ['LIVE'],
    icon: 'activity',
    empty: 'No tournament is live right now',
    emptyDesc: 'Check upcoming tournaments to join the next round or review completed results.',
  },
  {
    id: 'completed',
    title: 'Completed',
    states: ['COMPLETED', 'SETTLING', 'CANCELLED'],
    icon: 'trophy',
    empty: 'No completed tournaments yet',
    emptyDesc: 'Finished tournaments and final leaderboards will be listed here.',
  },
];

function TournamentCard({ tournament, onRefetch }) {
  const status = normalizeStatus(tournament.status);
  const myEntry = tournament.my_entry || null;
  const entryStatus = normalizeStatus(myEntry?.status);
  const hasEntry = Boolean(myEntry && !['CANCELLED', 'FAILED'].includes(entryStatus));
  const isBlocked = hasEntry && isBlockRuleEnabled(tournament) && isBlockedStatus(entryStatus);
  const isFull =
    status === 'OPEN' &&
    Boolean(tournament.max_entries) &&
    Number(tournament.entries_count) >= Number(tournament.max_entries);
  const isLive = status === 'LIVE';
  const isRunning = status === 'OPEN' || isLive;
  const countdownPhase = getTournamentCountdownPhase(
    tournament,
    getServerOffsetMs(tournament.server_time)
  );
  const { remainingMs, isZero } = useServerCountdown({
    serverTime: tournament.server_time,
    targetTime: countdownPhase?.targetTime || null,
    enabled: Boolean(isRunning && countdownPhase?.targetTime),
    onZeroRefetch: onRefetch,
  });

  const entryBadge = !hasEntry
    ? null
    : isBlocked
      ? 'BLOCKED'
      : entryStatus === 'DISQUALIFIED'
        ? 'DISQUALIFIED'
        : entryStatus === 'PROVISIONING'
          ? 'PROVISIONING'
          : status === 'COMPLETED'
            ? 'FINISHED'
            : 'JOINED';

  const winnerName = tournament.winner?.trader || tournament.winner_name || null;

  return (
    <article
      className={styles.tournamentCard}
      data-joined={hasEntry ? 'true' : undefined}
      data-blocked={isBlocked ? 'true' : undefined}
    >
      <div className={styles.cardTop}>
        <div className={styles.inline}>
          <StatusBadge
            status={status}
            entryOpen={tournament.entry_open}
            labelOverride={countdownPhase?.phase === 'reg_open' ? 'Entries opening soon' : undefined}
          />
          {!isBlockRuleEnabled(tournament) && (
            <span className={styles.badge} data-tone="info">No block rule</span>
          )}
          {isFull && <span className={styles.badge} data-tone="warning">Full</span>}
          {entryBadge && <StatusBadge status={entryBadge} />}
        </div>
        <span className={styles.iconBox}><Icon name="trophy" /></span>
      </div>
      <h3>{tournament.title}</h3>
      <p className={styles.prize}>
        <Money value={getPrizesTotal(tournament)} />
        <span>total prizes</span>
      </p>
      <dl className={styles.cardStats}>
        <div><dt>Entry fee</dt><dd>{formatFee(tournament.entry_fee)}</dd></div>
        <div><dt>Demo balance</dt><dd>{formatMoney(tournament.demo_balance)}</dd></div>
        <div><dt>Trading days</dt><dd>{tournament.trading_days ?? '—'}</dd></div>
      </dl>
      {!hasEntry && hasReservedPositions(tournament) && (
        <p className={styles.notice} data-tone="info" style={{ fontSize: '12px' }}>
          {getReservedPlacesRule(tournament.reserved_positions)}
        </p>
      )}
      {status === 'COMPLETED' ? (
        <div className={styles.completedMeta}>
          {winnerName ? (
            <>
              Winner <strong>{winnerName}</strong>
              {hasNumber(tournament.winner?.pnl) && (
                <> · <PnlValue pnl={tournament.winner.pnl} pnlPercent={tournament.winner.pnl_percent} /></>
              )}
            </>
          ) : 'Final standings available'}
          {myEntry?.rank ? ` · Your rank #${myEntry.rank}` : ''}
        </div>
      ) : (
        <div className={styles.cardMeta}>
          <span className={styles.inline}>
            <Icon name="users" />
            {tournament.entries_count ?? 0} joined
          </span>
          {countdownPhase && (
            <span className={styles.inline}>
              <Icon name="clock" />
              <Countdown
                label={countdownPhase.label}
                duration={remainingMs}
                isZero={isZero}
                zeroLabel={countdownPhase.zeroLabel}
                marketClosed={isLive && tournament.market_open === false}
                compact
              />
            </span>
          )}
        </div>
      )}
      <ArenaLink
        className={styles.cardLink}
        data-joined={hasEntry && status !== 'CANCELLED' ? 'true' : undefined}
        href={tournamentPath(tournament.id)}
      >
        <span>
          {status === 'COMPLETED'
            ? 'View results'
            : hasEntry && status !== 'CANCELLED'
              ? 'Open my tournament'
              : 'View tournament'}
        </span>
        <Icon name="arrow" />
      </ArenaLink>
    </article>
  );
}

export function TournamentList() {
  const [filter, setFilter] = useState('upcoming');
  const [tournaments, setTournaments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const loadedRef = useRef(false);
  const autoSelectedRef = useRef(false);

  const loadTournaments = useCallback(async ({ silent = false } = {}) => {
    if (!silent && !loadedRef.current) setLoading(true);
    try {
      const data = await tournamentApi.listTournaments();
      const items = extractList(data, ['items', 'tournaments', 'results']);
      setTournaments(items);
      if (!autoSelectedRef.current) {
        autoSelectedRef.current = true;
        const firstNonEmpty = GROUPS.find((g) =>
          items.some((t) => g.states.includes(normalizeStatus(t.status)))
        );
        if (firstNonEmpty) setFilter(firstNonEmpty.id);
      }
      loadedRef.current = true;
      setError('');
      setReconnecting(false);
    } catch (err) {
      const msg = err?.data?.message || err?.message || "We couldn't load tournaments.";
      if (loadedRef.current) setReconnecting(true);
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTournaments();
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadTournaments({ silent: true });
    }, LIVE_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') loadTournaments({ silent: true });
    };
    const onRefresh = () => loadTournaments({ silent: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('arena:entries:refresh', onRefresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('arena:entries:refresh', onRefresh);
    };
  }, [loadTournaments]);

  useTournamentNotifications({
    onListRefresh: () => loadTournaments({ silent: true }),
  });

  const group = GROUPS.find(({ id }) => id === filter);
  const visibleTournaments = tournaments.filter((t) => group.states.includes(normalizeStatus(t.status)));
  const counts = Object.fromEntries(
    GROUPS.map(({ id, states }) => [
      id,
      tournaments.filter((t) => states.includes(normalizeStatus(t.status))).length,
    ])
  );
  const blockedLive = tournaments.filter(
    (t) =>
      normalizeStatus(t.status) === 'LIVE' &&
      isBlockRuleEnabled(t) &&
      t.my_entry &&
      isBlockedStatus(t.my_entry.status)
  );

  return (
    <section className={styles.stack} aria-labelledby="tournaments-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="tournaments-title">Tournaments</h2>
          <p>Compete on an MT5 demo account and climb the leaderboard.</p>
        </div>
        <FilterBar
          label="Tournament status"
          options={GROUPS.map(({ id, title }) => [id, title, loadedRef.current ? counts[id] : undefined])}
          value={filter}
          onChange={setFilter}
        />
      </div>

      {reconnecting && <ReconnectingBanner />}

      {blockedLive.length > 0 && (
        <div className={styles.alertBanner} role="status">
          <div className={styles.inline}>
            <Icon name="alert" />
            <span>
              <strong>
                {blockedLive.length === 1
                  ? `${blockedLive[0].title} account is blocked`
                  : `${blockedLive.length} tournament accounts are blocked`}.
              </strong>{' '}
              Review your account status to decide whether to unblock.
            </span>
          </div>
          <ArenaLink
            className={styles.secondary}
            href={blockedLive.length === 1 ? tournamentPath(blockedLive[0].id) : ARENA_MY_TOURNAMENTS}
          >
            {blockedLive.length === 1 ? 'Open tournament' : 'View my tournaments'}
            <Icon name="arrow" />
          </ArenaLink>
        </div>
      )}

      {loading ? (
        <div className={styles.cardGrid} aria-label="Loading tournaments">
          {[0, 1, 2].map((key) => <div key={key} className={styles.skeleton} />)}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadTournaments()} />
      ) : visibleTournaments.length ? (
        <div className={styles.cardGrid}>
          {visibleTournaments.map((tournament) => (
            <TournamentCard
              key={tournament.id}
              tournament={tournament}
              onRefetch={() => loadTournaments({ silent: true })}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title={group.empty}
          description={group.emptyDesc}
          icon={group.icon}
        />
      )}
    </section>
  );
}

export { default as MyTournaments } from './MyTournaments';
