"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMPETITIONS_CONTENT } from '../landingData';
import styles from './TradingCompetitionsSection.module.scss';
import shared from '../shared.module.scss';

export default function TradingCompetitionsSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="moon-tl" />
      <div className="container">
        <div className={styles.headerBlock}>
          <span className={styles.eyebrow}>{COMPETITIONS_CONTENT.badge}</span>
          <h2>
            {COMPETITIONS_CONTENT.title1} <span>{COMPETITIONS_CONTENT.title2}</span>
          </h2>
          <p>{COMPETITIONS_CONTENT.description}</p>
        </div>

        <div className={`${shared.glassCard} ${styles.leaderboardCard}`}>
          <div className={styles.tableHeader}>
            <h3>{COMPETITIONS_CONTENT.leaderboardTitle}</h3>
            <span className={styles.liveTag}>Sample leaderboard</span>
          </div>

          <div className={styles.tableRows}>
            {COMPETITIONS_CONTENT.topThree.map((row, idx) => (
              <div
                key={row.rank}
                className={`${styles.tableRow} ${idx === 0 ? styles.goldRow : ''}`}
              >
                <div className={styles.rankCol}>
                  <span className={styles.rankCircle}>#{row.rank}</span>
                  <span className={styles.placeLabel}>{row.badge}</span>
                </div>
                <strong className={styles.traderName}>{row.trader}</strong>
                <span className={styles.pairTag}>{row.pair}</span>
                <span className={styles.scoreVal}>{row.score}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.ctaCenter}>
          <Link href={COMPETITIONS_CONTENT.cta.href} className={shared.primaryBtn}>
            <span>{COMPETITIONS_CONTENT.cta.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
