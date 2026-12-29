'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  ARENA,
  ARENA_WALLET,
  arePlacementsPending,
  extractList,
  formatLocalDate,
  formatMoney,
  getPrizesTotal,
  hasNumber,
  isAdminSelectedMode,
  isBlockedStatus,
  isFinalTournamentStatus,
  LEADERBOARD_PAGE_SIZE,
  LIVE_POLL_MS,
  normalizeStatus,
  placementLabel,
  tournamentPath,
} from '@/lib/tournamentHelpers';
import {
  ArenaLink,
  DataTable,
  EmptyState,
  ErrorState,
  Icon,
  Money,
  PnlValue,
  ReconnectingBanner,
  StatusBadge,
} from './arenaUi';
import styles from './lunarArena.module.scss';

export function Leaderboard({
  tournament,
  entry,
  final = false,
  heading,
  controls,
  refreshTick = 0,
  onTopLoaded,
}) {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expanded, setExpanded] = useState(null);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [myRow, setMyRow] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const tournamentId = tournament?.id;
  const loadedRef = useRef(false);
  const prevTournamentIdRef = useRef(tournamentId);
  const prevRefreshTickRef = useRef(refreshTick);
  const status = normalizeStatus(tournament?.status);
  const isLive = status === 'LIVE' && !final;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
      setExpanded(null);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const fetchBoard = useCallback(async ({ silent = false } = {}) => {
    if (!tournamentId) return;
    if (!silent && !loadedRef.current) setLoading(true);
    try {
      const data = await tournamentApi.getLeaderboard(tournamentId, {
        page,
        limit: LEADERBOARD_PAGE_SIZE,
        search: debouncedSearch,
      });
      const rows = extractList(data, ['items', 'leaderboard', 'results']);
      setItems(rows);
      setTotal(hasNumber(data?.total) ? Number(data.total) : rows.length);
      setUpdatedAt(data?.updated_at || null);
      setMyRow(data?.my_row || data?.my_entry || null);
      if (page === 1 && !debouncedSearch && onTopLoaded) {
        onTopLoaded(rows.slice(0, 3));
      }
      loadedRef.current = true;
      setError('');
      setReconnecting(false);
    } catch (err) {
      const msg = err?.data?.message || err?.message || "We couldn't load the leaderboard.";
      if (loadedRef.current) setReconnecting(true);
      else setError(msg);
    } finally {
      setLoading(false);
    }
  }, [tournamentId, page, debouncedSearch, onTopLoaded]);

  useEffect(() => {
    const tournamentChanged = prevTournamentIdRef.current !== tournamentId;
    const isTickRefresh = !tournamentChanged && prevRefreshTickRef.current !== refreshTick;
    prevTournamentIdRef.current = tournamentId;
    prevRefreshTickRef.current = refreshTick;
    if (tournamentChanged) {
      loadedRef.current = false;
    }
    fetchBoard({ silent: isTickRefresh });
  }, [fetchBoard, tournamentId, refreshTick]);

  // Refresh every 15s while LIVE; pause when tab is hidden; stop when completed/cancelled
  useEffect(() => {
    if (!isLive || isFinalTournamentStatus(status)) return undefined;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchBoard({ silent: true });
    }, LIVE_POLL_MS);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchBoard({ silent: true });
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isLive, status, fetchBoard]);

  // Pin own row at bottom if not on current page and not searching
  const visible = [...items];
  const hasMyRowOnPage = visible.some((r) => Boolean(r.is_me));
  if (!hasMyRowOnPage && !debouncedSearch && visible.length > 0) {
    const fallbackOwn =
      myRow ||
      (entry?.rank
        ? {
            rank: entry.rank,
            prize_position: entry.prize_position ?? null,
            placement_source: entry.placement_source ?? null,
            trader: 'You',
            pnl: entry.pnl,
            pnl_percent: entry.pnl_percent,
            status: entry.status,
            prize: entry.prize ?? null,
            is_me: true,
          }
        : null);
    if (fallbackOwn) visible.push({ ...fallbackOwn, is_me: true });
  }

  const adminSelected = isAdminSelectedMode(tournament);
  const placementsPending = arePlacementsPending(tournament);
  const showFinalPlaceMode = final && adminSelected;
  const pageCount = Math.max(1, Math.ceil(total / LEADERBOARD_PAGE_SIZE));
  const prizeLabel = 'Win prize';
  const columns = showFinalPlaceMode
    ? [
        { key: 'place', label: 'Place' },
        { key: 'trader', label: 'Trader' },
        { key: 'rankByProfit', label: 'Rank by profit', desktop: true },
        { key: 'pnl', label: 'Profit / loss' },
        { key: 'prize', label: prizeLabel, desktop: true },
      ]
    : [
        { key: 'rank', label: 'Rank' },
        { key: 'trader', label: 'Trader' },
        { key: 'pnl', label: 'Profit / loss' },
        ...(placementsPending ? [] : [{ key: 'prize', label: prizeLabel, desktop: true }]),
      ];

  const rows = visible.map((row) => {
    const rowKey = `${tournamentId}:${row.prize_position ?? 'np'}:${row.rank ?? 'nr'}:${row.trader}`;
    const isExpanded = expanded === rowKey;
    const rowStatus = normalizeStatus(row.status);
    const isBadged = isBlockedStatus(rowStatus) || rowStatus === 'DISQUALIFIED';
    const isOrganiserSelected = showFinalPlaceMode && row.placement_source === 'ADMIN_SELECTED';
    const prizeValue = hasNumber(row.prize) && Number(row.prize) > 0 ? <Money value={row.prize} /> : '—';
    const accountBadge = isBadged
      ? <StatusBadge status={rowStatus === 'BLOCKING' ? 'BLOCKED' : rowStatus} />
      : null;
    const sourceBadge = isOrganiserSelected
      ? <span className={styles.badge} data-tone="info">Organiser’s selection</span>
      : null;

    const placeCell = hasNumber(row.prize_position) ? (
      <span
        className={styles.rankChip}
        data-rank={Number(row.prize_position) <= 3 ? Number(row.prize_position) : undefined}
      >
        #{row.prize_position}
      </span>
    ) : (
      '—'
    );

    const rankCell = (
      <span
        className={styles.rankChip}
        data-rank={!placementsPending && row.rank <= 3 ? row.rank : undefined}
      >
        {hasNumber(row.rank) ? `#${row.rank}` : '—'}
      </span>
    );

    return {
      key: rowKey,
      mine: Boolean(row.is_me),
      cells: {
        place: placeCell,
        rank: rankCell,
        rankByProfit: hasNumber(row.rank) ? `#${row.rank}` : '—',
        trader: (
          <>
            <div className={styles.desktopTrader}>
              {row.trader}
              {row.is_me && <span className={styles.badge} data-tone="info">You</span>}
              {sourceBadge}
              {accountBadge}
            </div>
            <div className={styles.mobileTrader}>
              <button
                type="button"
                aria-expanded={isExpanded}
                onClick={() => setExpanded(isExpanded ? null : rowKey)}
              >
                {row.trader}
                {row.is_me && <span className={styles.badge} data-tone="info">You</span>}
                <span aria-hidden="true">{isExpanded ? '−' : '+'}</span>
              </button>
              {sourceBadge}
              {accountBadge}
              {isExpanded && (
                <dl>
                  {showFinalPlaceMode && (
                    <div><dt>Rank by profit</dt><dd>{hasNumber(row.rank) ? `#${row.rank}` : '—'}</dd></div>
                  )}
                  {!placementsPending && (
                    <div><dt>{prizeLabel}</dt><dd>{prizeValue}</dd></div>
                  )}
                </dl>
              )}
            </div>
          </>
        ),
        pnl: <PnlValue pnl={row.pnl} pnlPercent={row.pnl_percent} />,
        ...(placementsPending ? {} : { prize: prizeValue }),
      },
    };
  });

  return (
    <section className={styles.stack} aria-label={final ? 'Final standings' : 'Leaderboard'}>
      <div className={styles.sectionHeading}>
        <div>
          {heading ?? <h3>{final ? 'Final standings' : 'Leaderboard'}</h3>}
          {updatedAt && <p>Updated {formatLocalDate(updatedAt)}</p>}
        </div>
        <div className={styles.standingsControls}>
          {controls}
          <label className={styles.search}>
            <Icon name="search" />
            <input
              type="search"
              placeholder="Search trader…"
              aria-label="Search trader"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
      </div>

      {reconnecting && <ReconnectingBanner />}

      {loading ? (
        <div className={styles.skeleton} aria-label="Loading leaderboard" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchBoard()} />
      ) : rows.length ? (
        <DataTable columns={columns} rows={rows} label={final ? 'Final standings' : 'Leaderboard'} leaderboard />
      ) : (
        <EmptyState title={debouncedSearch ? 'No traders match your search.' : 'No standings available yet.'} />
      )}

      {!loading && !error && pageCount > 1 && (
        <div className={styles.pagination}>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={page <= 1}
            onClick={() => {
              setExpanded(null);
              setPage((p) => Math.max(1, p - 1));
            }}
          >
            Previous
          </button>
          <span aria-live="polite">Page {page} of {pageCount}</span>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={page >= pageCount}
            onClick={() => {
              setExpanded(null);
              setPage((p) => Math.min(pageCount, p + 1));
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
  const [options, setOptions] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshTick, setRefreshTick] = useState(0);

  const loadOptions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await tournamentApi.listTournaments();
      const list = extractList(data, ['items', 'tournaments', 'results']).filter((t) => {
        const s = normalizeStatus(t.status);
        return s === 'LIVE' || s === 'COMPLETED';
      });
      setOptions(list);
      setError('');
    } catch (err) {
      setError(err?.data?.message || err?.message || "We couldn't load tournaments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useTournamentNotifications({
    tournamentId: selectedId || options[0]?.id,
    onLeaderboardRefresh: () => setRefreshTick((n) => n + 1),
    onListRefresh: loadOptions,
  });

  if (loading) {
    return (
      <section className={styles.stack}>
        <h2>Leaderboard</h2>
        <div className={styles.skeleton} />
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.stack}>
        <h2>Leaderboard</h2>
        <ErrorState message={error} onRetry={loadOptions} />
      </section>
    );
  }

  const selected = options.find((t) => String(t.id) === String(selectedId)) || options[0];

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

  const status = normalizeStatus(selected.status);
  const entry = selected.my_entry || null;
  const hasEntry = Boolean(entry && !['CANCELLED', 'FAILED'].includes(normalizeStatus(entry.status)));

  return (
    <div className={styles.stack}>
      <div className={styles.alertBanner} data-tone="info">
        <div className={styles.inline}>
          <StatusBadge status={status} />
          <strong>{selected.title}</strong>
          <span>· {formatMoney(getPrizesTotal(selected))} prize pool · {selected.entries_count ?? 0} joined</span>
        </div>
        <ArenaLink className={hasEntry ? styles.primary : styles.secondary} href={tournamentPath(selected.id)}>
          {hasEntry ? 'Open my tournament' : 'View tournament'}
          <Icon name="arrow" />
        </ArenaLink>
      </div>

      <Leaderboard
        tournament={selected}
        entry={entry}
        final={status === 'COMPLETED'}
        refreshTick={refreshTick}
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
            value={selected.id}
            onChange={(event) => setSelectedId(event.target.value)}
          >
            {options.map((event) => {
              const s = normalizeStatus(event.status);
              return (
                <option key={event.id} value={event.id}>
                  {event.title} · {s === 'LIVE' ? 'Live' : 'Completed'}
                </option>
              );
            })}
          </select>
        }
      />
    </div>
  );
}

