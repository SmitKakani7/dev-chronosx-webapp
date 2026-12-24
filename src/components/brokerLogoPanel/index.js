'use client';

import { useState } from 'react';
import { useLogoLuminance } from '@/lib/useLogoLuminance';
import styles from './brokerLogoPanel.module.scss';

export default function BrokerLogoPanel({ broker, name }) {
    const logo = broker.logo;
    const [failedLogo, setFailedLogo] = useState(null);
    const needsLightBackground = useLogoLuminance(broker);
    const showLogo = Boolean(logo && failedLogo !== logo);
    const markBackground = needsLightBackground ? styles.lightMark : styles.darkMark;

    return (
        <span className={styles.panel} data-component="broker-logo-panel" aria-hidden="true">
            <span className={`${styles.mark} ${showLogo ? markBackground : ''}`}>
                {showLogo ? (
                    <img src={logo} alt="" onError={() => setFailedLogo(logo)} />
                ) : (
                    <span className={styles.initial}>{Array.from(name || '')[0]}</span>
                )}
            </span>
        </span>
    );
}
