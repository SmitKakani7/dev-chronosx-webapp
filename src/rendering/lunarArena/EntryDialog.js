'use client';

import { useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { tournamentApi, walletApi } from '@/services/tournamentApi';
import { subscriptionApi } from '@/lib/subscriptionApi';
import { setArenaWalletAvailable } from '@/hooks/useArenaWallet';
import { dispatchArenaEntriesRefresh, dispatchArenaWalletRefresh } from '@/hooks/useTournamentNotifications';
import {
  ARENA_WALLET,
  DEPOSIT_CHAINS,
  formatFee,
  formatMoney,
  getReservedPlacesRule,
  hasNumber,
  hasReservedPositions,
  isBlockRuleEnabled,
  isFreeFee,
  previewBlockLevel,
  resolveTournamentError,
} from '@/lib/tournamentHelpers';
import { ArenaLink, Dialog, Summary } from './arenaUi';
import { useCommunityGateContext, ARENA_CHANNEL_SLUG } from '@/context/CommunityGateContext';
import styles from './lunarArena.module.scss';

export default function EntryDialog({
  kind,
  tournament,
  entry,
  balance,
  walletLoaded,
  onClose,
  onSuccess,
  onRefetch,
}) {
  const { requireCommunityAccess } = useCommunityGateContext();
  const [accepted, setAccepted] = useState(false);
  const [chain, setChain] = useState(DEPOSIT_CHAINS[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [forceAddFunds, setForceAddFunds] = useState(false);
  const [startingBalance] = useState(hasNumber(balance) ? Number(balance) : 0);
  const lockRef = useRef(false);

  const isJoin = kind === 'join';
  const fee = Number(isJoin ? tournament.entry_fee : tournament.unblock_fee);
  const isFree = fee <= 0;
  const visibleBalance = busy ? startingBalance : (hasNumber(balance) ? Number(balance) : 0);
  const shortfall = fee - visibleBalance;
  const canPay = isFree || (!forceAddFunds && (!walletLoaded || shortfall <= 0));
  const needsCryptoPay = !isFree && !canPay;
  const blockEnabled = isBlockRuleEnabled(tournament);
  const blockThreshold = blockEnabled
    ? previewBlockLevel(tournament.demo_balance, tournament.block_percent)
    : null;
  const unblocksLeftNow = hasNumber(entry?.unblocks_left)
    ? Number(entry.unblocks_left)
    : Math.max(0, Number(tournament.max_unblocks ?? 0) - Number(entry?.unblocks_used ?? 0));
  const unblocksLeftAfter = Math.max(0, unblocksLeftNow - 1);

  async function handleSubmit(event) {
    event.preventDefault();
    if (lockRef.current || busy || (isJoin && !accepted)) return;

    if (isJoin) {
      const allowed = await requireCommunityAccess(undefined, {
        requiredSlug: ARENA_CHANNEL_SLUG,
        featureName: 'Lunar Arena',
      });
      if (!allowed) {
        onClose();
        return;
      }
    }

    lockRef.current = true;
    setBusy(true);
    setError('');
    try {
      // 5.7 Direct crypto payment when wallet balance is insufficient (no amount sent)
      if (needsCryptoPay) {
        const payment = await walletApi.createDirectFeeDeposit({
          purpose: isJoin ? 'tournament_entry' : 'tournament_unblock',
          tournament_id: isJoin ? tournament.id : undefined,
          entry_id: !isJoin ? entry.id : undefined,
          currency: 'USDT',
          chain,
        });
        const checkoutUrl = subscriptionApi.extractCheckoutUrl(payment);
        if (checkoutUrl && typeof window !== 'undefined') {
          toast.success('Redirecting to secure payment...');
          onClose();
          window.location.href = checkoutUrl;
          return;
        }
        setError('Unable to open the payment page. Please try again or add funds to your wallet.');
        setBusy(false);
        lockRef.current = false;
        return;
      }

      const result = isJoin
        ? await tournamentApi.enterTournament(tournament.id)
        : await tournamentApi.unblockEntry(entry.id);

      if (hasNumber(result?.wallet_available)) {
        setArenaWalletAvailable(result.wallet_available);
      }
      dispatchArenaWalletRefresh();
      dispatchArenaEntriesRefresh();

      if (isJoin) {
        toast.success(`Creating your demo account for ${tournament.title}`);
      } else if (result?.unblock_pending) {
        toast.info('Payment received. Your new account will be ready shortly.');
      } else {
        toast.success('Your new account is ready');
      }

      await onSuccess?.(result, kind);
      onClose();
    } catch (err) {
      const resolved = resolveTournamentError(err);
      if (resolved.action === 'add_funds') {
        setForceAddFunds(true);
        setError(resolved.message);
        setBusy(false);
        lockRef.current = false;
        return;
      }
      if (resolved.action === 'open_entry') {
        toast.info(resolved.message);
        await onRefetch?.();
        onClose();
        return;
      }
      if (resolved.action === 'refetch') {
        onRefetch?.();
      }
      setError(resolved.message);
      setBusy(false);
      lockRef.current = false;
    }
  }

  const rows = [
    [isJoin ? 'Entry fee' : 'Unblock fee', formatFee(fee, true)],
    ...(isFree ? [] : [['Your wallet', walletLoaded ? formatMoney(visibleBalance, true) : 'Loading…']]),
  ];

  if (isJoin && !isFree && walletLoaded && canPay) {
    rows.push(['Wallet after joining', formatMoney(Math.max(0, visibleBalance - fee), true)]);
  }
  if (!isJoin) {
    rows.push(
      ['New demo balance', formatMoney(tournament.demo_balance, true)],
      ['Block level', blockThreshold !== null ? formatMoney(blockThreshold, true) : '—'],
      ['Unblocks left after this', unblocksLeftAfter],
    );
  }

  return (
    <Dialog
      title={isJoin ? `Join ${tournament.title}` : 'Get a new demo account'}
      onClose={onClose}
      busy={busy}
    >
      <form className={styles.form} onSubmit={handleSubmit}>
        <Summary rows={rows} />
        {isJoin ? (
          <>
            <ul className={styles.dialogRules}>
              <li>
                You get a demo account with <strong>{formatMoney(tournament.demo_balance)}</strong>
                {tournament.leverage ? <> (<strong>1:{tournament.leverage}</strong> leverage)</> : ''}.
              </li>
              {blockEnabled ? (
                <>
                  {blockThreshold !== null && hasNumber(tournament.block_percent) && (
                    <li>
                      If your equity falls to <strong>{formatMoney(blockThreshold)}</strong> ({tournament.block_percent}% loss), your account is blocked and open trades are closed.
                    </li>
                  )}
                  <li>
                    {Number(tournament.max_unblocks) > 0
                      ? isFreeFee(tournament.unblock_fee)
                        ? <>You can get a new demo account with the full <strong>{formatMoney(tournament.demo_balance)}</strong> balance for free, up to {tournament.max_unblocks} times.</>
                        : <>You can pay <strong>{formatMoney(tournament.unblock_fee)}</strong> to get a new demo account with the full <strong>{formatMoney(tournament.demo_balance)}</strong> balance, up to {tournament.max_unblocks} times.</>
                      : 'Blocked accounts cannot be unblocked in this tournament.'}
                  </li>
                  <li>Blocked accounts stay on the leaderboard and still count for the prizes.</li>
                </>
              ) : (
                <li>No block rule: your account stays open until the end.</li>
              )}
            </ul>
            {hasReservedPositions(tournament) && (
              <p className={styles.notice} data-tone="info">
                {getReservedPlacesRule(tournament.reserved_positions)}
              </p>
            )}
            <label className={styles.checkbox}>
              <input
                type="checkbox"
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                disabled={busy}
              />
              <span>
                I understand and accept the tournament rules and{' '}
                <ArenaLink
                  className={styles.inlineLink}
                  href="/terms-and-conditions"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(event) => event.stopPropagation()}
                >
                  Terms and Conditions
                </ArenaLink>
              </span>
            </label>
          </>
        ) : (
          <p>
            You will receive a new MT5 demo account with the full {formatMoney(tournament.demo_balance)} balance.
            From then on, only the new account counts and your MT5 login and password will change.
          </p>
        )}

        {needsCryptoPay && (
          <>
            {walletLoaded && !error && (
              <p className={styles.notice} data-tone="warning">
                You need {formatMoney(Math.max(0, shortfall), true)} more. Pay directly with crypto or add funds to your wallet.
              </p>
            )}
            <label>
              Pay with crypto (USDT network)
              <select
                value={chain}
                onChange={(event) => setChain(event.target.value)}
                disabled={busy}
              >
                {DEPOSIT_CHAINS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {error && <p className={styles.notice} data-tone="negative" role="alert">{error}</p>}

        <div className={styles.actions}>
          <button className={styles.secondary} type="button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          {needsCryptoPay && (
            <ArenaLink className={styles.secondary} href={ARENA_WALLET}>Add funds</ArenaLink>
          )}
          <button
            className={styles.primary}
            type="submit"
            disabled={busy || (isJoin && !accepted)}
            aria-busy={busy}
          >
            {busy ? (
              <><span className={styles.spinner} />{needsCryptoPay ? 'Redirecting…' : isJoin ? 'Joining…' : 'Creating account…'}</>
            ) : needsCryptoPay ? (
              `Pay ${formatMoney(fee)} with crypto`
            ) : isFree ? (
              isJoin ? 'Join for free' : 'Get new account'
            ) : (
              `Pay ${formatMoney(fee)}`
            )}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
