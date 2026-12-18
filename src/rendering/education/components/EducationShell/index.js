import React from 'react';
import classNames from 'classnames';
import styles from './educationShell.module.scss';

export default function EducationShell({ children }) {
  // Course content is English only, so keep it left-to-right when the site language is RTL.
  return (
    <div className={styles.shell} lang="en" dir="ltr">
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={classNames('container', styles.inner)}>{children}</div>
    </div>
  );
}
