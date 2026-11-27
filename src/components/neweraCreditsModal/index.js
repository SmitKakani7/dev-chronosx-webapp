'use client';

import React, { useState, useEffect, useMemo } from 'react';
import styles from './neweraCreditsModal.module.scss';
import Input from '@/components/input';
import { useTheme } from '@/context/ThemeContext';
import { useLanguage } from '@/context/LanguageContext';
import { getBidiProps } from '@/lib/bidi';
import { fetchBrokers } from '@/lib/brokersData';
import { useLogoLuminance } from '@/lib/useLogoLuminance';
import { useBrokerCredits } from '@/hooks/useBrokerCredits';
import BrokerSelectionCard from './BrokerSelectionCard';
import ModalPhaseContent from './ModalPhaseContent';
import {
    fetchBrokerCreditSettings,
    isApiBroker,
    isFifoBroker,
    resolveBrokerName,
} from '@/services/brokerCreditsService';
import {
    renderWithBoldPlaceholders,
    getBrokerDisplayName,
} from './modalHelpers';

function formatThreshold(val) {
    if (!val) return null;
    const str = String(val).trim();
    return str.startsWith('$') ? str : `$${str}`;
}

export default function NeweraCreditsModal({
    broker: initialBroker = null,
    onClose,
    onSuccess,
    isInline = false,
    welcomeMessage,
    registerMessage,
    linkMessage,
    message,
    welcomeCredits: propWelcomeCredits,
}) {
    const { theme } = useTheme();
    const { t } = useLanguage();
    const [brokers, setBrokers] = useState(initialBroker ? [initialBroker] : []);
    const [activeBrokerName, setActiveBrokerName] = useState(null);
    const [selectedBroker, setSelectedBroker] = useState(initialBroker);
    const [resolvingBroker, setResolvingBroker] = useState(!initialBroker);
    const [showHistory, setShowHistory] = useState(false);

    // Fetch active brokers + system_settings.active_broker
    useEffect(() => {
        if (initialBroker) {
            setSelectedBroker(initialBroker);
            setResolvingBroker(false);
            return;
        }

        let isMounted = true;
        async function loadBrokers() {
            try {
                const [settingsData, list] = await Promise.all([
                    fetchBrokerCreditSettings(),
                    fetchBrokers(),
                ]);
                if (!isMounted) return;

                const validBrokers = Array.isArray(list) ? list.filter((b) => b && b.is_active !== false) : [];
                const liveName = settingsData?.activeBroker || null;
                setActiveBrokerName(liveName);

                let chosen = null;
                let merged = [...validBrokers];

                if (liveName) {
                    const lowerLive = liveName.toLowerCase();
                    chosen = validBrokers.find(
                        (b) =>
                            String(b.name || '').trim().toLowerCase() === lowerLive ||
                            String(b.id || '').trim().toLowerCase() === lowerLive
                    );
                    if (!chosen && validBrokers.length === 0) {
                        chosen = {
                            id: lowerLive.replace(/\s+/g, '-'),
                            name: liveName,
                            websiteUrl: '',
                        };
                        merged = [chosen, ...merged];
                    }
                }

                if (!chosen) {
                    chosen = validBrokers[0] || null;
                }

                const allBrokersList = merged.length > 0 ? merged : (chosen ? [chosen] : []);
                setBrokers(allBrokersList);

                if (initialBroker) {
                    const initName = (initialBroker.name || initialBroker.id || '').toLowerCase();
                    const fullInitBroker = validBrokers.find(b => (b.name || b.id || '').toLowerCase() === initName) || initialBroker;
                    setSelectedBroker(fullInitBroker);
                } else if (allBrokersList.length > 1) {
                    setSelectedBroker(null);
                } else {
                    setSelectedBroker(chosen || allBrokersList[0] || null);
                }
            } catch (err) {
                console.warn('Error loading brokers for credits modal:', err);
                if (isMounted) {
                    setBrokers([]);
                    setSelectedBroker(null);
                }
            } finally {
                if (isMounted) setResolvingBroker(false);
            }
        }

        loadBrokers();
        return () => { isMounted = false; };
    }, [initialBroker]);

    const {
        brokerName: resolvedApiBrokerName,
        isApiBroker: isApi,
        isFifoBroker: isFifo,
        status,
        settings,
        email,
        setEmail,
        accountNumber,
        setAccountNumber,
        loading: statusLoading,
        requestsLoading,
        submitting,
        error,
        lastNotice,
        apiSyncResult,
        brokerRequests,
        allRequests,
        latestRejectedForStage,
        submitManualRequest,
        syncApiBroker,
    } = useBrokerCredits({
        broker: selectedBroker,
        enabled: Boolean(selectedBroker),
        autoSyncApiOnFocus: true,
        onCreditsEarned: (earned) => onSuccess?.(earned),
    });

    const brokerName = getBrokerDisplayName(selectedBroker) || resolvedApiBrokerName;
    const isNewera = isApiBroker(brokerName);
    const brokerLogo = isNewera
        ? (theme === 'dark' ? '/assets/icons/Img1.svg' : '/assets/images/LightNewera.png')
        : (selectedBroker?.logo || '');

    const activeBrokerForDetection = useMemo(() => (
        selectedBroker ? { ...selectedBroker, logo: brokerLogo } : null
    ), [selectedBroker, brokerLogo]);
    const isDarkLogo = useLogoLuminance(activeBrokerForDetection);
    const isLightLogo = !isDarkLogo;

    const stage = status?.stage || 'account_not_linked';
    const welcomeReceived = Boolean(status?.welcome_received ?? apiSyncResult?.welcome_credits_awarded);
    const depositReceived = Boolean(status?.deposit_received ?? apiSyncResult?.deposit_credits_awarded);
    const availableCredits = status?.available_credits;
    const linkedAccount = status?.account_number || (apiSyncResult?.mt5_id ? String(apiSyncResult.mt5_id) : '');

    // Check if user has already connected this broker account
    const isAlreadyConnected = Boolean(
        status?.account_linked ||
        status?.is_connected ||
        status?.is_linked ||
        (stage && stage !== 'account_not_linked' && stage !== 'account_pending') ||
        (linkedAccount && String(linkedAccount).trim()) ||
        allRequests?.some((r) => {
            const reqBroker = String(r.broker_name || '').trim().toLowerCase();
            const reqType = String(r.request_type || '').toLowerCase();
            const sameBroker = !selectedBroker ||
                reqBroker === String(brokerName || '').trim().toLowerCase() ||
                (isFifo && isFifoBroker(reqBroker));
            return (
                (r.status === 'approved' || r.status === 'completed') &&
                ['welcome', 'link'].includes(reqType) &&
                sameBroker
            );
        })
    );

    // Map backend stage to 3-phase UX
    const isPhase1 = isApi
        ? (!status?.account_linked && !welcomeReceived)
        : (stage === 'account_not_linked' || stage === 'account_pending');
    const isPhase2 = isApi
        ? (!isPhase1 && !depositReceived)
        : (stage === 'deposit' || stage === 'deposit_pending');
    const isPhase3 = isApi
        ? (!isPhase1 && !isPhase2)
        : (stage === 'lot' || stage === 'lot_pending' || stage === 'waiting' || stage === 'lot_broker_inactive');

    const welcomeCreditsVal = propWelcomeCredits ? String(propWelcomeCredits) : settings.welcomeCredits;
    const thresholdText = formatThreshold(settings.depositThreshold);
    const depositCreditsVal = settings.depositCredits;
    const tradeCreditsVal = settings.tradeCreditsPerLot;

    const placeholderReplacements = {
        '{broker}': brokerName,
        '{brand}': 'ChronosX',
        ...(welcomeCreditsVal ? { '{credits}': welcomeCreditsVal } : {}),
        ...(thresholdText ? { '{threshold}': thresholdText, '{deposit_threshold}': thresholdText } : {}),
        ...(depositCreditsVal ? { '{deposit_credits}': depositCreditsVal } : {}),
        ...(tradeCreditsVal ? { '{trade_credits}': tradeCreditsVal } : {}),
    };

    const welcomeNum = Number(welcomeCreditsVal || 0);
    const resolvedWelcomeMsg = welcomeReceived
        ? `Link your ${brokerName} trading account to verify your account and earn lot credits.`
        : (welcomeMessage || message || (welcomeNum > 0
            ? `Connect your {broker} trading account and receive {credits} welcome credits.`
            : `Connect your {broker} trading account and claim your welcome credits.`));

    const resolvedRegisterMsg = registerMessage || (welcomeReceived
        ? `Don't have a {broker} account? Register one in a new tab to start trading.`
        : (welcomeNum > 0
            ? `Don't have a {broker} account? Register one in a new tab to start trading and get {credits} free credits.`
            : `Don't have a {broker} account? Register one in a new tab to start trading and claim welcome credits.`));

    const resolvedLinkMsg = linkMessage || (isApi
        ? `Enter your {broker} account email address below to sync your account.`
        : isFifo
            ? (welcomeReceived
                ? `Enter your {broker} account email address below to link your account.`
                : (welcomeNum > 0
                    ? `Enter your {broker} account email address below to claim your {credits} free credits.`
                    : `Enter your {broker} account email address below to link your account.`))
            : welcomeReceived
                ? `Enter your {broker} account number and email below to link your account.`
                : `Enter your {broker} account number and email below to submit for verification.`);

    const registerUrl = selectedBroker?.website_url || selectedBroker?.websiteUrl || '';

    const handleRegisterRedirect = () => {
        if (registerUrl) {
            window.open(registerUrl, '_blank', 'noopener,noreferrer');
        }
    };

    const handlePhase1Submit = (e) => {
        e.preventDefault();
        if (isApi) {
            syncApiBroker();
        } else {
            submitManualRequest();
        }
    };

    const handlePhase2Or3Action = () => {
        if (isApi) {
            syncApiBroker();
        } else {
            submitManualRequest();
        }
    };

    const loading = resolvingBroker || statusLoading;

    const boxContent = (
        <div
            className={`${styles.box} ${isInline ? styles.inlineBox : ''}`}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent="true"
        >
            <div className={styles.accentLayer} />

            {/* Adaptive Broker Brand Header (ChronosX style) */}
            {selectedBroker && (
                <div className={`${styles.brandHeader} ${isLightLogo ? styles.hasDarkHeader : styles.hasLightHeader}`}>
                    <div className={styles.logoWrapper}>
                        {brokerLogo ? (
                            <img src={brokerLogo} alt={`${brokerName} Logo`} className={styles.logoImg} />
                        ) : (
                            <span className={styles.brokerFallbackTitle}>{brokerName}</span>
                        )}
                    </div>
                    {isLightLogo && (
                        <svg className={styles.chartGraphic} viewBox="0 0 400 120" fill="none" preserveAspectRatio="none">
                            <line x1="0" y1="30" x2="400" y2="30" stroke="rgba(24,201,139,0.12)" strokeDasharray="3 3" />
                            <line x1="0" y1="60" x2="400" y2="60" stroke="rgba(24,201,139,0.12)" strokeDasharray="3 3" />
                            <line x1="0" y1="90" x2="400" y2="90" stroke="rgba(24,201,139,0.12)" strokeDasharray="3 3" />
                            <rect x="220" y="50" width="4" height="25" fill="#10B981" opacity="0.6" />
                            <line x1="222" y1="40" x2="222" y2="85" stroke="#10B981" strokeWidth="1.5" opacity="0.6" />
                            <rect x="240" y="40" width="4" height="30" fill="#18C98B" opacity="0.7" />
                            <rect x="280" y="30" width="4" height="40" fill="#18C98B" opacity="0.8" />
                        </svg>
                    )}
                </div>
            )}

            {/* Broker Switcher / Back Button for multi-broker setup */}
            {!initialBroker && brokers.length > 1 && selectedBroker && (
                <div className={styles.brokerTopNav}>
                    <button
                        type="button"
                        className={styles.changeBrokerBtn}
                        onClick={() => setSelectedBroker(null)}
                    >
                        &larr; {t('neweraModal.allBrokers', 'All Brokers')}
                    </button>
                </div>
            )}

            <div className={styles.content}>
                {loading ? (
                    <div className={styles.loadingContainer}>
                        <div className={styles.spinnerLarge} />
                        <p {...getBidiProps(t('neweraModal.loadingDetails', 'Loading account details...'))}>
                            {t('neweraModal.loadingDetails', 'Loading account details...')}
                        </p>
                    </div>
                ) : !selectedBroker ? (
                    <div className={styles.brokerSelectionView}>
                        <div className={styles.selectionHeader}>
                            <h2 className={styles.selectionTitle}>
                                {t('neweraModal.selectPartnerBroker', 'Select Partner Broker')}
                            </h2>
                            <p className={styles.selectionSubtitle}>
                                {t('neweraModal.selectPartnerBrokerDesc', 'Choose a broker below to link your trading account and claim welcome bonus & lot credits.')}
                            </p>
                        </div>
                        <div className={styles.brokersGrid}>
                            {brokers.map((item) => {
                                const itemName = resolveBrokerName(item);
                                return (
                                    <BrokerSelectionCard
                                        key={item.id || itemName}
                                        item={item}
                                        activeBrokerName={activeBrokerName}
                                        onSelect={setSelectedBroker}
                                    />
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <ModalPhaseContent
                        t={t}
                        brokerName={brokerName}
                        isApi={isApi}
                        isFifo={isFifo}
                        stage={stage}
                        isPhase1={isPhase1}
                        isPhase2={isPhase2}
                        isPhase3={isPhase3}
                        isAlreadyConnected={isAlreadyConnected}
                        welcomeReceived={welcomeReceived}
                        linkedAccount={linkedAccount}
                        availableCredits={availableCredits}
                        email={email}
                        setEmail={setEmail}
                        accountNumber={accountNumber}
                        setAccountNumber={setAccountNumber}
                        submitting={submitting}
                        error={error}
                        lastNotice={lastNotice}
                        latestRejectedForStage={latestRejectedForStage}
                        registerUrl={registerUrl}
                        handleRegisterRedirect={handleRegisterRedirect}
                        handlePhase1Submit={handlePhase1Submit}
                        handlePhase2Or3Action={handlePhase2Or3Action}
                        resolvedWelcomeMsg={resolvedWelcomeMsg}
                        resolvedRegisterMsg={resolvedRegisterMsg}
                        resolvedLinkMsg={resolvedLinkMsg}
                        placeholderReplacements={placeholderReplacements}
                        thresholdText={thresholdText}
                        depositCreditsVal={depositCreditsVal}
                        settings={settings}
                        allRequests={allRequests}
                        brokerRequests={brokerRequests}
                        requestsLoading={requestsLoading}
                        showHistory={showHistory}
                        setShowHistory={setShowHistory}
                    />
                )}
            </div>

            {!isInline && (
                <button
                    type="button"
                    className={`${styles.closeBtn} ${isLightLogo ? styles.closeBtnOnDark : styles.closeBtnOnLight}`}
                    onClick={onClose}
                    aria-label="Close modal"
                >
                    ✕
                </button>
            )}
        </div>
    );

    if (isInline) {
        return <div className={styles.inlineWrapper}>{boxContent}</div>;
    }

    return (
        <div
            className={styles.overlay}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onClick={onClose}
            data-lenis-prevent="true"
        >
            {boxContent}
        </div>
    );
}
