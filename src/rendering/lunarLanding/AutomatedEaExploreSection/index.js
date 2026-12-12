"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { AUTOMATED_EA_EXPLORE_CONTENT } from '../landingData';
import styles from './AutomatedEaExploreSection.module.scss';
import shared from '../shared.module.scss';

export default function AutomatedEaExploreSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="diagonal-tl" />
      <div className="container">
        <div className={`${shared.glassCard} ${styles.splitBanner}`}>
          <div className={styles.textCol}>
            <span className={styles.eyebrow}>{AUTOMATED_EA_EXPLORE_CONTENT.badge}</span>
            <h2>
              {AUTOMATED_EA_EXPLORE_CONTENT.title1}{' '}
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.title2}</span>
            </h2>
            <p>{AUTOMATED_EA_EXPLORE_CONTENT.description}</p>
            <Link href={AUTOMATED_EA_EXPLORE_CONTENT.cta.href} className={shared.primaryBtn}>
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className={styles.visualCol}>
            <div className={styles.metricChip}>
              <strong>MT5 Ready</strong>
              <span>Automated Execution</span>
            </div>
            <div className={styles.metricChip}>
              <strong>24/5 Active</strong>
              <span>EURUSD Focus</span>
            </div>
            <div className={styles.metricChip}>
              <strong>Flexible</strong>
              <span>Pricing & Collaboration</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
