'use client';

import { useState } from 'react';
import { toast } from '@/components/toast';
import { MIN_WITHDRAWAL, NETWORKS, money, roundMoney, scheduleDate, tournamentPath, tournaments } from './arenaData';
import { depositPreview, useArenaPreview, withdrawPreview } from './arenaPreview';
import { ArenaLink, DataTable, Dialog, EmptyState, FilterBar, Icon, Money, StatusBadge, Summary } from './arenaUi';
import styles from './lunarArena.module.scss';

const filters = [['all', 'Transactions'], ['Deposit', 'Deposits'], ['Withdrawal', 'Withdrawals']];
const columns = [
  { key: 'date', label: 'Date' },
  { key: 'type', label: 'Type' },
  { key: 'detail', label: 'Details' },
  { key: 'amount', label: 'Amount' },
  { key: 'balance', label: 'Balance' },
];
const addressPatterns = {
  TRC20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  ERC20: /^0x[0-9a-fA-F]{40}$/,
};
const exampleAddresses = {
  TRC20: 'T' + '1'.repeat(33),
  ERC20: '0x' + '1'.repeat(40),
};
const tournamentByTitle = new Map(tournaments.map((t) => [t.title.toLowerCase(), t.id]));

function DepositOrWithdraw({ kind, balance, onClose }) {
  const deposit = kind === 'deposit';
  const [amount, setAmount] = useState('');
  const [network, setNetwork] = useState(NETWORKS[0]);
  const [address, setAddress] = useState('');
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  const value = Number(amount);
  const cleanAddress = address.trim();

  function submit(event) {
    event.preventDefault();
    const minimum = deposit ? 0.01 : MIN_WITHDRAWAL;
    if (!Number.isFinite(value) || roundMoney(value) !== value || value < minimum) {
      setError('Enter an amount of at least ' + money(minimum, true) + ' with up to two decimal places.');
      return;
    }

    if (deposit) {
      depositPreview(value, network);
      onClose('Deposit');
      return;
    }

    if (value > balance) {
      setError('That amount exceeds your available balance.');
      return;
    }
    if (!addressPatterns[network].test(cleanAddress)) {
      setError('Enter a sample address in the ' + network + ' format.');
      return;
    }
    if (!review) {
      setError('');
      setReview(true);
      return;
    }

    try {
      withdrawPreview(value, network, cleanAddress);
      toast.success('Demo withdrawal requested');
      onClose('Withdrawal');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Dialog title={deposit ? 'Deposit funds' : review ? 'Review withdrawal' : 'Withdraw funds'} onClose={onClose}>
      <form className={styles.form} onSubmit={submit}>
        {review ? (
          <>
            <Summary rows={[
              ['Amount', money(value, true)],
              ['Network', 'USDT · ' + network],
              ['Address', cleanAddress],
            ]} />
            <p className={styles.notice} data-tone="warning">
              Check the address and network. Crypto sent to the wrong address can’t be recovered.
            </p>
            <p>This preview submits a demo withdrawal request.</p>
          </>
        ) : (
          <>
            <p>{deposit ? 'Try a simulated USDT deposit using demo funds.' : 'Use a sample address to preview the withdrawal flow.'}</p>
            <div>
              <label htmlFor="arena-wallet-amount">Amount (USD)</label>
              <div className={styles.fieldGroup}>
                <input
                  id="arena-wallet-amount"
                  type="number"
                  inputMode="decimal"
                  required
                  min={deposit ? '0.01' : MIN_WITHDRAWAL}
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                {!deposit && (
                  <button className={styles.secondary} type="button" onClick={() => setAmount(balance.toFixed(2))}>
                    Max
                  </button>
                )}
              </div>
              {!deposit && <p style={{ marginTop: '4px', fontSize: '12px' }}>Minimum withdrawal {money(MIN_WITHDRAWAL, true)}</p>}
            </div>
            <label>
              Network
              <select value={network} onChange={(event) => setNetwork(event.target.value)}>
                {NETWORKS.map((option) => (
                  <option key={option} value={option}>USDT · {option}</option>
                ))}
              </select>
            </label>
            {!deposit && (
              <div>
                <label htmlFor="arena-wallet-address">Wallet address</label>
                <div className={styles.fieldGroup}>
                  <input
                    id="arena-wallet-address"
                    autoComplete="off"
                    spellCheck={false}
                    value={address}
                    onChange={(event) => setAddress(event.target.value)}
                    required
                  />
                  <button type="button" className={styles.secondary} onClick={() => setAddress(exampleAddresses[network])}>
                    Use sample
                  </button>
                </div>
              </div>
            )}
          </>
        )}
        {error && <p role="alert" className={styles.notice} data-tone="negative">{error}</p>}
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondary}
            onClick={review ? () => { setReview(false); setError(''); } : () => onClose()}
          >
            {review ? 'Back' : 'Cancel'}
          </button>
          <button type="submit" className={styles.primary}>
            {deposit ? 'Continue to payment' : review ? 'Request withdrawal' : 'Review withdrawal'}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export default function Wallet() {
  const { balance, transactions } = useArenaPreview();
  const [filter, setFilter] = useState('all');
  const [dialog, setDialog] = useState(null);

  const pending = -transactions
    .filter(({ type, status }) => type === 'Withdrawal' && status === 'pending')
    .reduce((sum, { amount }) => sum + amount, 0) || 0;
  const confirming = transactions.some(({ status }) => status === 'confirming');

  const counts = {
    all: transactions.length,
    Deposit: transactions.filter(({ type }) => type === 'Deposit').length,
    Withdrawal: transactions.filter(({ type }) => type === 'Withdrawal').length,
  };

  const rows = transactions
    .filter(({ type }) => filter === 'all' || type === filter)
    .map((record) => {
      const matchedId = tournamentByTitle.get((record.detail || '').toLowerCase());
      return {
        key: record.id,
        cells: {
          date: typeof record.date === 'number' ? scheduleDate(record.date) : record.date,
          type: <strong>{record.type}</strong>,
          detail: (
            <div className={styles.transactionDetail}>
              {matchedId ? (
                <ArenaLink className={styles.inlineLink} href={tournamentPath(matchedId)}>
                  {record.detail}
                </ArenaLink>
              ) : (
                <span>{record.detail}</span>
              )}
              {record.status && <StatusBadge status={record.status} />}
              {record.hash && <small>Transaction hash {record.hash}</small>}
              {record.reason && <small>{record.reason}</small>}
            </div>
          ),
          amount: <Money value={record.requestedAmount ?? record.amount} signed />,
          balance: <Money value={record.balance} exact />,
        },
      };
    });

  function close(nextFilter) {
    if (typeof nextFilter === 'string') setFilter(nextFilter);
    setDialog(null);
  }

  return (
    <section className={styles.stack} aria-labelledby="wallet-title">
      <div>
        <h2 id="wallet-title">Wallet</h2>
        <p>For tournament fees and prizes. AI credits are separate.</p>
      </div>

      <div className={styles.split}>
        <section className={styles.balanceCard}>
          <div className={styles.sectionHeading}>
            <h3>Available</h3>
            <span className={styles.iconBox}><Icon name="wallet" /></span>
          </div>
          <strong><Money value={balance} exact /></strong>
          <div className={styles.inline}>
            <button className={styles.primary} type="button" onClick={() => setDialog('deposit')}>Deposit</button>
            <button className={styles.secondary} type="button" onClick={() => setDialog('withdraw')}>Withdraw</button>
          </div>
        </section>

        <section className={styles.balanceCard}>
          <div className={styles.sectionHeading}>
            <h3>Pending withdrawal</h3>
            <span className={styles.iconBox}><Icon name="clock" /></span>
          </div>
          <strong><Money value={pending} exact /></strong>
          <p>{pending > 0 ? 'Pending admin approval.' : 'No withdrawals pending right now.'}</p>
        </section>
      </div>

      {confirming && (
        <p className={styles.notice} data-tone="info" role="status">
          <span className={styles.inline}>
            <span className={styles.spinner} />
            Confirming your payment…
          </span>
        </p>
      )}

      <FilterBar
        label="Wallet activity"
        options={filters.map(([id, text]) => [id, text, counts[id]])}
        value={filter}
        onChange={setFilter}
      />

      {rows.length ? (
        <DataTable columns={columns} rows={rows} label="Wallet activity" />
      ) : (
        <EmptyState title="No wallet activity yet." />
      )}

      {dialog && <DepositOrWithdraw kind={dialog} balance={balance} onClose={close} />}
    </section>
  );
}
