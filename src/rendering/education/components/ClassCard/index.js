import React from 'react';
import { cleanOptional } from '@/rendering/recordedClasses/utils/displayText';
import Link from 'next/link';
import EduIcon from '../EduIcon';
import LiquidGlass from '../LiquidGlass';
import ClassPrice from './ClassPrice';
import { CLASS_LEVEL_LABELS } from '../../constants';
import { getClassHref, getClassProgress } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from '../CourseCard/courseCard.module.scss';

export const getClassImage = (item) => item?.thumbnail_url || '';

export default function ClassCard({ item }) {
  const image = getClassImage(item);
  const { total } = getClassProgress(item);
  const category = item.category?.name || item.category_name;
  const isOwned = item.enrollment_status === 'active';

  return (
    <article className={styles.card}>
      <div className={styles.media}>
        {image && <img src={image} alt="" width="800" height="500" loading="lazy" decoding="async" />}
        {image && (
          <img src={image} alt="" width="800" height="500" loading="lazy" decoding="async" className={styles.reflection} />
        )}
        {CLASS_LEVEL_LABELS[item.level] && (
          <span className={styles.level}><EduIcon name="level" size={14} />{CLASS_LEVEL_LABELS[item.level]}</span>
        )}
      </div>
      <LiquidGlass className={styles.body} bezel={22} strength={52} blur={7}>
        {category && <span className={styles.category}>{category}</span>}
        <h3 className={ui.h3}>
          <Link href={getClassHref(item)} className={styles.titleLink}>{item.title}</Link>
        </h3>
        <p className={styles.desc}>{item.short_description}</p>
        <div className={ui.meta}>
          {cleanOptional(item.instructor_name) && <span>By {item.instructor_name}</span>}
          {total > 0 && <span><EduIcon name="lessons" size={15} />{total} {total === 1 ? 'lesson' : 'lessons'}</span>}
          {item.language && <span>{item.language}</span>}
        </div>
        <div className={styles.footer}>
          <span className={styles.cta}>
            {isOwned ? 'Continue learning' : <ClassPrice item={item} />}
            <EduIcon name="arrow" size={17} className={ui.arrow} />
          </span>
        </div>
      </LiquidGlass>
    </article>
  );
}
