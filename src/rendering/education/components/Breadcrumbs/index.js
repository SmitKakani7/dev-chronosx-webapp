import React from 'react';
import Link from 'next/link';
import styles from './breadcrumbs.module.scss';

const ROOT = { label: 'Education', href: '/education' };

export default function Breadcrumbs({ items = [], current }) {
  return (
    <nav aria-label="Breadcrumb" className={styles.wrap}>
      <ol>
        {[ROOT, ...items].map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}
