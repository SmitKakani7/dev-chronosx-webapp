"use client";
import React from 'react';
import { motion } from 'framer-motion';
import SectionHeader from '@/components/sectionHeader';
import styles from '../customBotBuilder.module.scss';
import { useLanguage } from '@/context/LanguageContext';

const AiSparkIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    <path d="M5 3v4M3 5h4M19 17v4M17 19h4" />
  </svg>
);

const SettingsWizardIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="21" x2="4" y2="14" />
    <line x1="4" y1="10" x2="4" y2="3" />
    <line x1="12" y1="21" x2="12" y2="12" />
    <line x1="12" y1="8" x2="12" y2="3" />
    <line x1="20" y1="21" x2="20" y2="16" />
    <line x1="20" y1="12" x2="20" y2="3" />
    <line x1="1" y1="14" x2="7" y2="14" />
    <line x1="9" y1="8" x2="15" y2="8" />
    <line x1="17" y1="16" x2="23" y2="16" />
  </svg>
);

const getWays = (t) => [
  {
    id: "ai-builder",
    icon: <AiSparkIcon />,
    title: t('customBotBuilder.threeWaysSection.aiBotBuilder', 'AI BOT BUILDER'),
    tagline: t('customBotBuilder.threeWaysSection.describeYourStrategyLet', 'Describe your strategy. Let AI structure it.'),
    desc: t('customBotBuilder.threeWaysSection.explainYourTradingIdea', 'Explain your trading idea in plain English and let Lunar Wolf help transform it into an algorithmic strategy.'),
    highlights: [
      t('customBotBuilder.threeWaysSection.convertNaturalLanguageStrategy', 'Convert natural-language strategy ideas into structured trading rules'),
      t('customBotBuilder.threeWaysSection.defineIndicatorsEntryConditions', 'Define indicators, entry conditions and exits with AI assistance'),
      t('customBotBuilder.threeWaysSection.tuneParametersThroughAn', 'Tune parameters through an interactive workflow'),
      t('customBotBuilder.threeWaysSection.backtestYourGeneratedStrategy', 'Backtest your generated strategy before deployment')
    ],
    cta: t('customBotBuilder.threeWaysSection.buildWithAi', 'BUILD WITH AI'),
    illustration: "/assets/images/botai.png",
    cardClass: "aiCard"
  },
  {
    id: "custom-builder",
    icon: <SettingsWizardIcon />,
    title: t('customBotBuilder.threeWaysSection.customBotBuilder', 'CUSTOM BOT BUILDER'),
    tagline: t('customBotBuilder.threeWaysSection.buildEveryRuleExactly', 'Build every rule exactly the way you want.'),
    desc: t('customBotBuilder.threeWaysSection.createYourBotStep', 'Create your bot step-by-step using structured inputs for indicators, conditions, execution rules and risk management.'),
    highlights: [
      t('customBotBuilder.threeWaysSection.configureTechnicalIndicatorsAnd', 'Configure technical indicators and trigger conditions'),
      t('customBotBuilder.threeWaysSection.setEntryTakeProfit', 'Set entry, take-profit and stop-loss rules'),
      t('customBotBuilder.threeWaysSection.definePositionSizingAnd', 'Define position sizing and risk parameters'),
      t('customBotBuilder.threeWaysSection.buildDeterministicExecutionLogic', 'Build deterministic execution logic without writing code')
    ],
    cta: t('customBotBuilder.threeWaysSection.buildCustomBot', 'BUILD CUSTOM BOT'),
    illustration: "/assets/images/botcutom.png",
    cardClass: "customCard"
  }
];

export default function ThreeWaysSection({ onSelectWay }) {
  const { t } = useLanguage();
  const WAYS = getWays(t);
  return (
    <section className={styles.threeWaysSection}>
      <div className="container">
        <SectionHeader
          badge={t('customBotBuilder.threeWaysSection.twoWaysToBuild', 'TWO WAYS TO BUILD')}
          title1={t('customBotBuilder.threeWaysSection.yourStrategyYourRules', 'Your Strategy. Your Rules.')}
          title2={t('customBotBuilder.threeWaysSection.yourBot', 'Your Bot.')}
          description={t('customBotBuilder.threeWaysSection.whetherYouHaveA', 'Whether you have a strategy in your head or already know every entry and exit condition, Lunar Wolf gives you two ways to turn it into a trading bot.')}
        />

        <div className={styles.twoCardsGrid}>
          {WAYS.map((way, idx) => (
            <motion.div
              key={way.id}
              className={`${styles.creationHeroCard} ${styles[way.cardClass]}`}
              onClick={() => onSelectWay && onSelectWay(way.id)}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
            >
              <div className={styles.botGlowOverlay} />

              {/* 3D Illustration Graphic on Right (as in dashboard) */}
              <div className={styles.botIllustrationBg}>
                <img
                  src={way.illustration}
                  alt={way.title}
                  className={styles.IllustrationImg}
                />
              </div>

              {/* Header with Icon Box and Title */}
              <div className={styles.botHeaderRow}>
                <div className={styles.botIconBox}>
                  {way.icon}
                </div>
                <h3 className={styles.botTitle}>{way.title}</h3>
              </div>

              {/* Body Content */}
              <div className={styles.botBody}>
                <div className={styles.botTagline}>{way.tagline}</div>
                <p className={styles.botDescription}>{way.desc}</p>

                <div className={styles.highlightsHeader}>{t('customBotBuilder.threeWaysSection.highlights', 'Highlights')}</div>
                <div className={styles.featureList}>
                  {way.highlights.map((h, hIdx) => (
                    <div key={hIdx} className={styles.botList}>
                      <span className={styles.checkIcon}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Button */}
              <div className={styles.botFooter}>
                <button
                  type="button"
                  className={styles.primaryActionBtn}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectWay && onSelectWay(way.id);
                  }}
                >
                  <span>{way.cta}</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
