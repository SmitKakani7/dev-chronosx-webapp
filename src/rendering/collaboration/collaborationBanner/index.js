'use client'
import React from 'react'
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
            <motion.div
                className={styles.bannerBg}
                initial={{ scale: 1 }}
                animate={{ scale: 1.1 }}
                transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }}
            />
            <div className='container-sm5'>
                <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.25 }}>
                    <motion.div className={styles.centerButton} variants={fadeSlideUp} animate={floatAnimation}>
                        <span className={styles.badge}>
                            <img src={LunarWhite} alt='' />
                            LUNAR WOLF COLLABORATIONS
                        </span>
                    </motion.div>

                    <motion.h1 variants={fadeSlideUp}>
                        Grow Together <br /> With <span>Lunar Wolf</span>
                    </motion.h1>

                    <motion.h2 variants={fadeSlideUp}>
                        Build, Collaborate and Grow with a Trading Technology Partner.
                    </motion.h2>

                    <motion.p variants={fadeSlideUp}>
                        Unlock new opportunities in algorithmic trading through strategic collaborations. Whether you are looking for advanced arbitrage algorithms, customized trading solutions, flexible algo rentals, or brokerage partnerships, Lunar Wolf brings technology and opportunities together.
                    </motion.p>

                    <motion.div className={styles.twobutton} variants={fadeSlideUp}>
                        <motion.button type="button" whileHover={buttonHover} whileTap={buttonTap} onClick={scrollToEcosystem}>
                            Explore Collaborations
                        </motion.button>
                        <motion.button type="button" className={styles.fill} whileHover={buttonHover} whileTap={buttonTap} onClick={() => onBecomePartner()}>
                            Become a Partner
                        </motion.button>
                    </motion.div>
                </motion.div>
            </div>
        </section>
    )
}
