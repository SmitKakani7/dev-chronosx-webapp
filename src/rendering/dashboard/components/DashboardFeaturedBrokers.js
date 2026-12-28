'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/context/LanguageContext';
import { fetchBrokers } from '@/lib/brokersData';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';
import { EducationIcon, CommunityIcon } from '@/icons/sidebarIcons';
import { ROUTES } from '@/rendering/recordedClasses/constants';
import DashboardHubCard from './DashboardHubCard';
import styles from '../dashboard.module.scss';

export default function DashboardFeaturedBrokers() {
    const { t, tDynamic, language } = useLanguage();
    const [brokers, setBrokers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        async function load() {
            try {
                const data = await fetchBrokers();
                if (isMounted) {
                    setBrokers(Array.isArray(data) ? data.filter((b) => b && b.is_active !== false) : []);
                }
            } catch (err) {
                console.error('Failed to fetch brokers:', err);
            } finally {
                if (isMounted) setIsLoading(false);
            }
        }
        load();
        return () => { isMounted = false; };
    }, []);

    const hubCards = useMemo(() => {
        if (brokers.length >= 3) return [];
        return [
            {
                key: 'education',
                href: getLocalizedHref(ROUTES.catalog, language),
                badge: t('dashboard.educationBannerLabel', 'ACADEMY'),
                title: t('nav.education', 'Education'),
                subtitle: t('dashboard.educationSubtitle', 'Trading Academy & Guides'),
                description: t(
                    'dashboard.educationDescription',
                    'Practical courses on market structure, risk management, backtesting, and AI chart analysis.'
                ),
                ctaLabel: t('dashboard.exploreEducation', 'Explore Education'),
                variantClass: styles.hubVariantEducation,
                icon: <EducationIcon width={19} height={19} />,
            },
            {
                key: 'community',
                href: getLocalizedHref('/communities', language),
                badge: t('dashboard.communityBannerLabel', 'NETWORK'),
                title: t('nav.community', 'Community'),
                subtitle: t('dashboard.communitySubtitle', 'Global Trader Network'),
                description: t(
                    'dashboard.communityDescription',
                    'Connect with active forex, gold, and quantitative traders sharing strategy playbooks and setups.'
                ),
                ctaLabel: t('dashboard.openCommunity', 'Open Community'),
                variantClass: styles.hubVariantCommunity,
                icon: <CommunityIcon width={19} height={19} />,
            },
        ];
    }, [brokers.length, language, t]);

    if (!isLoading && brokers.length === 0) {
        return null;
    }

    const visibleBrokers = brokers.slice(0, 4);
    const totalCards = isLoading ? 3 : visibleBrokers.length + hubCards.length;
    const gridClassName = `${styles.featuredBrokersGrid} ${totalCards === 3 ? styles.cols3 : ''}`;

    return (
        <div className={styles.featuredBrokersSection}>
            <div className={styles.featuredBrokersHeader}>
                <div className={styles.featuredBrokersHeaderLeft}>
                    <div className={styles.featuredBrokersIcon}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M3 21h18M3 10h18M12 3l9 4.5H3L12 3z" />
                            <path d="M6 10v7M10 10v7M14 10v7M18 10v7" />
                        </svg>
                    </div>
                    <h3 className={styles.featuredBrokersTitle}>
                        {t('dashboard.tradingEcosystem', 'Trading Ecosystem')}
                    </h3>
                </div>

                {!isLoading && brokers.length > 1 && (
                    <Link href={getLocalizedHref('/brokers', language)} className={styles.viewAllBrokersLink}>
                        <span>{t('dashboard.viewAllBrokers', 'View all brokers')}</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </Link>
                )}
            </div>

            <div className={gridClassName}>
                {isLoading ? (
                    Array.from({ length: 3 }).map((_, idx) => (
                        <div key={idx} className={styles.bannerSkeletonCard} aria-hidden="true">
                            <div className={styles.bannerSkeletonTop}>
                                <div className={styles.bannerSkeletonIcon} />
                                <div className={styles.bannerSkeletonMeta}>
                                    <div className={styles.bannerSkeletonTitle} />
                                    <div className={styles.bannerSkeletonSub} />
                                </div>
                                <div className={styles.bannerSkeletonTag} />
                            </div>
                            <div className={styles.bannerSkeletonDesc} />
                            <div className={styles.bannerSkeletonFooter} />
                        </div>
                    ))
                ) : (
                    <>
                        {visibleBrokers.map((b) => {
                            const brokerName = tDynamic(b, 'name') || b.name;
                            const brokerSub = tDynamic(b, 'subtitle') || b.subtitle;
                            const brokerDesc = tDynamic(b, 'description') || b.description;
                            return (
                                <DashboardHubCard
                                    key={b.id}
                                    broker={b}
                                    href={getLocalizedHref(`/brokers/${b.id}`, language)}
                                    badge={b.category || t('dashboard.partnerBrokerBadge', 'PARTNER BROKER')}
                                    title={brokerName}
                                    subtitle={brokerSub}
                                    description={brokerDesc}
                                    ctaLabel={t('broker.viewDetails', 'View Details')}
                                    externalUrl={b.websiteUrl || ''}
                                    externalLabel={t('broker.visitSite', 'Visit Site')}
                                />
                            );
                        })}
                        {hubCards.map((card) => (
                            <DashboardHubCard
                                key={card.key}
                                href={card.href}
                                badge={card.badge}
                                title={card.title}
                                subtitle={card.subtitle}
                                description={card.description}
                                ctaLabel={card.ctaLabel}
                                icon={card.icon}
                                variantClass={card.variantClass}
                            />
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}
