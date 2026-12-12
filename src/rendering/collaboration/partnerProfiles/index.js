'use client'
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion';
import classNames from 'classnames';
import styles from './partnerProfiles.module.scss';
import CollaborationIcon from '@/icons/collaborationIcons';
import { PARTNER_PROFILES } from '../collaborationData';
import { staggerContainer, fadeSlideUp, cardVariants, buttonHover, buttonTap, EASE, VIEWPORT } from '../motionVariants';

const LunarWhite = '/assets/ourea/lunar-white.svg';

// Node positions in % of the diagram box (left column, then right column), matching PARTNER_PROFILES order.
const NODE_POSITIONS = [
    // Middle nodes sit further out than top/bottom to form an arc, while staying inside the container down to 1025px.
    { x: 20, y: 14 },
    { x: 80, y: 14 },
    { x: 12, y: 50 },
    { x: 88, y: 50 },
    { x: 20, y: 86 },
    { x: 80, y: 86 },
];
const HUB = { x: 50, y: 50 };

// "Who Can Partner With Us?" — hub & spoke diagram: Lunar Wolf in the centre, partner types around it.
export default function PartnerProfiles({ onBecomePartner }) {
    const [activeIdx, setActiveIdx] = useState(0);
    const active = PARTNER_PROFILES[activeIdx];

    return (
        <section className={styles.partnerProfiles}>
            <div className='container-lg'>
                <motion.div className={styles.title} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.span className={styles.eyebrow} variants={fadeSlideUp}>Who Can Partner With Us?</motion.span>
                    <motion.h2 variants={fadeSlideUp}>
                        Opportunities for Traders, <span>Developers and Businesses</span>
                    </motion.h2>
                    <motion.p variants={fadeSlideUp}>
                        Our collaboration models are designed for different participants in the trading ecosystem.
                    </motion.p>
                </motion.div>

                {/* Detail for the highlighted partner (desktop) */}
                <div className={styles.detail}>
                    <AnimatePresence mode="wait">
                        <motion.p
                            key={active.title}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.3, ease: EASE }}
                        >
                            <strong>{active.title}:</strong> {active.desc}
                        </motion.p>
                    </AnimatePresence>
                </div>

                <motion.div className={styles.ctaWrap} variants={fadeSlideUp} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.button type="button" whileHover={buttonHover} whileTap={buttonTap} onClick={() => onBecomePartner()}>
                        Become a Partner
                        <CollaborationIcon name="arrowRight" size={18} />
                    </motion.button>
                </motion.div>

                <motion.div className={styles.diagram} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    {/* Spokes (desktop only) */}
                    <svg className={styles.spokes} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                        {NODE_POSITIONS.map((pos, idx) => (
                            <g key={idx}>
                                <motion.line
                                    x1={HUB.x} y1={HUB.y} x2={pos.x} y2={pos.y}
                                    className={styles.spokeBase}
                                    vectorEffect="non-scaling-stroke"
                                    initial={{ pathLength: 0 }}
                                    whileInView={{ pathLength: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, ease: EASE, delay: 0.2 + idx * 0.1 }}
                                />
                                <line
                                    x1={HUB.x} y1={HUB.y} x2={pos.x} y2={pos.y}
                                    className={classNames(styles.spokeFlow, { [styles.spokeActive]: idx === activeIdx })}
                                    vectorEffect="non-scaling-stroke"
                                />
                            </g>
                        ))}
                    </svg>

                    {/* Hub */}
                    <motion.div className={styles.hub} variants={fadeSlideUp} aria-hidden="true">
                        <motion.span className={styles.hubRing} animate={{ rotate: 360 }} transition={{ duration: 15, repeat: Infinity, ease: 'linear' }} />
                        <motion.span
                            className={styles.hubCore}
                            animate={{ scale: [1, 1.04, 1] }}
                            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
                        >
                            <img src={LunarWhite} alt="" />
                            <strong>LUNAR WOLF</strong>
                        </motion.span>
                    </motion.div>

                    {/* Partner nodes */}
                    {PARTNER_PROFILES.map((profile, idx) => (
                        // Slot handles positioning; the inner button handles the entry animation.
                        <div
                            key={profile.title}
                            className={styles.nodeSlot}
                            style={{ '--node-x': `${NODE_POSITIONS[idx].x}%`, '--node-y': `${NODE_POSITIONS[idx].y}%` }}
                        >
                            <motion.button
                                type="button"
                                className={classNames(styles.node, { [styles.nodeActive]: idx === activeIdx })}
                                variants={cardVariants}
                                onMouseEnter={() => setActiveIdx(idx)}
                                onFocus={() => setActiveIdx(idx)}
                                onClick={() => setActiveIdx(idx)}
                                aria-pressed={idx === activeIdx}
                            >
                                <span className={styles.nodeIcon}><CollaborationIcon name={profile.icon} /></span>
                                <span className={styles.nodeText}>
                                    <strong>{profile.title}</strong>
                                    <span className={styles.nodeDesc}>{profile.desc}</span>
                                </span>
                            </motion.button>
                        </div>
                    ))}
                </motion.div>
            </div>
        </section>
    )
}
