import styles from './communityBackdrop.module.scss';

export default function CommunityBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      {['left', 'right'].map((side) => (
        <div key={side} className={styles.side}>
          <div className={styles.light}>
            <span className={styles.ribbon} />
            <span className={styles.ribbon} />
          </div>
        </div>
      ))}
    </div>
  );
}
