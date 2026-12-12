"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMMUNITIES_CONTENT } from '../landingData';
import styles from './TelegramCommunitiesSection.module.scss';
import shared from '../shared.module.scss';

export default function TelegramCommunitiesSection() {
  return (
    <section className={`${shared.section} ${styles.communitySection}`}>
      <WolfSectionBackdrop orbPattern="diagonal-tl" withSmoke />
      <div className="container-xl">
        <div className={styles.portalLayout}>
          {/* Left: Open Radar Broadcast Emblem (No Heavy Box) */}
          <div className={styles.broadcastOrbStage} aria-hidden="true">
            <div className={styles.radarRingOuter} />
            <div className={styles.radarRingMid} />
            <div className={styles.radarCore}>
              <svg width="42" height="42" viewBox="0 0 24 24" fill="currentColor">
                <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
              </svg>
            </div>

            {COMMUNITIES_CONTENT.channels.map((ch, idx) => (
              <div key={ch.title} className={`${styles.floatingTag} ${styles[`tagPos${idx}`]}`}>
                <span className={styles.tagDot} />
                <span>{ch.title}</span>
              </div>
            ))}
          </div>

          {/* Right: Editorial Hub + Open Channel Strip */}
          <div className={styles.editorialRight}>
            <span className={styles.eyebrow}>{COMMUNITIES_CONTENT.badge}</span>
            <h2>
              {COMMUNITIES_CONTENT.title1}{' '}
              <span>{COMMUNITIES_CONTENT.title2}</span>
            </h2>
            <p className={styles.desc}>{COMMUNITIES_CONTENT.description}</p>

            <div className={styles.channelStrip}>
              {COMMUNITIES_CONTENT.channels.map((ch) => (
                <div key={ch.title} className={styles.stripItem}>
                  <strong>{ch.title}</strong>
                  <span>{ch.desc}</span>
                </div>
              ))}
            </div>

            <div className={styles.ctaWrap}>
              <Link
                href={COMMUNITIES_CONTENT.cta.href}
                target="_blank"
                rel="noopener noreferrer"
                className={shared.primaryBtn}
              >
                <span>{COMMUNITIES_CONTENT.cta.label}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