function ResultPodium({ leaders, adminSelected = false }) {
  const placed = adminSelected
    ? leaders.filter((row) => hasNumber(row.prize_position))
    : leaders;
  if (!placed || placed.length === 0) return null;
  const order = placed.length >= 3 ? [1, 0, 2] : placed.map((_, i) => i);

  return (
    <div className={styles.podium}>
      {order.map((index) => {
        const row = placed[index];
        if (!row) return null;
        const position = adminSelected ? Number(row.prize_position) : Number(row.rank);
        return (
          <article className={styles.panel} key={`${position}-${row.trader}`} data-first={index === 0 || undefined}>
            <span className={styles.rankChip} data-rank={position <= 3 ? position : undefined}>{position}</span>
            <span className={styles.overline}>{placementLabel(position)} place</span>
            <strong>{row.trader}</strong>
            {adminSelected && row.placement_source === 'ADMIN_SELECTED' && (
              <span className={styles.badge} data-tone="info">Organiser’s selection</span>
            )}
            <PnlValue pnl={row.pnl} pnlPercent={row.pnl_percent} />
            <span className={styles.podiumPrize}>
              {hasNumber(row.prize) && Number(row.prize) > 0 ? <Money value={row.prize} /> : '—'}
            </span>
          </article>
        );
      })}
    </div>
  );
}

