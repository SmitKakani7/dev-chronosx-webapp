"use client";
import React from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import { CLASSES_PATH, MY_CLASSES_PATH } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from './recordedClasses.module.scss';
import { useSpotlight } from './useSpotlight';

const FEATURES = [
  { icon: 'clock', title: 'Your own pace', text: 'Pause, rewatch and skip ahead whenever you like.' },
  { icon: 'target', title: 'Pick up where you stopped', text: 'Your place is saved after every lesson.' },
  { icon: 'lessons', title: 'Any device', text: 'Start on your laptop, finish on your phone.' },
];

// The background wall of class thumbnails, lit by the pointer.
const WALL_IMAGES = [
  'ai-chart-reading',
  'backtesting-without-overfitting',
  'expert-advisor-architecture',
  'latency-and-hedging',
  'position-sizing-and-drawdown',
  'reading-market-structure',
  'signal-filtering-and-validation',
  'spread-mechanics',
].map((name) => `/assets/images/education/courses/${name}.webp`);
const WALL_TILES = Array.from({ length: 24 }, (_, index) => ({
  src: WALL_IMAGES[(index * 3) % WALL_IMAGES.length],
  progress: 20 + ((index * 37) % 70),
}));

/** The way in to the recorded video classes: type-led, over a wall of classes the pointer lights up. */
export default function RecordedClasses() {
  const cardRef = useSpotlight();

  return (
    <section className={ui.section} aria-labelledby="recorded-classes">
      <div ref={cardRef} className={styles.card}>
        <div className={styles.backdrop} aria-hidden="true">
          <div className={styles.wallMask}>
            <div className={styles.wall}>
              {WALL_TILES.map((tile, index) => (
                <span
                  key={index}
                  className={styles.tile}
                  style={{ backgroundImage: `url(${tile.src})`, '--progress': `${tile.progress}%` }}
                />
              ))}
            </div>
          </div>
          <span className={styles.spotGlow} />
          <span className={styles.auroraA} />
          <span className={styles.auroraB} />
          <span className={styles.auroraC} />
          <span className={styles.grid} />
        </div>

        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            <span className={styles.liveDot} aria-hidden="true" />
            Video library
          </span>
          <h2 id="recorded-classes" className={styles.title}>
            Recorded <span className={styles.gradient}>classes</span>
          </h2>
          <p className={styles.lead}>
            Watch full video classes at your own pace, and continue where you stopped on any device.
          </p>

          <div className={`${ui.actions} ${styles.actions}`}>
            <Link href={CLASSES_PATH} className={ui.btnPrimary}>
              Browse classes
              <EduIcon name="arrow" className={ui.arrow} />
            </Link>
            <Link href={MY_CLASSES_PATH} className={ui.btnGlass}>My classes</Link>
          </div>
        </div>

        <ul className={styles.features}>
          {FEATURES.map(({ icon, title, text }) => (
            <li key={title}>
              <span className={styles.featureIcon}><EduIcon name={icon} /></span>
              <strong>{title}</strong>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
