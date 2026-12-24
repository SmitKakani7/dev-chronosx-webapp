"use client";
import React from 'react';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import CommonCta from '@/components/commonCta';
import styles from './lunarSectionPage.module.scss';

export default function LunarSectionPage({
  badge,
  title1,
  title2,
  description,
  highlights = [],
  ctaTitle1 = 'Ready to Bring AI to',
  ctaTitle2 = 'Your Trading Desk?',
  ctaDesc = 'Experience institutional-grade AI chart intelligence, pattern detection, and quantitative strategies in just a few minutes.',
}) {
  return (
    <div className={styles.pageWrapper}>
      <section className={styles.heroSection}>
        <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="cyber-right" />
        <div className="container">
          <SectionHeader
            align="center"
            badge={badge}
            title1={title1}
            title2={title2}
            description={description}
          />

          {highlights.length > 0 && (
            <div className={styles.highlightsGrid}>
              {highlights.map((item, idx) => (
                <div key={idx} className={styles.highlightCard}>
                  <span className={styles.cardIndex}>{String(idx + 1).padStart(2, '0')}</span>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <CommonCta
        title1={ctaTitle1}
        title2={ctaTitle2}
        description={ctaDesc}
      />
    </div>
  );
}
