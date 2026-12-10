'use client';

import React from 'react';
import { motion } from 'framer-motion';
import SectionHeader from '@/components/sectionHeader';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../whiteLabel.module.scss';

const STEPS = [
    {
        num: '01',
        titleKey: 'whiteLabel.howItWorks.step1Title', title: 'Share Your Vision',
        descKey: 'whiteLabel.howItWorks.step1Desc', desc: 'Tell us about your business, target trader audience, asset markets, and platform requirements. We map out your target ecosystem.',
        outcomeKey: 'whiteLabel.howItWorks.step1Outcome', outcome: 'We understand what you are building.'
    },
    {
        num: '02',
        titleKey: 'whiteLabel.howItWorks.step2Title', title: 'Define Brand & UX',
        descKey: 'whiteLabel.howItWorks.step2Desc', desc: 'Customize your visual identity, typography, UI layout, platform modules, and required broker/auth integrations.',
        outcomeKey: 'whiteLabel.howItWorks.step2Outcome', outcome: 'We map the technology to your needs.'
    },
    {
        num: '03',
        titleKey: 'whiteLabel.howItWorks.step3Title', title: 'Configure Engine Modules',
        descKey: 'whiteLabel.howItWorks.step3Desc', desc: 'Our team provisions your dedicated enterprise instance, routes live market data, and configures AI vision models.',
        outcomeKey: 'whiteLabel.howItWorks.step3Outcome', outcome: 'Your platform begins taking shape.'
    },
    {
        num: '04',
        titleKey: 'whiteLabel.howItWorks.step4Title', title: 'Deploy & Scale',
        descKey: 'whiteLabel.howItWorks.step4Desc', desc: 'Deploy your branded trading ecosystem on your custom domain and begin onboarding your traders with ongoing support.',
        outcomeKey: 'whiteLabel.howItWorks.step4Outcome', outcome: 'Your brand. Your platform. Your users.'
    }
];

const ADVANTAGES = [
    { titleKey: 'whiteLabel.howItWorks.adv1Title', title: 'Faster Launch', descKey: 'whiteLabel.howItWorks.adv1Desc', desc: 'Deploy a full AI trading suite in days, not years of R&D.' },
    { titleKey: 'whiteLabel.howItWorks.adv2Title', title: 'Lower Dev Cost', descKey: 'whiteLabel.howItWorks.adv2Desc', desc: 'Fraction of the cost of building deep neural vision internally.' },
    { titleKey: 'whiteLabel.howItWorks.adv3Title', title: 'Scalable Infrastructure', descKey: 'whiteLabel.howItWorks.adv3Desc', desc: 'Multi-region cloud nodes capable of handling millions of requests.' },
    { titleKey: 'whiteLabel.howItWorks.adv4Title', title: 'Continuous Innovation', descKey: 'whiteLabel.howItWorks.adv4Desc', desc: 'Automatic engine upgrades, new pattern detectors, and features.' }
];

const SECURITY_POINTS = [
    { titleKey: 'whiteLabel.howItWorks.sec1Title', title: 'Non-Custodial Architecture', descKey: 'whiteLabel.howItWorks.sec1Desc', desc: 'We never hold user funds or sensitive private broker credentials.' },
    { titleKey: 'whiteLabel.howItWorks.sec2Title', title: 'Encrypted Infrastructure', descKey: 'whiteLabel.howItWorks.sec2Desc', desc: '256-bit TLS enterprise encryption on all communications.' },
    { titleKey: 'whiteLabel.howItWorks.sec3Title', title: 'Security-First Design', descKey: 'whiteLabel.howItWorks.sec3Desc', desc: 'Built with enterprise privacy, isolated tenancy, and protection.' },
    { titleKey: 'whiteLabel.howItWorks.sec4Title', title: 'Market Data Integration', descKey: 'whiteLabel.howItWorks.sec4Desc', desc: 'Reliable real-time tick-level feeds with zero-gap coverage.' }
];

export default function WhiteLabelHowItWorks() {
    const { t } = useLanguage();
    return (
        <section className={styles.howItWorksSection}>
            <div className={styles.container}>
                {/* 10 — How it works */}
                <SectionHeader
                    badge={t('whiteLabel.howItWorks.badge', 'How It Works')}
                    title={t('whiteLabel.howItWorks.title', 'From Idea to Branded Platform.')}
                    description={t('whiteLabel.howItWorks.description', 'A streamlined, 4-step deployment process to launch your turnkey trading ecosystem.')}
                />

                <div className={styles.timelineStepsRow}>
                    {STEPS.map((step, index) => (
                        <motion.div
                            key={step.num}
                            initial={{ opacity: 0, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.45, delay: index * 0.1 }}
                            className={styles.timelineStepCard}
                        >
                            <div className={styles.timelineStepHeader}>
                                <span className={styles.stepNum}>{step.num}</span>
                            </div>
                            <h3 className={styles.stepTitle}>{t(step.titleKey, step.title)}</h3>
                            <p className={styles.stepDesc}>{t(step.descKey, step.desc)}</p>
                            <div className={styles.stepOutcomeTag}>{t(step.outcomeKey, step.outcome)}</div>
                        </motion.div>
                    ))}
                </div>

                {/* 11 — White-Label Advantage & Security Stack */}
                <div className={styles.advantageSection}>
                    <div className={styles.advantageSplitRow}>
                        {/* Focus on Your Business */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.55 }}
                            className={styles.advantageBox}
                        >
                            <SectionHeader
                                badge={t('whiteLabel.howItWorks.advBadge', 'Why Build From Scratch?')}
                                title={t('whiteLabel.howItWorks.advTitle', 'Focus on Your Business. Let Technology Do the Heavy Lifting.')}
                                description={t('whiteLabel.howItWorks.advDescription', 'Skip the high development cycle and get to market immediately with a battle-tested AI and quantitative trading foundation.')}
                                align="left"
                            />

                            <div className={styles.advantagePillGrid}>
                                {ADVANTAGES.map((adv) => (
                                    <div key={adv.title} className={styles.advantagePillItem}>
                                        <svg className={styles.pillIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                            <polyline points="20 6 9 17 4 12" />
                                        </svg>
                                        <div>
                                            <h5>{t(adv.titleKey, adv.title)}</h5>
                                            <p>{t(adv.descKey, adv.desc)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>

                        {/* Institutional Grade Reliability */}
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.55, delay: 0.1 }}
                            className={styles.advantageBox}
                        >
                            <SectionHeader
                                badge={t('whiteLabel.howItWorks.secBadge', 'Built For Trust')}
                                title={t('whiteLabel.howItWorks.secTitle', 'Secure, Reliable, Institutional-Grade.')}
                                description={t('whiteLabel.howItWorks.secDescription', 'Your users’ data and trading experience are protected with enterprise-level security and high-availability SLA.')}
                                align="left"
                            />

                            <div className={styles.advantagePillGrid}>
                                {SECURITY_POINTS.map((sec) => (
                                    <div key={sec.title} className={styles.advantagePillItem}>
                                        <svg className={styles.pillIcon} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                                        </svg>
                                        <div>
                                            <h5>{t(sec.titleKey, sec.title)}</h5>
                                            <p>{t(sec.descKey, sec.desc)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    </div>
                </div>
            </div>
        </section>
    );
}
