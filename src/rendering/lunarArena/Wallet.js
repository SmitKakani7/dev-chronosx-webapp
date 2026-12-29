'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { walletApi } from '@/services/tournamentApi';
import { subscriptionApi } from '@/lib/subscriptionApi';
import { useArenaWallet } from '@/hooks/useArenaWallet';
import { useTournamentNotifications } from '@/hooks/useTournamentNotifications';
import {
  DEPOSIT_POLL_MS,
  DEPOSIT_PURPOSES,
  extractList,
  formatLocalDate,
  formatSignedMoney,
  formatWalletTxDescription,
  formatWalletTxLabel,
  hasNumber,
  isCompletedDepositStatus,
  isTerminalDepositStatus,
  normalizeStatus,
  WALLET_TX_TYPES,
} from '@/lib/tournamentHelpers';
import {
  DataTable,
  EmptyState,
  ErrorState,
  FilterBar,
  Icon,
  Money,
  ReconnectingBanner,
  StatusBadge,
} from './arenaUi';
import { DepositDialog, WithdrawDialog } from './WalletDialogs';
import styles from './lunarArena.module.scss';

const TABS = [
  ['transactions', 'Transactions'],
  ['deposits', 'Deposits'],
  ['withdrawals', 'Withdrawals'],
];

const TX_COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'type', label: 'Type' },
  { key: 'detail', label: 'Details' },
  { key: 'amount', label: 'Amount' },
  { key: 'balance', label: 'Balance' },
];

const DEPOSIT_COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'network', label: 'Network' },
  { key: 'status', label: 'Status' },
  { key: 'amount', label: 'Amount' },
];

const WITHDRAW_COLUMNS = [
  { key: 'date', label: 'Date' },
  { key: 'network', label: 'Network' },
  { key: 'address', label: 'Address / Details' },
  { key: 'status', label: 'Status' },
  { key: 'amount', label: 'Amount' },
];

function formatTxType(type) {
  return formatWalletTxLabel(type);
}

