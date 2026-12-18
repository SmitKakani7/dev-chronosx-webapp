import styles from './maintenanceGuard.module.scss';

export default function ConstructionIcon({ label }) {
  return <span className={styles.constructionIcon} role="img" aria-label={label} />;
}
