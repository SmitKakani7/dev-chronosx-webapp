"use client";
import React from 'react';
import Link from 'next/link';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COURSES_CONTENT } from '../landingData';
import styles from './CoursesSection.module.scss';
import shared from '../shared.module.scss';

export default function CoursesSection() {
  return (
    <section className={shared.section}>
      <WolfSectionBackdrop orbPattern="diagonal-tr" withSmoke />
      <div className="container">
        <SectionHeader
          align="center"
          badge={COURSES_CONTENT.badge}
          title1={COURSES_CONTENT.title1}
          title2={COURSES_CONTENT.title2}
          description={COURSES_CONTENT.description}
        />

        <div className={styles.grid}>
          {COURSES_CONTENT.categories.map((category, idx) => (
            <div key={category} className={`${shared.glassCard} ${styles.courseCard}`}>
              <span className={styles.num}>{String(idx + 1).padStart(2, '0')}</span>
              <h3>{category}</h3>
            </div>
          ))}
        </div>

        <div className={styles.ctaCenter}>
          <Link href={COURSES_CONTENT.cta.href} className={shared.primaryBtn}>
            <span>{COURSES_CONTENT.cta.label}</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
