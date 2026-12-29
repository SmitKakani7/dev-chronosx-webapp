"use client";
import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useLanguage } from '@/context/LanguageContext';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import SectionHeader from '@/components/sectionHeader';
import styles from './aboutUs.module.scss';

const PILLAR_ICONS = [
  // 01 Automated EA Solutions
  (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <rect x="9" y="9" width="6" height="6" rx="1" />
      <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
    </svg>
  ),
  // 02 AI Trading Intelligence
  (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 5-5" />
      <path d="M16 8h3v3" />
    </svg>
  ),
  // 03 Education & Professional Courses
  (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  ),
  // 04 Algorithmic Collaborations
  (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="5" r="3" />
      <circle cx="5" cy="19" r="3" />
      <circle cx="19" cy="19" r="3" />
      <path d="M10.5 7.5 6.5 16.5M13.5 7.5l4 9M8 19h8" />
    </svg>
  ),
];

const APPROACH_ICONS = [
  // Technology First
  (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  // Continuous Innovation
  (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
      <path d="M19 3v4M21 5h-4" />
    </svg>
  ),
  // Collaboration
  (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  // Knowledge & Growth
  (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c3 3 9 3 12 0v-5" />
    </svg>
  ),
];

export default function AboutUs() {
  const { t } = useLanguage();

  const pillars = [
    {
      num: '01',
      href: '/ea-marketplace',
      title: t('aboutUs.pillars.p1Title', '01. Automated EA Solutions'),
      tagline: t('aboutUs.pillars.p1Tagline', 'Automation. Precision. Structured Execution.'),
      desc: t('aboutUs.pillars.p1Desc', 'Discover automated trading solutions designed to execute predefined strategies through supported trading platforms. Our Expert Advisors focus on systematic execution, strategy logic, and structured risk management.'),
      items: [
        t('aboutUs.pillars.p1Item1', 'Automated Forex trading systems'),
        t('aboutUs.pillars.p1Item2', 'Strategy-based execution solutions'),
        t('aboutUs.pillars.p1Item3', 'Risk-aware trading frameworks'),
        t('aboutUs.pillars.p1Item4', 'Continuous strategy testing and refinement'),
      ],
    },
    {
      num: '02',
      href: '/intelligence',
      title: t('aboutUs.pillars.p4Title', '02. AI Trading Intelligence'),
      tagline: t('aboutUs.pillars.p4Tagline', 'Smarter Insights. Better-Informed Decisions.'),
      desc: t('aboutUs.pillars.p4Desc', 'We integrate artificial intelligence into trading workflows to simplify market analysis and provide technology-driven insights. Our AI-powered tools help traders analyze charts, understand market conditions, and explore potential trading opportunities.'),
      items: [
        t('aboutUs.pillars.p4Item1', 'AI-powered chart analysis'),
        t('aboutUs.pillars.p4Item2', 'Intelligent market insights'),
        t('aboutUs.pillars.p4Item3', 'AI trading signals'),
        t('aboutUs.pillars.p4Item4', 'Automated strategy analysis and optimization tools'),
      ],
    },
    {
      num: '03',
      href: '/education',
      title: t('aboutUs.pillars.p3Title', '03. Education & Professional Courses'),
      tagline: t('aboutUs.pillars.p3Tagline', 'Learn the Market. Develop Your Skills.'),
      desc: t('aboutUs.pillars.p3Desc', 'We believe knowledge is an essential part of every trading journey. Our educational initiatives are designed to help individuals understand financial markets, trading concepts, strategies, and technology through structured learning experiences.'),
      items: [
        t('aboutUs.pillars.p3Item1', 'Forex trading education'),
        t('aboutUs.pillars.p3Item2', 'Trading strategy development'),
        t('aboutUs.pillars.p3Item3', 'Algorithmic trading learning'),
        t('aboutUs.pillars.p3Item4', 'Professional courses and practical guidance'),
      ],
    },
    {
      num: '04',
      href: '/collaboration',
      title: t('aboutUs.pillars.p2Title', '04. Algorithmic Collaborations'),
      tagline: t('aboutUs.pillars.p2Tagline', 'Collaborate. Innovate. Build Algorithms.'),
      desc: t('aboutUs.pillars.p2Desc', 'We create opportunities for traders, developers, and trading businesses to collaborate on algorithmic trading solutions. From customized algorithms to flexible collaboration models, we support different algorithm development requirements.'),
      items: [
        t('aboutUs.pillars.p2Item1', 'Custom algorithm development'),
        t('aboutUs.pillars.p2Item2', 'Arbitrage algorithm solutions'),
        t('aboutUs.pillars.p2Item3', 'Algorithm rental opportunities'),
        t('aboutUs.pillars.p2Item4', 'Introducing Broker (IB) collaborations'),
      ],
    },
  ];

  const principles = [
    {
      title: t('aboutUs.approach.p1Title', 'Technology First'),
      desc: t('aboutUs.approach.p1Desc', 'Embracing modern technologies to develop smarter trading solutions.'),
    },
    {
      title: t('aboutUs.approach.p2Title', 'Continuous Innovation'),
      desc: t('aboutUs.approach.p2Desc', 'Constantly exploring new ideas, strategies, and development opportunities.'),
    },
    {
      title: t('aboutUs.approach.p3Title', 'Collaboration'),
      desc: t('aboutUs.approach.p3Desc', 'Building meaningful partnerships with traders, developers, and businesses.'),
    },
    {
      title: t('aboutUs.approach.p4Title', 'Knowledge & Growth'),
      desc: t('aboutUs.approach.p4Desc', 'Encouraging continuous learning and deeper understanding of trading technology.'),
    },
  ];

  const audiences = [
    {
      audience: t('aboutUs.serve.row1Audience', 'Individual Traders'),
      explore: t('aboutUs.serve.row1Explore', 'Automated EAs, AI tools and education'),
    },
    {
      audience: t('aboutUs.serve.row2Audience', 'Algo Developers'),
      explore: t('aboutUs.serve.row2Explore', 'Custom algorithm development and collaborations'),
    },
    {
      audience: t('aboutUs.serve.row3Audience', 'Trading Businesses'),
      explore: t('aboutUs.serve.row3Explore', 'Algorithmic solutions and partnership opportunities'),
    },
    {
      audience: t('aboutUs.serve.row4Audience', 'Aspiring Traders'),
      explore: t('aboutUs.serve.row4Explore', 'Trading courses, learning resources and skill development'),
    },
  ];

  const scrollToPillars = () => {
    document.getElementById('what-we-do')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className={styles.aboutPage}>
      {/* 1. Hero Section */}
      <section className={styles.heroSection}>
        <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="howl-right" withSmoke />
        <div className="container-xl">
          <motion.div
            className={styles.heroContent}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <span className={styles.eyebrow}>{t('aboutUs.heroBadge', 'ABOUT LUNAR WOLF')}</span>
            <h1>
              {t('aboutUs.heroTitle1', 'Beyond Trading.')}{' '}
              <span>{t('aboutUs.heroTitle2', 'Building a Smarter Trading Ecosystem.')}</span>
            </h1>
            <p className={styles.heroLead}>
              {t('aboutUs.heroLead', 'Lunar Wolf is a multi-dimensional trading technology ecosystem bringing together automated trading solutions, algorithmic collaborations, advanced AI-powered market intelligence, and professional trading education.')}
            </p>
            <p className={styles.heroSub}>
              {t('aboutUs.heroSub', 'From developing automated trading systems to collaborating on algorithmic strategies and empowering traders through education, we are focused on making trading technology more accessible, structured, and intelligent.')}
            </p>
            <div className={styles.heroCtaWrap}>
              <button type="button" onClick={scrollToPillars} className={styles.primaryBtn}>
                <span>{t('aboutUs.heroCta', 'Explore Our Ecosystem')}</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Who We Are */}
      <section className={styles.whoWeAreSection}>
        <div className="container-xl">
          <div className={styles.whoWeAreGrid}>
            <div className={styles.whoLeft}>
              <span className={styles.eyebrow}>{t('aboutUs.whoBadge', 'WHO WE ARE')}</span>
              <h2>
                {t('aboutUs.whoTitle1', 'More Than a Trading Platform.')}{' '}
                <span>{t('aboutUs.whoTitle2', 'An Ecosystem Built Around Possibilities.')}</span>
              </h2>
            </div>
            <div className={styles.whoRight}>
              <p>{t('aboutUs.whoP1', 'At Lunar Wolf, we believe the future of trading lies at the intersection of technology, innovation, automation, and knowledge.')}</p>
              <p>{t('aboutUs.whoP2', 'We bring together different aspects of the trading industry under one ecosystem. Whether someone is looking for automated trading solutions, customized algorithmic development, AI-powered market tools, or professional trading education, Lunar Wolf aims to provide solutions that support different trading needs.')}</p>
              <p>{t('aboutUs.whoP3', 'Our approach combines technological development, strategic collaboration, continuous learning, and intelligent trading solutions to create an ecosystem that evolves with the financial markets.')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. What We Do – Four Core Pillars */}
      <section id="what-we-do" className={styles.pillarsSection}>
        <WolfSectionBackdrop orbPattern="diagonal-tr" withSmoke />
        <div className="container-xl">
          <SectionHeader
            badge={t('aboutUs.pillarsBadge', 'WHAT WE DO')}
            title1={t('aboutUs.pillarsTitle1', 'Four Core ')}
            title2={t('aboutUs.pillarsTitle2', 'Pillars')}
          />

          <div className={styles.pillarsGrid}>
            {pillars.map((pillar, idx) => (
              <motion.article
                key={pillar.num}
                className={styles.pillarCard}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
              >
                <div className={styles.pillarTop}>
                  <span className={styles.pillarIcon}>{PILLAR_ICONS[idx]}</span>
                  <Link href={pillar.href} className={styles.pillarArrow} aria-label={pillar.title}>
                    ↗
                  </Link>
                </div>
                <h3>{pillar.title}</h3>
                <span className={styles.pillarTagline}>{pillar.tagline}</span>
                <p className={styles.pillarDesc}>{pillar.desc}</p>
                <ul className={styles.pillarList}>
                  {pillar.items.map((item) => (
                    <li key={item}>
                      <span className={styles.bulletDot} aria-hidden="true">✦</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Our Vision & Mission */}
      <section className={styles.visionMissionSection}>
        <div className="container-xl">
          <div className={styles.vmGrid}>
            <div className={styles.vmBlock}>
              <span className={styles.eyebrow}>{t('aboutUs.visionLabel', 'OUR VISION')}</span>
              <h3>{t('aboutUs.visionTitle', 'Shaping the Future of Intelligent Trading.')}</h3>
              <p>{t('aboutUs.visionDesc', 'To build a comprehensive trading ecosystem where automation, algorithmic innovation, artificial intelligence, and education come together to create new possibilities for traders and trading businesses worldwide.')}</p>
            </div>
            <div className={styles.vmDivider} aria-hidden="true" />
            <div className={styles.vmBlock}>
              <span className={styles.eyebrow}>{t('aboutUs.missionLabel', 'OUR MISSION')}</span>
              <h3>{t('aboutUs.missionTitle', 'Making Trading Technology More Accessible.')}</h3>
              <p>{t('aboutUs.missionDesc', 'Our mission is to develop innovative trading solutions, encourage meaningful algorithmic collaborations, provide valuable educational opportunities, and integrate intelligent technologies that support more informed and structured trading experiences.')}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Our Approach */}
      <section className={styles.approachSection}>
        <div className="container-xl">
          <SectionHeader
            badge={t('aboutUs.approachBadge', 'THE LUNAR WOLF PHILOSOPHY')}
            title1={t('aboutUs.approachTitle1', 'Innovation That Goes')}
            title2={t('aboutUs.approachTitle2', 'Beyond Conventional Trading.')}
            description={t('aboutUs.approachSubtitle', 'We focus on four principles that guide the way we develop and deliver our solutions.')}
          />
          <div className={styles.approachGrid}>
            {principles.map((p, idx) => (
              <div key={p.title} className={styles.approachItem}>
                <span className={styles.approachIcon}>{APPROACH_ICONS[idx]}</span>
                <h4>{p.title}</h4>
                <p>{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Who We Serve */}
      <section className={styles.serveSection}>
        <div className="container-xl">
          <SectionHeader
            badge={t('aboutUs.serveBadge', 'WHO WE SERVE')}
            title1={t('aboutUs.serveTitle1', 'Solutions for Every Side')}
            title2={t('aboutUs.serveTitle2', 'of the Trading Journey.')}
            description={t('aboutUs.serveSubtitle', 'Lunar Wolf brings together different solutions for different participants in the trading ecosystem.')}
          />
          <div className={styles.serveTable}>
            <div className={styles.serveHeader}>
              <span>{t('aboutUs.serveColAudience', 'Audience')}</span>
              <span>{t('aboutUs.serveColExplore', 'What they can explore')}</span>
            </div>
            {audiences.map((row) => (
              <div key={row.audience} className={styles.serveRow}>
                <strong>{row.audience}</strong>
                <span>{row.explore}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Final CTA Section */}
      <section className={styles.finalCtaSection}>
        <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="pack-horizon" withSmoke />
        <div className="container-xl">
          <div className={styles.finalCtaBox}>
            <span className={styles.eyebrow}>{t('aboutUs.ctaBadge', 'JOIN THE LUNAR WOLF ECOSYSTEM')}</span>
            <h2>
              {t('aboutUs.ctaTitle1', 'Your Trading Journey. Our Technology.')}{' '}
              <span>{t('aboutUs.ctaTitle2', 'Endless Possibilities.')}</span>
            </h2>
            <p>{t('aboutUs.ctaDesc', 'Whether you want to automate your strategies, collaborate on algorithmic solutions, develop your trading knowledge, or explore AI-powered trading technology, Lunar Wolf brings opportunities together under one ecosystem.')}</p>
            <Link href="/" className={styles.primaryBtn}>
              <span>{t('aboutUs.ctaButton', 'Explore Lunar Wolf')}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
