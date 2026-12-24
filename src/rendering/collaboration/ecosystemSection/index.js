'use client'
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import classNames from 'classnames';
import styles from './ecosystemSection.module.scss';
import CollaborationIcon from '@/icons/collaborationIcons';
import { COLLABORATION_MODELS, ECOSYSTEM_SECTION_ID } from '../collaborationData';
import { staggerContainer, fadeSlideUp, buttonHover, buttonTap, EASE, VIEWPORT } from '../motionVariants';

const panelVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2, ease: 'easeOut' } },
};

function ModelPanel({ model, onSelect }) {
  return (
    <motion.div
      className={styles.panel}
      role="tabpanel"
      id={`collaboration-panel-${model.id}`}
      aria-labelledby={`collaboration-tab-${model.id}`}
      variants={panelVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
    >
      {/* 1. Overview Sub-Section */}
      <div className={styles.introSection}>
        <div className={styles.introMain}>
          <div className={styles.panelHead}>
            <span className={styles.iconBadge}>
              <CollaborationIcon name={model.icon} />
            </span>
            <span className={styles.number}>{model.number}</span>
          </div>
          <h3>{model.title}</h3>
          <h4>{model.subtitle}</h4>
          <div className={styles.introParagraphs}>
            {model.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        </div>

        <div className={styles.ctaWrap}>
          <motion.button
            type="button"
            whileHover={buttonHover}
            whileTap={buttonTap}
            onClick={() => onSelect(model.enquiryType)}
          >
            <span>{model.cta}</span>
            <CollaborationIcon name="arrowRight" size={18} />
          </motion.button>
        </div>
      </div>

      {/* 2. Separate, Full-Width Sub-Sections for Each List (What We Offer / Who Can Collaborate / etc.) */}
      <div className={styles.subSectionsStack}>
        {model.lists.map((list, idx) => (
          <div key={list.heading} className={styles.subSection}>
            <div className={styles.subSectionHeader}>
              <h5>{list.heading}</h5>
              <span className={styles.subSectionCount}>0{idx + 1}</span>
            </div>
            <ul className={styles.itemsGrid}>
              {list.items.map((item) => (
                <li key={item}>
                  <span className={styles.check}>
                    <CollaborationIcon name="check" size={12} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* 3. Process Steps Sub-Section (when applicable) */}
      {model.steps && (
        <div className={styles.steps}>
          <div className={styles.subSectionHeader}>
            <h5>{model.stepsHeading}</h5>
          </div>
          <ol className={styles.stepsRow}>
            {model.steps.map((step, idx) => (
              <li key={step.title} className={styles.stepItem} title={step.desc}>
                <span className={styles.stepNumber}>{idx + 1}</span>
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </motion.div>
  );
}

export default function EcosystemSection({ onSelect }) {
  const [activeId, setActiveId] = useState(COLLABORATION_MODELS[0].id);
  const activeModel = COLLABORATION_MODELS.find((m) => m.id === activeId) || COLLABORATION_MODELS[0];

  return (
    <section className={styles.ecosystemSection} id={ECOSYSTEM_SECTION_ID}>
      <div className="container-lg">
        <motion.div
          className={styles.title}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT}
        >
          <motion.span className={styles.eyebrow} variants={fadeSlideUp}>
            Our Collaboration Ecosystem
          </motion.span>
          <motion.h2 variants={fadeSlideUp}>
            Multiple Opportunities. <span>One Powerful Partnership.</span>
          </motion.h2>
          <motion.p variants={fadeSlideUp}>
            At Lunar Wolf, we believe that successful collaborations begin with the right technology, transparent partnerships and shared opportunities.
          </motion.p>
          <motion.p variants={fadeSlideUp}>
            We offer multiple collaboration models designed for traders, developers, trading communities, and business partners.
          </motion.p>
        </motion.div>

        <motion.div
          className={styles.tabs}
          role="tablist"
          aria-label="Collaboration models"
          variants={fadeSlideUp}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT}
        >
          {COLLABORATION_MODELS.map((model) => {
            const isActive = model.id === activeId;
            return (
              <button
                key={model.id}
                id={`collaboration-tab-${model.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={`collaboration-panel-${model.id}`}
                className={classNames(styles.tab, { [styles.active]: isActive })}
                onClick={() => setActiveId(model.id)}
              >
                <span className={styles.tabNumber}>{model.number}</span>
                <span className={styles.tabIcon}>
                  <CollaborationIcon name={model.icon} size={20} />
                </span>
                <span className={styles.tabLabel}>{model.tabLabel}</span>
              </button>
            );
          })}
        </motion.div>

        <AnimatePresence mode="wait">
          <ModelPanel key={activeModel.id} model={activeModel} onSelect={onSelect} />
        </AnimatePresence>
      </div>
    </section>
  );
}
