import Link from 'next/link';
import { FileIcon } from '@/icons/tradeAnalysisIcons';
import styles from './blogEmptyState.module.scss';

export default function BlogEmptyState({ title, description, href, linkLabel, titleId }) {
  const Heading = titleId ? 'h2' : 'h3';

  return (
    <div className={titleId ? styles.sidebarPanel : styles.listingPanel}>
      <span className={styles.icon} aria-hidden="true">
        <FileIcon />
      </span>
      <div className={styles.content}>
        <Heading id={titleId} className={styles.title}>{title}</Heading>
        <p>{description}</p>
      </div>
      {href && (
        <Link className={styles.link} href={href}>
          {linkLabel} <span className={styles.arrow} aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}
