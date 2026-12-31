'use client';

import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { AiTradeAnalysisIcon, TrophyIcon } from '@/icons/sidebarIcons';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { useArenaWallet } from '@/hooks/useArenaWallet';
import {
  ARENA_WALLET,
  formatMoney,
  formatSignedMoney,
  formatSignedPercent,
  getStatusMeta,
  hasNumber,
  normalizeStatus,
} from '@/lib/tournamentHelpers';
import styles from './lunarArena.module.scss';

const paths = {
  wallet: <><path d="M20 7H5a2 2 0 0 1 0-4h12v4M3 5v13a2 2 0 0 0 2 2h15V7m0 4h-5v5h5m-3-2.5h.01" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6-6-6 6 6 6" />,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>,
  calendar: <><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M16 2v4M8 2v4M3 9h18" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m1-15a3 3 0 0 1 0 6m1 2a5 5 0 0 1 4 5v2" /></>,
  search: <><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
  activity: <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />,
  alert: <><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" /><path d="M12 9v4m0 4h.01" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  refresh: <><path d="M21 12a9 9 0 1 1-2.64-6.36" /><polyline points="21 3 21 9 15 9" /></>,
};

export function Icon({ name }) {
  if (name === 'trophy') return <TrophyIcon />;
  if (name === 'leaderboard') return <AiTradeAnalysisIcon />;
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

export function ArenaLink({ href, ...props }) {
  const { language } = useLanguage();
  return <Link href={getLocalizedHref(href, language)} {...props} />;
}

export function WalletChip() {
  const { available, loaded } = useArenaWallet();
  const display = loaded && hasNumber(available) ? formatMoney(available, true) : '—';
  return (
    <ArenaLink
      className={styles.walletChip}
      href={ARENA_WALLET}
      aria-label={`Tournament wallet, ${display}`}
    >
      <Icon name="wallet" />
      <span>{display}</span>
    </ArenaLink>
  );
}

export function StatusBadge({ status, entryOpen, labelOverride }) {
  const [label, tone] = getStatusMeta(status, entryOpen);
  const isLive = normalizeStatus(status) === 'LIVE';
  return (
    <span className={styles.badge} data-tone={tone} data-live={isLive ? 'true' : undefined}>
      <span className={styles.dot} />
      {labelOverride || label}
    </span>
  );
}

export function Money({ value, signed = false, exact = false }) {
  const numeric = hasNumber(value) ? Number(value) : null;
  const tone = signed && numeric !== null && numeric !== 0
    ? (numeric > 0 ? 'positive' : 'negative')
    : undefined;
  return (
    <span data-tone={tone}>
      {signed ? formatSignedMoney(numeric) : formatMoney(numeric, exact)}
    </span>
  );
}

/** Display API pnl alongside API pnl_percent in the same colour; never computes in the browser. */
export function PnlValue({ pnl, pnlPercent }) {
  if (!hasNumber(pnl)) return <span>—</span>;
  const numeric = Number(pnl);
  const tone = numeric !== 0 ? (numeric > 0 ? 'positive' : 'negative') : undefined;
  const pct = formatSignedPercent(pnlPercent);
  return (
    <span className={styles.pnlValue} data-tone={tone}>
      <span>{formatSignedMoney(numeric)}</span>
      {pct && <span className={styles.pnlPct}>({pct})</span>}
    </span>
  );
}

function getCountdownUrgency(durationMs) {
  const remaining = Math.max(0, Number(durationMs) || 0);
  if (remaining <= 3_600_000) return 'negative'; // last 1 hour -> red
  if (remaining <= 24 * 3_600_000) return 'warning'; // 1h - 24h -> yellow/amber
  return 'positive'; // > 24h -> green
}

export function Countdown({
  duration,
  compact = false,
  label,
  isZero = false,
  zeroLabel = 'Starting…',
  marketClosed = false,
}) {
  const urgency = getCountdownUrgency(duration);
  const seconds = Math.max(0, Math.ceil((duration || 0) / 1000));
  const values = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];

  if (compact) {
    return (
      <span className={styles.inline}>
        <span data-tone={isZero ? 'negative' : urgency}>
          {isZero
            ? zeroLabel
            : `${label} ${values[0]}d ${String(values[1]).padStart(2, '0')}h ${String(values[2]).padStart(2, '0')}m ${String(values[3]).padStart(2, '0')}s`}
        </span>
        {marketClosed && (
          <span className={styles.badge} data-tone="warning">Market closed</span>
        )}
      </span>
    );
  }

  return (
    <div className={styles.countdownWrap}>
      <div className={styles.inline} style={{ marginBottom: '6px' }}>
        {isZero ? (
          <p className={styles.countdownZeroLabel} role="status" aria-live="polite">
            <span className={styles.countdownPulseDot} aria-hidden="true" />
            <span>{zeroLabel}</span>
          </p>
        ) : (
          <p className={styles.overline} data-tone={urgency}>
            {label}
          </p>
        )}
        {marketClosed && (
          <span className={styles.badge} data-tone="warning">Market closed</span>
        )}
      </div>
      <div
        className={isZero ? `${styles.countdown} ${styles.countdownZero}` : styles.countdown}
        data-urgency={isZero ? 'negative' : urgency}
        role={isZero ? 'presentation' : 'timer'}
        aria-live="off"
      >
        {['Days', 'Hrs', 'Min', 'Sec'].map((unit, index) => (
          <div key={unit}>
            <strong>{isZero ? '00' : String(values[index]).padStart(2, '0')}</strong>
            <span>{unit}</span>
          </div>
        ))}
      </div>
      {isZero && (
        <div className={styles.countdownProgress} aria-hidden="true">
          <span />
        </div>
      )}
    </div>
  );
}

