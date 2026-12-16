'use client';

import BrokerLogoPanel from '@/components/brokerLogoPanel';
import { resolveBrokerName } from '@/services/brokerCreditsService';
import styles from './neweraCreditsModal.module.scss';

export default function BrokerSelectionCard({ item, onSelect }) {
    const itemName = resolveBrokerName(item);

    return (
        <button
            type="button"
            className={styles.brokerSelectCard}
            onClick={() => onSelect(item)}
        >
            <BrokerLogoPanel broker={item} name={itemName} />
            <span className={styles.cardInfo}>
                <span className={styles.cardBrokerName}>{itemName}</span>
                <span className={styles.cardBrokerDesc}>{item.subtitle || 'Regulated Multi-Asset Broker'}</span>
            </span>
            <span className={styles.cardConnectBtn}>
                Select &rarr;
            </span>
        </button>
    );
}
