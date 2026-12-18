import React from 'react';
import styles from './progressBar.module.scss';

export default function ProgressBar({ completed, total, percent, label }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.row}>
        <span>{completed} of {total} lessons</span>
        <span>{percent}%</span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
