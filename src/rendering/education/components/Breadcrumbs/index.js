import React from 'react';
import Link from 'next/link';
import styles from './breadcrumbs.module.scss';

const ROOT = { label: 'Education', href: '/education' };
const MAX_CURRENT_WORDS = 3;

/** "A culpa tenetur voluptatem …" → "A culpa tenetur…", so a long title never wraps the trail. */
function shorten(text) {
  if (typeof text !== 'string') return text;
  const words = text.trim().split(/\s+/);
  return words.length > MAX_CURRENT_WORDS ? `${words.slice(0, MAX_CURRENT_WORDS).join(' ')}…` : text;
}

export default function Breadcrumbs({ items = [], current }) {
  const short = shorten(current);
  return (
    <nav aria-label="Breadcrumb" className={styles.wrap}>
      <ol>
        {[ROOT, ...items].map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
        <li aria-current="page" title={short !== current ? current : undefined}>{short}</li>
      </ol>
    </nav>
  );
}