export function FinalResults({ tournament, entry, refreshTick = 0 }) {
  const [topThree, setTopThree] = useState([]);
  const handleTopLoaded = useCallback((rows) => {
    setTopThree(rows);
  }, []);

  const adminSelected = isAdminSelectedMode(tournament);
  const finalPlace = adminSelected ? entry?.prize_position : entry?.rank;
  const hasFinalPlace = hasNumber(finalPlace);
  const showResultCard = adminSelected ? Boolean(entry) : Boolean(entry?.rank);
  const prizeAmount = hasNumber(entry?.prize) && Number(entry.prize) > 0 ? Number(entry.prize) : 0;

  return (
    <>
      <ResultPodium leaders={topThree} adminSelected={adminSelected} />
      {showResultCard && (
        <section className={styles.panel}>
          <div className={styles.sectionHeading}>
            <div>
              <h3>Your result</h3>
              <p>
                {hasFinalPlace ? (
                  <>
                    You finished <strong>#{finalPlace}{tournament.entries_count ? ` of ${tournament.entries_count}` : ''}</strong>
                    {adminSelected && hasNumber(entry?.rank) && Number(entry.rank) !== Number(finalPlace)
                      ? <> (rank by profit #{entry.rank})</>
                      : null}
                  </>
                ) : (
                  <>No final place</>
                )}
                {hasNumber(entry?.pnl) ? <> with <PnlValue pnl={entry.pnl} pnlPercent={entry.pnl_percent} />.</> : '.'}
                {prizeAmount > 0 ? (
                  <> Prize <strong><Money value={prizeAmount} /></strong> added to wallet.</>
                ) : null}
              </p>
            </div>
            {prizeAmount > 0 && (
              <ArenaLink className={styles.secondary} href={ARENA_WALLET}>
                Open wallet
                <Icon name="arrow" />
              </ArenaLink>
            )}
          </div>
        </section>
      )}
      <Leaderboard
        tournament={tournament}
        entry={entry}
        final
        refreshTick={refreshTick}
        onTopLoaded={handleTopLoaded}
      />
    </>
  );
}
