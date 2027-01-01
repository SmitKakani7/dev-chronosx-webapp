'use client';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import classNames from 'classnames';
import Step from './step';
import StepOne from './stepOne';
import StepTwo from './stepTwo';
import Stepthree from './stepthree';
import StepTelegram from './stepTelegram';
import styles from './onboarding.module.scss';
import {
    getStoredUserId,
    getStoredUser,
    clearAuthSession,
    fetchUserOnboardingStatus,
    setOnboardingCompletedInSession
} from '@/lib/authSession';
import { userApi } from '@/lib/api';
import { fetchCommunitiesStatus, clearCommunityStatusCache } from '@/services/communitiesService';
import { fetchVisibleTabNames, checkPermissionInSet } from '@/lib/useTabPermission';
import { COMMUNITY_JOIN_POPUP_TAB_NAME } from '@/hooks/useCommunityGate';
import {
    getTelegramLinkReturnRoute,
    clearTelegramLinkReturnRoute,
    clearTelegramLinkStorage,
} from '@/lib/telegramReturnRoute';
import PointerGlow from '@/components/pointerGlow';
import { useLanguage } from '@/context/LanguageContext';
import { getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';

const BASE_STEPS = 4;
const TELEGRAM_STEP = 5;

const SkipIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 4L13 12L5 20V4Z" fill="#00B7FF" />
        <path d="M13 4L21 12L13 20V4Z" fill="#00B7FF" />
    </svg>
);

const ShieldCheckIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="#00B7FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 12L11 14L15 10" stroke="#00B7FF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

