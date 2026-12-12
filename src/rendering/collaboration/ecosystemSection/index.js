'use client'
import React from 'react'
import { motion } from 'framer-motion';
import classNames from 'classnames';
import styles from './ecosystemSection.module.scss';
import CollaborationIcon from '@/icons/collaborationIcons';
import { COLLABORATION_MODELS, ECOSYSTEM_SECTION_ID } from '../collaborationData';
import { staggerContainer, fadeSlideUp, cardVariants, buttonHover, buttonTap, VIEWPORT } from '../motionVariants';

const modelAnchor = (id) => `collaboration-${id}`;

function ModelBlock({ model, index, onSelect }) {
    return (
        <motion.article
            id={modelAnchor(model.id)}
            className={classNames(styles.model, { [styles.reverse]: index % 2 === 1 })}
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
        >
            <div className={styles.panelGrid}>
                <motion.div className={styles.panelIntro} variants={fadeSlideUp}>
                    <div className={styles.panelHead}>
                        <span className={styles.iconBadge}><CollaborationIcon name={model.icon} /></span>
                        <span className={styles.number}>{model.number}</span>
                    </div>
                    <h3>{model.title}</h3>
                    <h4>{model.subtitle}</h4>
                    {model.paragraphs.map((text) => <p key={text}>{text}</p>)}
                    <div className={styles.ctaWrap}>
                        <motion.button type="button" whileHover={buttonHover} whileTap={buttonTap} onClick={() => onSelect(model.enquiryType)}>
                            {model.cta}
                            <CollaborationIcon name="arrowRight" size={18} />
                        </motion.button>
                    </div>
                </motion.div>

                <div className={styles.listsGrid}>
                    {model.lists.map((list) => (
                        <motion.div key={list.heading} className={styles.listCard} variants={cardVariants}>
                            <h5>{list.heading}</h5>
                            <ul>
                                {list.items.map((item) => (
                                    <li key={item}>
                                        <span className={styles.check}><CollaborationIcon name="check" size={14} /></span>
                                        {item}
                                    </li>
                                ))}
                            </ul>
                        </motion.div>
                    ))}
                </div>
            </div>

            {model.steps && (
                <motion.div className={styles.steps} variants={fadeSlideUp}>
                    <h5>{model.stepsHeading}</h5>
                    <ol className={styles.stepsGrid}>
                        {model.steps.map((step, idx) => (
                            <li key={step.title} className={styles.stepItem}>
                                <span className={styles.stepNumber}>{idx + 1}</span>
                                <div>
                                    <strong>{step.title}</strong>
                                    <p>{step.desc}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </motion.div>
            )}
        </motion.article>
    );
}

export default function EcosystemSection({ onSelect }) {
    const scrollToModel = (id) => {
        document.getElementById(modelAnchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <section className={styles.ecosystemSection} id={ECOSYSTEM_SECTION_ID}>
            <div className='container-lg'>
                <motion.div className={styles.title} variants={staggerContainer} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    <motion.span className={styles.eyebrow} variants={fadeSlideUp}>Our Collaboration Ecosystem</motion.span>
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

                {/* Quick links to each collaboration model below */}
                <motion.nav className={styles.tabs} aria-label="Collaboration models" variants={fadeSlideUp} initial="hidden" whileInView="visible" viewport={VIEWPORT}>
                    {COLLABORATION_MODELS.map((model) => (
                        <button key={model.id} type="button" className={styles.tab} onClick={() => scrollToModel(model.id)}>
                            <span className={styles.tabNumber}>{model.number}</span>
                            <span className={styles.tabIcon}><CollaborationIcon name={model.icon} size={20} /></span>
                            <span className={styles.tabLabel}>{model.tabLabel}</span>
                        </button>
                    ))}
                </motion.nav>

                <div className={styles.models}>
                    {COLLABORATION_MODELS.map((model, idx) => (
                        <ModelBlock key={model.id} model={model} index={idx} onSelect={onSelect} />
                    ))}
                </div>
            </div>
        </section>
    )
}