export default function Wallet({ embedded = false } = {}) {
  const {
    available,
    pending_withdrawal: pendingWithdrawal,
    min_withdrawal: minWithdrawal,
    currency,
    loaded: walletLoaded,
    refetch: refetchWallet,
  } = useArenaWallet();

  const [tab, setTab] = useState('transactions');
  const [txType, setTxType] = useState('');
  const [depositPurpose, setDepositPurpose] = useState('');
  const [dialog, setDialog] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [deposits, setDeposits] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reconnecting, setReconnecting] = useState(false);
  const [awaitingPaymentConfirm, setAwaitingPaymentConfirm] = useState(false);
  const [paymentFailure, setPaymentFailure] = useState('');
  const pollTimerRef = useRef(null);
  const hasLoadedOnceRef = useRef(false);
  const awaitingRef = useRef(false);
  const returningOrderIdRef = useRef(null);

  useEffect(() => {
    awaitingRef.current = awaitingPaymentConfirm;
  }, [awaitingPaymentConfirm]);

  const fetchAllWalletData = useCallback(async ({ silent = false, typeFilter = txType, purposeFilter = depositPurpose } = {}) => {
    if (!silent && !hasLoadedOnceRef.current) setLoading(true);
    try {
      const [, txRes, depRes, wdRes] = await Promise.allSettled([
        refetchWallet(),
        walletApi.getTransactions({ type: typeFilter || undefined, page: 1, limit: 50 }),
        walletApi.getDeposits({ purpose: purposeFilter || undefined, page: 1, limit: 50 }),
        walletApi.getWithdrawals({ page: 1, limit: 50 }),
      ]);

      const anyOk = txRes.status === 'fulfilled' || depRes.status === 'fulfilled' || wdRes.status === 'fulfilled';
      if (txRes.status === 'fulfilled') {
        setTransactions(extractList(txRes.value, ['items']));
      }
      if (depRes.status === 'fulfilled') {
        const list = extractList(depRes.value, ['items']);
        setDeposits(list);
        const targetOrderId = returningOrderIdRef.current;
        const targetDeposit = targetOrderId
          ? list.find((d) => String(d.order_id) === String(targetOrderId) || String(d.id) === String(targetOrderId))
          : null;
        const hasPendingDeposit = list.some((d) => !isTerminalDepositStatus(d.status));
        if (awaitingRef.current) {
          const confirmed = targetDeposit
            ? isCompletedDepositStatus(targetDeposit.status)
            : !hasPendingDeposit && list.some((d) => isCompletedDepositStatus(d.status));
          if (confirmed) {
            setAwaitingPaymentConfirm(false);
            returningOrderIdRef.current = null;
            toast.success('Deposit confirmed! Your wallet balance has been updated.');
          } else if (targetDeposit && isTerminalDepositStatus(targetDeposit.status)) {
            setAwaitingPaymentConfirm(false);
            returningOrderIdRef.current = null;
            setPaymentFailure('Payment was not completed. Your wallet balance is unchanged.');
          }
        }
      }
      if (wdRes.status === 'fulfilled') {
        setWithdrawals(extractList(wdRes.value, ['withdrawals', 'items']));
      }

      if (anyOk) {
        hasLoadedOnceRef.current = true;
        setError('');
        setReconnecting(false);
      } else {
        const errMsg =
          txRes.reason?.data?.message ||
          depRes.reason?.data?.message ||
          wdRes.reason?.data?.message ||
          "We couldn't load your wallet.";
        if (hasLoadedOnceRef.current) setReconnecting(true);
        else setError(errMsg);
      }
    } finally {
      setLoading(false);
    }
  }, [refetchWallet, txType, depositPurpose]);

  // Handle Cregis gateway return params via GET /deposit/{id}/status (5.8)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('payment_status');
    const depositId = params.get('deposit_id');
    const orderId = params.get('order_id') || params.get('orderId');
    const reasonParam = params.get('reason') || params.get('error');
    const depositRef = depositId || orderId;
    if (!statusParam && !depositRef) return;

    if (statusParam === 'success' || (depositRef && statusParam !== 'failed')) {
      returningOrderIdRef.current = depositRef || null;
      setAwaitingPaymentConfirm(true);
      setPaymentFailure('');
      setTab('deposits');
      if (orderId && statusParam) {
        subscriptionApi.verifyPaymentReturn(orderId, 'success');
      }
      if (depositRef) {
        walletApi
          .getDepositStatus(depositRef)
          .then((statusData) => {
            const st = normalizeStatus(statusData?.status);
            if (st === 'PAID') {
              setAwaitingPaymentConfirm(false);
              returningOrderIdRef.current = null;
              toast.success('Deposit confirmed! Your wallet balance has been updated.');
              fetchAllWalletData({ silent: true });
            } else if (st === 'FAILED' || st === 'EXPIRED') {
              setAwaitingPaymentConfirm(false);
              returningOrderIdRef.current = null;
              setPaymentFailure(statusData?.result_message || 'Payment was not completed. Your wallet balance is unchanged.');
            }
          })
          .catch(() => {
            /* Fall back to /wallet/deposits polling */
          });
      }
      toast.info('Confirming your payment…');
    } else if (statusParam === 'failed') {
      returningOrderIdRef.current = null;
      setAwaitingPaymentConfirm(false);
      if (orderId) {
        subscriptionApi.verifyPaymentReturn(orderId, 'failed', reasonParam || 'cancelled');
      }
      const message =
        reasonParam === 'cancelled'
          ? 'The payment session was cancelled or timed out. Your wallet balance is unchanged.'
          : reasonParam || 'Your payment was not completed. No funds were added.';
      setPaymentFailure(message);
      setTab('deposits');
      toast.error('Payment was cancelled or incomplete.');
    }

    const cleanUrl = new URL(window.location.href);
    ['payment_status', 'deposit_id', 'order_id', 'orderId', 'reason', 'error', 'purpose'].forEach((key) =>
      cleanUrl.searchParams.delete(key)
    );
    window.history.replaceState({}, '', cleanUrl.toString());
  }, [fetchAllWalletData]);

  useEffect(() => {
    fetchAllWalletData({ typeFilter: txType, purposeFilter: depositPurpose });
  }, [fetchAllWalletData, txType, depositPurpose]);

  const hasActiveDeposit = awaitingPaymentConfirm || deposits.some((d) => !isTerminalDepositStatus(d.status));

  useEffect(() => {
    if (!hasActiveDeposit) {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      return undefined;
    }

    pollTimerRef.current = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      walletApi
        .getDeposits({ purpose: depositPurpose || undefined, page: 1, limit: 50 })
        .then((res) => {
          const list = extractList(res, ['items']);
          setDeposits(list);
          setReconnecting(false);
          const stillPending = list.some((d) => !isTerminalDepositStatus(d.status));
          if (!stillPending) {
            setAwaitingPaymentConfirm(false);
            fetchAllWalletData({ silent: true });
          }
        })
        .catch(() => setReconnecting(true));
    }, DEPOSIT_POLL_MS);

    return () => {
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [hasActiveDeposit, depositPurpose, fetchAllWalletData]);

  useTournamentNotifications({
    onWalletRefresh: () => fetchAllWalletData({ silent: true }),
  });

  function closeDialog(nextTab) {
    if (typeof nextTab === 'string') setTab(nextTab);
    setDialog(null);
  }

  const copyTxHash = async (hash) => {
    try {
      await navigator.clipboard.writeText(String(hash));
      toast.success('Transaction hash copied');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  const txRows = transactions.map((record, idx) => {
    const desc = formatWalletTxDescription(record.type, record.description);
    const amountNum = hasNumber(record.amount) ? Number(record.amount) : null;
    return {
      key: record.id || `tx-${idx}`,
      cells: {
        date: formatLocalDate(record.created_at),
        type: <strong>{formatTxType(record.type)}</strong>,
        detail: (
          <div className={styles.transactionDetail}>
            {desc ? <span>{desc}</span> : null}
          </div>
        ),
        amount: (
          <span data-tone={amountNum !== null && amountNum > 0 ? 'positive' : undefined}>
            {formatSignedMoney(amountNum)}
          </span>
        ),
        balance: record.balance_after !== undefined ? <Money value={record.balance_after} exact /> : '—',
      },
    };
  });

  const depositRows = deposits.map((record, idx) => ({
    key: record.id || record.order_id || `dep-${idx}`,
    cells: {
      date: formatLocalDate(record.created_at),
      network: (
        <div className={styles.transactionDetail}>
          <span>{`${record.currency || 'USDT'} · ${record.chain || '—'}`}</span>
          {record.purpose && record.purpose !== 'wallet' && (
            <small>{formatTxType(record.purpose)}</small>
          )}
          {record.tx_hash && <small>TX: {record.tx_hash}</small>}
        </div>
      ),
      status: (
        <div className={styles.transactionDetail}>
          <StatusBadge status={isTerminalDepositStatus(record.status) ? record.status : (record.status || 'CONFIRMING')} />
          {record.result && <StatusBadge status={record.result} />}
        </div>
      ),
      amount: <Money value={record.amount} exact />,
    },
  }));

  const withdrawalRows = withdrawals.map((record, idx) => {
    const st = normalizeStatus(record.status || 'PENDING');
    const isApproved = st === 'APPROVED' || st === 'COMPLETED' || st === 'PAID';
    const isRejected = st === 'REJECTED';
    return {
      key: record.id || `wd-${idx}`,
      cells: {
        date: formatLocalDate(record.created_at),
        network: `${record.crypto_currency || 'USDT'} · ${record.network || '—'}`,
        address: (
          <div className={styles.transactionDetail}>
            <span style={{ wordBreak: 'break-all' }}>{record.wallet_address || '—'}</span>
            {st === 'PENDING' && <small>Waiting for an admin</small>}
            {isApproved && record.tx_hash && (
              <div className={styles.inline}>
                <small style={{ wordBreak: 'break-all' }}>TX: {record.tx_hash}</small>
                <button
                  type="button"
                  className={styles.tableBtn}
                  onClick={() => copyTxHash(record.tx_hash)}
                >
                  Copy
                </button>
              </div>
            )}
            {isRejected && (
              <>
                {record.rejection_reason && <small data-tone="negative">{record.rejection_reason}</small>}
                <small>The money is back in your wallet</small>
              </>
            )}
          </div>
        ),
        status: (
          <StatusBadge
            status={record.status || 'PENDING'}
            labelOverride={isApproved ? 'Paid' : undefined}
          />
        ),
        amount: <Money value={record.amount} exact />,
      },
    };
  });

  const counts = {
    transactions: transactions.length,
    deposits: deposits.length,
    withdrawals: withdrawals.length,
  };

  const isBelowMinWithdrawal = walletLoaded && Number(available) < Number(minWithdrawal);
  const isEmptyWallet = walletLoaded && Number(available) <= 0 && Number(pendingWithdrawal) <= 0;

  const hasPendingWithdrawal = Number(pendingWithdrawal) > 0;

  return (
    <section className={styles.stack} aria-labelledby="wallet-title">
      <div className={embedded ? styles.walletEmbeddedHeader : undefined}>
        <h2 id="wallet-title">Wallet</h2>
        <p>Deposits, prizes and affiliate commission ({currency}). Use it for tournaments and classes, or withdraw it.</p>
      </div>

      <div className={hasPendingWithdrawal ? styles.split : styles.stack}>
        <section className={styles.balanceCard}>
          {hasPendingWithdrawal ? (
            <>
              <div className={styles.sectionHeading}>
                <h3>Available</h3>
                <span className={styles.iconBox}><Icon name="wallet" /></span>
              </div>
              <div className={styles.balanceValueRow}>
                <strong>{walletLoaded ? <Money value={available} exact /> : '—'}</strong>
                {walletLoaded && currency && <span className={styles.walletUnit}>{currency}</span>}
              </div>
              {isEmptyWallet && (
                <p>Your wallet is empty. Deposit, win a prize or earn commission.</p>
              )}
              <div className={styles.inline}>
                <button className={styles.primary} type="button" onClick={() => setDialog('deposit')}>Deposit</button>
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={() => setDialog('withdraw')}
                  disabled={!walletLoaded || isBelowMinWithdrawal}
                >
                  Withdraw
                </button>
              </div>
              {isBelowMinWithdrawal && (
                <p style={{ fontSize: '12px' }}>Minimum withdrawal {minWithdrawal} {currency}</p>
              )}
            </>
          ) : (
            <div className={styles.balanceCardRow}>
              <div className={styles.balanceCardInfo}>
                <div className={styles.inline}>
                  <span className={styles.iconBox}><Icon name="wallet" /></span>
                  <h3>Available</h3>
                </div>
                <div className={styles.balanceValueRow}>
                  <strong>{walletLoaded ? <Money value={available} exact /> : '—'}</strong>
                  {walletLoaded && currency && <span className={styles.walletUnit}>{currency}</span>}
                </div>
                {isEmptyWallet && (
                  <p>Your wallet is empty. Deposit, win a prize or earn commission.</p>
                )}
                {isBelowMinWithdrawal && (
                  <p style={{ fontSize: '12px' }}>Minimum withdrawal {minWithdrawal} {currency}</p>
                )}
              </div>
              <div className={styles.balanceCardActions}>
                <button className={styles.primary} type="button" onClick={() => setDialog('deposit')}>Deposit</button>
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={() => setDialog('withdraw')}
                  disabled={!walletLoaded || isBelowMinWithdrawal}
                >
                  Withdraw
                </button>
              </div>
            </div>
          )}
        </section>

        {hasPendingWithdrawal && (
          <section className={styles.balanceCard}>
            <div className={styles.sectionHeading}>
              <h3>Pending withdrawal</h3>
              <span className={styles.iconBox}><Icon name="clock" /></span>
            </div>
            <div className={styles.balanceValueRow}>
              <strong>{walletLoaded ? <Money value={pendingWithdrawal} exact /> : '—'}</strong>
              {walletLoaded && currency && <span className={styles.walletUnit}>{currency}</span>}
            </div>
            <p>Waiting for withdrawal</p>
          </section>
        )}
      </div>

      {paymentFailure && (
        <div className={styles.alertBanner} role="alert">
          <div className={styles.inline}>
            <Icon name="alert" />
            <span>{paymentFailure}</span>
          </div>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              setPaymentFailure('');
              setDialog('deposit');
            }}
          >
            Retry deposit
          </button>
        </div>
      )}

      {hasActiveDeposit && (
        <p className={styles.notice} data-tone="info" role="status">
          <span className={styles.inline}>
            <span className={styles.spinner} />
            Confirming your payment… Your balance updates automatically once the deposit is completed.
          </span>
        </p>
      )}

      {reconnecting && <ReconnectingBanner />}

      <div className={styles.sectionHeading}>
        <FilterBar
          label="Wallet activity"
          options={TABS.map(([id, text]) => [id, text, hasLoadedOnceRef.current ? counts[id] : undefined])}
          value={tab}
          onChange={setTab}
        />
        {tab === 'transactions' && (
          <select
            className={styles.tournamentSelect}
            aria-label="Filter transaction type"
            value={txType}
            onChange={(event) => setTxType(event.target.value)}
          >
            <option value="">All types</option>
            {WALLET_TX_TYPES.map((type) => (
              <option key={type} value={type}>{formatTxType(type)}</option>
            ))}
          </select>
        )}
        {tab === 'deposits' && (
          <select
            className={styles.tournamentSelect}
            aria-label="Filter deposit purpose"
            value={depositPurpose}
            onChange={(event) => setDepositPurpose(event.target.value)}
          >
            {DEPOSIT_PURPOSES.map(({ value, label }) => (
              <option key={value || 'all'} value={value}>{label}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className={styles.skeleton} aria-label="Loading wallet activity" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchAllWalletData()} />
      ) : tab === 'transactions' ? (
        txRows.length ? (
          <DataTable columns={TX_COLUMNS} rows={txRows} label="Wallet transactions" />
        ) : (
          <EmptyState title="No entries yet." />
        )
      ) : tab === 'deposits' ? (
        depositRows.length ? (
          <DataTable columns={DEPOSIT_COLUMNS} rows={depositRows} label="Deposits" />
        ) : (
          <EmptyState title="No deposits yet." />
        )
      ) : withdrawalRows.length ? (
        <DataTable columns={WITHDRAW_COLUMNS} rows={withdrawalRows} label="Withdrawals" />
      ) : (
        <EmptyState title="No withdrawals yet." />
      )}

      {dialog === 'deposit' && (
        <DepositDialog
          onClose={closeDialog}
          onSubmitted={() => {
            setPaymentFailure('');
            setAwaitingPaymentConfirm(true);
            fetchAllWalletData({ silent: true });
          }}
        />
      )}
      {dialog === 'withdraw' && (
        <WithdrawDialog
          available={available}
          minWithdrawal={minWithdrawal}
          onClose={closeDialog}
          onSubmitted={() => fetchAllWalletData({ silent: true })}
        />
      )}
    </section>
  );
}
