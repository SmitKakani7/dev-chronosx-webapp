"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import Breadcrumbs from '../../components/Breadcrumbs';
import EduIcon from '../../components/EduIcon';
import Pager from '../../components/Pager';
import ProgressBar from '../../components/ProgressBar';
import { getClassImage } from '../../components/ClassCard';
import { LoadError, LoginPanel, Skeleton } from '../../components/LoadState';
import { useIsLoggedIn } from '@/hooks/useIsLoggedIn';
import { useLoad } from '@/hooks/useLoad';
import { getClassPurchases, getMyClasses } from '@/services/recordedClassService';
import {
  CLASSES_PATH, MY_CLASSES_PATH, formatDate, formatMoney, getClassAction, getClassHref, getClassProgress,
  getLessonHref, getResumeLessonId,
} from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from '../MyLearning/myLearning.module.scss';
import own from './myClasses.module.scss';

function getAccessText({ enrollment_status: status, access_expires_at: expires }) {
  if (status === 'revoked') return 'Your access was removed. Contact support.';
  if (status === 'expired') return 'Your access has expired.';
  return expires ? `Access until ${formatDate(expires)}` : 'Lifetime access';
}

function ClassRow({ entry }) {
  const item = { ...entry.class, enrollment_status: entry.enrollment_status };
  const { total, completed, percent } = getClassProgress(item, entry.progress);
  const lessonId = getResumeLessonId(item, entry.progress);
  const action = getClassAction(item);
  const isActive = action.type === 'continue';
  const label = isActive ? 'Continue' : action.label;
  const image = getClassImage(item);

  return (
    <li className={styles.row}>
      {image ? <img src={image} alt="" width="800" height="500" loading="lazy" decoding="async" /> : <span className={own.noImage} />}
      <div className={styles.rowText}>
        <h3 className={ui.h3}><Link href={getClassHref(item)}>{item.title}</Link></h3>
        <p className={ui.muted}>{getAccessText(entry)}</p>
      </div>
      <ProgressBar completed={completed} total={Math.max(total, completed)} percent={percent} label={`${item.title} progress`} />
      {action.type === 'blocked' ? <span /> : (
        <Link
          href={isActive && lessonId ? getLessonHref(item, lessonId) : getClassHref(item)}
          className={ui.btnGlass}
          aria-label={`${label}: ${item.title}`}
        >
          {label}
          <EduIcon name="arrow" size={17} className={ui.arrow} />
        </Link>
      )}
    </li>
  );
}

function Purchases() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(`purchases:${page}`, () => getClassPurchases(page));
  if (data && data.items.length === 0 && page === 1) return null;

  return (
    <section aria-labelledby="purchases">
      <div className={ui.sectionHead}>
        <h2 id="purchases" className={ui.h2}>Wallet <strong>payments</strong></h2>
      </div>
      {!data && (error ? <LoadError error={error} onRetry={reload} /> : <Skeleton label="Loading payments" />)}
      {data && (
        <ul className={own.payments}>
          {data.items.map((payment) => (
            <li key={payment.id || payment.reference_id}>
              <span>{payment.description || 'Recorded class'}</span>
              <time dateTime={payment.created_at}>{formatDate(payment.created_at)}</time>
              <strong>{formatMoney(payment.amount)}</strong>
            </li>
          ))}
        </ul>
      )}
      {data && <Pager page={page} pages={data.pages} onChange={setPage} label="Payment pages" />}
    </section>
  );
}

function ClassList() {
  const [page, setPage] = useState(1);
  const { data, error, reload } = useLoad(`classes:${page}`, () => getMyClasses(page));

  if (!data) return error ? <LoadError error={error} onRetry={reload} /> : <Skeleton label="Loading your classes" />;
  // A deleted class can leave an enrollment without its class.
  const entries = data.items.filter((entry) => entry.class);
  if (!entries.length) {
    return (
      <div className={ui.empty}>
        <h2 className={ui.h2}>You have no classes yet</h2>
        <p>Classes you enroll in or buy will appear here.</p>
        <div className={ui.actions}>
          <Link href={CLASSES_PATH} className={ui.btnPrimary}>
            Browse classes
            <EduIcon name="arrow" className={ui.arrow} />
          </Link>
        </div>
      </div>
    );
  }
  return (
    <div>
      <ul className={styles.enrolled}>
        {entries.map((entry) => <ClassRow key={entry.class.id} entry={entry} />)}
      </ul>
      <Pager page={page} pages={data.pages} onChange={setPage} label="My class pages" />
    </div>
  );
}

export default function MyClasses() {
  const isLoggedIn = useIsLoggedIn();
  return (
    <>
      <Breadcrumbs items={[{ label: 'Recorded classes', href: CLASSES_PATH }]} current="My classes" />
      <h1 className={ui.h1}>My <strong>classes</strong></h1>
      <p className={ui.lead}>Your recorded classes, with your progress saved to your account.</p>
      <div className={styles.content}>
        {isLoggedIn === null && <Skeleton label="Loading your classes" />}
        {isLoggedIn === false && <LoginPanel returnTo={MY_CLASSES_PATH}>Your recorded classes are saved to your account.</LoginPanel>}
        {isLoggedIn && <ClassList />}
        {isLoggedIn && <Purchases />}
      </div>
    </>
  );
}
