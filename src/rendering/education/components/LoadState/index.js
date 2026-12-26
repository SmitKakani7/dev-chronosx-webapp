"use client";
import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { authNavigate } from '@/lib/authRedirect';
import { CLASSES_PATH, getErrorText } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';

export function Skeleton({ label }) {
  return <div className={ui.skeleton} role="status" aria-label={label} />;
}

export function LoginPanel({ returnTo, children }) {
  const router = useRouter();
  return (
    <div className={ui.empty}>
      <h2 className={ui.h2}>Log in to continue</h2>
      <p>{children}</p>
      <div className={ui.actions}>
        <button type="button" className={ui.btnPrimary} onClick={() => authNavigate(router, returnTo)}>Log in</button>
      </div>
    </div>
  );
}

/** A failed load: a missing class leads back to the list, anything else can be tried again. */
export function LoadError({ error, onRetry, isMissing = error.status === 404 }) {
  return (
    <div className={ui.empty} role="alert">
      <h2 className={ui.h2}>{isMissing ? 'This class is not available' : 'This could not be loaded'}</h2>
      <p>{isMissing ? 'It may have been removed or is not published yet.' : getErrorText(error)}</p>
      <div className={ui.actions}>
        {isMissing
          ? <Link href={CLASSES_PATH} className={ui.btnPrimary}>Browse classes</Link>
          : <button type="button" className={ui.btnGlass} onClick={onRetry}>Try again</button>}
      </div>
    </div>
  );
}
