"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { AUTOMATED_EA_EXPLORE_CONTENT } from '../landingData';
import styles from './AutomatedEaExploreSection.module.scss';
import shared from '../shared.module.scss';

export default function AutomatedEaExploreSection() {
  return (
    <section className={`${shared.section} ${styles.exploreSection}`}>
      <WolfSectionBackdrop orbPattern="diagonal-tl" />
      <div className="container-xl">
        {/* Top Wide Panoramic Header Row */}
        <div className={styles.panoramicHeader}>
          <div className={styles.headerLeft}>
            <span className={styles.eyebrow}>{AUTOMATED_EA_EXPLORE_CONTENT.badge}</span>
            <h2>
              {AUTOMATED_EA_EXPLORE_CONTENT.title1}{' '}
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.title2}</span>
            </h2>
            <p>{AUTOMATED_EA_EXPLORE_CONTENT.description}</p>
          </div>

          <div className={styles.ctaRow}>
            <Link href={AUTOMATED_EA_EXPLORE_CONTENT.cta.href} className={shared.primaryBtn}>
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
            <Link href={AUTOMATED_EA_EXPLORE_CONTENT.secondaryCta.href} className={shared.secondaryBtn}>
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.secondaryCta.label}</span>
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>

        {/* 3 Borderless Vertical Architectural Pillars Separated by Hairlines */}
        <div className={styles.pillarsStrip}>
          {AUTOMATED_EA_EXPLORE_CONTENT.tracks.map((track, idx) => (
            <div key={track.title} className={styles.pillarCol}>
              <div className={styles.pillarTop}>
                <span className={styles.pillarNum}>0{idx + 1}</span>
                <span className={styles.trackTag}>{track.tag}</span>
              </div>
              <h3>{track.title}</h3>
              <p>{track.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
