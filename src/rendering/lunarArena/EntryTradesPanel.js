'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import {
  formatLocalDate,
  formatMoney,
  hasNumber,
  normalizeStatus,
  resolveTournamentError,
  TRADES_PAGE_SIZE,
} from '@/lib/tournamentHelpers';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  Money,
  StatusBadge,
} from './arenaUi';
import styles from './lunarArena.module.scss';

const TRADE_FILTERS = [
  ['ALL', 'All'],
  ['OPEN', 'Open'],
  ['CLOSED', 'Closed'],
];

const TRADE_COLUMNS = [
  { key: 'symbol', label: 'Symbol' },
  { key: 'side', label: 'Side' },
  { key: 'volume', label: 'Volume' },
  { key: 'open', label: 'Open' },
  { key: 'price', label: 'Close / Current', desktop: true },
  { key: 'status', label: 'Status' },
  { key: 'net_profit', label: 'Net profit' },
];

export default function EntryTradesPanel({ entryId, refreshTick = 0 }) {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [trades, setTrades] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadedRef = useRef(false);

  const loadTrades = useCallback(async ({ silent = false } = {}) => {
    if (!entryId) return;
    if (!silent && !loadedRef.current) setLoading(true);
    try {
      const data = await tournamentApi.getEntryTrades(entryId, {
        status: statusFilter,
        page,
        page_size: TRADES_PAGE_SIZE,
      });
      const list = Array.isArray(data?.trades) ? data.trades : [];
      setTrades(list);
      setTotalCount(hasNumber(data?.total_count) ? Number(data.total_count) : list.length);
      loadedRef.current = true;
      setError('');
    } catch (err) {
      const resolved = resolveTournamentError(err);
      if (!loadedRef.current) setError(resolved.message);
    } finally {
      setLoading(false);
    }
  }, [entryId, statusFilter, page]);

  useEffect(() => {
    loadTrades({ silent: loadedRef.current && refreshTick > 0 });
  }, [loadTrades, refreshTick]);

  const pageCount = Math.max(1, Math.ceil(totalCount / TRADES_PAGE_SIZE));

  const rows = trades.map((trade, idx) => {
    const tradeStatus = normalizeStatus(trade.status);
    const displayPrice = tradeStatus === 'OPEN' ? trade.current_price : trade.close_price;
    return {
      key: trade.position_id || `trade-${idx}`,
      cells: {
        symbol: <strong>{trade.symbol || '—'}</strong>,
        side: <StatusBadge status={trade.side || 'BUY'} />,
        volume: hasNumber(trade.volume) ? Number(trade.volume).toFixed(2) : '—',
        open: (
          <div className={styles.transactionDetail}>
            <span>{hasNumber(trade.open_price) ? trade.open_price : '—'}</span>
            {trade.open_time && <small>{formatLocalDate(trade.open_time)}</small>}
          </div>
        ),
        price: (
          <div className={styles.transactionDetail}>
            <span>{hasNumber(displayPrice) ? displayPrice : '—'}</span>
            {tradeStatus === 'CLOSED' && trade.close_time && <small>{formatLocalDate(trade.close_time)}</small>}
          </div>
        ),
        status: (
          <div className={styles.transactionDetail}>
            <StatusBadge status={trade.status || 'OPEN'} />
            {trade.close_reason && <small>{trade.close_reason}</small>}
          </div>
        ),
        net_profit: (
          <div className={styles.transactionDetail}>
            <Money value={trade.net_profit ?? trade.profit} signed />
            {(hasNumber(trade.commission) && Number(trade.commission) !== 0) && (
              <small>Comm: {formatMoney(trade.commission, true)}</small>
            )}
          </div>
        ),
      },
    };
  });

  return (
    <section className={styles.panel} aria-labelledby="entry-trades-title">
      <div className={styles.sectionHeading}>
        <div>
          <h3 id="entry-trades-title">My trades</h3>
          <p>Trades from your current demo account (newest first).</p>
        </div>
        <FilterBar
          label="Trade status"
          options={TRADE_FILTERS}
          value={statusFilter}
          onChange={(next) => {
            setStatusFilter(next);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <div className={styles.skeleton} aria-label="Loading trades" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadTrades()} />
      ) : rows.length > 0 ? (
        <DataTable columns={TRADE_COLUMNS} rows={rows} label="My trades" />
      ) : (
        <EmptyState title="No trades found on this account yet." />
      )}

      {!loading && !error && pageCount > 1 && (
        <div className={styles.pagination}>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </button>
          <span aria-live="polite">Page {page} of {pageCount}</span>
          <button
            className={styles.tableBtn}
            type="button"
            disabled={page >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
