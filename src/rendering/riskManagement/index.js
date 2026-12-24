'use client';

import React, { useState } from 'react';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import HistoryButton from '@/components/historyButton';
import styles from './riskManagement.module.scss';
import RiskAnalysisTab from './components/RiskAnalysisTab';
import RiskHistoryTab from './components/RiskHistoryTab';
import { CreditShieldIcon } from '@/icons/sidebarIcons';

export default function RiskManagement() {
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

    const handleAuditCompleted = () => {
        setHistoryRefreshKey((prev) => prev + 1);
    };

    return (
        <div className={styles.riskManagementContainer}>
            {/* Common Section Header */}
            <CommonSectionHeader
                as="h1"
                badge="INSTITUTIONAL RISK ENGINE"
                badgeIcon={<CreditShieldIcon />}
                title="AI Risk Management & Pre-Trade Audit"
                subtitle="Precision lot sizing floored to broker steps, 14-period Wilder ATR volatility buffers, and Gemini AI pre-trade verification."
                isCard={true}
                rightAction={null}
            />

            {/* Main Interactive Risk Analysis Desk */}
            <RiskAnalysisTab
                onAuditCompleted={handleAuditCompleted}
                historyRefreshKey={historyRefreshKey}
            />
        </div>
    );
}
