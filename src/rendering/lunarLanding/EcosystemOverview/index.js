import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { ECOSYSTEM_CONTENT } from '../landingData';
import styles from './EcosystemOverview.module.scss';
import shared from '../shared.module.scss';

const pillarIcons = {
  'automated-ea': (
    <>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M9 1v3m6-3v3M9 20v3m6-3v3m5-14h3m-3 5h3M1 9h3m-3 5h3" />
    </>
  ),
  'lunar-intelligence': (
    <path d="m12 2 2.8 6.2L21 11l-6.2 2.8L12 20l-2.8-6.2L3 11l6.2-2.8L12 2Z" />
  ),
  competitions: (
    <>
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6m12 5h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22m7-7.34V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </>
  ),
  courses: (
    <>
      <path d="M22 10v6M2 10l10-5 10 5-10 5-10-5Z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </>
  ),
};

export default function EcosystemOverview() {
  const { badge, title1, title2, description, items } = ECOSYSTEM_CONTENT;

  return (
    <section id="ecosystem-overview" className={shared.section} aria-labelledby="ecosystem-title">
      <WolfSectionBackdrop orbPattern="diagonal-tr" />
      <div className={`container ${styles.layout}`}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}>{badge}</span>
          <h2 id="ecosystem-title">
            {title1} <span>{title2}</span>
          </h2>
          <p>{description}</p>
        </div>

        <ul className={styles.grid} role="list">
          {items.map(({ id, title, desc, href }) => (
            <li key={id}>
              <Link
                href={href}
                className={styles.card}
                aria-labelledby={`ecosystem-${id}-title`}
                aria-describedby={`ecosystem-${id}-description`}
              >
                <span className={styles.icon} aria-hidden="true">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    {pillarIcons[id]}
                  </svg>
                </span>
                <div className={styles.cardBody}>
                  <h3 id={`ecosystem-${id}-title`}>{title}</h3>
                  <p id={`ecosystem-${id}-description`}>{desc}</p>
                </div>
                <span className={styles.arrow} aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
