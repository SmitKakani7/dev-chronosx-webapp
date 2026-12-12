"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMMUNITIES_CONTENT } from '../landingData';
import styles from './TelegramCommunitiesSection.module.scss';
import shared from '../shared.module.scss';

export default function TelegramCommunitiesSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="diagonal-tl" wolfMotif="emblem-subtle" />
      <div className="container">
        <div className={`${shared.glassCard} ${styles.banner}`}>
          <span className={styles.eyebrow}>{COMMUNITIES_CONTENT.badge}</span>
          <h2>
            {COMMUNITIES_CONTENT.title1}{' '}
            <span>{COMMUNITIES_CONTENT.title2}</span>
          </h2>
          <p>{COMMUNITIES_CONTENT.description}</p>
          <div className={styles.ctaWrap}>
            <Link href={COMMUNITIES_CONTENT.cta.href} className={shared.primaryBtn}>
              <span>{COMMUNITIES_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
