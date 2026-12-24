import styles from '@/rendering/lunarArena/lunarArena.module.scss';

export default function LunarArenaLoading() {
  return <div className={styles.stack} role="status" aria-label="Loading Lunar Arena">
    <div className={styles.skeleton} aria-hidden="true" />
    <div className={styles.cardGrid} aria-hidden="true">
      {[0, 1, 2].map((card) => <div key={card} className={styles.skeleton} />)}
    </div>
  </div>;
}
