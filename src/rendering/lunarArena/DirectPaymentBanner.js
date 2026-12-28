'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from '@/components/toast';
import { walletApi } from '@/services/tournamentApi';
import { subscriptionApi } from '@/lib/subscriptionApi';
import { dispatchArenaEntriesRefresh, dispatchArenaWalletRefresh } from '@/hooks/useTournamentNotifications';
import { ARENA_WALLET, DEPOSIT_POLL_MS, normalizeStatus } from '@/lib/tournamentHelpers';
import { ArenaLink, Icon } from './arenaUi';
import styles from './lunarArena.module.scss';

const MAX_STATUS_POLLS = 12;

/**
 * Handles Cregis return query params on /lunar-arena/tournaments/[id]
 * using GET /api/v1/deposit/{deposit_id}/status (TOURNAMENT_API.md Section 5.8).
 */
export default function DirectPaymentBanner({ onResolved, onRetry }) {
  const [banner, setBanner] = useState(null); // { tone, title, message, polling, depositRef, canRetry, showWallet }
  const pollCountRef = useRef(0);
  const timerRef = useRef(null);
  const onResolvedRef = useRef(onResolved);

  useEffect(() => {
    onResolvedRef.current = onResolved;
  }, [onResolved]);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const checkStatus = useCallback(async (depositRef) => {
    if (!depositRef) return;
    try {
      const data = await walletApi.getDepositStatus(depositRef);
      const status = normalizeStatus(data?.status);
      const result = normalizeStatus(data?.result);

      if (status === 'PENDING') {
        pollCountRef.current += 1;
        if (pollCountRef.current >= MAX_STATUS_POLLS) {
          setBanner({
            tone: 'warning',
            title: 'Payment confirmation is taking longer than expected.',
            message: 'Click Check status or check your wallet shortly.',
            polling: false,
            paused: true,
            depositRef,
          });
          return;
        }
        setBanner({
          tone: 'info',
          title: 'Confirming your payment…',
          message: 'Your entry updates automatically once the payment arrives.',
          polling: true,
          depositRef,
        });
        timerRef.current = window.setTimeout(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
            pollCountRef.current = Math.max(0, pollCountRef.current - 1);
            timerRef.current = window.setTimeout(() => checkStatus(depositRef), DEPOSIT_POLL_MS);
            return;
          }
          checkStatus(depositRef);
        }, DEPOSIT_POLL_MS);
        return;
      }

      stopPolling();
      dispatchArenaWalletRefresh();
      dispatchArenaEntriesRefresh();

      if (status === 'PAID') {
        if (result === 'JOINED') {
          toast.success('Payment confirmed! Creating your demo account.');
          setBanner({
            tone: 'positive',
            title: 'Payment confirmed — you’re in!',
            message: 'We are preparing your MT5 demo account.',
            polling: false,
          });
        } else if (result === 'UNBLOCKED') {
          toast.success('Payment confirmed! Preparing your new demo account.');
          setBanner({
            tone: 'positive',
            title: 'Payment confirmed — account unblocked!',
            message: 'Your new MT5 demo account is being prepared.',
            polling: false,
          });
        } else if (result === 'KEPT_IN_WALLET') {
          toast.info('Your payment is safe in your wallet.');
          setBanner({
            tone: 'warning',
            title: 'Your payment is in your wallet',
            message: data?.result_message || 'We could not complete the tournament action, so your funds were kept in your wallet.',
            polling: false,
            showWallet: true,
          });
        } else {
          toast.success('Payment confirmed!');
          setBanner({
            tone: 'positive',
            title: 'Payment confirmed',
            message: 'Your wallet balance has been updated.',
            polling: false,
            showWallet: true,
          });
        }
        onResolvedRef.current?.(data);
        return;
      }

      if (status === 'FAILED' || status === 'EXPIRED') {
        setBanner({
          tone: 'negative',
          title: status === 'EXPIRED' ? 'Payment expired' : 'Payment failed',
          message: data?.result_message || 'The payment was not completed. No funds were charged.',
          polling: false,
          canRetry: true,
        });
      }
    } catch (err) {
      stopPolling();
      setBanner({
        tone: 'warning',
        title: 'Unable to check payment status right now.',
        message: err?.data?.message || err?.message || 'Click Check status to try again.',
        polling: false,
        paused: true,
        depositRef,
      });
    }
  }, [stopPolling]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get('payment_status');
    const depositId = params.get('deposit_id');
    const orderId = params.get('order_id') || params.get('orderId');
    const reason = params.get('reason') || params.get('error');
    const depositRef = depositId || orderId;

    if (!paymentStatus && !depositRef) return undefined;

    if (orderId && paymentStatus) {
      subscriptionApi.verifyPaymentReturn(
        orderId,
        paymentStatus === 'success' ? 'success' : 'failed',
        paymentStatus === 'failed' ? (reason || 'cancelled') : ''
      );
    }

    if (paymentStatus === 'failed') {
      setBanner({
        tone: 'negative',
        title: 'Payment not completed',
        message:
          reason === 'cancelled'
            ? 'The payment session was cancelled or timed out. No funds were charged.'
            : reason || 'The payment was not completed. You can try again.',
        polling: false,
        canRetry: true,
      });
    } else if (depositRef) {
      pollCountRef.current = 0;
      setBanner({
        tone: 'info',
        title: 'Confirming your payment…',
        message: 'Checking with the payment gateway.',
        polling: true,
        depositRef,
      });
      checkStatus(depositRef);
    }

    const cleanUrl = new URL(window.location.href);
    ['payment_status', 'deposit_id', 'order_id', 'orderId', 'reason', 'error', 'purpose'].forEach((key) =>
      cleanUrl.searchParams.delete(key)
    );
    window.history.replaceState({}, '', cleanUrl.toString());

    return () => stopPolling();
  }, [checkStatus, stopPolling]);

  if (!banner) return null;

  return (
    <div
      className={banner.tone === 'negative' || banner.tone === 'warning' ? styles.alertBanner : styles.notice}
      data-tone={banner.tone}
      role={banner.tone === 'negative' ? 'alert' : 'status'}
    >
      <div className={styles.inline}>
        {banner.polling ? <span className={styles.spinner} aria-hidden="true" /> : null}
        <div>
          <strong>{banner.title}</strong>
          {banner.message ? <p style={{ marginTop: '2px' }}>{banner.message}</p> : null}
        </div>
      </div>
      <div className={styles.inline}>
        {banner.paused && banner.depositRef && (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              pollCountRef.current = 0;
              checkStatus(banner.depositRef);
            }}
          >
            <Icon name="refresh" />Check status
          </button>
        )}
        {banner.showWallet && (
          <ArenaLink className={styles.secondary} href={ARENA_WALLET}>
            Open wallet<Icon name="arrow" />
          </ArenaLink>
        )}
        {banner.canRetry && onRetry && (
          <button
            type="button"
            className={styles.secondary}
            onClick={() => {
              setBanner(null);
              onRetry();
            }}
          >
            Try again
          </button>
        )}
        {!banner.polling && (
          <button
            type="button"
            className={styles.iconButton}
            aria-label="Dismiss payment notice"
            onClick={() => setBanner(null)}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
    </div>
  );
}
