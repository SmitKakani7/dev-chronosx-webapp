import React from 'react';
import EduIcon from '../EduIcon';
import ui from '../../styles/ui.module.scss';
import styles from './pager.module.scss';

export default function Pager({ page, pages, onChange, label }) {
  if (pages <= 1) return null;
  return (
    <nav className={styles.pager} aria-label={label}>
      <button type="button" className={ui.btnGlass} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <EduIcon name="back" size={17} />
        Previous
      </button>
      <span aria-current="page">Page {page} of {pages}</span>
      <button type="button" className={ui.btnGlass} disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
        <EduIcon name="arrow" size={17} />
      </button>
    </nav>
  );
}
