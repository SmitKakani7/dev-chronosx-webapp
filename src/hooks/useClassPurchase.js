"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/toast';
import { authNavigate } from '@/lib/authRedirect';
import { createWalletDeposit, enrollInClass, getWallet } from '@/services/recordedClassService';
import {
  getClassHref, getErrorCode, getErrorDetails, getErrorText, getLessonHref, getPricing,
  getResumeLessonId, getShortfall, parseAmount, toNumber,
} from '@/utils/recordedClasses';

/**
 * Buying a class with the wallet. `step` is null, 'confirm' or 'low'.
 * `lessonId` is the lesson to open afterwards; without it the first unfinished one opens.
 * `reloadClass` must resolve with the fresh class, or null when it could not be loaded.
 */
export function useClassPurchase({ item, reloadClass, isLoggedIn, lessonId }) {
  const router = useRouter();
  const [balance, setBalance] = useState(null);
  const [step, setStep] = useState(null);
  const [shortfall, setShortfall] = useState(null);
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  // State updates too late to stop a second click in the same moment.
  const busy = useRef(false);

  const { isFree, final } = getPricing(item);
  const needsWallet = Boolean(isLoggedIn) && !isFree && ['not_enrolled', 'expired'].includes(item.enrollment_status || 'not_enrolled');

  const refreshBalance = useCallback(async () => {
    try {
      const available = toNumber((await getWallet())?.available);
      setBalance(available);
      return available;
    } catch (_) {
      setBalance(null);
      return null;
    }
  }, []);

  // Also when the student comes back from the payment page.
  useEffect(() => {
    if (!needsWallet) return undefined;
    const refresh = () => {
      if (document.visibilityState === 'visible') refreshBalance();
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [needsWallet, refreshBalance]);

  const run = async (task) => {
    if (busy.current) return;
    busy.current = true;
    setIsBusy(true);
    setError('');
    try {
      await task();
    } finally {
      busy.current = false;
      setIsBusy(false);
    }
  };

  const goToLogin = () => authNavigate(router, lessonId ? getLessonHref(item, lessonId) : getClassHref(item));

  const close = () => {
    setStep(null);
    setError('');
  };

  const openLowBalance = (next) => {
    setShortfall(next);
    setAmount(next.missing.toFixed(2));
    setStep('low');
  };

  const openClass = async () => {
    const fresh = (await reloadClass()) || item;
    const target = lessonId ?? getResumeLessonId(fresh);
    close();
    if (target) router.push(getLessonHref(fresh, target));
  };

  const handleEnrollError = async (failure) => {
    const code = getErrorCode(failure);
    if (code === 'INSUFFICIENT_BALANCE') {
      const next = getShortfall(final, balance, getErrorDetails(failure));
      setBalance(next.balance);
      openLowBalance(next);
      return;
    }
    if (failure.status === 401) {
      goToLogin();
      return;
    }
    if (code === 'PRICE_CHANGED') {
      const fresh = await reloadClass();
      if (fresh && !getPricing(fresh).isFree) {
        setStep('confirm');
        setError('The price has changed. Please check the new price before you pay.');
      } else {
        close();
        toast.error('The price has changed. Please check the class and try again.');
      }
      return;
    }
    // No answer: the payment may still have gone through, so ask before saying it failed.
    if (!failure.status || failure.status >= 500) {
      const fresh = await reloadClass();
      if (fresh?.enrollment_status === 'active') {
        toast.success('Class unlocked');
        await openClass();
        return;
      }
      setError(`${getErrorText(failure)} You will not be charged twice.`);
      if (isFree) toast.error(getErrorText(failure));
      return;
    }
    close();
    toast.error(getErrorText(failure));
    await reloadClass();
  };

  const enroll = async () => {
    try {
      const result = await enrollInClass(item.id, isFree ? undefined : final);
      const left = toNumber(result?.payment?.wallet_balance);
      if (left !== null) setBalance(left);
      if (result?.charged) toast.success('Class unlocked');
      await openClass();
    } catch (failure) {
      await handleEnrollError(failure);
    }
  };

  const start = () => run(async () => {
    if (!isLoggedIn) {
      goToLogin();
      return;
    }
    if (isFree) {
      await enroll();
      return;
    }
    const available = await refreshBalance();
    if (available !== null && available < final) openLowBalance(getShortfall(final, available));
    // The server has the last word when the balance could not be loaded.
    else setStep('confirm');
  });

  const addMoney = () => run(async () => {
    const value = parseAmount(amount);
    if (value === null) {
      setError('Enter an amount such as 19 or 19.50.');
      return;
    }
    try {
      window.location.assign(await createWalletDeposit(value));
    } catch (failure) {
      if (failure.status === 401) goToLogin();
      else setError(getErrorText(failure));
    }
  });

  return {
    balance, step, shortfall, amount, setAmount, error, isBusy, price: final,
    start, confirm: () => run(enroll), addMoney, close,
  };
}
