"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMMUNITIES_CONTENT } from '../landingData';
import styles from './TelegramCommunitiesSection.module.scss';
import shared from '../shared.module.scss';

const CHANNEL_ICONS = [
  (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="m19 9-5 5-4-4-3 3" />
    </svg>
  ),
  (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 16 4-4-4-4" />
      <path d="m6 8-4 4 4 4" />
      <path d="m14.5 4-5 16" />
    </svg>
  ),
  (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.6 9h16.8" />
      <path d="M3.6 15h16.8" />
      <path d="M12 3a13.5 13.5 0 0 1 0 18" />
      <path d="M12 3a13.5 13.5 0 0 0 0 18" />
    </svg>
  ),
];

export default function TelegramCommunitiesSection() {
  return (
    <section
      className={`${shared.section} ${styles.communitySection}`}
      aria-labelledby="telegram-communities-title"
    >
      <WolfSectionBackdrop orbPattern="center-halo" withSmoke />

      {/* Centered Night-Sky Moon & Wolf Crest Watermark */}
      <div className={styles.skyBackdrop} aria-hidden="true">
        <img src="/assets/images/wolf-moon.webp" alt="" className={styles.skyMoon} />
        <img src="/assets/images/wolf-footer-bg.webp" alt="" className={styles.skyWolfCrest} />
      </div>

      <div className="container-xl">
        <div className={styles.panoramicCenter}>
          {/* Animated Concentric Telegram Broadcast Beacon */}
          <div className={styles.beaconEmblem} aria-hidden="true">
            <span className={styles.orbitRing} />
            <span className={styles.rippleOuter} />
            <span className={styles.rippleMid} />
            <span className={styles.beaconCore}>
              <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
              </svg>
            </span>
          </div>

          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            <span>{COMMUNITIES_CONTENT.badge}</span>
          </span>

          <h2 id="telegram-communities-title">
            {COMMUNITIES_CONTENT.title1}{' '}
            <span>{COMMUNITIES_CONTENT.title2}</span>
          </h2>

          <p className={styles.desc}>{COMMUNITIES_CONTENT.description}</p>

          <div className={styles.ctaWrap}>
            <Link
              href={COMMUNITIES_CONTENT.cta.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${shared.primaryBtn} ${styles.ctaBtn}`}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
              </svg>
              <span>{COMMUNITIES_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {/* Open Horizontal Connected Channel Horizon (No Box Cards) */}
          <div className={styles.horizonTrack}>
            <div className={styles.trackLine} aria-hidden="true" />
            {COMMUNITIES_CONTENT.channels.map((ch, idx) => (
              <div key={ch.title} className={styles.horizonNode}>
                <div className={styles.nodeOrbit}>
                  <span className={styles.nodeBadge}>
                    {CHANNEL_ICONS[idx % CHANNEL_ICONS.length]}
                  </span>
                  <span className={styles.nodeNum}>0{idx + 1}</span>
                </div>
                <h3>{ch.title}</h3>
                <p>{ch.desc}</p>
                <span className={styles.nodeUnderline} aria-hidden="true" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
