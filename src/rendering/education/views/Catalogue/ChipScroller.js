'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import classNames from 'classnames';
import EduIcon from '../../components/EduIcon';
import styles from './catalogue.module.scss';

// One sideways-scrolling row of chips, with arrows that appear only when there is more to see.
export default function ChipScroller({ label, busy, children }) {
  const rowRef = useRef(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  const update = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;
    setEdges({ start: row.scrollLeft > 2, end: row.scrollLeft < max - 2 });
  }, []);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return undefined;
    update();
    row.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(row);
    return () => {
      row.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [update, children]);

  // Brings the selected chip into view, without moving the page up or down.
  useEffect(() => {
    const row = rowRef.current;
    const active = row?.querySelector('[aria-pressed="true"], [aria-current="page"]');
    if (!row || !active) return;
    const left = active.offsetLeft - row.offsetLeft;
    const right = left + active.offsetWidth;
    const pad = 48;
    if (left < row.scrollLeft + pad) row.scrollTo({ left: left - pad, behavior: 'smooth' });
    else if (right > row.scrollLeft + row.clientWidth - pad) row.scrollTo({ left: right - row.clientWidth + pad, behavior: 'smooth' });
  }, [children]);

  const scrollBy = (direction) => {
    const row = rowRef.current;
    if (row) row.scrollBy({ left: direction * row.clientWidth * 0.7, behavior: 'smooth' });
  };

  return (
    <div className={styles.chipScroller}>
      {edges.start && (
        <button type="button" className={classNames(styles.scrollArrow, styles.scrollPrev)} aria-label="Scroll subjects left" onClick={() => scrollBy(-1)}>
          <EduIcon name="chevron" size={18} />
        </button>
      )}
      <nav
        ref={rowRef}
        className={classNames(styles.chips, edges.start && styles.fadeStart, edges.end && styles.fadeEnd)}
        aria-label={label}
        aria-busy={busy}
      >
        {children}
      </nav>
      {edges.end && (
        <button type="button" className={classNames(styles.scrollArrow, styles.scrollNext)} aria-label="Scroll subjects right" onClick={() => scrollBy(1)}>
          <EduIcon name="chevron" size={18} />
        </button>
      )}
    </div>
  );
}
