'use client'
import React from 'react';
import { motion } from 'framer-motion';
import styles from './collaborationBanner.module.scss';
import { staggerContainer, fadeSlideUp, buttonHover, buttonTap } from '../motionVariants';
import { ECOSYSTEM_SECTION_ID } from '../collaborationData';

const LunarWhite = '/assets/ourea/lunar-white.svg';

const floatAnimation = {
  y: [0, -6, 0],
  transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
};

export default function CollaborationBanner({ onBecomePartner }) {
  const scrollToEcosystem = () => {
    document.getElementById(ECOSYSTEM_SECTION_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section className={styles.collaborationBanner}>
      {/* Layered Project Background Combination (Distinct from Our EA) */}
      <div className={styles.backdropStage} aria-hidden="true">
        <motion.div
          className={styles.heroBaseLayer}
          initial={{ scale: 1 }}
          animate={{ scale: 1.06 }}
          transition={{ duration: 22, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }}
        />
        <div className={styles.ambientGrid} />
        <img src="/assets/images/globe-map.svg" alt="" className={styles.globeLayer} />
        <img src="/assets/images/wolf-moon.webp" alt="" className={styles.moonLayer} />
        <img src="/assets/images/wolf-hero-left.png" alt="" className={styles.wolfLeftLayer} />
        <img src="/assets/images/wolf-hero-right.png" alt="" className={styles.wolfRightLayer} />
        <img src="/assets/images/wolf-footer-bg.webp" alt="" className={styles.crestLayer} />
        <img src="/assets/images/wolf-smoke.webp" alt="" className={styles.smokeLayer} />
        <div className={styles.orbTopLeft} />
        <div className={styles.orbBottomRight} />
        <div className={styles.centerScrim} />
      </div>

      <div className="container-sm5">
        <motion.div
          className={styles.heroContent}
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
        >
          <motion.div className={styles.centerButton} variants={fadeSlideUp} animate={floatAnimation}>
            <span className={styles.badge}>
              <img src={LunarWhite} alt="" />
              <span>LUNAR WOLF COLLABORATIONS</span>
            </span>
          </motion.div>

          <motion.h1 variants={fadeSlideUp}>
            Grow Together With <br />
            <span>Lunar Wolf</span>
          </motion.h1>

          <motion.h2 variants={fadeSlideUp}>
            Build, Collaborate and Grow with a Trading Technology Partner.
          </motion.h2>

          <motion.p variants={fadeSlideUp}>
            Unlock new opportunities in algorithmic trading through strategic collaborations. Whether you are looking for advanced arbitrage algorithms, customized trading solutions, flexible algo rentals, or brokerage partnerships, Lunar Wolf brings technology and opportunities together.
          </motion.p>

          <motion.div className={styles.twobutton} variants={fadeSlideUp}>
            <motion.button
              type="button"
              className={styles.primaryCta}
              whileHover={buttonHover}
              whileTap={buttonTap}
              onClick={scrollToEcosystem}
            >
              <span>Explore Collaborations</span>
              <span aria-hidden="true">→</span>
            </motion.button>
            <motion.button
              type="button"
              className={styles.fill}
              whileHover={buttonHover}
              whileTap={buttonTap}
              onClick={() => onBecomePartner()}
            >
              Become a Partner
            </motion.button>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
