'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import { CommunityIcon } from '@/icons/sidebarIcons';
import { useLanguage } from '@/context/LanguageContext';
import { fetchActiveCommunitiesClient } from '@/services/communitiesService';
import PlatformIcon from './PlatformIcon';
import styles from './dashboardCommunity.module.scss';

const SearchIcon = () => (
  <svg
    className={styles.searchIcon}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#00B7FF"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const ExternalLinkIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    <polyline points="15 3 21 3 21 9" />
    <line x1="10" y1="14" x2="21" y2="3" />
  </svg>
);

const FeatureCheckIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.3"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

export default function DashboardCommunityView({ communities: ssrCommunities }) {
  const { t } = useLanguage();
  const [communities, setCommunities] = useState(() =>
    Array.isArray(ssrCommunities) ? ssrCommunities : []
  );
  const [isLoading, setIsLoading] = useState(() => !Array.isArray(ssrCommunities) || ssrCommunities.length === 0);
  const [selectedPlatform, setSelectedPlatform] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let active = true;
    fetchActiveCommunitiesClient()
      .then((list) => {
        if (active && list !== null) {
          setCommunities(list);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeCommunities = useMemo(
    () => communities.filter((item) => item && item.is_active !== false),
    [communities]
  );

  const platforms = useMemo(() => {
    const unique = new Set(
      activeCommunities.map((item) => String(item.platform || '').trim()).filter(Boolean)
    );
    return ['All', ...Array.from(unique)];
  }, [activeCommunities]);

  const filteredCommunities = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return activeCommunities.filter((card) => {
      const platformName = String(card.platform || '').trim();
      const matchesPlatform =
        selectedPlatform === 'All' || platformName.toLowerCase() === selectedPlatform.toLowerCase();

      if (!matchesPlatform) return false;
      if (!q) return true;

      const features = Array.isArray(card.features) ? card.features.join(' ') : '';
      return (
        String(card.title || '').toLowerCase().includes(q) ||
        String(card.description || '').toLowerCase().includes(q) ||
        platformName.toLowerCase().includes(q) ||
        features.toLowerCase().includes(q)
      );
    });
  }, [activeCommunities, selectedPlatform, searchQuery]);

  const badgeIcon = (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );

  const rightAction = (
    <div className={styles.channelCountPill}>
      <span className={styles.liveDot} aria-hidden="true" />
      <span>
        {activeCommunities.length} {activeCommunities.length === 1 ? t('community.channelSingular', 'Channel') : t('community.channelPlural', 'Channels')}
      </span>
    </div>
  );

  return (
    <div className={styles.communityPage}>
      <CommonSectionHeader
        as="h1"
        icon={<CommunityIcon width={26} height={26} />}
        badge={t('community.badge', 'GLOBAL NETWORK')}
        badgeIcon={badgeIcon}
        title1={t('community.titlePart1', 'Lunar Wolf')}
        title2={t('community.titlePart2', 'Community')}
        subtitle={t(
          'community.subtitle',
          'Connect with active forex, gold, and quantitative traders sharing strategy playbooks, market setups, and execution insights.'
        )}
        rightAction={rightAction}
      />

      {activeCommunities.length > 0 && (
        <div className={styles.controlsRow}>
          <div className={styles.tabs}>
            {platforms.map((platform) => {
              const count =
                platform === 'All'
                  ? activeCommunities.length
                  : activeCommunities.filter(
                      (c) => String(c.platform || '').trim().toLowerCase() === platform.toLowerCase()
                    ).length;

              return (
                <button
                  key={platform}
                  type="button"
                  className={`${styles.tabBtn} ${selectedPlatform === platform ? styles.active : ''}`}
                  onClick={() => setSelectedPlatform(platform)}
                >
                  <span>{platform}</span>
                  <span className={styles.tabBadge}>{count}</span>
                </button>
              );
            })}
          </div>

          <div className={styles.searchBox}>
            <SearchIcon />
            <input
              type="text"
              placeholder={t('community.searchPlaceholder', 'Search community channels or topics...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className={styles.clearSearchBtn}
                aria-label={t('community.clearSearch', 'Clear search')}
              >
                ✕
              </button>
            )}
          </div>
        </div>
      )}

      {isLoading ? (
        <div className={styles.communitiesGrid}>
          {[0, 1].map((idx) => (
            <div key={idx} className={styles.skeletonCard} aria-hidden="true">
              <div className={styles.skeletonHeader}>
                <div className={styles.skeletonIcon} />
                <div className={styles.skeletonTitleGroup}>
                  <div className={styles.skeletonLine} />
                  <div className={styles.skeletonBadge} />
                </div>
              </div>
              <div className={styles.skeletonDesc} />
              <div className={styles.skeletonDescShort} />
              <div className={styles.skeletonItems}>
                <div className={styles.skeletonItem} />
                <div className={styles.skeletonItem} />
              </div>
              <div className={styles.skeletonBtn} />
            </div>
          ))}
        </div>
      ) : filteredCommunities.length > 0 ? (
        <div className={styles.communitiesGrid}>
          {filteredCommunities.map((card) => {
            const features = Array.isArray(card.features)
              ? card.features.filter((f) => typeof f === 'string' && f.trim().length > 0)
              : [];

            return (
              <article key={card.id} className={styles.communityCard}>
                <div className={styles.cardHeader}>
                  <div className={styles.platformIconBox}>
                    <PlatformIcon platform={card.platform} size={20} />
                  </div>

                  <div className={styles.headerMeta}>
                    <h2 className={styles.cardTitle}>{card.title}</h2>
                    {card.platform && (
                      <span className={styles.platformTag}>{card.platform}</span>
                    )}
                  </div>
                </div>

                {card.description && (
                  <p className={styles.cardDescription}>{card.description}</p>
                )}

                {features.length > 0 && (
                  <div className={styles.highlightsList}>
                    {features.map((feat, idx) => (
                      <div key={`${card.id}-feat-${idx}`} className={styles.highlightItem}>
                        <span className={styles.highlightIconBox}>
                          <FeatureCheckIcon />
                        </span>
                        <span className={styles.highlightText}>{feat}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className={styles.cardFooter}>
                  <Link
                    href={card.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.joinBtn}
                  >
                    <PlatformIcon platform={card.platform} size={15} />
                    <span>{t('community.joinCommunity', 'Join Community')}</span>
                    <ExternalLinkIcon />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className={styles.emptyState}>
          <div className={styles.emptyIconBox}>
            <CommunityIcon width={28} height={28} />
          </div>
          <h3>{t('community.emptyTitle', 'No community channels found')}</h3>
          <p>
            {searchQuery || selectedPlatform !== 'All'
              ? t('community.emptyFilterDesc', 'No community channels match your current filter or search query.')
              : t('community.emptyDefaultDesc', 'Official Lunar Wolf community channels will appear here as soon as they are published.')}
          </p>
          {(searchQuery || selectedPlatform !== 'All') && (
            <button
              type="button"
              className={styles.resetFiltersBtn}
              onClick={() => {
                setSearchQuery('');
                setSelectedPlatform('All');
              }}
            >
              {t('community.resetFilters', 'Reset Filters')}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
