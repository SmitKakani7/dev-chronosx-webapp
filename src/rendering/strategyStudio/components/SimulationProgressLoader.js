'use client';

import React, { useState, useEffect } from 'react';
import styles from '../styles/simulationProgressLoader.module.scss';
import { useLanguage } from '@/context/LanguageContext';

export default function SimulationProgressLoader({
    symbol = 'XAUUSD',
    interval = '15min',
    isCompleting = false
}) {
    const { t } = useLanguage();
    const SIMULATION_STEPS = [
        {
            id: 1,
            title: t('strategyStudio.simulationProgressLoader.step1Title', 'Market Dataset & Historical Feed'),
            desc: t('strategyStudio.simulationProgressLoader.step1Desc', 'Streaming high-precision OHLC candles & tick price history')
        },
        {
            id: 2,
            title: t('strategyStudio.simulationProgressLoader.step2Title', 'Indicator Signals & Rule Engine'),
            desc: t('strategyStudio.simulationProgressLoader.step2Desc', 'Evaluating technical indicators, breakout conditions & rules')
        },
        {
            id: 3,
            title: t('strategyStudio.simulationProgressLoader.step3Title', 'Execution Simulation & Metrics'),
            desc: t('strategyStudio.simulationProgressLoader.step3Desc', 'Simulating position round-trips, win-rate & equity curve')
        }
    ];
    const [currentStepIndex, setCurrentStepIndex] = useState(0); // 0, 1, 2, 3 (3 = all complete)
    const [progress, setProgress] = useState(18);

    // Dynamic progression synced with API lifecycle
    useEffect(() => {
        if (isCompleting) {
            // Instant synchronization with API response: complete all steps & hit 100%
            setCurrentStepIndex(3);
            setProgress(100);
            return;
        }

        // Active In-Flight Progression
        const t1 = setTimeout(() => {
            setCurrentStepIndex((prev) => (prev < 1 ? 1 : prev));
        }, 700);

        const t2 = setTimeout(() => {
            setCurrentStepIndex((prev) => (prev < 2 ? 2 : prev));
        }, 1800);

        // Smooth continuous progress bar fill (capped at 92% until API responds)
        const pInterval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 92) return 92;
                const increment = Math.floor(Math.random() * 5) + 3;
                return Math.min(92, prev + increment);
            });
        }, 160);

        return () => {
            clearTimeout(t1);
            clearTimeout(t2);
            clearInterval(pInterval);
        };
    }, [isCompleting]);

    return (
        <div className={`${styles.stepperLoaderContainer} ${isCompleting ? styles.completing : ''}`}>
            {/* Header Title Section */}
            <div className={styles.stepperHeader}>
                <div className={styles.stepperBadge}>
                    <span className={styles.stepperLiveDot} />
                    <span>{isCompleting ? t('strategyStudio.simulationProgressLoader.verificationComplete', 'VERIFICATION COMPLETE') : t('strategyStudio.simulationProgressLoader.simulationEngine', 'SIMULATION ENGINE')}</span>
                </div>
                <h3 className={styles.stepperMainTitle}>
                    {isCompleting ? t('strategyStudio.simulationProgressLoader.backtestVerified', 'Backtest Simulation Verified') : t('strategyStudio.simulationProgressLoader.executingBacktest', 'Executing Strategy Backtest')}
                </h3>
                <p className={styles.stepperSubTitle}>
                    {isCompleting ? (
                        <>{t('strategyStudio.simulationProgressLoader.verifiedRendering', 'Simulation verified • Rendering performance analytics for')} <strong>{symbol}</strong></>
                    ) : (
                        <>{t('strategyStudio.simulationProgressLoader.runningSimulation', 'Running multi-period quantitative simulation on')} <strong>{symbol}</strong> ({interval})</>
                    )}
                </p>
            </div>

            {/* 3-Step Vertical Stepper List */}
            <div className={styles.stepperTrack}>
                {SIMULATION_STEPS.map((step, idx) => {
                    const isCompleted = idx < currentStepIndex;
                    const isActive = idx === currentStepIndex && !isCompleting;
                    const isPending = idx > currentStepIndex;

                    return (
                        <React.Fragment key={step.id}>
                            <div className={`${styles.stepperStepItem} ${isCompleted ? styles.completed : ''} ${isActive ? styles.active : ''} ${isPending ? styles.pending : ''}`}>
                                <div className={styles.stepCircleWrap}>
                                    {isCompleted ? (
                                        <div className={styles.stepCheckCircle}>
                                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        </div>
                                    ) : isActive ? (
                                        <div className={styles.stepActiveSpinnerCircle}>
                                            <div className={styles.activeSpinnerRing} />
                                            <span className={styles.activeStepNumber}>{step.id}</span>
                                        </div>
                                    ) : (
                                        <div className={styles.stepPendingCircle}>
                                            <span>{step.id}</span>
                                        </div>
                                    )}
                                </div>

                                <div className={styles.stepInfoBlock}>
                                    <div className={styles.stepTitleRow}>
                                        <h4 className={styles.stepItemTitle}>{step.title}</h4>
                                        <span className={styles.stepNumberPrefix}>
                                            {isCompleted ? t('strategyStudio.simulationProgressLoader.verified', '✓ VERIFIED') : t('strategyStudio.simulationProgressLoader.stepN', 'STEP {{n}}', { n: `0${step.id}` })}
                                        </span>
                                    </div>
                                    <p className={styles.stepItemDesc}>{step.desc}</p>
                                </div>
                            </div>

                            {idx < SIMULATION_STEPS.length - 1 && (
                                <div className={styles.connectorWrap}>
                                    <div className={`${styles.stepperConnectingLine} ${idx < currentStepIndex ? styles.lineCompleted : ''}`} />
                                </div>
                            )}
                        </React.Fragment>
                    );
                })}
            </div>

            {/* Bottom Progress Bar & Telemetry */}
            <div className={styles.stepperFooterProgress}>
                <div className={styles.stepperProgressTrack}>
                    <div
                        className={styles.stepperProgressFill}
                        style={{ width: `${progress}%` }}
                    />
                </div>
                <div className={styles.stepperProgressMeta}>
                    <span className={styles.metaLeft}>
                        {isCompleting ? (
                            <>{t('strategyStudio.simulationProgressLoader.status', 'Status:')} <strong>{t('strategyStudio.simulationProgressLoader.verified100', 'Verified (100%)')}</strong></>
                        ) : (
                            <>{t('strategyStudio.simulationProgressLoader.stepWord', 'Step')} <strong>{t('strategyStudio.simulationProgressLoader.nOf3', '{{n}} of 3', { n: Math.min(3, currentStepIndex + 1) })}</strong> ({progress}%)</>
                        )}
                    </span>
                    <span className={styles.metaRight}>
                        {t('strategyStudio.simulationProgressLoader.market', 'Market:')} <strong>{symbol}</strong> • {t('strategyStudio.simulationProgressLoader.tf', 'TF:')} <strong>{interval}</strong>
                    </span>
                </div>
            </div>
        </div>
    );
}
