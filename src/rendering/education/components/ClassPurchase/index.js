"use client";
import React from 'react';
import Link from 'next/link';
import EduIcon from '../EduIcon';
import ProgressBar from '../ProgressBar';
import ClassPrice from '../ClassCard/ClassPrice';
import PurchaseDialogs from './PurchaseDialogs';
import { useClassPurchase } from '@/hooks/useClassPurchase';
import {
  formatDate, formatMoney, getClassAction, getClassProgress, getLessonHref, getResumeLessonId,
} from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from './classPurchase.module.scss';

/** Price, wallet balance and the button that fits the student's enrollment status. */
export default function ClassPurchase({ item, reloadClass, isLoggedIn, lessonId }) {
  const purchase = useClassPurchase({ item, reloadClass, isLoggedIn, lessonId });
  const action = getClassAction(item);

  if (action.type === 'blocked') {
    return <p className={styles.blocked} role="status">Your access was removed. Contact support.</p>;
  }

  if (action.type === 'continue') {
    const { total, completed, percent } = getClassProgress(item);
    const resumeId = getResumeLessonId(item);
    return (
      <>
        <h2 className={ui.h3}>You have access</h2>
        <p className={ui.muted}>
          {item.access_expires_at ? `Until ${formatDate(item.access_expires_at)}` : 'Lifetime access'}
        </p>
        <ProgressBar completed={completed} total={total} percent={percent} label={`${item.title} progress`} />
        {resumeId && (
          <Link href={getLessonHref(item, resumeId)} className={`${ui.btnPrimary} ${ui.block}`}>
            {action.label}
            <EduIcon name="arrow" className={ui.arrow} />
          </Link>
        )}
      </>
    );
  }

  const days = Number(item.access_duration_days) || 0;
  return (
    <>
      <p className={styles.price}><ClassPrice item={item} /></p>
      {item.enrollment_status === 'expired' && <p className={ui.muted}>Your access has expired.</p>}
      <p className={ui.muted}>{days ? `${days} days of access` : 'Lifetime access'}</p>
      {action.type === 'buy' && isLoggedIn && purchase.balance !== null && (
        <p className={styles.balance}>
          <EduIcon name="wallet" size={17} />
          Wallet balance <strong>{formatMoney(purchase.balance)}</strong>
        </p>
      )}
      <button
        type="button"
        className={`${ui.btnPrimary} ${ui.block}`}
        onClick={purchase.start}
        disabled={purchase.isBusy || isLoggedIn === null}
      >
        {purchase.isBusy && !purchase.step ? 'Please wait…' : action.label}
      </button>
      <PurchaseDialogs title={item.title} purchase={purchase} />
    </>
  );
}
