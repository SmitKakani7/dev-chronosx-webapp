"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { AUTOMATED_EA_EXPLORE_CONTENT } from '../landingData';
import styles from './AutomatedEaExploreSection.module.scss';
import shared from '../shared.module.scss';

const TRACK_ICONS = [
  // 01 EA Access & Licensing: Shield / MT5 Terminal Key
  (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
  // 02 Managed EA Rentals: Continuous 24/5 Market Pulse
  (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
  // 03 IB & Desk Collaborations: Institutional Partner Network
  (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="3" />
      <circle cx="5" cy="19" r="3" />
      <circle cx="19" cy="19" r="3" />
      <path d="M10.5 7.5 6.5 16.5M13.5 7.5l4 9M8 19h8" />
    </svg>
  ),
];

const TRACK_VISUALS = [
  // 01 EA Access & Licensing: License -> Strategy Core -> MT5 Account Bridge
  (
    <svg key="license-gfx" className={styles.trackDiagram} viewBox="0 0 280 68" fill="none" aria-hidden="true">
      <line x1="44" y1="34" x2="236" y2="34" stroke="var(--ea-line-muted)" strokeWidth="1.5" strokeDasharray="4 4" />
      <rect x="24" y="18" width="40" height="32" rx="8" fill="var(--ea-node-fill)" stroke="var(--ea-node-stroke)" />
      <circle cx="44" cy="34" r="4.5" fill="var(--ea-accent)" />
      <rect x="116" y="14" width="48" height="40" rx="10" fill="var(--ea-core-fill)" stroke="var(--ea-accent)" strokeWidth="1.4" />
      <path d="M132 34h16M140 26v16" stroke="var(--ea-accent)" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="216" y="18" width="40" height="32" rx="8" fill="var(--ea-emerald-fill)" stroke="var(--ea-emerald-stroke)" />
      <circle cx="236" cy="34" r="4.5" fill="var(--ea-emerald)" />
    </svg>
  ),
  // 02 Managed EA Rentals: Continuous 24/5 Automated Execution Wave
  (
    <svg key="rental-gfx" className={styles.trackDiagram} viewBox="0 0 280 68" fill="none" aria-hidden="true">
      <line x1="12" y1="48" x2="268" y2="48" stroke="var(--ea-baseline)" strokeDasharray="3 4" />
      <path d="M16 48 C48 48, 56 22, 84 26 C112 30, 120 50, 148 34 C176 18, 192 40, 220 20 C236 10, 250 16, 264 18" stroke="var(--ea-accent)" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="84" cy="26" r="3.5" fill="var(--ea-accent)" />
      <circle cx="148" cy="34" r="3.5" fill="var(--ea-accent-mid)" />
      <circle cx="220" cy="20" r="6" fill="var(--ea-emerald-fill)" />
      <circle cx="220" cy="20" r="3.5" fill="var(--ea-emerald)" />
    </svg>
  ),
  // 03 IB & Desk Collaborations: Partner & Desk Mesh Network
  (
    <svg key="collab-gfx" className={styles.trackDiagram} viewBox="0 0 280 68" fill="none" aria-hidden="true">
      <line x1="46" y1="20" x2="140" y2="34" stroke="var(--ea-line-muted)" strokeDasharray="4 3" />
      <line x1="46" y1="50" x2="140" y2="34" stroke="var(--ea-line-muted)" strokeDasharray="4 3" />
      <line x1="140" y1="34" x2="234" y2="20" stroke="var(--ea-node-stroke)" />
      <line x1="140" y1="34" x2="234" y2="50" stroke="var(--ea-node-stroke)" />
      <circle cx="46" cy="20" r="4.5" fill="var(--ea-accent)" />
      <circle cx="46" cy="50" r="4.5" fill="var(--ea-accent)" />
      <circle cx="140" cy="34" r="10" fill="var(--ea-core-fill)" stroke="var(--ea-accent)" strokeWidth="1.5" />
      <circle cx="140" cy="34" r="3.8" fill="var(--ea-core-dot)" />
      <circle cx="234" cy="20" r="4.5" fill="var(--ea-emerald)" />
      <circle cx="234" cy="50" r="4.5" fill="var(--ea-accent)" />
    </svg>
  ),
];

export default function AutomatedEaExploreSection() {
  return (
    <section
      className={`${shared.section} ${styles.exploreSection}`}
      aria-labelledby="automated-ea-explore-title"
    >
      <WolfSectionBackdrop orbPattern="diagonal-tl" withSmoke />
      <div className={styles.ambientGrid} aria-hidden="true" />

      <div className="container-xl">
        {/* Top Wide Panoramic Header Row */}
        <div className={styles.panoramicHeader}>
          <div className={styles.headerLeft}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>{AUTOMATED_EA_EXPLORE_CONTENT.badge}</span>
            </span>
            <h2 id="automated-ea-explore-title">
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

        {/* 3 Elevated Architectural Cards */}
        <div className={styles.pillarsGrid}>
          {AUTOMATED_EA_EXPLORE_CONTENT.tracks.map((track, idx) => {
            const cardHref =
              idx === 2
                ? AUTOMATED_EA_EXPLORE_CONTENT.secondaryCta.href
                : AUTOMATED_EA_EXPLORE_CONTENT.cta.href;

            return (
              <Link key={track.title} href={cardHref} className={styles.pillarCard}>
                <div className={styles.cardTop}>
                  <span className={styles.pillarIcon} aria-hidden="true">
                    {TRACK_ICONS[idx % TRACK_ICONS.length]}
                  </span>
                  <div className={styles.cardMetaRight}>
                    <span className={styles.trackTag}>{track.tag}</span>
                    <span className={styles.cardArrow} aria-hidden="true">↗</span>
                  </div>
                </div>

                <div className={styles.diagramStage}>
                  {TRACK_VISUALS[idx % TRACK_VISUALS.length]}
                </div>

                <div className={styles.cardBody}>
                  <h3>{track.title}</h3>
                  <p>{track.desc}</p>
                </div>

                <div className={styles.cardFooter}>
                  <span className={styles.pillarNum}>0{idx + 1}</span>
                  <span className={styles.footerBar} aria-hidden="true">
                    <span className={styles.footerBarFill} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
