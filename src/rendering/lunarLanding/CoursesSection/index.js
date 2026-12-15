"use client";
import React from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COURSES_CONTENT } from '../landingData';
import styles from './CoursesSection.module.scss';
import shared from '../shared.module.scss';

const TRACK_GRAPHICS = [
  // 01 Forex: Session Wave & Price Action
  (
    <svg key="fx-gfx" className={styles.trackDiagram} viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <line x1="0" y1="50" x2="240" y2="50" stroke="rgba(129,217,255,0.14)" strokeDasharray="3 4" />
      <path d="M 10 50 L 42 36 L 72 44 L 112 22 L 146 32 L 188 14 L 230 18 L 230 58 L 10 58 Z" fill="rgba(0,183,255,0.08)" />
      <path d="M 10 50 L 42 36 L 72 44 L 112 22 L 146 32 L 188 14 L 230 18" stroke="#81d9ff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="112" cy="22" r="3.5" fill="#81d9ff" />
      <circle cx="188" cy="14" r="5.5" fill="rgba(20,216,144,0.22)" />
      <circle cx="188" cy="14" r="3.5" fill="#14d890" />
    </svg>
  ),
  // 02 Algo: Connected Strategy Pipeline Nodes
  (
    <svg key="algo-gfx" className={styles.trackDiagram} viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <line x1="28" y1="33" x2="212" y2="33" stroke="rgba(129,217,255,0.34)" strokeDasharray="4 4" />
      {[28, 88, 152, 212].map((cx, i) => (
        <g key={cx}>
          <rect x={cx - 12} y="21" width="24" height="24" rx="6" fill={i === 3 ? 'rgba(20,216,144,0.14)' : 'rgba(0,183,255,0.12)'} stroke={i === 3 ? 'rgba(20,216,144,0.52)' : 'rgba(129,217,255,0.42)'} />
          <circle cx={cx} cy="33" r="3.2" fill={i === 3 ? '#14d890' : '#81d9ff'} />
        </g>
      ))}
    </svg>
  ),
  // 03 Arbitrage: Dual-Venue Spread Bridge
  (
    <svg key="arb-gfx" className={styles.trackDiagram} viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <path d="M 24 44 C 70 12, 170 12, 216 44" stroke="#81d9ff" strokeWidth="1.7" strokeDasharray="4 4" />
      <path d="M 24 44 C 70 54, 170 54, 216 44" stroke="rgba(129,217,255,0.35)" strokeWidth="1.3" />
      <circle cx="24" cy="44" r="6" fill="rgba(0,183,255,0.2)" stroke="#81d9ff" />
      <circle cx="24" cy="44" r="2.5" fill="#81d9ff" />
      <circle cx="216" cy="44" r="6" fill="rgba(20,216,144,0.2)" stroke="#14d890" />
      <circle cx="216" cy="44" r="2.5" fill="#14d890" />
    </svg>
  ),
  // 04 AI Trading: Neural Constellation Mesh
  (
    <svg key="ai-gfx" className={styles.trackDiagram} viewBox="0 0 240 66" fill="none" aria-hidden="true">
      <line x1="36" y1="20" x2="120" y2="33" stroke="rgba(129,217,255,0.28)" />
      <line x1="36" y1="48" x2="120" y2="33" stroke="rgba(129,217,255,0.28)" />
      <line x1="120" y1="33" x2="204" y2="20" stroke="rgba(129,217,255,0.38)" />
      <line x1="120" y1="33" x2="204" y2="48" stroke="rgba(129,217,255,0.38)" />
      <circle cx="36" cy="20" r="4" fill="#81d9ff" />
      <circle cx="36" cy="48" r="4" fill="#81d9ff" />
      <circle cx="120" cy="33" r="8" fill="rgba(0,183,255,0.2)" stroke="#81d9ff" strokeWidth="1.5" />
      <circle cx="120" cy="33" r="3" fill="#ffffff" />
      <circle cx="204" cy="20" r="4" fill="#14d890" />
      <circle cx="204" cy="48" r="4" fill="#81d9ff" />
    </svg>
  ),
];

export default function CoursesSection() {
  return (
    <section
      className={`${shared.section} ${styles.coursesSection}`}
      aria-labelledby="courses-section-title"
    >
      <WolfSectionBackdrop orbPattern="diagonal-tr" withSmoke />
      <div className={styles.ambientGrid} aria-hidden="true" />

      <div className="container-xl">
        {/* Top Split Header */}
        <div className={styles.topHeader}>
          <div className={styles.headerCopy}>
            <span className={styles.eyebrow}>
              <span className={styles.eyebrowDot} aria-hidden="true" />
              <span>{COURSES_CONTENT.badge}</span>
            </span>
            <h2 id="courses-section-title">
              {COURSES_CONTENT.title1}{' '}
              <span>{COURSES_CONTENT.title2}</span>
            </h2>
            <p>{COURSES_CONTENT.description}</p>
          </div>

          <Link href={COURSES_CONTENT.cta.href} className={shared.primaryBtn}>
            <span>{COURSES_CONTENT.cta.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* 4 Illustrated Academy Track Modules */}
        <div className={styles.academyGrid}>
          {COURSES_CONTENT.categories.map((course, idx) => (
            <Link key={course.title} href={COURSES_CONTENT.cta.href} className={styles.academyCard}>
              <div className={styles.cardMeta}>
                <span className={styles.trackTag}>{course.tag}</span>
                <div className={styles.cardMetaRight}>
                  <span className={styles.trackIndex}>0{idx + 1}</span>
                  <span className={styles.cardArrow} aria-hidden="true">↗</span>
                </div>
              </div>

              <div className={styles.diagramStage}>
                {TRACK_GRAPHICS[idx % TRACK_GRAPHICS.length]}
              </div>

              <h3>{course.title}</h3>
              <p>{course.desc}</p>

              <div className={styles.topicPills}>
                {course.topics.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>

              <div className={styles.footerBar} aria-hidden="true">
                <span className={styles.footerBarFill} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
