'use client';

import { useState } from 'react';
import { ARENA, ARENA_WALLET, getStandings, money, roundMoney, statusOf, totalPrizes, tournamentPath, tournaments } from './arenaData';
import { useArenaPreview } from './arenaPreview';
import { ArenaLink, DataTable, EmptyState, Icon, Money, StatusBadge, useArenaClock } from './arenaUi';
import styles from './lunarArena.module.scss';

const PAGE_SIZE = 8;
const placements = ['1st', '2nd', '3rd', '4th', '5th'];

export function Leaderboard({ tournament, entry, final = false, heading, controls }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState(null);
  const standings = getStandings(tournament, entry);
  const filtered = standings.filter(({ trader }) => trader.toLowerCase().includes(search.trim().toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const own = standings.find(({ mine }) => mine);
  if (own && filtered.length && !search.trim() && !visible.includes(own)) visible.push(own);

  const prizeLabel = final ? 'Prize' : 'Current prize';
  const columns = [
    { key: 'rank', label: 'Rank' },
    { key: 'trader', label: 'Trader' },
    { key: 'equity', label: 'Equity', desktop: true },
    { key: 'pnl', label: 'Profit / loss' },
    { key: 'prize', label: prizeLabel, desktop: true },
  ];

  const rows = visible.map(({ rank, trader, equity, profit, prize, mine, status }) => {
    const rowKey = tournament.id + ':' + rank;
    const isExpanded = expanded === rowKey;
    const equityValue = <Money value={equity} exact />;
    const prizeValue = prize ? <Money value={prize} /> : '—';
    const accountStatus = ['blocked', 'blocking', 'unblocking', 'disqualified'].includes(status)
      ? <StatusBadge status={status === 'unblocking' ? 'blocked' : status} />
      : null;

    return {
      key: rank,
      mine,
      cells: {
        rank: <span className={styles.rankChip} data-rank={rank <= 3 ? rank : undefined}>#{rank}</span>,
        trader: (
          <>
            <div className={styles.desktopTrader}>
              {trader}
              {mine && <span className={styles.badge} data-tone="info">You</span>}
              {accountStatus}
            </div>
            <div className={styles.mobileTrader}>
              <button type="button" aria-expanded={isExpanded} onClick={() => setExpanded(isExpanded ? null : rowKey)}>
                {trader}
                <span aria-hidden="true">{isExpanded ? '−' : '+'}</span>
              </button>
              {accountStatus}
              {isExpanded && (
                <dl>
                  <div><dt>Equity</dt><dd>{equityValue}</dd></div>
                  <div><dt>{prizeLabel}</dt><dd>{prizeValue}</dd></div>
                </dl>
              )}
            </div>
          </>
        ),
        equity: equityValue,
        pnl: <Money value={profit} signed />,
        prize: prizeValue,
      },
    };
  });

  return (
    <section className={styles.stack} aria-label={final ? 'Final standings' : 'Leaderboard'}>
      <div className={styles.sectionHeading}>
        {heading ?? <h3>{final ? 'Final standings' : 'Leaderboard'}</h3>}
        <div className={styles.standingsControls}>
          {controls}
          <label className={styles.search}>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search trader…"
              aria-label="Search trader"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(0);
                setExpanded(null);
              }}
            />
          </label>
        </div>
      </div>

      {rows.length ? (
        <DataTable columns={columns} rows={rows} label={final ? 'Final standings' : 'Leaderboard'} leaderboard />
      ) : (
        <EmptyState title="No traders match your search." />
      )}

      {pageCount > 1 && (
        <div className={styles.pagination}>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={currentPage === 0}
            onClick={() => {
              setExpanded(null);
              setPage(currentPage - 1);
            }}
          >
            Previous
          </button>
          <span aria-live="polite">Page {currentPage + 1} of {pageCount}</span>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={currentPage + 1 === pageCount}
            onClick={() => {
              setExpanded(null);
              setPage(currentPage + 1);
            }}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}

export function ArenaLeaderboard() {
  const { entries, origin } = useArenaPreview();
  const now = useArenaClock();
  const [selectedId, setSelectedId] = useState('');
  const options = tournaments
    .map((tournament) => ({ tournament, status: statusOf(tournament, now, origin) }))
    .filter(({ status }) => status === 'live' || status === 'completed');
  const selected = options.find(({ tournament }) => tournament.id === selectedId) ?? options[0];

  if (!selected) {
    return (
      <section className={styles.stack}>
        <h2>Leaderboard</h2>
        <EmptyState title="Standings will appear when a tournament starts.">
          <ArenaLink className={styles.primary} href={ARENA}>Browse tournaments</ArenaLink>
        </EmptyState>
      </section>
    );
  }

  const { tournament, status } = selected;
  const entry = entries[tournament.id];
  const hasEntry = entry && entry.status !== 'failed';

  return (
    <div className={styles.stack}>
      <div className={styles.alertBanner} data-tone="info">
        <div className={styles.inline}>
          <StatusBadge status={status} />
          <strong>{tournament.title}</strong>
          <span>· {money(totalPrizes(tournament))} prize pool · {tournament.joined} joined</span>
        </div>
        <ArenaLink className={hasEntry ? styles.primary : styles.secondary} href={tournamentPath(tournament.id)}>
          {hasEntry ? 'Open my tournament' : 'View tournament'}
          <Icon name="arrow" />
        </ArenaLink>
      </div>

      <Leaderboard
        tournament={tournament}
        entry={entry}
        final={status === 'completed'}
        heading={
          <div>
            <h2>Leaderboard</h2>
            <p>Switch between live and completed tournaments to track standings.</p>
          </div>
        }
        controls={
          <select
            className={styles.tournamentSelect}
            aria-label="Tournament"
            value={tournament.id}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {options.map(({ tournament: event, status: eventStatus }) => (
              <option key={event.id} value={event.id}>
                {event.title} · {eventStatus === 'live' ? 'Live' : 'Completed'}
              </option>
            ))}
          </select>
        }
      />
    </div>
  );
}

function ResultPodium({ standings }) {
  const leaders = standings.slice(0, 3);
  return (
    <div className={styles.podium}>
      {[1, 0, 2].map((index) => {
        const row = leaders[index];
        return (
          <article className={styles.panel} key={row.rank} data-first={index === 0 || undefined}>
            <span className={styles.rankChip} data-rank={index + 1}>{index + 1}</span>
            <span className={styles.overline}>{placements[index]} place</span>
            <strong>{row.trader}</strong>
            <Money value={row.profit} signed />
            <span className={styles.podiumPrize}><Money value={row.prize} /></span>
          </article>
        );
      })}
    </div>
  );
}

export function FinalResults({ tournament, entry }) {
  const standings = getStandings(tournament, entry);
  return (
    <>
      <ResultPodium standings={standings} />
      {entry?.rank && (
        <section className={styles.panel}>
          <div className={styles.sectionHeading}>
            <div>
              <h3>Your result</h3>
              <p>
                You finished <strong>#{entry.rank} of {tournament.joined}</strong> with{' '}
                <Money value={roundMoney(entry.equity - tournament.demo)} signed />.
                {entry.prize ? (
                  <> Prize <strong><Money value={entry.prize} /></strong> added to wallet.</>
                ) : null}
              </p>
            </div>
            {entry.prize ? (
              <ArenaLink className={styles.secondary} href={ARENA_WALLET}>
                Open wallet
                <Icon name="arrow" />
              </ArenaLink>
            ) : null}
          </div>
        </section>
      )}
      <Leaderboard tournament={tournament} entry={entry} final />
    </>
  );
}
