'use client';

import React from 'react';
import styles from '../aiStrategy.module.scss';

export default function StrategyGridSkeleton({ count = 4 }) {
    return (
        <>
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className={`${styles.pairCard} ${styles.strategySkeletonCard}`}
                >
                    {/* Header: Asset + Pair Title (Left) + Price (Right) */}
                    <div className={styles.pairCardHead}>
                        <div className={styles.cardHeaderLeft}>
                            <div className={`${styles.skeletonPulse} ${styles.stratSkelIcon}`} />
                            <div className={`${styles.skeletonPulse} ${styles.stratSkelTitle}`} />
                        </div>
                        <div className={styles.cardHeaderRight}>
                            <div className={`${styles.skeletonPulse} ${styles.stratSkelPrice}`} />
                        </div>
                    </div>

                    {/* Body: Left Metadata & Right Details */}
                    <div className={styles.cardBodyRow}>
                        {/* Left Column: 4 Parameter Rows + Risk Reward */}
                        <div className={styles.leftMetaColumn}>
                            {Array.from({ length: 4 }).map((__, rIdx) => (
                                <div key={rIdx} className={styles.stratSkelParamRow}>
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelParamLabel}`} />
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelParamValue}`} />
                                </div>
                            ))}
                            <div className={styles.stratSkelSection} style={{ marginTop: '8px' }}>
                                <div className={`${styles.skeletonPulse} ${styles.stratSkelSecHeader}`} />
                                <div className={`${styles.skeletonPulse} ${styles.stratSkelBar}`} />
                            </div>
                        </div>

                        {/* Vertical Separator Divider */}
                        <div className={styles.verticalSeparator} />

                        {/* Right Column: Trade Levels & Market Context */}
                        <div className={styles.rightDetailsColumn}>
                            <div className={styles.stratSkelSection}>
                                <div className={`${styles.skeletonPulse} ${styles.stratSkelSecHeader}`} />
                                <div className={styles.stratSkelLevelsRow}>
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelLevelCol}`} />
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelLevelCol}`} />
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelLevelCol}`} />
                                </div>
                            </div>
                            <div className={styles.sectionDivider} />
                            <div className={styles.stratSkelSection}>
                                <div className={`${styles.skeletonPulse} ${styles.stratSkelSecHeader}`} />
                                <div className={styles.stratSkelBadgesRow}>
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelBadge}`} />
                                    <div className={`${styles.skeletonPulse} ${styles.stratSkelBadge}`} />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer: Tags (Left) + Buttons (Right) */}
                    <div className={styles.pairCardFooter}>
                        <div className={`${styles.skeletonPulse} ${styles.stratSkelTag}`} />
                        <div className={styles.cardFooterActions}>
                            <div className={`${styles.skeletonPulse} ${styles.stratSkelBtnSmall}`} />
                            <div className={`${styles.skeletonPulse} ${styles.stratSkelBtn}`} />
                        </div>
                    </div>
                </div>
            ))}
        </>
    );
}
