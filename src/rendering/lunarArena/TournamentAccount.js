'use client';

import { useState } from 'react';
import { MAX_UNBLOCKS, money, roundMoney, UNBLOCK_FEE } from './arenaData';
import { Icon, Money, StatCards, StatusBadge } from './arenaUi';
import styles from './lunarArena.module.scss';

const credentials = [
  ['Broker', 'FIFO Markets'],
  ['Server', 'FIFO-Demo'],
  ['Login', '10234567'],
  ['Password', 'Demo-Arena-Example'],
];

export function CredentialsBox({ live }) {
  const [showPassword, setShowPassword] = useState(false);
  const [copiedField, setCopiedField] = useState('');
  const [message, setMessage] = useState('');

  async function copy(label, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(label);
      setMessage(label + ' copied.');
      window.setTimeout(() => setCopiedField((current) => (current === label ? '' : current)), 1800);
    } catch {
      setMessage('Clipboard unavailable. You can select the field and copy it manually.');
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="credentials-title">
      <div className={styles.sectionHeading}>
        <h3 id="credentials-title">Your MT5 demo account</h3>
        <span className={styles.preview}>Sample credentials</span>
      </div>
      <dl className={styles.credentials}>
        {credentials.map(([label, value]) => {
          const password = label === 'Password';
          return (
            <div key={label}>
              <div>
                <dt>{label}</dt>
                <dd>{password && !showPassword ? '••••••••' : value}</dd>
              </div>
              <div className={styles.inline}>
                {password && (
                  <button type="button" className={styles.secondary} onClick={() => setShowPassword(!showPassword)}>
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                )}
                {label !== 'Broker' && (
                  <button
                    type="button"
                    className={styles.secondary}
                    onClick={() => copy(label, value)}
                    aria-label={'Copy ' + label.toLowerCase()}
                  >
                    {copiedField === label ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </dl>
      <p>{live ? 'Use your MT5 demo account during the tournament.' : 'Trading opens when the tournament starts.'}</p>
      <p className={styles.copyStatus} role="status">{message}</p>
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

function BlockLevelBar({ equity, limit, baseline }) {
  const close = equity <= limit * 1.05;
  const end = Math.max(baseline * 1.25, equity);
  const position = Math.max(0, Math.min(100, ((equity - limit) / (end - limit)) * 100));

  return (
    <div className={styles.blockMeter}>
      <div>
        <span>Blocked at {money(limit)}</span>
        <span>Now {money(equity, true)}</span>
      </div>
      <div className={styles.meterTrack} aria-hidden="true" data-tone={close ? 'warning' : 'positive'}>
        <span style={{ width: position + '%' }} />
      </div>
      {close && <p data-tone="warning" role="status">Close to your block level</p>}
    </div>
  );
}

export function AccountCard({ entry, tournament, quoteAge, showLogin, onLogin }) {
  const pnl = roundMoney(entry.equity - tournament.demo);
  return (
    <section className={styles.panel}>
      <div className={styles.sectionHeading}>
        <h3>My account</h3>
        <StatusBadge status={entry.status} />
      </div>
      {entry.reopened && (
        <p role="status" className={styles.notice} data-tone="positive">You can trade again.</p>
      )}
      <StatCards items={[
        ['Equity', <Money value={entry.equity} exact />, 'wallet'],
        ['Profit / loss', <Money value={pnl} signed />, 'activity', pnl > 0 ? 'positive' : pnl < 0 ? 'negative' : undefined],
        ['Rank', entry.rank ? '#' + entry.rank + ' of ' + tournament.joined : '—', 'leaderboard', 'gold'],
        ['Unblocks used', entry.unblocks + ' of ' + MAX_UNBLOCKS, 'lock', entry.unblocks > 0 ? 'warning' : undefined],
      ]} />
      <BlockLevelBar equity={entry.equity} limit={entry.block} baseline={tournament.demo} />
      <div className={styles.sectionHeading}>
        {quoteAge > 60 ? (
          <p role="status" data-tone="warning">Waiting for new prices</p>
        ) : (
          <p>Updated {quoteAge} s ago</p>
        )}
        <CredentialsToggle visible={showLogin} onToggle={onLogin} />
      </div>
    </section>
  );
}

export function BlockedCard({ entry, onUnblock }) {
  const remaining = MAX_UNBLOCKS - entry.unblocks;
  const working = entry.status === 'blocking' || entry.status === 'unblocking';

  return (
    <section className={styles.blocked}>
      <div className={styles.sectionHeading}>
        <div className={styles.inline}>
          <Icon name="lock" />
          <h3>Your account is blocked</h3>
        </div>
        <StatusBadge status="blocked" />
      </div>
      <p>Equity fell to <strong>{money(entry.equity, true)}</strong>, below your limit of {money(entry.block)}.</p>
      {working ? (
        <p role="status">
          {entry.status === 'blocking' ? 'Blocking your account and closing open trades…' : 'Unblocking your account…'}
        </p>
      ) : (
        <>
          <p>Open trades were closed and trading is off.</p>
          {remaining > 0 ? (
            <div className={styles.sectionHeading}>
              <p>
                Pay {money(UNBLOCK_FEE)} to continue with {money(entry.equity, true)}. You can do this {remaining} more {remaining === 1 ? 'time' : 'times'}.
              </p>
              <button type="button" className={styles.primary} onClick={onUnblock}>
                Unblock for {money(UNBLOCK_FEE)}
              </button>
            </div>
          ) : (
            <p>You have used all your unblocks. You stay on the leaderboard but can’t win a prize.</p>
          )}
        </>
      )}
    </section>
  );
}
