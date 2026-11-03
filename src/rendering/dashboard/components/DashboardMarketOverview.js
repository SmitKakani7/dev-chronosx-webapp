'use client';

import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { TradingViewMarketOverview } from '@/components/tradingView/TradingViewMarketOverview';
import styles from '../dashboard.module.scss';

export default function DashboardMarketOverview() {
    const { t } = useLanguage();

    return (
        <div className={styles.marketOverviewColumn} style={{ height: 'auto', alignSelf: 'flex-start' }}>
            {/* Header Row */}
            <div className={styles.overviewHeader}>
                <div className={styles.overviewTitleWrap}>
                    <div className={styles.overviewIconPulse}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#18C98B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10" />
                            <line x1="12" y1="20" x2="12" y2="4" />
                            <line x1="6" y1="20" x2="6" y2="14" />
                        </svg>
                    </div>
                    <div className={styles.overviewTitleText}>
                        <h3>{t('dashboard.marketOverviewTitle', 'Market Overview')}</h3>
                        <span className={styles.liveStreamBadge}>{t('dashboard.liveStream', 'LIVE STREAM')}</span>
                    </div>
                </div>
            </div>

            {/* TradingView Live Stream Widget (Clean 6-pair list with header and zero scroll) */}
            <div
                className={styles.marketOverviewCard}
                style={{
                    padding: '0',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                    height: 'auto',
                    minHeight: 'auto',
                    flex: 'none'
                }}
            >
                {/* Column Table Header (Instrument / Price / 24h Change) */}
                <div className={styles.overviewTableHeader}>
                    <div className={styles.headerColInstrument}>
                        {t('dashboard.instrument', 'Instrument')}
                    </div>
                    <div className={styles.headerColPrice}>
                        {t('dashboard.price', 'Price')}
                    </div>
                    <div className={styles.headerColChange}>
                        {t('dashboard.change24h', '24h Change')}
                    </div>
                </div>

                <TradingViewMarketOverview height="auto" showChart={false} />
            </div>
        </div>
    );
}
