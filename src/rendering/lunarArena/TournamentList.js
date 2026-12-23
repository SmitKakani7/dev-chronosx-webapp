'use client';

import { useState } from 'react';
import { ARENA, MAX_UNBLOCKS, money, roundMoney, statusOf, totalPrizes, tournamentPath, tournaments } from './arenaData';
import { useArenaPreview } from './arenaPreview';
import { ArenaLink, Countdown, DataTable, EmptyState, FilterBar, Icon, Money, StatCards, StatusBadge, useArenaClock } from './arenaUi';
import styles from './lunarArena.module.scss';

const groups = [
  { id: 'upcoming', title: 'Upcoming', states: ['open', 'starting'], empty: 'No upcoming tournaments. Check back soon.' },
  { id: 'live', title: 'Live', states: ['live'], empty: 'No tournament is live right now.' },
  { id: 'completed', title: 'Completed', states: ['completed', 'settling', 'cancelled'], empty: 'No completed tournaments yet.' },
];

function TournamentCard({ tournament, status, entry, now, origin }) {
  const { id, title, fee, demo, days, joined, start, end, capacity } = tournament;
  const hasEntry = entry && entry.status !== 'failed';
  const isBlocked = hasEntry && ['blocked', 'blocking', 'unblocking'].includes(entry.status);
  const isFull = status === 'open' && Boolean(capacity && joined >= capacity);
  const entryBadge = !hasEntry
    ? null
    : isBlocked
      ? 'blocked'
      : entry.status === 'refunded'
        ? 'refunded'
        : entry.status === 'finished'
          ? 'finished'
          : 'joined';
  const running = ['open', 'starting', 'live'].includes(status);
  const live = status === 'live';

  return (
    <article
      className={styles.tournamentCard}
      data-joined={hasEntry ? 'true' : undefined}
      data-blocked={isBlocked ? 'true' : undefined}
    >
      <div className={styles.cardTop}>
        <div className={styles.inline}>
          <StatusBadge status={status} />
          {isFull && <span className={styles.badge} data-tone="warning">Full</span>}
          {entryBadge && <StatusBadge status={entryBadge} />}
        </div>
        <span className={styles.iconBox}><Icon name="trophy" /></span>
      </div>
      <h3>{title}</h3>
      <p className={styles.prize}>
        <Money value={totalPrizes(tournament)} />
        <span>total prizes</span>
      </p>
      <dl className={styles.cardStats}>
        <div><dt>Entry fee</dt><dd>{money(fee)}</dd></div>
        <div><dt>Demo balance</dt><dd>{money(demo)}</dd></div>
        <div><dt>Trading days</dt><dd>{days}</dd></div>
      </dl>
      {status === 'completed' ? (
        <div className={styles.completedMeta}>
          Winner <strong>Ra***l K.</strong>{entry?.rank ? ` · Your rank #${entry.rank}` : ''}
        </div>
      ) : (
        <div className={styles.cardMeta}>
          <span className={styles.inline}>
            <Icon name="users" />
            {joined + Number(hasEntry && entry.local === true)} joined
          </span>
          {running && (
            <span className={styles.inline}>
              <Icon name="clock" />
              <Countdown
                label={live ? 'Ends in' : 'Starts in'}
                duration={(live ? end : start) - (now && origin ? now - origin : 0)}
                compact
              />
            </span>
          )}
        </div>
      )}
      <ArenaLink className={styles.cardLink} data-joined={hasEntry && status !== 'cancelled' ? 'true' : undefined} href={tournamentPath(id)}>
        <span>
          {status === 'completed'
            ? 'View results'
            : hasEntry && status !== 'cancelled'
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
  const { origin, entries } = useArenaPreview();
  const now = useArenaClock();

  const withStatus = tournaments.map((tournament) => ({ tournament, status: statusOf(tournament, now, origin) }));
  const group = groups.find(({ id }) => id === filter);
  const events = withStatus.filter(({ status }) => group.states.includes(status));
  const counts = Object.fromEntries(
    groups.map(({ id, states }) => [id, withStatus.filter(({ status }) => states.includes(status)).length])
  );
  const blockedLive = withStatus.filter(({ tournament, status }) => {
    const entry = entries[tournament.id];
    return status === 'live' && entry && ['blocked', 'blocking', 'unblocking'].includes(entry.status);
  });

  return (
    <section className={styles.stack} aria-labelledby="tournaments-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="tournaments-title">Tournaments</h2>
          <p>Compete on an MT5 demo account and climb the leaderboard.</p>
        </div>
        <FilterBar
          label="Tournament status"
          options={groups.map(({ id, title }) => [id, title, counts[id]])}
          value={filter}
          onChange={setFilter}
        />
      </div>

      {blockedLive.length > 0 && (
        <div className={styles.alertBanner} role="status">
          <div className={styles.inline}>
            <Icon name="alert" />
            <span>
              <strong>{blockedLive.length === 1 ? blockedLive[0].tournament.title + ' account is blocked' : `${blockedLive.length} tournament accounts are blocked`}.</strong>{' '}
              Review your account status to decide whether to unblock.
            </span>
          </div>
          <ArenaLink
            className={styles.secondary}
            href={blockedLive.length === 1 ? tournamentPath(blockedLive[0].tournament.id) : ARENA + '/my-tournaments'}
          >
            {blockedLive.length === 1 ? 'Open tournament' : 'View my tournaments'}
            <Icon name="arrow" />
          </ArenaLink>
        </div>
      )}

      {events.length ? (
        <div className={styles.cardGrid}>
          {events.map(({ tournament, status }) => (
            <TournamentCard
              key={tournament.id}
              tournament={tournament}
              status={status}
              entry={entries[tournament.id]}
              now={now}
              origin={origin}
            />
          ))}
        </div>
      ) : (
        <EmptyState title={group.empty} />
      )}
    </section>
  );
}

const entryFilters = [
  ['all', 'All'],
  ['live', 'Live'],
  ['completed', 'Completed'],
  ['blocked', 'Action needed'],
];

const entryColumns = [
  { key: 'title', label: 'Tournament' },
  { key: 'status', label: 'Status' },
  { key: 'account', label: 'My account' },
  { key: 'pnl', label: 'Profit / loss' },
  { key: 'rank', label: 'Rank' },
  { key: 'prize', label: 'Prize' },
  { key: 'action', label: '' },
];

export function MyTournaments() {
  const { entries, origin } = useArenaPreview();
  const now = useArenaClock();
  const [filter, setFilter] = useState('all');

  const joined = tournaments.flatMap((tournament) => {
    const entry = entries[tournament.id];
    if (!entry || entry.status === 'failed') return [];
    const status = statusOf(tournament, now, origin);
    const accountStatus = ['blocked', 'blocking', 'unblocking'].includes(entry.status) ? 'blocked' : entry.status;
    return [{ tournament, entry, status, accountStatus }];
  });

  const liveCount = joined.filter(({ status }) => status === 'live').length;
  const blockedCount = joined.filter(({ status, accountStatus }) => status === 'live' && accountStatus === 'blocked').length;
  const totalWon = joined.reduce((sum, { entry }) => sum + (entry.prize || 0), 0);

  const filterCounts = {
    all: joined.length,
    live: liveCount,
    completed: joined.filter(({ status }) => ['completed', 'settling', 'cancelled'].includes(status)).length,
    blocked: blockedCount,
  };

  const filtered = joined.filter(({ status, accountStatus }) => {
    if (filter === 'live') return status === 'live';
    if (filter === 'completed') return ['completed', 'settling', 'cancelled'].includes(status);
    if (filter === 'blocked') return status === 'live' && accountStatus === 'blocked';
    return true;
  });

  const rows = filtered.map(({ tournament, entry, status, accountStatus }) => {
    const { id, title, demo } = tournament;
    const canUnblock = status === 'live' && entry.status === 'blocked' && entry.unblocks < MAX_UNBLOCKS;
    const actionLabel = canUnblock ? 'Review' : status === 'completed' ? 'Results' : 'Open';
    return {
      key: id,
      tone: accountStatus === 'blocked' ? 'negative' : undefined,
      cells: {
        title: <strong>{title}</strong>,
        status: <StatusBadge status={status} />,
        account: <StatusBadge status={accountStatus} />,
        pnl: entry.equity !== undefined ? <Money value={roundMoney(entry.equity - demo)} signed /> : '—',
        rank: entry.rank ? '#' + entry.rank : '—',
        prize: entry.prize ? <Money value={entry.prize} /> : '—',
        action: (
          <ArenaLink
            className={canUnblock ? styles.tableBtnPrimary : styles.tableBtn}
            href={tournamentPath(id)}
            aria-label={`${actionLabel} ${title}`}
          >
            {actionLabel}
          </ArenaLink>
        ),
      },
    };
  });

  return (
    <section className={styles.stack} aria-labelledby="my-tournaments-title">
      <div className={styles.sectionHeading}>
        <div>
          <h2 id="my-tournaments-title">My tournaments</h2>
          <p>Jump straight back into your active accounts, blocked alerts, and final results.</p>
        </div>
        <ArenaLink className={styles.secondary} href={ARENA}>
          Browse tournaments
          <Icon name="arrow" />
        </ArenaLink>
      </div>

      {joined.length > 0 && (
        <>
          <StatCards items={[
            ['Joined', joined.length, 'users'],
            ['Live now', liveCount, 'activity', 'positive'],
            ['Blocked', blockedCount > 0 ? <span data-tone="negative">{blockedCount}</span> : 0, 'lock', blockedCount > 0 ? 'negative' : undefined],
            ['Prizes won', <Money value={totalWon} />, 'trophy', 'gold'],
          ]} />
          <FilterBar
            label="Filter my tournaments"
            options={entryFilters.map(([id, label]) => [id, label, filterCounts[id]])}
            value={filter}
            onChange={setFilter}
          />
        </>
      )}

      {joined.length === 0 ? (
        <EmptyState title="You haven't joined a tournament yet.">
          <ArenaLink href={ARENA} className={styles.primary}>Browse tournaments</ArenaLink>
        </EmptyState>
      ) : rows.length > 0 ? (
        <DataTable columns={entryColumns} rows={rows} label="My tournaments" />
      ) : (
        <EmptyState title="No tournaments match this filter.">
          <button type="button" className={styles.secondary} onClick={() => setFilter('all')}>Show all tournaments</button>
        </EmptyState>
      )}
    </section>
  );
}
