"use client";
import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { HERO_CONTENT } from '../landingData';
import HeroSideDots from '@/rendering/home/herobanner/HeroSideDots';
import HeroSlopeLasers from '@/rendering/home/herobanner/HeroSlopeLasers';
import styles from './HeroSection.module.scss';

const WOLF_EYE_GLOWS = [
  { id: 'left-wolf-l', left: '24.8%', top: '29.5%', delay: '0s', subtle: true },
  { id: 'left-wolf-r', left: '30.2%', top: '29.2%', delay: '0.2s', subtle: true },
  { id: 'center-wolf-l', left: '47.1%', top: '29.4%', delay: '0.6s', subtle: false },
  { id: 'center-wolf-r', left: '53.9%', top: '29.4%', delay: '0.8s', subtle: false },
  { id: 'right-wolf-l', left: '71.7%', top: '30.2%', delay: '1.2s', subtle: false },
  { id: 'right-wolf-r', left: '76.9%', top: '30.4%', delay: '1.4s', subtle: false },
];

const STAT_ICONS = [
  (
    <svg key="growth" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
  (
    <svg key="traders" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  (
    <svg key="uptime" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
];

export default function HeroSection() {
  return (
    <section id="home" className={styles.herobanner}>
      <HeroSideDots customStyles={styles} />
      <HeroSlopeLasers customStyles={styles} />
      <div className={styles.ambientGlowTop} aria-hidden="true" />
      <div className={styles.ambientGlowLeft} aria-hidden="true" />
      <div className={styles.ambientGlowRight} aria-hidden="true" />
      <div className={styles.gridOverlay} aria-hidden="true" />
      <div className={styles.heroCoinWrap} aria-hidden="true">
        <img src="/assets/lunar/dollor-round.png" alt="" className={styles.heroCoinImg} />
      </div>

      {/* Full-Bleed Right-Anchored Moon & 3-Wolf Pack */}
      <div className={styles.heroVisualStage} aria-hidden="true">
        <img src="/assets/images/wolf-moon.webp" alt="" className={styles.moonImg} />
        <div className={styles.packWrapper}>
          <img src="/assets/images/wolf-three.webp" alt="" className={styles.packImg} />
          {WOLF_EYE_GLOWS.map((eye) => (
            <span
              key={eye.id}
              className={`${styles.wolfEyeGlow} ${eye.subtle ? styles.wolfEyeSubtle : ''}`}
              style={{
                left: eye.left,
                top: eye.top,
                animationDelay: eye.delay,
              }}
            />
          ))}
        </div>
      </div>

      <div className="container-xl">
        <motion.div
          className={styles.heroContent}
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
        >
          <motion.div
            className={styles.badgePill}
            variants={{
              hidden: { opacity: 0, y: 14 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
          >
            <span className={styles.liveDot} />
            <span>{HERO_CONTENT.badge}</span>
          </motion.div>

          <motion.div
            className={styles.accentLine}
            style={{ originX: 0 }}
            variants={{
              hidden: { scaleX: 0, opacity: 0 },
              visible: { scaleX: 1, opacity: 1, transition: { duration: 0.65, ease: 'easeOut' } },
            }}
          />

          <motion.h1
            className={styles.headline}
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
            }}
          >
            <span className={styles.titleLine1}>BEYOND TRADING.</span>
            <span className={styles.titleLine2}>
              BEYOND <span className={styles.accentText}>AUTOMATION.</span>
            </span>
          </motion.h1>

          <motion.p
            className={styles.subtitle}
            variants={{
              hidden: { opacity: 0, y: 14 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
          >
            {HERO_CONTENT.subtitle}
          </motion.p>

          <motion.div
            className={styles.buttonRow}
            variants={{
              hidden: { opacity: 0, y: 14 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
            }}
          >
            <Link href={HERO_CONTENT.primaryCta.href} className={styles.primaryBtn}>
              <span>{HERO_CONTENT.primaryCta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </motion.div>

          {/* Bottom Glass Stat Bar */}
          <motion.div
            className={styles.statsBar}
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
            }}
          >
            {HERO_CONTENT.highlights.map((item, idx) => (
              <div key={item.label} className={styles.statItem}>
                <span className={styles.statIcon} aria-hidden="true">
                  {STAT_ICONS[idx % STAT_ICONS.length]}
                </span>
                <div className={styles.statMeta}>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
                </div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
