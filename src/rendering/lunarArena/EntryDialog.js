'use client';

import { useState } from 'react';
import { toast } from '@/components/toast';
import { ARENA_WALLET, blockLevel, BLOCK_PERCENT, MAX_UNBLOCKS, money, UNBLOCK_FEE } from './arenaData';
import { joinPreview, unblockPreview } from './arenaPreview';
import { ArenaLink, Dialog, Summary } from './arenaUi';
import styles from './lunarArena.module.scss';

export default function EntryDialog({ kind, tournament, entry, balance, onClose }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [startingBalance] = useState(balance);
  const join = kind === 'join';
  const fee = join ? tournament.fee : UNBLOCK_FEE;
  const visibleBalance = busy ? startingBalance : balance;
  const shortfall = fee - visibleBalance;
  const canPay = shortfall <= 0;

  async function submit(event) {
    event.preventDefault();
    if (busy || !canPay || (join && !accepted)) return;
    setBusy(true);
    setError('');
    try {
      if (join) await joinPreview(tournament);
      else await unblockPreview(tournament);
      toast.success(join ? 'You joined ' + tournament.title : 'You can trade again');
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const rows = [[join ? 'Entry fee' : 'Unblock fee', money(fee, true)], ['Your wallet', money(visibleBalance, true)]];
  if (join && canPay) rows.push(['Wallet after joining', money(visibleBalance - fee, true)]);
  if (!join) rows.push(
    ['You continue with', money(entry.equity, true)],
    ['New block level', money(blockLevel(entry.equity), true)],
    ['Unblocks left after this', MAX_UNBLOCKS - entry.unblocks - 1],
  );

  return <Dialog title={join ? 'Join ' + tournament.title : 'Unblock your account'} onClose={onClose} busy={busy}>
    <form className={styles.form} onSubmit={submit}>
      <Summary rows={rows} />
      {join ? <>
        <p>You get an MT5 demo account with {money(tournament.demo)}.</p>
        <p>If your equity falls to {money(blockLevel(tournament.demo))} ({BLOCK_PERCENT}% loss), your account is blocked and open trades are closed. You can pay {money(UNBLOCK_FEE)} to continue with the remaining balance up to {MAX_UNBLOCKS} times. Accounts still blocked at the end are ineligible for prizes.</p>
        <label className={styles.checkbox}>
          <input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} disabled={busy} />
          I understand and accept the rules
        </label>
      </> : <p>Your demo balance stays at {money(entry.equity, true)}. Ranking still uses your original {money(tournament.demo)} balance.</p>}
      {!canPay && <p className={styles.notice} data-tone="warning">You need {money(shortfall, true)} more.</p>}
      {error && <p className={styles.notice} data-tone="negative" role="alert">{error}</p>}
      <div className={styles.actions}>
        <button className={styles.secondary} type="button" disabled={busy} onClick={onClose}>Cancel</button>
        {canPay ? <button className={styles.primary} type="submit" disabled={busy || (join && !accepted)} aria-busy={busy}>
          {busy ? <><span className={styles.spinner} />{join ? 'Creating account…' : 'Unblocking…'}</> : 'Pay ' + money(fee)}
        </button> : <ArenaLink className={styles.primary} href={ARENA_WALLET}>Add funds</ArenaLink>}
      </div>
    </form>
  </Dialog>;
}
