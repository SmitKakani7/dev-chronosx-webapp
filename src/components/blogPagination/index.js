'use client';

import styles from './pagination.module.scss';

function getPages(page, pageCount) {
  const start = Math.max(2, page - 2);
  const end = Math.min(pageCount - 1, page + 2);
  const pages = [1];

  if (start > 2) pages.push(start === 3 ? 2 : 'start');
  for (let current = start; current <= end; current++) pages.push(current);
  if (end < pageCount - 1) pages.push(end === pageCount - 2 ? pageCount - 1 : 'end');
  pages.push(pageCount);

  return pages;
}

export default function BlogPagination({ page, pageCount, onChange }) {
  if (pageCount <= 1) return null;

  return (
    <nav className={styles.pagination} aria-label="Blog pagination">
      <button
        type="button"
        className={`${styles.paginationButton} ${page <= 1 ? styles.disabled : ''}`}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous Page"
      >
        <svg width="6" height="10" viewBox="0 0 6 10" fill="none" aria-hidden="true">
          <path d="M4.79167 8.95833 0.625 4.79167 4.79167 0.625" stroke="white" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {getPages(page, pageCount).map(item => typeof item === 'number' ? (
        <button
          key={item}
          type="button"
          className={`${styles.paginationButton} ${item === page ? styles.active : ''}`}
          aria-label={`Page ${item}`}
          aria-current={item === page ? 'page' : undefined}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ) : (
        <span key={item} className={`${styles.paginationButton} ${styles.dots}`} aria-hidden="true">...</span>
      ))}

      <button
        type="button"
        className={`${styles.paginationButton} ${page >= pageCount ? styles.disabled : ''}`}
        disabled={page >= pageCount}
        onClick={() => onChange(page + 1)}
        aria-label="Next Page"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="M7.5 5 12.5 10 7.5 15" stroke="white" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </nav>
  );
}