export default function Onboarding() {
    const router = useRouter();
    const { t, language } = useLanguage();
    const [currentStep, setCurrentStep] = useState(1);
    const [checkingStatus, setCheckingStatus] = useState(true);

    // Persisted form state across steps (NO default selections)
    const [experience, setExperience] = useState('');
    const [tradingStyles, setTradingStyles] = useState([]);
    const [helpGoals, setHelpGoals] = useState([]);
    const [markets, setMarkets] = useState([]);
    const [skippedSurvey, setSkippedSurvey] = useState(false);
    const [showSkipTelegramModal, setShowSkipTelegramModal] = useState(false);
    const [telegramRequired, setTelegramRequired] = useState(false);
    const [telegramLinked, setTelegramLinked] = useState(false);
    const [finishing, setFinishing] = useState(false);

    const existingCompletedRef = useRef(false);
    const finishingRef = useRef(false);
    const skippedSurveyRef = useRef(false);
    const totalSteps = telegramRequired ? TELEGRAM_STEP : BASE_STEPS;

    useEffect(() => {
        skippedSurveyRef.current = skippedSurvey;
    }, [skippedSurvey]);

    const saveOnboardingPreferences = useCallback(async (payload, completed = true) => {
        const onboardingData = {
            experience: payload.experience,
            tradingStyles: payload.tradingStyles,
            helpGoals: payload.helpGoals,
            markets: payload.markets,
            completed,
            completedAt: new Date().toISOString(),
        };

        if (typeof window !== 'undefined') {
            localStorage.setItem('lunarwolf_onboarding', JSON.stringify(onboardingData));
            setOnboardingCompletedInSession();
        }

        try {
            await userApi.saveOnboarding({
                experience_level: payload.experience,
                trading_styles: payload.tradingStyles,
                help_goals: payload.helpGoals,
                preferred_markets: payload.markets,
                onboarding_completed: true,
            });
        } catch (err) {
            console.warn('Could not save onboarding preferences to backend:', err);
        }
    }, []);

    const finalizeAndRedirect = useCallback(async () => {
        if (finishingRef.current) return;
        finishingRef.current = true;
        setTelegramLinked(true);
        setFinishing(true);

        const defaultDashboard = getLocalizedHref('/dashboard', language);
        const targetRoute = existingCompletedRef.current
            ? getTelegramLinkReturnRoute(defaultDashboard)
            : defaultDashboard;

        try {
            if (existingCompletedRef.current) {
                setOnboardingCompletedInSession();
            } else {
                const didSkip = skippedSurveyRef.current;
                await saveOnboardingPreferences(
                    didSkip
                        ? { experience: '', tradingStyles: [], helpGoals: [], markets: [] }
                        : { experience, tradingStyles, helpGoals, markets },
                    !didSkip
                );
            }
            clearTelegramLinkReturnRoute();
            router.replace(targetRoute);
        } finally {
            finishingRef.current = false;
        }
    }, [experience, tradingStyles, helpGoals, markets, saveOnboardingPreferences, router, language]);

    const handleUnauthorized = useCallback(() => {
        clearCommunityStatusCache();
        clearTelegramLinkStorage();
        router.replace(getLocalizedHref('/login', language));
    }, [router, language]);

    const handleSignOut = useCallback(() => {
        clearCommunityStatusCache();
        clearTelegramLinkStorage();
        clearAuthSession();
        router.replace(getLocalizedHref('/login', language));
    }, [router, language]);

    // Mount check: read "Community Join PopUp" permission and enforce Telegram linking only when enabled.
    useEffect(() => {
        let active = true;

        const init = async () => {
            const storedUser = getStoredUser();
            const uid = getStoredUserId() || storedUser?.id || '';
            const email = storedUser?.email ? String(storedUser.email).trim().toLowerCase() : '';
            const localFlag = typeof window !== 'undefined' ? localStorage.getItem('has_completed_onboarding') : null;
            const searchParams = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
            const requestedTelegramStep = searchParams?.get('step') === 'telegram';

            let isTgRequired = false;
            try {
                const visibleTabs = await fetchVisibleTabNames();
                if (!active) return;
                isTgRequired = Boolean(visibleTabs && checkPermissionInSet(visibleTabs, COMMUNITY_JOIN_POPUP_TAB_NAME));
            } catch {
                isTgRequired = false;
            }
            if (!active) return;
            setTelegramRequired(isTgRequired);

            let onboardingDone = localFlag === 'true' || storedUser?.onboarding_completed === true;
            if (!onboardingDone && (uid || email)) {
                try {
                    const status = await fetchUserOnboardingStatus(uid, email);
                    if (!active) return;
                    if (status.exists && status.onboarding_completed) {
                        setOnboardingCompletedInSession();
                        onboardingDone = true;
                    }
                } catch (e) {
                    console.warn('Onboarding mount check error:', e);
                }
            }

            if (onboardingDone) {
                if (!isTgRequired) {
                    clearTelegramLinkReturnRoute();
                    router.replace(getLocalizedHref('/dashboard', language));
                    return;
                }

                existingCompletedRef.current = true;
                try {
                    const tgStatus = await fetchCommunitiesStatus({
                        requestLoginChallenge: false,
                        forceRefresh: false,
                    });
                    if (!active) return;
                    if (tgStatus?.telegram_linked === true) {
                        const target = getTelegramLinkReturnRoute(getLocalizedHref('/dashboard', language));
                        clearTelegramLinkReturnRoute();
                        router.replace(target);
                        return;
                    }
                } catch {
                    // Stay on Step 5 so user can retry or complete Telegram verification.
                }

                if (!active) return;
                setSkippedSurvey(true);
                setCurrentStep(TELEGRAM_STEP);
                setCheckingStatus(false);
                return;
            }

            if (isTgRequired && requestedTelegramStep) {
                setCurrentStep(TELEGRAM_STEP);
            }

            if (active) {
                setCheckingStatus(false);
            }
        };

        void init();
        return () => {
            active = false;
        };
    }, [router, language]);

    // React to live admin permission updates for "Community Join PopUp".
    useEffect(() => {
        const onTabPermissionsUpdated = (event) => {
            const visibleTabs = event?.detail;
            if (!visibleTabs) return;
            const enabled = Boolean(checkPermissionInSet(visibleTabs, COMMUNITY_JOIN_POPUP_TAB_NAME));
            setTelegramRequired(enabled);

            if (!enabled) {
                setShowSkipTelegramModal(false);
                if (existingCompletedRef.current) {
                    const target = getTelegramLinkReturnRoute(getLocalizedHref('/dashboard', language));
                    clearTelegramLinkReturnRoute();
                    router.replace(target);
                } else {
                    setCurrentStep((prev) => (prev > BASE_STEPS ? BASE_STEPS : prev));
                }
            }
        };

        window.addEventListener('tab_permissions:updated', onTabPermissionsUpdated);
        return () => window.removeEventListener('tab_permissions:updated', onTabPermissionsUpdated);
    }, [router, language]);

    const isCurrentStepValid = React.useMemo(() => {
        switch (currentStep) {
            case 1:
                return Boolean(experience);
            case 2:
                return Array.isArray(tradingStyles) && tradingStyles.length > 0;
            case 3:
                return Array.isArray(helpGoals) && helpGoals.length > 0;
            case 4:
                return Array.isArray(markets) && markets.length > 0;
            default:
                return false;
        }
    }, [currentStep, experience, tradingStyles, helpGoals, markets]);

    const toggleTradingStyle = (id) => {
        setTradingStyles((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const toggleHelpGoal = (id) => {
        setHelpGoals((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const toggleMarket = (id) => {
        setMarkets((prev) =>
            prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
        );
    };

    const handleNext = async () => {
        if (!isCurrentStepValid) return;
        if (currentStep < BASE_STEPS) {
            setCurrentStep((prev) => prev + 1);
            return;
        }
        if (currentStep === BASE_STEPS && telegramRequired) {
            setCurrentStep(TELEGRAM_STEP);
            return;
        }
        await finalizeAndRedirect();
    };

    const handleBack = () => {
        if (currentStep === TELEGRAM_STEP && existingCompletedRef.current) {
            return;
        }
        if (currentStep === TELEGRAM_STEP && skippedSurvey) {
            setSkippedSurvey(false);
            setCurrentStep(1);
            return;
        }
        if (currentStep > 1) {
            setCurrentStep((prev) => prev - 1);
        } else {
            router.push(getLocalizedHref('/login', language));
        }
    };

    const handleSkip = async () => {
        skippedSurveyRef.current = true;
        setSkippedSurvey(true);
        if (telegramRequired) {
            // Stay on the current step (avoid misleading checkmarks on skipped steps)
            // and open the mandatory Telegram verification modal directly.
            setShowSkipTelegramModal(true);
            return;
        }
        await finalizeAndRedirect();
    };

    const handleCloseSkipModal = () => {
        setShowSkipTelegramModal(false);
        skippedSurveyRef.current = false;
        setSkippedSurvey(false);
    };

    const handleStepDotClick = (stepNum) => {
        if (existingCompletedRef.current) return;
        if (stepNum < currentStep) {
            setCurrentStep(stepNum);
        }
    };

    if (checkingStatus) {
        return (
            <div className={styles.onboardingPage} style={{ alignItems: 'center', justifyContent: 'center', minHeight: '100vh', display: 'flex' }}>
                <div className={styles.ambientGlowTop} aria-hidden="true" />
                <div className={styles.ambientGlowBottom} aria-hidden="true" />
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', zIndex: 10 }}>
                    <div style={{ width: '40px', height: '40px', border: '3.5px solid rgba(0, 183, 255, 0.2)', borderTopColor: '#00B7FF', borderRadius: '50%', animation: 'spin 0.85s linear infinite' }} />
                    <p style={{ color: '#A0AEC0', fontSize: '13.5px', margin: 0, fontWeight: 600, letterSpacing: '0.3px' }}>
                        {t('onboarding.verifying', 'Verifying profile status...')}
                    </p>
                </div>
            </div>
        );
    }

    const isTelegramStep = telegramRequired && currentStep === TELEGRAM_STEP;
    const isStandaloneTelegram = existingCompletedRef.current && isTelegramStep;
    const showSkipButton = !isTelegramStep && !existingCompletedRef.current;
    const showBackButton = currentStep > 1 && !existingCompletedRef.current;
    const showSignOutButton = isStandaloneTelegram && !telegramLinked;

    return (
        <div className={styles.onboardingPage}>
            <PointerGlow color="rgba(0, 183, 255, 0.35)" size={260} />
            <div className={styles.ambientGlowTop} aria-hidden="true" />
            <div className={styles.ambientGlowBottom} aria-hidden="true" />

            {/* Common Fixed Top Header */}
            <div className={styles.topHeader}>
                {showSkipButton ? (
                    <button type="button" className={styles.skipBtn} onClick={handleSkip}>
                        <SkipIcon />
                        <span>{t('onboarding.skip', 'Skip for now')}</span>
                    </button>
                ) : (
                    <div style={{ minWidth: '108px' }} aria-hidden="true" />
                )}

                {!isStandaloneTelegram ? (
                    <div className={styles.stepperContainer}>
                        {Array.from({ length: totalSteps }, (_, idx) => {
                            const stepNum = idx + 1;
                            const isCompleted = currentStep > stepNum || (stepNum === TELEGRAM_STEP && telegramLinked);
                            const isActive = currentStep === stepNum;
                            return (
                                <React.Fragment key={stepNum}>
                                    {idx > 0 && (
                                        <div
                                            className={classNames(
                                                styles.stepLine,
                                                currentStep >= stepNum && styles.activeLine
                                            )}
                                        />
                                    )}
                                    <div
                                        className={classNames(
                                            styles.stepCircle,
                                            isCompleted && styles.completed,
                                            isActive && styles.active
                                        )}
                                        onClick={() => handleStepDotClick(stepNum)}
                                        role="button"
                                        tabIndex={stepNum < currentStep && !existingCompletedRef.current ? 0 : -1}
                                        aria-label={t('onboarding.stepCount', 'Step {{current}} of {{total}}', { current: stepNum, total: totalSteps })}
                                    >
                                        {isCompleted && !isActive ? (
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                                                <path d="M20 6L9 17L4 12" stroke="#000000" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
                                            </svg>
                                        ) : isActive ? (
                                            <div className={styles.activeCore} />
                                        ) : null}
                                    </div>
                                </React.Fragment>
                            );
                        })}
                    </div>
                ) : (
                    <div aria-hidden="true" />
                )}

                {!isStandaloneTelegram ? (
                    <div className={styles.stepCount}>
                        <span>{t('onboarding.stepCount', 'Step {{current}} of {{total}}', { current: currentStep, total: totalSteps })}</span>
                    </div>
                ) : (
                    <div style={{ minWidth: '108px' }} aria-hidden="true" />
                )}
            </div>

            {/* Dynamic Center Step Content */}
            <div className={styles.stepContentArea}>
                {currentStep === 1 && (
                    <Step
                        selectedLevel={experience}
                        onSelectLevel={setExperience}
                    />
                )}
                {currentStep === 2 && (
                    <StepOne
                        selectedOptions={tradingStyles}
                        onToggleOption={toggleTradingStyle}
                    />
                )}
                {currentStep === 3 && (
                    <StepTwo
                        selectedOptions={helpGoals}
                        onToggleOption={toggleHelpGoal}
                    />
                )}
                {currentStep === 4 && (
                    <Stepthree
                        selectedOptions={markets}
                        onToggleOption={toggleMarket}
                    />
                )}
                {isTelegramStep && (
                    <StepTelegram
                        stepNumber={TELEGRAM_STEP}
                        variant={isStandaloneTelegram ? 'standalone' : 'step'}
                        finishing={finishing}
                        onLinked={() => void finalizeAndRedirect()}
                        onUnauthorized={handleUnauthorized}
                    />
                )}
            </div>

            {telegramRequired && showSkipTelegramModal && (
                <StepTelegram
                    variant="modal"
                    finishing={finishing}
                    onLinked={() => void finalizeAndRedirect()}
                    onUnauthorized={handleUnauthorized}
                    onClose={handleCloseSkipModal}
                />
            )}

            {/* Common Fixed Bottom Footer */}
            <div className={styles.bottomFooter}>
                <div className={styles.footerLeft}>
                    {showBackButton ? (
                        <button type="button" className={styles.backBtn} onClick={handleBack}>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>{t('onboarding.back', 'Back')}</span>
                        </button>
                    ) : showSignOutButton ? (
                        <button type="button" className={styles.backBtn} onClick={handleSignOut}>
                            <span>{t('onboarding.signOut', 'Sign out')}</span>
                        </button>
                    ) : (
                        <div className={styles.securityNotice}>
                            <ShieldCheckIcon />
                            <span>{t('onboarding.securityNotice', 'Your answers are private and secure')}</span>
                        </div>
                    )}
                </div>

                {!isTelegramStep && (
                    <button
                        type="button"
                        className={classNames(styles.nextBtn, (!isCurrentStepValid || finishing) && styles.disabledBtn)}
                        onClick={handleNext}
                        disabled={!isCurrentStepValid || finishing}
                        aria-disabled={!isCurrentStepValid || finishing}
                    >
                        <span>
                            {currentStep === BASE_STEPS && !telegramRequired
                                ? t('onboarding.getStarted', 'Get Started')
                                : t('onboarding.next', 'Next')}
                        </span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                            <path d="M5 12H19M19 12L12 5M19 12L12 19" stroke="#0A0807" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                )}
            </div>
        </div>
    );
}
