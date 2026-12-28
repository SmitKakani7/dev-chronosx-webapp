import React from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import { CLASSES_PATH, MY_CLASSES_PATH } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from './recordedClasses.module.scss';

const FEATURES = [
  { icon: 'clock', title: 'Your own pace', text: 'Pause, rewatch and skip ahead whenever you like.' },
  { icon: 'target', title: 'Pick up where you stopped', text: 'Your place is saved after every lesson.' },
  { icon: 'lessons', title: 'Any device', text: 'Start on your laptop, finish on your phone.' },
];

// Decorative lesson list and chart for the player preview.
const PREVIEW_LESSONS = [
  { title: 'Reading the market structure', state: 'done' },
  { title: 'Support and resistance', state: 'playing' },
  { title: 'Managing your risk', state: 'next' },
];
const CANDLES = [38, 52, 44, 61, 55, 70, 63, 78, 72, 86, 80, 92];

/** The way in to the recorded video classes. */
export default function RecordedClasses() {
  return (
    <section className={ui.section} aria-labelledby="recorded-classes">
      <div className={styles.card}>
        <div className={styles.glow} aria-hidden="true" />

        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <span className={styles.liveDot} aria-hidden="true" />
            Video library
          </span>
          <h2 id="recorded-classes" className={ui.display}>Recorded <strong>classes</strong></h2>
          <p className={styles.lead}>
            Watch full video classes at your own pace, and continue where you stopped on any device.
          </p>

          <ul className={styles.features}>
            {FEATURES.map(({ icon, title, text }) => (
              <li key={title}>
                <span className={styles.featureIcon}><EduIcon name={icon} /></span>
                <span>
                  <strong>{title}</strong>
                  <span>{text}</span>
                </span>
              </li>
            ))}
          </ul>

          <div className={ui.actions}>
            <Link href={CLASSES_PATH} className={ui.btnPrimary}>
              Browse classes
              <EduIcon name="arrow" className={ui.arrow} />
            </Link>
            <Link href={MY_CLASSES_PATH} className={ui.btnGlass}>My classes</Link>
          </div>
        </div>

        <div className={styles.preview} aria-hidden="true">
          <div className={styles.screen}>
            <div className={styles.chart}>
              {CANDLES.map((height, index) => (
                <span
                  key={index}
                  className={index % 3 === 1 ? styles.candleDown : styles.candleUp}
                  style={{ height: `${height}%`, animationDelay: `${index * 0.08}s` }}
                />
              ))}
            </div>
            <span className={styles.play}>
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            </span>
            <span className={styles.resume}>Resume at 12:40</span>
            <div className={styles.controls}>
              <span className={styles.time}>12:40</span>
              <span className={styles.track}><span className={styles.progress} /></span>
              <span className={styles.time}>24:15</span>
            </div>
          </div>

          <ul className={styles.lessons}>
            {PREVIEW_LESSONS.map(({ title, state }, index) => (
              <li key={title} className={styles[state]}>
                <span className={styles.lessonMark}>
                  {state === 'done' ? <EduIcon name="check" /> : index + 1}
                </span>
                <span className={styles.lessonTitle}>{title}</span>
                {state === 'playing' && (
                  <span className={styles.bars}><i /><i /><i /></span>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
