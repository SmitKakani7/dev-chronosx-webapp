import React from 'react';
import classNames from 'classnames';
import EduIcon from '../EduIcon';
import ui from '../../styles/ui.module.scss';
import styles from './status.module.scss';

export function SkeletonBar({ width = '100%', height = 14 }) {
  return <span className={styles.bar} style={{ display: 'block', width, height }} />;
}

/** Placeholder course cards while the list loads. */
export function CourseGridSkeleton({ count = 6, className }) {
  return (
    <div className={classNames(ui.courseGrid, className)} role="status" aria-busy="true" aria-label="Loading courses">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.card}>
          <span className={classNames(styles.bar, styles.media)} />
          <SkeletonBar width="35%" />
          <SkeletonBar width="80%" height={22} />
          <SkeletonBar />
          <SkeletonBar width="60%" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title, text, children }) {
  return (
    <div className={ui.empty}>
      <h2 className={ui.h3}>{title}</h2>
      {text && <p>{text}</p>}
      {children && <div className={ui.actions}>{children}</div>}
    </div>
  );
}

export function LoadError({ error, onRetry }) {
  return (
    <div className={ui.empty} role="alert">
      <h2 className={ui.h3}>This could not be loaded</h2>
      <p>{error?.message}</p>
      <div className={ui.actions}>
        <button type="button" className={ui.btnGlass} onClick={() => onRetry()}>
          Try again
          <EduIcon name="arrow" size={17} className={ui.arrow} />
        </button>
      </div>
    </div>
  );
}
