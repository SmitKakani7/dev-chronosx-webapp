'use client'
import React from 'react'
import { motion } from 'framer-motion';
import classNames from 'classnames';
import styles from './featureGrid.module.scss';
import CollaborationIcon from '@/icons/collaborationIcons';
import { staggerContainer, fadeSlideUp, cardVariants, cardHover, VIEWPORT } from '../motionVariants';

// Reusable icon-card grid used by "Why Collaborate" and "Who Can Partner".
export default function FeatureGrid({ eyebrow, title, highlight, description, items, variant = 'default' }) {
    return (
        <section className={classNames(styles.featureGrid, styles[variant])}>
            <div className='container-lg'>
                <motion.div className={styles.title} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.span className={styles.eyebrow} variants={fadeSlideUp}>{eyebrow}</motion.span>
                    <motion.h2 variants={fadeSlideUp}>
                        {title} {highlight && <span>{highlight}</span>}
                    </motion.h2>
                    {description && <motion.p variants={fadeSlideUp}>{description}</motion.p>}
                </motion.div>

                <motion.div className={styles.grid} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    {items.map((item, idx) => (
                        <motion.div key={item.title} className={styles.card} variants={cardVariants} whileHover={cardHover}>
                            <div className={styles.cardInner}>
                                <div className={styles.cardHead}>
                                    <span className={styles.iconBadge}><CollaborationIcon name={item.icon} /></span>
                                    <span className={styles.index}>{String(idx + 1).padStart(2, '0')}</span>
                                </div>
                                <h3>{item.title}</h3>
                                <p>{item.desc}</p>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </section>
    )
}
