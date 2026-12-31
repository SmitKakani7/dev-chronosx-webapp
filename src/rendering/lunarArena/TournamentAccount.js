'use client';

import { useEffect, useState } from 'react';
import { tournamentApi } from '@/services/tournamentApi';
import {
  arePlacementsPending,
  formatLocalDate,
  formatMoney,
  hasNumber,
  isBlockRuleEnabled,
  isFreeFee,
  normalizeStatus,
  resolveTournamentError,
  secondsSince,
  STALE_EQUITY_SECONDS,
} from '@/lib/tournamentHelpers';
import { Icon, Money, PnlValue, StatCards, StatusBadge } from './arenaUi';
import styles from './lunarArena.module.scss';

export function CredentialsBox({ entryId, live, credentialsVersion = 0, statusText, headerActions }) {
  const [meta, setMeta] = useState({ login: null, server: null, platform: null, loading: true, error: '' });
  const [password, setPassword] = useState(null);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [message, setMessage] = useState('');

  // Load non-sensitive metadata on mount and re-fetch when credentialsVersion increments (after unblock).
  // Never cache or persist password in localStorage/sessionStorage/global state.
  useEffect(() => {
    let active = true;
    setPassword(null);
    setShowPassword(false);
    setMeta({ login: null, server: null, platform: null, loading: true, error: '' });

    tournamentApi
      .getEntryCredentials(entryId)
      .then((data) => {
        if (!active) return;
        setMeta({
          login: data?.login ?? null,
          server: data?.server ?? null,
          platform: data?.platform || 'MT5',
          loading: false,
          error: '',
        });
      })
      .catch((err) => {
        if (!active) return;
        const resolved = resolveTournamentError(err);
        setMeta({
          login: null,
          server: null,
          platform: null,
          loading: false,
          error: resolved.message,
        });
      });

    return () => {
      active = false;
      setPassword(null);
    };
  }, [entryId, credentialsVersion]);

  async function fetchPasswordOnDemand() {
    setLoadingPassword(true);
    setMessage('');
    try {
      const data = await tournamentApi.getEntryCredentials(entryId);
      const fetched = data?.password ?? '';
      setMeta((prev) => ({
        ...prev,
        login: data?.login ?? prev.login,
        server: data?.server ?? prev.server,
        platform: data?.platform || prev.platform || 'MT5',
      }));
      return fetched;
    } catch (err) {
      const resolved = resolveTournamentError(err);
      setMessage(resolved.message);
      return null;
    } finally {
      setLoadingPassword(false);
    }
  }

  async function handleTogglePassword() {
    if (showPassword) {
      setShowPassword(false);
      setPassword(null);
      return;
    }
    const fetched = await fetchPasswordOnDemand();
    if (fetched !== null) {
      setPassword(fetched);
      setShowPassword(true);
    }
  }

  async function handleCopy(label, value, isPasswordField = false) {
    let textToCopy = value;
    if (isPasswordField && !textToCopy) {
      textToCopy = await fetchPasswordOnDemand();
      if (!textToCopy) return;
    }
    try {
      await navigator.clipboard.writeText(String(textToCopy));
      setCopiedField(label);
      setMessage(`${label} copied.`);
      window.setTimeout(() => setCopiedField((curr) => (curr === label ? '' : curr)), 1800);
    } catch {
      setMessage('Clipboard unavailable. Select the value and copy it manually.');
    }
  }

  const rows = [
    ['Platform', meta.platform || 'MT5', false],
    ['Server', meta.server || '—', Boolean(meta.server)],
    ['Login', meta.login ? String(meta.login) : '—', Boolean(meta.login)],
    ['Password', showPassword && password !== null ? password : '••••••••', true],
  ];

  return (
    <section className={styles.panel} aria-labelledby="credentials-title">
      <div className={styles.sectionHeading}>
        <div>
          <h3 id="credentials-title">Your MT5 demo account</h3>
          {statusText && <p>{statusText}</p>}
        </div>
        <div className={styles.inline}>
          {meta.loading && <span className={styles.spinner} aria-label="Loading credentials" />}
          {headerActions}
        </div>
      </div>

      {meta.error ? (
        <p className={styles.notice} data-tone="negative" role="alert">{meta.error}</p>
      ) : (
        <dl className={styles.credentials}>
          {rows.map(([label, value, copyable]) => {
            const isPassword = label === 'Password';
            return (
              <div key={label}>
                <div>
                  <dt>{label}</dt>
                  <dd>{meta.loading && !isPassword ? 'Loading…' : value}</dd>
                </div>
                <div className={styles.inline}>
                  {isPassword && (
                    <button
                      type="button"
                      className={styles.secondary}
                      onClick={handleTogglePassword}
                      disabled={loadingPassword}
                    >
                      {loadingPassword ? 'Loading…' : showPassword ? 'Hide' : 'Show'}
                    </button>
                  )}
                  {copyable && (
                    <button
                      type="button"
                      className={styles.secondary}
                      onClick={() => handleCopy(label, isPassword ? password : value, isPassword)}
                      disabled={isPassword ? loadingPassword : meta.loading}
                      aria-label={`Copy ${label.toLowerCase()}`}
                    >
                      {copiedField === label ? 'Copied' : 'Copy'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </dl>
      )}
      <p>
        {live
          ? 'Use your current MT5 demo account during the tournament. Credentials change after a paid unblock.'
          : 'Trading opens when the tournament starts.'}
      </p>
      <p className={styles.copyStatus} role="status">{message}</p>
    </section>
  );
}

function formatUnlockCountdown(ms) {
  const seconds = Math.max(0, Math.ceil((ms || 0) / 1000));
  const days = Math.floor(seconds / 86400);
  const hrs = Math.floor(seconds / 3600) % 24;
  const mins = Math.floor(seconds / 60) % 60;
  const secs = seconds % 60;
  if (days > 0) {
    return `${days}d ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

/** Blurred placeholder shown before the 5-minute unlock window; never fetches /credentials. */
export function LockedCredentialsBox({ unlockInMs, unlockAtIso, statusText }) {
  const placeholders = [
    ['Platform', 'MT5'],
    ['Server', 'DEMO-Server'],
    ['Login', '000000'],
    ['Password', '••••••••••'],
  ];

  return (
    <section className={styles.panel} aria-labelledby="locked-credentials-title">
      <div className={styles.credentialsHeader}>
        <div className={styles.credentialsTitleGroup}>
          <h3 id="locked-credentials-title">Your MT5 demo account</h3>
          {statusText && <p>{statusText}</p>}
        </div>
        <div className={styles.credentialsBadges}>
          <span className={`${styles.credentialsTag} ${styles.credentialsTagSuccess}`}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            <span>You’re in</span>
          </span>
          <span className={`${styles.credentialsTag} ${styles.credentialsTagInfo}`}>
            <Icon name="lock" />
            <span>Unlocks 5 min before start</span>
          </span>
        </div>
      </div>

      <div className={styles.credentialsLockedWrap}>
        <dl className={`${styles.credentials} ${styles.credentialsBlurred}`} aria-hidden="true">
          {placeholders.map(([label, value]) => (
            <div key={label}>
              <div>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
              <div className={styles.inline}>
                {label === 'Password' && (
                  <span className={styles.secondary}>Show</span>
                )}
                {label !== 'Platform' && (
                  <span className={styles.secondary}>Copy</span>
                )}
              </div>
            </div>
          ))}
        </dl>

        <div className={styles.credentialsOverlay} role="status" aria-live="off">
          <div className={styles.credentialsOverlayCard}>
            <span className={styles.credentialsLockIcon} aria-hidden="true">
              <Icon name="lock" />
            </span>
            <strong>MT5 credentials are locked</strong>
            <p>Your login details will unlock automatically 5 minutes before the tournament starts.</p>
            <div className={styles.credentialsUnlockMeta}>
              <Icon name="clock" />
              <span>Unlocks in {formatUnlockCountdown(unlockInMs)}</span>
              {unlockAtIso && (
                <>
                  <span className={styles.credentialsMetaSep} aria-hidden="true" />
                  <span className={styles.credentialsMetaDate}>{formatLocalDate(unlockAtIso)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CredentialsToggle({ visible, onToggle }) {
  return (
    <button type="button" className={styles.secondary} aria-expanded={visible} onClick={onToggle}>
      {visible ? 'Hide MT5 login' : 'Show MT5 login'}
    </button>
  );
}

function BlockLevelBar({ equity, blockLevel, baseline }) {
  if (!hasNumber(equity) || !hasNumber(blockLevel)) return null;
  const eq = Number(equity);
  const limit = Number(blockLevel);
  const base = hasNumber(baseline) ? Number(baseline) : Math.max(eq, limit * 1.25);
  const close = eq <= limit * 1.05;
  const ceiling = Math.max(base * 1.25, eq, limit + 1);
  const position = Math.max(0, Math.min(100, ((eq - limit) / (ceiling - limit)) * 100));

  return (
    <div className={styles.blockMeter}>
      <div>
        <span>Blocked at {formatMoney(limit, true)}</span>
        <span>Now {formatMoney(eq, true)}</span>
      </div>
      <div className={styles.meterTrack} aria-hidden="true" data-tone={close ? 'warning' : 'positive'}>
        <span style={{ width: `${position}%` }} />
      </div>
      {close && <p data-tone="warning" role="status">Close to your block level</p>}
    </div>
  );
}

export function AccountCard({ entry, tournament, serverOffsetMs = 0, showLogin, onLogin, reopenedMessage }) {
  const [, forceTick] = useState(0);

  useEffect(() => {
    if (!entry?.equity_at) return undefined;
    const timer = window.setInterval(() => forceTick((n) => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [entry?.equity_at]);

  const quoteAge = secondsSince(entry?.equity_at, serverOffsetMs);
  const pnl = hasNumber(entry?.pnl) ? Number(entry.pnl) : null;
  const blockEnabled = isBlockRuleEnabled(tournament);
  const placementsPending = arePlacementsPending(tournament);
  const rankDisplay = entry?.rank
    ? `#${entry.rank}${tournament.entries_count ? ` of ${tournament.entries_count}` : ''}`
    : '—';

  const accountStats = [
    ['Equity', <Money value={entry.equity} exact />, 'wallet'],
    ['Profit / loss', <PnlValue pnl={entry.pnl} pnlPercent={entry.pnl_percent} />, 'activity', pnl > 0 ? 'positive' : pnl < 0 ? 'negative' : undefined],
    ['Rank', rankDisplay, 'leaderboard', 'gold'],
    ...(blockEnabled
      ? [['Unblocks used', `${entry.unblocks_used ?? 0} of ${tournament.max_unblocks ?? 0}`, 'lock', (entry.unblocks_used ?? 0) > 0 ? 'warning' : undefined]]
      : []),
  ];

  return (
    <section className={styles.panel}>
      <div className={styles.sectionHeading}>
        <h3>My account</h3>
        <div className={styles.inline}>
          {entry.trading_locked && <StatusBadge status="TRADING_LOCKED" />}
          <StatusBadge status={entry.status} />
        </div>
      </div>

      {entry.trading_locked && (
        <p role="status" className={styles.notice} data-tone="warning">
          Trading is paused on your account while it is under review. Your rank is preserved until the hold is removed.
        </p>
      )}

      {reopenedMessage && (
        <p role="status" className={styles.notice} data-tone="positive">{reopenedMessage}</p>
      )}

      <StatCards items={accountStats} />

      {placementsPending && (
        <p className={styles.notice} data-tone="info" role="status">
          Prize: decided when the tournament ends.
        </p>
      )}

      {blockEnabled && (
        <BlockLevelBar
          equity={entry.equity}
          blockLevel={entry.block_level}
          baseline={tournament.demo_balance}
        />
      )}

      <div className={styles.sectionHeading}>
        {quoteAge === null ? (
          <p>Waiting for equity update</p>
        ) : quoteAge > STALE_EQUITY_SECONDS ? (
          <p role="status" data-tone="warning">Waiting for new prices</p>
        ) : (
          <p>Updated {quoteAge} s ago</p>
        )}
        <CredentialsToggle visible={showLogin} onToggle={onLogin} />
      </div>
    </section>
  );
}

export function BlockedCard({ entry, tournament, onUnblock }) {
  const status = normalizeStatus(entry?.status);
  const isBlocking = status === 'BLOCKING';
  const isPendingNewAccount = Boolean(entry?.unblock_pending);
  const isLocked = Boolean(entry?.trading_locked);
  const unblocksLeft = hasNumber(entry?.unblocks_left)
    ? Number(entry.unblocks_left)
    : Math.max(0, Number(tournament.max_unblocks ?? 0) - Number(entry?.unblocks_used ?? 0));
  const canUnblock = Boolean(entry?.can_unblock) && !isLocked && !isPendingNewAccount && unblocksLeft > 0;

  return (
    <section className={styles.blocked} role="region" aria-live="polite" aria-label="Account blocked">
      <div className={styles.sectionHeading}>
        <div className={styles.inline}>
          <Icon name="lock" />
          <h3>Your account is blocked</h3>
        </div>
        <div className={styles.inline}>
          {isLocked && <StatusBadge status="TRADING_LOCKED" />}
          <StatusBadge status={entry.status} />
        </div>
      </div>

      <p>
        Equity fell to <strong>{formatMoney(entry.equity, true)}</strong>
        {hasNumber(entry.block_level) ? `, at or below your limit of ${formatMoney(entry.block_level, true)}.` : '.'}
        {entry.blocked_at ? ` (${formatLocalDate(entry.blocked_at)})` : ''}
      </p>

      {isPendingNewAccount ? (
        <p role="status">
          <span className={styles.inline}>
            <span className={styles.spinner} />
            Payment received. Your new demo account will be ready shortly…
          </span>
        </p>
      ) : isBlocking ? (
        <p role="status">
          <span className={styles.inline}>
            <span className={styles.spinner} />
            Account blocked, closing open trades…
          </span>
        </p>
      ) : isLocked ? (
        <p role="status" data-tone="warning">
          Trading is paused on your account while it is under review. You can’t buy a new account until the hold is removed.
        </p>
      ) : (
        <>
          <p>Your account is blocked. Your result stays on the leaderboard and still counts for the prizes. Open trades were closed and trading is off.</p>
          {canUnblock ? (
            <div className={styles.sectionHeading}>
              <p>
                {isFreeFee(tournament.unblock_fee) ? (
                  <>Get a new demo account with <strong>{formatMoney(tournament.demo_balance)}</strong> for free.</>
                ) : (
                  <>Pay {formatMoney(tournament.unblock_fee)} to get a new demo account with <strong>{formatMoney(tournament.demo_balance)}</strong>.</>
                )}{' '}
                You have {unblocksLeft} {unblocksLeft === 1 ? 'unblock' : 'unblocks'} left.
              </p>
              <button type="button" className={styles.primary} onClick={onUnblock}>
                {isFreeFee(tournament.unblock_fee)
                  ? 'Get free new account'
                  : `New account for ${formatMoney(tournament.unblock_fee)}`}
              </button>
            </div>
          ) : (
            <p>You have used all your unblocks for this tournament.</p>
          )}
        </>
      )}
    </section>
  );
}
