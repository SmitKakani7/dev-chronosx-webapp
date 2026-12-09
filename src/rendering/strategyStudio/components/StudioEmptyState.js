import React from 'react';
import styles from '../styles/strategyStudio.module.scss';
import { useLanguage } from '@/context/LanguageContext';
import {
    AiBotSparkIcon,
    SlidersTuneIcon,
    ShieldCheckIcon,
    RocketRunIcon,
} from './StudioIcons';

export default function StudioEmptyState() {
    const { t } = useLanguage();
    return (
        <div className={styles.emptyState}>
            <div className={styles.emptyIllustration}>
                <AiBotSparkIcon size={44} color="#18C98B" />
            </div>
            <h2>{t('strategyStudio.studioEmptyState.title', 'Algorithmic Strategy Backtester')}</h2>
            <p>
                {t('strategyStudio.studioEmptyState.desc', 'Formulate your trading hypothesis using the AI Advisor. Once formulated, click "Run Backtest Now" to inspect performance curves, win rates, and individual round-trip trades.')}
            </p>
            <div className={styles.flowSteps}>
                <div className={styles.stepBox}>
                    <div className={styles.stepIconWrap}>
                        <SlidersTuneIcon size={16} color="#18C98B" />
                    </div>
                    <h4>{t('strategyStudio.studioEmptyState.step1Title', 'Formulate Strategy')}</h4>
                    <p>{t('strategyStudio.studioEmptyState.step1Desc', 'Use AI Advisor chat to configure entry rules and indicators.')}</p>
                </div>
                <div className={styles.stepBox}>
                    <div className={styles.stepIconWrap}>
                        <ShieldCheckIcon size={16} color="#18C98B" />
                    </div>
                    <h4>{t('strategyStudio.studioEmptyState.step2Title', 'Validate & Inspect')}</h4>
                    <p>{t('strategyStudio.studioEmptyState.step2Desc', 'Review entry rules, stop loss, and target conditions.')}</p>
                </div>
                <div className={styles.stepBox}>
                    <div className={styles.stepIconWrap}>
                        <RocketRunIcon size={16} color="#18C98B" />
                    </div>
                    <h4>{t('strategyStudio.studioEmptyState.step3Title', 'Simulate & Audit')}</h4>
                    <p>{t('strategyStudio.studioEmptyState.step3Desc', 'Run backtest across historical candles with 1-click execution.')}</p>
                </div>
            </div>
        </div>
    );
}
