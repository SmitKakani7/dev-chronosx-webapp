"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { LUNAR_INTELLIGENCE_CONTENT } from '../landingData';
import styles from './LunarIntelligenceSection.module.scss';
import shared from '../shared.module.scss';

export default function LunarIntelligenceSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="pack-horizon" />
      <div className="container">
        <div className={`${shared.glassCard} ${styles.banner}`}>
          <div className={styles.glowLine} />
          <span className={styles.eyebrow}>{LUNAR_INTELLIGENCE_CONTENT.badge}</span>
          <h2>
            {LUNAR_INTELLIGENCE_CONTENT.title1}{' '}
            <span>{LUNAR_INTELLIGENCE_CONTENT.title2}</span>
          </h2>
          <p>{LUNAR_INTELLIGENCE_CONTENT.description}</p>
          <div className={styles.tagsRow}>
            <span>AI Chart Vision</span>
            <span>Real-Time Signals</span>
            <span>White-Label Ready</span>
          </div>
          <div className={styles.ctaWrap}>
            <Link href={LUNAR_INTELLIGENCE_CONTENT.cta.href} className={shared.primaryBtn}>
              <span>{LUNAR_INTELLIGENCE_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
