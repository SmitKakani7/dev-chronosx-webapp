"use client";
import React from 'react';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COMPETITIONS_CONTENT } from '../landingData';
import styles from './TradingCompetitionsSection.module.scss';
import shared from '../shared.module.scss';

const ARC_PATH = 'M 31.5 102 A 56 56 0 1 1 128.5 102';
const ARC_LENGTH = 234.57;

function RankEmblemIcon({ rank }) {
  if (rank === 1) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    );
  }
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}

export default function TradingCompetitionsSection() {
  const [first, second, third] = COMPETITIONS_CONTENT.topThree;
  const podiumOrder = [second, first, third].filter(Boolean);

  return (
    <section
      className={`${shared.section} ${styles.competitionsSection}`}
      aria-labelledby="trading-competitions-title"
    >
      <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="moon-tl" withSmoke />

      <div className="container-xl">
        {/* Top Header Row */}
        <div className={styles.arenaHeader}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>{COMPETITIONS_CONTENT.badge}</span>
            </span>
            <h2 id="trading-competitions-title">
              {COMPETITIONS_CONTENT.title1}
              <br />
              <span>{COMPETITIONS_CONTENT.title2}</span>
            </h2>
            <p>{COMPETITIONS_CONTENT.description}</p>
          </div>

          {/* Open Divider-Separated Highlights Strip */}
          <div className={styles.headerStats}>
            <div className={styles.headerStatItem}>
              <div className={styles.statWithIcon}>
                <span className={styles.statIconBox} aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
                  </svg>
                </span>
                <div>
                  <strong>{COMPETITIONS_CONTENT.highlights[0].value}</strong>
                  <span>{COMPETITIONS_CONTENT.highlights[0].label}</span>
                </div>
              </div>
            </div>

            <div className={styles.headerStatItem}>
              <strong>{COMPETITIONS_CONTENT.highlights[1].value}</strong>
              <div className={styles.pairMicroPills}>
                <span>EUR/USD</span>
                <span>XAU/USD</span>
              </div>
            </div>

            <div className={styles.headerStatItem}>
              <strong className={styles.liveScoreLabel}>
                <span>{COMPETITIONS_CONTENT.highlights[2].value}</span>
                <span className={styles.liveMiniDot} aria-hidden="true" />
              </strong>
              <span>{COMPETITIONS_CONTENT.highlights[2].label}</span>
            </div>
          </div>
        </div>

        {/* Subheader Caption Row */}
        <div className={styles.podiumCaptionRow}>
          <div className={styles.captionLeft}>
            <span className={styles.pulseDot} aria-hidden="true" />
            <h3>{COMPETITIONS_CONTENT.leaderboardTitle}</h3>
          </div>
          <span className={styles.liveTag}>
            <span>Sample leaderboard</span>
            <span aria-hidden="true">↗</span>
          </span>
        </div>

        {/* Open Wave-Crest Podium Stage (#2 | #1 Champion | #3) */}
        <div className={styles.waveStage}>
          {/* Flowing Multi-Wave Horizon SVG */}
          <svg
            className={styles.waveBackdropSvg}
            viewBox="0 0 1200 220"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="arenaWaveMain" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                <stop offset="18%" stopColor="#81d9ff" stopOpacity="0.45" />
                <stop offset="50%" stopColor="#7dd3fc" stopOpacity="0.95" />
                <stop offset="82%" stopColor="#e59a5c" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#e59a5c" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="arenaWaveSoft" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#81d9ff" stopOpacity="0" />
                <stop offset="50%" stopColor="#81d9ff" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#81d9ff" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 160 C110 160, 145 96, 220 96 C315 96, 375 182, 465 130 C525 94, 558 34, 600 34 C642 34, 675 94, 735 130 C825 182, 885 96, 980 96 C1055 96, 1090 160, 1200 160"
              stroke="url(#arenaWaveMain)"
              strokeWidth="1.8"
            />
            <path
              d="M20 142 C130 176, 195 118, 280 122 C385 128, 465 56, 600 56 C735 56, 815 128, 920 122 C1005 118, 1070 176, 1180 142"
              stroke="url(#arenaWaveSoft)"
              strokeWidth="1.2"
            />
            <path
              d="M60 185 C190 145, 290 190, 410 145 C500 112, 548 76, 600 76 C652 76, 700 112, 790 145 C910 190, 1010 145, 1140 185"
              stroke="url(#arenaWaveSoft)"
              strokeWidth="1"
            />
          </svg>

          <div className={styles.podiumGrid}>
            {podiumOrder.map((row) => {
              const isFirst = row.rank === 1;
              const isSecond = row.rank === 2;
              const rankClass = isFirst
                ? styles.nodeFirst
                : isSecond
                ? styles.nodeSecond
                : styles.nodeThird;
              const dashOffset = ARC_LENGTH * (1 - row.pct / 100);
              const arcGradId = `score-arc-grad-${row.rank}`;

              return (
                <div key={row.rank} className={`${styles.podiumNode} ${rankClass}`}>
                  {/* Crest Emblem */}
                  <div className={styles.emblemWrap}>
                    {isFirst && <span className={styles.championRays} aria-hidden="true" />}
                    <span className={styles.emblemOuterRing} aria-hidden="true" />
                    <span className={styles.emblemCircle}>
                      <RankEmblemIcon rank={row.rank} />
                    </span>
                  </div>

                  {/* Place + Trader + Pair */}
                  <span className={styles.placeLabel}>{row.badge}</span>
                  <strong className={styles.traderName}>{row.trader}</strong>
                  <span className={styles.pairLine}>
                    Primary Instrument: <b>{row.pair}</b>
                  </span>

                  {/* Circular Arc Gauge */}
                  <div className={styles.gaugeWrap}>
                    <svg className={styles.gaugeSvg} viewBox="0 0 160 124" fill="none" aria-hidden="true">
                      <defs>
                        <linearGradient id={arcGradId} x1="20" y1="100" x2="140" y2="30" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor={isFirst ? '#38bdf8' : isSecond ? '#60a5fa' : '#38bdf8'} />
                          <stop offset="100%" stopColor={isFirst ? '#34d399' : isSecond ? '#bae6fd' : '#7dd3fc'} />
                        </linearGradient>
                      </defs>
                      <path
                        d={ARC_PATH}
                        className={styles.gaugeTrack}
                        strokeWidth="8"
                        strokeLinecap="round"
                      />
                      <path
                        d={ARC_PATH}
                        stroke={`url(#${arcGradId})`}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={ARC_LENGTH}
                        strokeDashoffset={dashOffset}
                        className={styles.gaugeProgress}
                      />
                    </svg>

                    <div className={styles.gaugeCenter}>
                      <strong className={styles.gaugeScore}>{row.score}</strong>
                      {isFirst && (
                        <span className={styles.gaugeLiveRow}>
                          <span className={styles.gaugeLiveDot} aria-hidden="true" />
                          <span>Live Score</span>
                        </span>
                      )}
                      <span className={styles.gaugeCaption}>Arena Score</span>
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
