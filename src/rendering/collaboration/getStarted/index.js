'use client'
import React from 'react'
import { motion } from 'framer-motion';
import styles from './getStarted.module.scss';
import { GET_STARTED_STEPS } from '../collaborationData';
import { staggerContainer, fadeSlideUp, cardVariants, VIEWPORT } from '../motionVariants';

export default function GetStarted() {
    return (
        <section className={styles.getStarted}>
            <div className='container-lg'>
                <motion.div className={styles.title} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.span className={styles.eyebrow} variants={fadeSlideUp}>How to Get Started</motion.span>
                    <motion.h2 variants={fadeSlideUp}>
                        Your Collaboration <span>Journey Starts Here</span>
                    </motion.h2>
                    <motion.p variants={fadeSlideUp}>Getting started with Lunar Wolf is simple.</motion.p>
                </motion.div>

                <motion.ol className={styles.timeline} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    {GET_STARTED_STEPS.map((step, idx) => (
                        <motion.li key={step.title} className={styles.step} variants={cardVariants}>
                            <div className={styles.marker}>
                                <motion.span
                                    className={styles.circle}
                                    animate={{ boxShadow: ['0 0 0 0 rgba(0, 211, 242, 0.0)', '0 0 16px 2px rgba(0, 211, 242, 0.35)', '0 0 0 0 rgba(0, 211, 242, 0.0)'] }}
                                    transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.4 }}
                                >
                                    {String(idx + 1).padStart(2, '0')}
                                </motion.span>
                            </div>
                            <div className={styles.content}>
                                <span className={styles.stepLabel}>Step {idx + 1}</span>
                                <h3>{step.title}</h3>
                                <p>{step.desc}</p>
                            </div>
                        </motion.li>
                    ))}
                </motion.ol>
            </div>
        </section>
    )
}