export function StatCards({ items }) {
  return (
    <dl className={styles.stats}>
      {items.map(([label, value, icon, tone]) => (
        <div className={styles.statCard} key={label} data-tone={tone}>
          <div>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
          {icon && (
            <span className={styles.iconBox} data-tone={tone} aria-hidden="true">
              <Icon name={icon} />
            </span>
          )}
        </div>
      ))}
    </dl>
  );
}

export function FilterBar({ options, value, onChange, label }) {
  return (
    <div className={styles.filters} role="group" aria-label={label}>
      {options.map(([id, text, count]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)}>
          <span>{text}</span>
          {count !== undefined && count !== null && (
            <span className={styles.navCount}>{count}</span>
          )}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, icon = 'trophy', children }) {
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true"><Icon name={icon} /></span>
      <h3 className={styles.emptyTitle}>{title}</h3>
      {description && <p className={styles.emptyDesc}>{description}</p>}
      {children && <div className={styles.emptyActions}>{children}</div>}
    </div>
  );
}

export function ErrorState({ message = "We couldn't load this page.", onRetry }) {
  return (
    <div className={styles.empty} role="alert">
      <span className={styles.iconBox} data-tone="negative"><Icon name="alert" /></span>
      <p>{message}</p>
      {onRetry && (
        <button type="button" className={styles.secondary} onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function ReconnectingBanner({ message = 'Reconnecting…' }) {
  return (
    <p className={styles.notice} data-tone="warning" role="status" aria-live="polite">
      <span className={styles.inline}>
        <span className={styles.spinner} />
        {message}
      </span>
    </p>
  );
}

export function DataTable({ columns, rows, label, leaderboard = false }) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table} data-leaderboard={leaderboard || undefined} aria-label={label}>
        <thead>
          <tr>
            {columns.map(({ label: text, key, desktop }) => (
              <th className={desktop ? styles.desktopColumn : undefined} key={key} scope="col">{text}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ key, cells, mine, tone }) => (
            <tr key={key} data-mine={mine || undefined} data-tone={tone}>
              {columns.map(({ key: column, label: title, desktop }) => (
                <td className={desktop ? styles.desktopColumn : undefined} key={column} data-label={title}>
                  {cells[column]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Dialog({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();
  useEffect(() => {
    const element = ref.current;
    const trigger = document.activeElement;
    if (element && !element.open) {
      element.showModal();
    }
    return () => {
      if (element?.open) element.close();
      if (trigger?.isConnected && !trigger.disabled) trigger.focus();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <div className={styles.dialogHeader}>
        <h2 id={titleId}>{title}</h2>
        <button type="button" className={styles.iconButton} aria-label="Close dialog" onClick={onClose} disabled={busy}>
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Summary({ rows }) {
  return (
    <dl className={styles.summary}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
