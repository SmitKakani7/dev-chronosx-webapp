'use client';

import React, { useMemo } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useLogoLuminance } from '@/lib/useLogoLuminance';
import { isApiBroker, resolveBrokerName } from '@/services/brokerCreditsService';
import styles from './neweraCreditsModal.module.scss';

/**
 * Partner broker selection card with dynamic logo contrast background
 * matching the Associated Brokers list cards.
 */
export default function BrokerSelectionCard({ item, activeBrokerName, onSelect }) {
    const { theme } = useTheme();
    const itemName = resolveBrokerName(item);
    const isApiItem = isApiBroker(itemName);
    const itemLogo = isApiItem
        ? (theme === 'light' ? '/assets/brokers/avatrade-dark.svg' : '/assets/brokers/avatrade-light.svg')
        : (item.logo || (item.isDarkLogo ? '/assets/brokers/avatrade-dark.svg' : '/assets/brokers/avatrade-light.svg'));

    const brokerForLuminance = useMemo(
        () => ({ ...item, logo: itemLogo }),
        [item, itemLogo]
    );
    const isDarkLogo = useLogoLuminance(brokerForLuminance);
    const isLive = activeBrokerName && itemName.toLowerCase() === activeBrokerName.toLowerCase();

    return (
        <div
            className={styles.brokerSelectCard}
            onClick={() => onSelect(item)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(item);
                }
            }}
        >
            <div className={`${styles.cardLogoArea} ${isDarkLogo ? styles.hasLightBg : styles.hasDarkBg}`}>
                {itemLogo ? (
                    <img src={itemLogo} alt={itemName} className={styles.cardLogoImg} />
                ) : (
                    <span className={styles.cardFallbackLogo}>{itemName}</span>
                )}
            </div>
            <div className={styles.cardInfo}>
                <div className={styles.cardTitleLine}>
                    <span className={styles.cardBrokerName}>{itemName}</span>
                    {isLive && <span className={styles.cardLiveTag}>Active</span>}
                </div>
                <span className={styles.cardBrokerDesc}>
                    {item.subtitle || 'Regulated Multi-Asset Broker'}
                </span>
            </div>
            <button type="button" className={styles.cardConnectBtn}>
                Select &rarr;
            </button>
        </div>
    );
}
