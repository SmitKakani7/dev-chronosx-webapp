"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import CommonCta from '@/components/commonCta';
import { fetchActiveCommunitiesClient } from '@/services/communitiesService';
import CommunityBackdrop from './CommunityBackdrop';
import PlatformIcon from './PlatformIcon';
import styles from './community.module.scss';

export default function CommunityView({ communities: ssrCommunities }) {
  const [communities, setCommunities] = useState(() =>
    Array.isArray(ssrCommunities) ? ssrCommunities : []
  );

  useEffect(() => {
    let active = true;
    fetchActiveCommunitiesClient().then((list) => {
      if (active && list !== null) setCommunities(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeCommunities = communities.filter((item) => item && item.is_active !== false);

  return (
    <div className={styles.pageWrapper}>
      <section className={styles.heroSection} aria-labelledby="community-title">
        <CommunityBackdrop />
        <div className={`container ${styles.heroContent}`}>
          <header className={styles.intro}>
            <p className={styles.eyebrow}>Global Network</p>
            <h1 id="community-title">Lunar Wolf <strong>Community</strong></h1>
            <p className={styles.lead}>
              Connect with active forex, gold, and quantitative traders sharing strategy playbooks, market setups, and execution insights.
            </p>
          </header>

          {/* Dynamic Communities Cards from GET /api/v1/communities (hidden when empty) */}
          {activeCommunities.length > 0 && (
            <div className={styles.communitiesGrid}>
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

                    <h2>{card.title}</h2>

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
                        <span className={styles.joinArrow} aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <CommonCta
        className={styles.cta}
        title1="Ready to Bring AI to"
        title2="Your Trading Desk?"
        description="Experience institutional-grade AI chart intelligence, pattern detection, and quantitative strategies in just a few minutes."
      />
    </div>
  );
}
