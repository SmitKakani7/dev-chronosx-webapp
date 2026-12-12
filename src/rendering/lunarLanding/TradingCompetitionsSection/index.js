"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMPETITIONS_CONTENT } from '../landingData';
import styles from './TradingCompetitionsSection.module.scss';
import shared from '../shared.module.scss';

export default function TradingCompetitionsSection() {
  const [first, second, third] = COMPETITIONS_CONTENT.topThree;
  const podiumOrder = [second, first, third].filter(Boolean);

  return (
    <section className={`${shared.section} ${styles.competitionsSection}`}>
      <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="moon-tl" />
      <div className="container-xl">
        {/* Arena Scoreboard Header Row */}
        <div className={styles.arenaHeader}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>{COMPETITIONS_CONTENT.badge}</span>
            <h2>
              {COMPETITIONS_CONTENT.title1}{' '}
              <span>{COMPETITIONS_CONTENT.title2}</span>
            </h2>
            <p>{COMPETITIONS_CONTENT.description}</p>
          </div>

          <Link href={COMPETITIONS_CONTENT.cta.href} className={shared.primaryBtn}>
            <span>{COMPETITIONS_CONTENT.cta.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Visual 3-Column Olympic Arena Podium (#2 | #1 Champion | #3) */}
        <div className={styles.podiumStage}>
          <div className={styles.podiumCaptionRow}>
            <h3>{COMPETITIONS_CONTENT.leaderboardTitle}</h3>
            <span className={styles.liveTag}>Sample leaderboard</span>
          </div>

          <div className={styles.podiumGrid}>
            {podiumOrder.map((row) => {
              const isFirst = row.rank === 1;
              return (
                <div
                  key={row.rank}
                  className={`${styles.podiumCard} ${isFirst ? styles.podiumFirst : styles.podiumSide}`}
                >
                  <div className={styles.podiumRankRow}>
                    <span className={styles.rankBadge}>#{row.rank}</span>
                    <span className={styles.placePill}>{row.badge}</span>
                  </div>

                  <strong className={styles.traderName}>{row.trader}</strong>
                  <span className={styles.pairLine}>Primary Instrument: {row.pair}</span>

                  <div className={styles.scoreBlock}>
                    <div className={styles.scoreTop}>
                      <span>Arena Score</span>
                      <strong>{row.score}</strong>
                    </div>
                    <div className={styles.scoreTrack}>
                      <span className={styles.scoreFill} style={{ width: `${row.pct}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
