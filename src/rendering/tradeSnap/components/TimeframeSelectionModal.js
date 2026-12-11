'use client';
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from '../aiSnapDashboard.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import { ClockIcon, FlameIcon, TrendingUpIcon, GlobeIcon } from '@/icons/aiSnapIcons';

export default function TimeframeSelectionModal({ open, onClose, onSelectTimeframe, timeframeOptions }) {
    const { t } = useLanguage();
    if (!open) return null;

    const defaultOptions = timeframeOptions || [
        { label: t('tradeSnap.timeframeSelectionModal.shortTerm', 'Short Term (Intraday)'), value: "D1", desc: t('tradeSnap.timeframeSelectionModal.shortTermDesc', 'For day trading & quick scalp momentum setups'), icon: <FlameIcon size={20} color="#00B7FF" /> },
        { label: t('tradeSnap.timeframeSelectionModal.midTerm', 'Mid Term (Swing)'), value: "W1", desc: t('tradeSnap.timeframeSelectionModal.midTermDesc', 'For multi-day swing positions & structural trends'), icon: <TrendingUpIcon size={20} color="#00B7FF" /> },
        { label: t('tradeSnap.timeframeSelectionModal.longTerm', 'Long Term (Positional)'), value: "MN", desc: t('tradeSnap.timeframeSelectionModal.longTermDesc', 'For macro position trading & major cycles'), icon: <GlobeIcon size={20} color="#00B7FF" /> }
    ];

    return (
        <AnimatePresence>
            <div className={styles.timeframeModalOverlay} role="dialog" aria-modal="true" onClick={onClose}>
                <motion.div
                    className={styles.timeframeModalBox}
                    onClick={(e) => e.stopPropagation()}
                    initial={{ opacity: 0, scale: 0.92, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92, y: 20 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                >
                    {/* Header */}
                    <div className={styles.timeframeModalHeader}>
                        <div className={styles.timeframeHeaderIconWrap}>
                            <ClockIcon size={22} />
                        </div>
                        <div>
                            <h2 className={styles.timeframeHeaderTitle}>{t('tradeSnap.timeframeSelectionModal.title', 'Timeframe Horizon Needed')}</h2>
                            <p className={styles.timeframeHeaderSub}>
                                {t('tradeSnap.timeframeSelectionModal.subtitle', 'Timeframe was not auto-detected from chart image. Select your preferred analysis timeframe horizon:')}
                            </p>
                        </div>
                        <button type="button" className={styles.timeframeModalClose} onClick={onClose} aria-label={t('tradeSnap.timeframeSelectionModal.close', 'Close')}>
                            ✕
                        </button>
                    </div>

                    {/* 3 Selectable Cards */}
                    <div className={styles.timeframeCardsGrid}>
                        {defaultOptions.map((opt) => (
                            <button
                                key={opt.value}
                                type="button"
                                className={styles.timeframeOptionCard}
                                onClick={() => {
                                    onSelectTimeframe(opt.value);
                                    onClose();
                                }}
                            >
                                <div className={styles.tfCardTopRow}>
                                    <span className={styles.tfCardEmoji}>{typeof opt.icon === 'string' ? <ClockIcon size={20} color="#00B7FF" /> : (opt.icon || <ClockIcon size={20} color="#00B7FF" />)}</span>
                                    <span className={styles.tfBadge}>{opt.value}</span>
                                </div>
                                <h3 className={styles.tfCardLabel}>{opt.label}</h3>
                                <p className={styles.tfCardDesc}>{opt.desc || t('tradeSnap.timeframeSelectionModal.defaultDesc', 'Analyze market structure on {{value}} horizon', { value: opt.value })}</p>
                                <div className={styles.tfCardActionRow}>
                                    <span>{t('tradeSnap.timeframeSelectionModal.selectHorizon', 'Select Horizon')}</span>
                                    <span className={styles.tfArrow}>→</span>
                                </div>
                            </button>
                        ))}
                    </div>

                    {/* Footer */}
                    <div className={styles.timeframeModalFooter}>
                        <button type="button" className={styles.btnGhostModal} onClick={onClose}>
                            {t('tradeSnap.timeframeSelectionModal.cancel', 'Cancel')}
                        </button>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
}
