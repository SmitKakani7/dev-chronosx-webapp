import React from 'react';
import { formatMoney, getPricing } from '@/utils/recordedClasses';
import styles from './classPrice.module.scss';

export default function ClassPrice({ item }) {
  const { isFree, final, original } = getPricing(item);
  if (isFree) return <span className={styles.price}>Free</span>;
  return (
    <span className={styles.price}>
      {formatMoney(final)}
      {original !== null && <del><span className={styles.srOnly}>Was </span>{formatMoney(original)}</del>}
    </span>
  );
}
