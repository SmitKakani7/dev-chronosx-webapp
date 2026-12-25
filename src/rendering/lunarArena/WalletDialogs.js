'use client';

import { useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { walletApi } from '@/services/tournamentApi';
import { subscriptionApi } from '@/lib/subscriptionApi';
import {
  DEFAULT_MIN_WITHDRAWAL,
  DEPOSIT_CHAINS,
  formatMoney,
  MIN_DEPOSIT,
  resolveTournamentError,
  WITHDRAW_CURRENCIES,
  WITHDRAW_NETWORKS,
} from '@/lib/tournamentHelpers';
import { Dialog, Summary } from './arenaUi';
import styles from './lunarArena.module.scss';

function isValidMoneyInput(raw) {
  return /^\d+(\.\d{1,2})?$/.test(String(raw ?? '').trim());
}

export function DepositDialog({ onClose, onSubmitted }) {
  const [amount, setAmount] = useState('');
  const [chain, setChain] = useState(DEPOSIT_CHAINS[0].value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lockRef = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (lockRef.current || busy) return;

    const value = Number(amount);
    if (!isValidMoneyInput(amount) || !Number.isFinite(value) || value < MIN_DEPOSIT) {
      setError(`Enter an amount of at least ${formatMoney(MIN_DEPOSIT, true)} with up to two decimal places.`);
      return;
    }

    lockRef.current = true;
    setBusy(true);
    setError('');
    try {
      const data = await walletApi.createDeposit({
        amount: value,
        currency: 'USDT',
        chain,
      });

      const checkoutUrl = subscriptionApi.extractCheckoutUrl(data);

      onSubmitted?.(data);

      if (checkoutUrl && typeof window !== 'undefined') {
        toast.success('Redirecting to secure payment...');
        onClose('deposits');
        window.location.href = checkoutUrl;
        return;
      }

      toast.success('Deposit created. Waiting for confirmation.');
      onClose('deposits');
    } catch (err) {
      const resolved = resolveTournamentError(err);
      setError(resolved.message);
      setBusy(false);
      lockRef.current = false;
    }
  }

  return (
    <Dialog title="Deposit funds" onClose={() => onClose()} busy={busy}>
      <form className={styles.form} onSubmit={handleSubmit}>
        <p>Add USDT to your tournament wallet. Funds are credited only after confirmation.</p>
        <div>
          <label htmlFor="arena-deposit-amount">Amount (USDT)</label>
          <input
            id="arena-deposit-amount"
            type="number"
            inputMode="decimal"
            required
            min={MIN_DEPOSIT}
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            disabled={busy}
          />
        </div>
        <label>
          Network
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
        <p className={styles.notice} data-tone="info">
          Safe Checkout: Your wallet balance is updated only after payment is verified by the gateway.
        </p>
        {error && <p role="alert" className={styles.notice} data-tone="negative">{error}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} onClick={() => onClose()} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={styles.primary} disabled={busy} aria-busy={busy}>
            {busy ? <><span className={styles.spinner} />Creating payment…</> : 'Continue to payment'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function WithdrawDialog({
  available,
  minWithdrawal = DEFAULT_MIN_WITHDRAWAL,
  onClose,
  onSubmitted,
}) {
  const [amount, setAmount] = useState('');
  const [cryptoCurrency, setCryptoCurrency] = useState(WITHDRAW_CURRENCIES[0]);
  const [network, setNetwork] = useState(WITHDRAW_NETWORKS[0]);
  const [walletAddress, setWalletAddress] = useState('');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lockRef = useRef(false);

  const value = Number(amount);
  const cleanAddress = walletAddress.trim();
  const maxBalance = Number.isFinite(Number(available)) ? Number(available) : 0;
  const effectiveMin = Number.isFinite(Number(minWithdrawal)) && Number(minWithdrawal) > 0
    ? Number(minWithdrawal)
    : DEFAULT_MIN_WITHDRAWAL;

  async function handleSubmit(event) {
    event.preventDefault();
    if (lockRef.current || busy) return;

    if (!isValidMoneyInput(amount) || !Number.isFinite(value) || value < effectiveMin) {
      setError(`Enter an amount of at least ${formatMoney(effectiveMin, true)} with up to two decimal places.`);
      return;
    }
    if (value > maxBalance) {
      setError('That amount exceeds your available balance.');
      return;
    }
    if (cleanAddress.length < 10) {
      setError('Enter a valid wallet address (at least 10 characters).');
      return;
    }

    if (!review) {
      setError('');
      setReview(true);
      return;
    }

    lockRef.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await walletApi.createWithdrawal({
        amount: value,
        crypto_currency: cryptoCurrency,
        network,
        wallet_address: cleanAddress,
      });
      toast.success('Withdrawal requested');
      onSubmitted?.(result);
      onClose('withdrawals');
    } catch (err) {
      const resolved = resolveTournamentError(err);
      setError(resolved.message);
      setBusy(false);
      lockRef.current = false;
    }
  }

  return (
    <Dialog title={review ? 'Review withdrawal' : 'Withdraw funds'} onClose={() => onClose()} busy={busy}>
      <form className={styles.form} onSubmit={handleSubmit}>
        {review ? (
          <>
            <Summary rows={[
              ['Amount', `${formatMoney(value, true)} ${cryptoCurrency}`],
              ['Network', `${cryptoCurrency} · ${network}`],
              ['Address', cleanAddress],
            ]} />
            <p className={styles.notice} data-tone="warning">
              Check the address and network. Crypto sent to the wrong address can’t be recovered.
            </p>
          </>
        ) : (
          <>
            <div>
              <label htmlFor="arena-withdraw-amount">Amount (USDT)</label>
              <div className={styles.fieldGroup}>
                <input
                  id="arena-withdraw-amount"
                  type="number"
                  inputMode="decimal"
                  required
                  min={effectiveMin}
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  disabled={busy}
                />
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={() => setAmount(maxBalance.toFixed(2))}
                  disabled={busy || maxBalance <= 0}
                >
                  Max
                </button>
              </div>
              <p style={{ marginTop: '4px', fontSize: '12px' }}>
                Minimum withdrawal {formatMoney(effectiveMin, true)} · Available {formatMoney(maxBalance, true)}
              </p>
            </div>
            <label>
              Currency
              <select value={cryptoCurrency} onChange={(event) => setCryptoCurrency(event.target.value)} disabled={busy}>
                {WITHDRAW_CURRENCIES.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label>
              Network
              <select value={network} onChange={(event) => setNetwork(event.target.value)} disabled={busy}>
                {WITHDRAW_NETWORKS.map((option) => (
                  <option key={option} value={option}>{cryptoCurrency} · {option}</option>
                ))}
              </select>
            </label>
            <div>
              <label htmlFor="arena-withdraw-address">Wallet address</label>
              <input
                id="arena-withdraw-address"
                autoComplete="off"
                spellCheck={false}
                placeholder="Enter your receiving wallet address"
                value={walletAddress}
                onChange={(event) => setWalletAddress(event.target.value)}
                minLength={10}
                required
                disabled={busy}
              />
            </div>
          </>
        )}
        <p className={styles.notice} data-tone="info">
          Safe Checkout: Your wallet balance is updated only after payment is verified by the gateway.
        </p>
        {error && <p role="alert" className={styles.notice} data-tone="negative">{error}</p>}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={review ? () => { setReview(false); setError(''); } : () => onClose()}
            disabled={busy}
          >
            {review ? 'Back' : 'Cancel'}
          </button>
          <button type="submit" className={styles.primary} disabled={busy} aria-busy={busy}>
            {busy ? (
              <><span className={styles.spinner} />Submitting…</>
            ) : review ? 'Request withdrawal' : 'Review withdrawal'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
