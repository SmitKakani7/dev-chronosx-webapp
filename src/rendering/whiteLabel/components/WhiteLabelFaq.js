'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SectionHeader from '@/components/sectionHeader';
import { useLanguage } from '@/context/LanguageContext';
import styles from '../whiteLabel.module.scss';

const FAQS = [
    {
        qKey: 'whiteLabel.faq.q1', q: 'What is Lunar Wolf White Label?',
        aKey: 'whiteLabel.faq.a1', a: 'Lunar Wolf White Label is a turnkey B2B technology solution designed to allow eligible businesses to create a fully branded AI trading platform using selected AI-powered and quantitative capabilities from the Lunar Wolf institutional ecosystem.'
    },
    {
        qKey: 'whiteLabel.faq.q2', q: 'Who can use Lunar Wolf White Label?',
        aKey: 'whiteLabel.faq.a2', a: 'The solution is purpose-built for forex and CFD brokers, prop trading firms, fintech startups, trading communities, educators, and enterprise teams building customer experiences around global financial markets.'
    },
    {
        qKey: 'whiteLabel.faq.q3', q: 'Can I use my own branding and custom domain?',
        aKey: 'whiteLabel.faq.a3', a: 'Yes. The white-label offering provides a completely branded customer experience. You can customize your logo, typography, primary color palettes, custom sub-domain (e.g. app.yourbrand.com), and interface styling.'
    },
    {
        qKey: 'whiteLabel.faq.q4', q: 'Which Lunar Wolf features can be included?',
        aKey: 'whiteLabel.faq.a4', a: 'Depending on your agreed package, you can include the AI Chart Scanner (Neural Vision OCR), AI Market Assistant, AI Trading Intelligence & Signals, AI Past Trade Analyzer, Strategy Backtesting suite, and Custom Bot Builder.'
    },
    {
        qKey: 'whiteLabel.faq.q5', q: 'Do I need to build the AI technology or train models myself?',
        aKey: 'whiteLabel.faq.a5', a: 'No. The purpose of our white-label model is to give your business instant access to an established, battle-tested AI and quantitative foundation, eliminating the need to hire internal AI researchers or build infrastructure from scratch.'
    },
    {
        qKey: 'whiteLabel.faq.q6', q: 'Can the platform be customized for my specific business workflow?',
        aKey: 'whiteLabel.faq.a6', a: 'Yes. Branding, interface requirements, selected modules, webhook integrations, and user onboarding workflows can be tailored during the consultation and onboarding phase.'
    },
    {
        qKey: 'whiteLabel.faq.q7', q: 'Can I integrate it with my existing broker or trading infrastructure?',
        aKey: 'whiteLabel.faq.a7', a: 'Yes. We support custom API endpoints, Webhook signals to MetaTrader 4/5 or cTrader, and authentication bridging to connect seamlessly with your existing infrastructure.'
    },
    {
        qKey: 'whiteLabel.faq.q8', q: 'How do I get started?',
        aKey: 'whiteLabel.faq.a8', a: 'Contact our enterprise team with your business requirements, target audience, desired feature modules, and timeline. Our team will guide you through the architecture setup and implementation.'
    }
];

export default function WhiteLabelFaq() {
    const { t } = useLanguage();
    const [openIndex, setOpenIndex] = useState(0);

    const toggleFaq = (index) => {
        setOpenIndex((prev) => (prev === index ? -1 : index));
    };

    return (
        <section className={styles.faqSection}>
            <div className={styles.container}>
                <SectionHeader
                    badge={t('whiteLabel.faq.badge', 'FAQ')}
                    title={t('whiteLabel.faq.title', 'Frequently Asked Questions.')}
                    description={t('whiteLabel.faq.description', 'Everything you need to know about Lunar Wolf White-Label platform deployment.')}
                />

                <div className={styles.faqList}>
                    {FAQS.map((faq, index) => {
                        const isOpen = openIndex === index;
                        return (
                            <div
                                key={faq.q}
                                className={`${styles.faqItem} ${isOpen ? styles.faqOpen : ''}`}
                            >
                                <button
                                    type="button"
                                    className={styles.faqQuestionBtn}
                                    onClick={() => toggleFaq(index)}
                                >
                                    <span>{t(faq.qKey, faq.q)}</span>
                                    <span
                                        className={styles.faqToggleIcon}
                                        style={{ transform: isOpen ? 'rotate(180deg)' : 'none' }}
                                    >
                                        ▼
                                    </span>
                                </button>

                                <AnimatePresence>
                                    {isOpen && (
                                        <motion.div
                                            initial={{ height: 0, opacity: 0 }}
                                            animate={{ height: 'auto', opacity: 1 }}
                                            exit={{ height: 0, opacity: 0 }}
                                            transition={{ duration: 0.28, ease: 'easeInOut' }}
                                            className={styles.faqAnswerBox}
                                        >
                                            <p>{t(faq.aKey, faq.a)}</p>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
