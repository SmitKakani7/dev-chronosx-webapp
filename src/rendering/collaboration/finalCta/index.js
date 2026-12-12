'use client'
import React from 'react'
import Link from 'next/link';
import { motion } from 'framer-motion';
import styles from './finalCta.module.scss';
import { staggerContainer, fadeSlideUp, buttonHover, buttonTap, VIEWPORT } from '../motionVariants';

export default function FinalCta({ onBecomePartner }) {
    return (
        <section className={styles.finalCta}>
            <div className='container-lg'>
                <motion.div className={styles.card} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.h2 variants={fadeSlideUp}>
                        Your Next Trading Opportunity <span>Starts With a Collaboration.</span>
                    </motion.h2>
                    <motion.p variants={fadeSlideUp}>
                        Whether you want to develop an algorithm, explore arbitrage technology, rent an existing EA or build a brokerage network, Lunar Wolf is ready to explore the possibilities with you.
                    </motion.p>
                    <motion.h3 variants={fadeSlideUp}>Let&apos;s Build. Let&apos;s Collaborate. Let&apos;s Grow.</motion.h3>
                    <motion.div className={styles.twobutton} variants={fadeSlideUp}>
                        <motion.button type="button" whileHover={buttonHover} whileTap={buttonTap} onClick={() => onBecomePartner()}>
                            Become a Partner
                        </motion.button>
                        <Link href="/contact-us" aria-label="Contact Our Team">
                            <motion.button type="button" className={styles.fill} whileHover={buttonHover} whileTap={buttonTap}>
                                Contact Our Team
                            </motion.button>
                        </Link>
                    </motion.div>
                    <motion.small variants={fadeSlideUp}>
                        Automated trading and arbitrage strategies involve market, execution and technical risks. Historical testing and past performance do not guarantee future results.
                    </motion.small>
                </motion.div>
            </div>
        </section>
    )
}
