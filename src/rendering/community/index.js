"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import CommonCta from '@/components/commonCta';
import { fetchActiveCommunitiesClient } from '@/services/communitiesService';
import styles from './community.module.scss';

function PlatformIcon({ platform, size = 24 }) {
  const key = String(platform || '').trim().toLowerCase();

  if (key.includes('telegram')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
      </svg>
    );
  }

  if (key.includes('discord')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    );
  }

  if (key.includes('whatsapp')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
      </svg>
    );
  }

  if (key.includes('youtube')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
        <path d="m10 15 5-3-5-3v6Z" />
      </svg>
    );
  }

  if (key === 'x' || key.includes('twitter')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  if (key.includes('instagram')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
      </svg>
    );
  }

  if (key.includes('facebook')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    );
  }

  if (key.includes('linkedin')) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
        <rect width="4" height="12" x="2" y="9" />
        <circle cx="4" cy="4" r="2" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

const HIGHLIGHTS = [
  {
    title: 'Trader Discussions',
    desc: 'Collaborate on technical setups, macro catalysts, and automated trading workflows across global sessions.',
  },
  {
    title: 'Shared Playbooks',
    desc: 'Explore community-tested strategy templates and adapt indicator rules to your trading style.',
  },
  {
    title: 'Partner & Affiliate Network',
    desc: 'Grow alongside the Lunar Wolf ecosystem with transparent referral and IB partnership programs.',
  },
];

export default function CommunityView({ communities: ssrCommunities }) {
  const [communities, setCommunities] = useState(() =>
    Array.isArray(ssrCommunities) ? ssrCommunities : []
  );

  useEffect(() => {
    let active = true;
    fetchActiveCommunitiesClient().then((list) => {
      if (active) setCommunities(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeCommunities = communities.filter((item) => item && item.is_active !== false);

  const gridClass =
    activeCommunities.length === 1
      ? styles.cardsSingle
      : activeCommunities.length === 2
      ? styles.cardsTwo
      : styles.cardsThree;

  return (
    <div className={styles.pageWrapper}>
      <section className={styles.heroSection}>
        <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="cyber-right" />
        <div className="container">
          <SectionHeader
            align="center"
            badge="GLOBAL NETWORK"
            title1="Lunar Wolf"
            title2="Community."
            description="Connect with active forex, gold, and quantitative traders sharing strategy playbooks, market setups, and execution insights."
          />

          {/* Dynamic Communities Cards from GET /api/v1/communities (hidden when empty) */}
          {activeCommunities.length > 0 && (
            <div className={`${styles.communitiesGrid} ${gridClass}`}>
              {activeCommunities.map((card) => {
                const features = Array.isArray(card.features)
                  ? card.features.filter((f) => typeof f === 'string' && f.trim().length > 0)
                  : [];

                return (
                  <article key={card.id} className={styles.communityCard}>
                    <div className={styles.cardTop}>
                      <span className={styles.platformIconBox}>
                        <PlatformIcon platform={card.platform} size={24} />
                      </span>
                      {card.platform && (
                        <span className={styles.platformBadge}>{card.platform}</span>
                      )}
                    </div>

                    <h3>{card.title}</h3>

                    {card.description && (
                      <p className={styles.cardDesc}>{card.description}</p>
                    )}

                    {features.length > 0 && (
                      <ul className={styles.featureList}>
                        {features.map((feat, idx) => (
                          <li key={`${card.id}-feat-${idx}`}>
                            <span className={styles.featureDot} aria-hidden="true">✦</span>
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className={styles.cardFooter}>
                      <Link
                        href={card.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.joinBtn}
                      >
                        <PlatformIcon platform={card.platform} size={17} />
                        <span>Join Our Community</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Community Highlights */}
          <div className={styles.highlightsGrid}>
            {HIGHLIGHTS.map((item, idx) => (
              <div key={item.title} className={styles.highlightCard}>
                <span className={styles.cardIndex}>{String(idx + 1).padStart(2, '0')}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <CommonCta
        title1="Ready to Bring AI to"
        title2="Your Trading Desk?"
        description="Experience institutional-grade AI chart intelligence, pattern detection, and quantitative strategies in just a few minutes."
      />
    </div>
  );
}
