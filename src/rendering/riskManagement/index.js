'use client';

import React, { useState } from 'react';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import HistoryButton from '@/components/historyButton';
import styles from './riskManagement.module.scss';
import RiskAnalysisTab from './components/RiskAnalysisTab';
import RiskHistoryTab from './components/RiskHistoryTab';
import { CreditShieldIcon } from '@/icons/sidebarIcons';

export default function RiskManagement() {
    const [activeTab, setActiveTab] = useState('analyze'); // 'analyze' | 'history'
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

    const handleAuditCompleted = () => {
        setHistoryRefreshKey((prev) => prev + 1);
    };

    const toggleHistory = () => {
        setActiveTab((prev) => (prev === 'history' ? 'analyze' : 'history'));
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
                rightAction={
                    activeTab === 'history' ? (
                        <HistoryButton
                            text="Live Risk Audit"
                            onClick={toggleHistory}
                        />
                    ) : (
                        <HistoryButton
                            text="History"
                            onClick={toggleHistory}
                        />
                    )
                }
            />

            {/* Content Views */}
            {activeTab === 'analyze' ? (
                <RiskAnalysisTab
                    onAuditCompleted={handleAuditCompleted}
                    onToggleHistory={toggleHistory}
                    isHistoryActive={activeTab === 'history'}
                />
            ) : (
                <RiskHistoryTab refreshTrigger={historyRefreshKey} />
            )}
        </div>
    );
}
