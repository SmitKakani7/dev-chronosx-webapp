'use client';

import styles from '@/rendering/lunarArena/lunarArena.module.scss';

export default function LunarArenaError({ reset }) {
  return <div className={styles.empty}>
    <p role="alert">We couldn’t load this page.</p>
    <button className={styles.secondary} type="button" onClick={reset}>Try again</button>
  </div>;
}
