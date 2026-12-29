'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA,
  arePlacementsPending,
  extractList,
  isAdminSelectedMode,
  isBlockedStatus,
  normalizeStatus,
  tournamentPath,
} from '@/lib/tournamentHelpers';
import {
  ArenaLink,
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  Icon,
  Money,
  PnlValue,
  ReconnectingBanner,
  StatCards,
  StatusBadge,
} from './arenaUi';
import styles from './lunarArena.module.scss';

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

export default function MyTournaments() {
  const [entries, setEntries] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const loadedRef = useRef(false);

  const loadEntries = useCallback(async ({ silent = false } = {}) => {
    if (!silent && !loadedRef.current) setLoading(true);
    try {
      const data = await tournamentApi.getMyEntries();
      setEntries(extractList(data, ['items', 'entries', 'results']));
      loadedRef.current = true;
      setError('');
      setReconnecting(false);
    } catch (err) {
      const msg = err?.data?.message || err?.message || "We couldn't load your tournaments.";
      if (loadedRef.current) setReconnecting(true);
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEntries();
    const handleRefresh = () => loadEntries({ silent: true });
    window.addEventListener('arena:entries:refresh', handleRefresh);
    return () => window.removeEventListener('arena:entries:refresh', handleRefresh);
  }, [loadEntries]);

  useTournamentNotifications({
    onListRefresh: () => loadEntries({ silent: true }),
  });

  const normalized = entries.map((entry) => {
    const tournament = entry.tournament || {};
    const tournamentId = entry.tournament_id || tournament.id || entry.id;
    const title = entry.tournament_title || tournament.title || 'Tournament';
    const tournamentStatus = normalizeStatus(entry.tournament_status || tournament.status);
    const entryStatus = normalizeStatus(entry.status);
    const blocked = isBlockedStatus(entryStatus);
    const prize = entry.prize ?? entry.prize_amount ?? null;
    return {
      entry,
      tournament,
      tournamentId,
      title,
      tournamentStatus,
      entryStatus,
      blocked,
      tradingLocked: Boolean(entry.trading_locked),
      prize: Number(prize) > 0 ? Number(prize) : null,
      canUnblock: Boolean(entry.can_unblock) && !entry.trading_locked && !entry.unblock_pending,
    };
  });

  const liveCount = normalized.filter((item) => item.tournamentStatus === 'LIVE').length;
  const blockedCount = normalized.filter((item) => item.tournamentStatus === 'LIVE' && item.blocked).length;
  const completedItems = normalized.filter((item) =>
    ['COMPLETED', 'SETTLING', 'CANCELLED'].includes(item.tournamentStatus)
  );
  const totalWon = normalized.reduce((sum, item) => sum + (item.prize || 0), 0);

  const filterCounts = {
    all: normalized.length,
    live: liveCount,
    completed: completedItems.length,
    blocked: blockedCount,
  };

  const filtered = normalized.filter((item) => {
    if (filter === 'live') return item.tournamentStatus === 'LIVE';
    if (filter === 'completed') return ['COMPLETED', 'SETTLING', 'CANCELLED'].includes(item.tournamentStatus);
    if (filter === 'blocked') return item.tournamentStatus === 'LIVE' && item.blocked;
    return true;
  });

  const rows = filtered.map((item) => {
    const { entry, tournament, tournamentId, title, tournamentStatus, entryStatus, blocked, prize, canUnblock } = item;
    const needsReview = tournamentStatus === 'LIVE' && blocked && canUnblock;
    const actionLabel = needsReview ? 'Review' : tournamentStatus === 'COMPLETED' ? 'Results' : 'Open';
    const accountBadgeStatus =
      tournamentStatus === 'COMPLETED' && entryStatus === 'ACTIVE' ? 'FINISHED' : entryStatus;

    const isSelectedCompleted =
      tournamentStatus === 'COMPLETED' && isAdminSelectedMode(tournament);
    const displayPlace = isSelectedCompleted ? entry.prize_position : entry.rank;
    const placementsPending = arePlacementsPending(tournament);

    return {
      key: entry.id || tournamentId,
      tone: blocked ? 'negative' : undefined,
      cells: {
        title: <strong>{title}</strong>,
        status: tournamentStatus ? <StatusBadge status={tournamentStatus} /> : '—',
        account: (
          <div className={styles.inline}>
            <StatusBadge status={accountBadgeStatus} />
            {item.tradingLocked && <StatusBadge status="TRADING_LOCKED" />}
            {isSelectedCompleted && entry.placement_source === 'ADMIN_SELECTED' && (
              <span className={styles.badge} data-tone="info">Organiser’s selection</span>
            )}
          </div>
        ),
        pnl: entry.pnl !== null && entry.pnl !== undefined ? <PnlValue pnl={entry.pnl} pnlPercent={entry.pnl_percent} /> : '—',
        rank: displayPlace ? `#${displayPlace}` : '—',
        prize: placementsPending ? '—' : prize ? <Money value={prize} /> : '—',
        action: (
          <ArenaLink
            className={needsReview ? styles.tableBtnPrimary : styles.tableBtn}
            href={tournamentPath(tournamentId)}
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

      {reconnecting && <ReconnectingBanner />}

      {loading ? (
        <div className={styles.skeleton} aria-label="Loading my tournaments" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadEntries()} />
      ) : normalized.length === 0 ? (
        <EmptyState title="You haven't joined a tournament yet.">
          <ArenaLink href={ARENA} className={styles.primary}>Browse tournaments</ArenaLink>
        </EmptyState>
      ) : (
        <>
          <StatCards items={[
            ['Joined', normalized.length, 'users'],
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
          {rows.length > 0 ? (
            <DataTable columns={entryColumns} rows={rows} label="My tournaments" />
          ) : (
            <EmptyState title="No tournaments match this filter.">
              <button type="button" className={styles.secondary} onClick={() => setFilter('all')}>
                Show all tournaments
              </button>
            </EmptyState>
          )}
        </>
      )}
    </section>
  );
}
