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
import BrokerRequestsHistory from '@/components/brokerCredits/BrokerRequestsHistory';
import {
    fetchBrokerCreditSettings,
    isApiBroker,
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
        welcomeReceived ||
        depositReceived ||
        (stage && stage !== 'account_not_linked' && stage !== 'account_pending') ||
        (linkedAccount && String(linkedAccount).trim()) ||
        allRequests?.some((r) =>
            (r.status === 'approved' || r.status === 'completed') &&
            (!selectedBroker || String(r.broker_name || '').toLowerCase() === String(brokerName || '').toLowerCase())
        )
    );

    // Map backend stage to 3-phase UX
    const isPhase1 = !isAlreadyConnected && (
        isApi
            ? (!status?.account_linked && !welcomeReceived)
            : (stage === 'account_not_linked' || stage === 'account_pending')
    );
    const isPhase2 = isAlreadyConnected && !depositReceived;
    const isPhase3 = isAlreadyConnected && depositReceived;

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

    const resolvedWelcomeMsg = welcomeReceived
        ? `Link your ${brokerName} trading account to verify your account and earn lot credits.`
        : (welcomeMessage || message || (welcomeCreditsVal
            ? `Connect your {broker} trading account and receive {credits} welcome credits.`
            : `Connect your {broker} trading account and claim your welcome credits.`));

    const resolvedRegisterMsg = registerMessage || (welcomeReceived
        ? `Don't have a {broker} account? Register one in a new tab to start trading.`
        : (welcomeCreditsVal
            ? `Don't have a {broker} account? Register one in a new tab to start trading and get {credits} free credits.`
            : `Don't have a {broker} account? Register one in a new tab to start trading and claim welcome credits.`));

    const resolvedLinkMsg = linkMessage || (isApi
        ? `Enter your {broker} account email address below to sync your account.`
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

            {/* Adaptive Broker Brand Header (TraderMaster style) */}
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
                    <div className={styles.brokerSwitcher} role="tablist" aria-label="Select broker">
                        {brokers.map((item) => {
                            const itemName = resolveBrokerName(item);
                            const isSelected = itemName.toLowerCase() === resolveBrokerName(selectedBroker).toLowerCase();
                            const isLive = activeBrokerName && itemName.toLowerCase() === activeBrokerName.toLowerCase();
                            return (
                                <button
                                    key={item.id || itemName}
                                    type="button"
                                    role="tab"
                                    aria-selected={isSelected}
                                    className={`${styles.brokerPill} ${isSelected ? styles.activePill : ''}`}
                                    onClick={() => setSelectedBroker(item)}
                                >
                                    {isLive && <span className={styles.liveDot} title="Active broker for lot credits" />}
                                    <span>{itemName}</span>
                                </button>
                            );
                        })}
                    </div>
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
                                const isApiItem = isApiBroker(itemName);
                                const itemLogo = isApiItem
                                    ? (theme === 'light' ? '/assets/brokers/avatrade-dark.svg' : '/assets/brokers/avatrade-light.svg')
                                    : (item.logo || (item.isDarkLogo ? '/assets/brokers/avatrade-dark.svg' : '/assets/brokers/avatrade-light.svg'));
                                const isLive = activeBrokerName && itemName.toLowerCase() === activeBrokerName.toLowerCase();
                                return (
                                    <div
                                        key={item.id || itemName}
                                        className={styles.brokerSelectCard}
                                        onClick={() => setSelectedBroker(item)}
                                        role="button"
                                        tabIndex={0}
                                    >
                                        <div className={styles.cardLogoArea}>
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
                            })}
                        </div>
                    </div>
                ) : (
                    <>
                        {/* PHASE 1: Link Account / Welcome Bonus */}
                        {isPhase1 && (
                            <>
                                <h2 id="modal-title" className={styles.title}>
                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                        <path d="M20 12v10H4V12" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        <path d="M22 7H2v5h20V7z" fill="rgba(16, 185, 129, 0.2)" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        <path d="M12 22V7" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    <span>{welcomeReceived ? `Link ${brokerName} Account` : t('neweraModal.welcomeBonus', 'Welcome Bonus')}</span>
                                </h2>

                                <div className={styles.welcomeText}>
                                    <p>{renderWithBoldPlaceholders(resolvedWelcomeMsg, placeholderReplacements)}</p>
                                </div>

                                {latestRejectedForStage && (
                                    <div className={styles.rejectedBanner} role="alert">
                                        <strong>Previous request rejected:</strong>{' '}
                                        {latestRejectedForStage.rejected_reason || 'Please check your details and submit again.'}
                                    </div>
                                )}

                                <div className={styles.optionsContainer}>
                                    {/* Step 1: Register */}
                                    <div className={styles.optionCard}>
                                        <div className={styles.optionHeader}>
                                            <span className={styles.badgeStep}>1</span>
                                            <h3>{t('neweraModal.createNewAccount', 'Create New Account')}</h3>
                                        </div>
                                        <p className={styles.optionDesc}>
                                            {renderWithBoldPlaceholders(resolvedRegisterMsg, placeholderReplacements)}
                                        </p>
                                        <button
                                            type="button"
                                            className={styles.registerBtn}
                                            onClick={handleRegisterRedirect}
                                            disabled={!registerUrl}
                                        >
                                            <span>{t('neweraModal.registerAccountBtn', 'Register Account')}</span>
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                                                <polyline points="15 3 21 3 21 9" />
                                                <line x1="10" y1="14" x2="21" y2="3" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* Step 2: Link Account */}
                                    <div className={styles.optionCard}>
                                        <div className={styles.optionHeader}>
                                            <span className={styles.badgeStep}>2</span>
                                            <h3>{t('neweraModal.linkExistingAccount', 'Link Existing Account')}</h3>
                                        </div>
                                        <p className={styles.optionDesc}>
                                            {renderWithBoldPlaceholders(resolvedLinkMsg, placeholderReplacements)}
                                        </p>

                                        {!isApi && stage === 'account_pending' ? (
                                            <div className={styles.linkForm}>
                                                <span className={styles.pendingBadge}>
                                                    <span className={`${styles.pulseDot} ${styles.amberDot}`} />
                                                    Verification in progress
                                                </span>
                                                <div className={styles.inputWrapper}>
                                                    <Input
                                                        type="text"
                                                        name="account_number"
                                                        value={linkedAccount || accountNumber || 'Submitted'}
                                                        onChange={() => { }}
                                                        disabled
                                                    />
                                                </div>
                                            </div>
                                        ) : (
                                            <form onSubmit={handlePhase1Submit} className={styles.linkForm}>
                                                {!isApi && (
                                                    <div className={styles.inputWrapper}>
                                                        <Input
                                                            type="text"
                                                            inputMode="numeric"
                                                            pattern="[0-9]+"
                                                            placeholder="Account Number (e.g. 778899)"
                                                            name="account_number"
                                                            value={accountNumber}
                                                            onKeyDown={(e) => {
                                                                if (['-', '+', 'e', 'E', '.'].includes(e.key)) {
                                                                    e.preventDefault();
                                                                }
                                                            }}
                                                            onChange={(e) => {
                                                                const digitsOnly = e.target.value.replace(/[^0-9]/g, '');
                                                                setAccountNumber(digitsOnly);
                                                            }}
                                                            required
                                                            disabled={submitting}
                                                        />
                                                    </div>
                                                )}
                                                <div className={styles.inputWrapper}>
                                                    <Input
                                                        type="email"
                                                        placeholder={t('neweraModal.enterEmailPlaceholder', 'Enter Email Address')}
                                                        name="email"
                                                        value={email}
                                                        onChange={(e) => setEmail(e.target.value)}
                                                        required
                                                        disabled={submitting}
                                                    />
                                                </div>
                                                {error && <p className={styles.error} role="alert">{error}</p>}
                                                <button
                                                    type="submit"
                                                    className={styles.submitBtn}
                                                    disabled={
                                                        submitting ||
                                                        !email.trim() ||
                                                        !email.includes('@') ||
                                                        (!isApi && !accountNumber.trim())
                                                    }
                                                >
                                                    {submitting ? (
                                                        <>
                                                            <span className={styles.spinner} />
                                                            <span>{t('neweraModal.linkingBtn', 'Linking...')}</span>
                                                        </>
                                                    ) : (
                                                        <span>{t('neweraModal.linkAccountBtn', 'Link Account')}</span>
                                                    )}
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* PHASE 2: Deposit Bonus */}
                        {isPhase2 && (
                            <div className={styles.phaseContainer}>
                                {isAlreadyConnected && (
                                    <div className={styles.alreadyConnectedBanner}>
                                        <div className={styles.connectedIcon}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        </div>
                                        <div className={styles.connectedText}>
                                            <span className={styles.connectedTitle}>
                                                {t('neweraModal.alreadyConnectedTitle', 'Account Already Connected')}
                                            </span>
                                            <span className={styles.connectedSubtitle}>
                                                {linkedAccount
                                                    ? t('neweraModal.alreadyConnectedWithAcc', 'Your {broker} account (#{account}) is active and connected.')
                                                        .replace('{broker}', brokerName)
                                                        .replace('{account}', linkedAccount)
                                                    : t('neweraModal.alreadyConnectedDesc', 'Your {broker} account is active and connected to your profile.')
                                                        .replace('{broker}', brokerName)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <h2 id="modal-title" className={styles.title}>
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    <span>{t('neweraModal.depositBonusTitle', 'Deposit & Earn More Credits')}</span>
                                </h2>

                                <div className={styles.autoStatusCard}>
                                    {(linkedAccount || email) && (
                                        <div className={styles.accountInfoBadge}>
                                            {linkedAccount && <span>Account: #{linkedAccount}</span>}
                                            {linkedAccount && email && <span>•</span>}
                                            {email && <span>{email}</span>}
                                        </div>
                                    )}

                                    <p className={styles.statusMessage}>
                                        {thresholdText && depositCreditsVal ? (
                                            <>Deposit at least <strong>{thresholdText}</strong> into your <strong>{brokerName}</strong> account to receive <strong>{depositCreditsVal}</strong> deposit credits.</>
                                        ) : thresholdText ? (
                                            <>Deposit at least <strong>{thresholdText}</strong> into your <strong>{brokerName}</strong> account first, then claim your deposit credit.</>
                                        ) : (
                                            <>Make a qualifying deposit into your <strong>{brokerName}</strong> account first, then claim your deposit credit.</>
                                        )}
                                    </p>

                                    {latestRejectedForStage && (
                                        <div className={styles.rejectedBanner} role="alert">
                                            <strong>Previous deposit request rejected:</strong>{' '}
                                            {latestRejectedForStage.rejected_reason || 'Please verify your deposit and try again.'}
                                        </div>
                                    )}

                                    {error && <p className={styles.error} role="alert">{error}</p>}

                                    <div className={styles.statusIndicator}>
                                        {!isApi && stage === 'deposit_pending' ? (
                                            <>
                                                <div className={`${styles.pulseDot} ${styles.amberDot}`} />
                                                <span>Deposit verification in progress</span>
                                            </>
                                        ) : submitting ? (
                                            <>
                                                <div className={styles.pulseDot} />
                                                <span>{isApi ? `Syncing credits from ${brokerName}...` : 'Submitting deposit request...'}</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>{lastNotice || 'Ready to verify your deposit.'}</span>
                                                <button
                                                    type="button"
                                                    className={styles.recheckBtn}
                                                    onClick={handlePhase2Or3Action}
                                                    disabled={submitting}
                                                >
                                                    {isApi ? 'Sync Credits' : 'Claim deposit credit'}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* PHASE 3: Lot Volume Credits */}
                        {isPhase3 && (
                            <div className={styles.phaseContainer}>
                                {isAlreadyConnected && (
                                    <div className={styles.alreadyConnectedBanner}>
                                        <div className={styles.connectedIcon}>
                                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="20 6 9 17 4 12" />
                                            </svg>
                                        </div>
                                        <div className={styles.connectedText}>
                                            <span className={styles.connectedTitle}>
                                                {t('neweraModal.alreadyConnectedTitle', 'Account Already Connected')}
                                            </span>
                                            <span className={styles.connectedSubtitle}>
                                                {linkedAccount
                                                    ? t('neweraModal.alreadyConnectedWithAcc', 'Your {broker} account (#{account}) is active and connected.')
                                                        .replace('{broker}', brokerName)
                                                        .replace('{account}', linkedAccount)
                                                    : t('neweraModal.alreadyConnectedDesc', 'Your {broker} account is active and connected to your profile.')
                                                        .replace('{broker}', brokerName)}
                                            </span>
                                        </div>
                                    </div>
                                )}
                                <h2 id="modal-title" className={styles.title}>
                                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                                        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                    </svg>
                                    <span>{t('neweraModal.earnByTradingTitle', 'Earn Credits by Trading')}</span>
                                </h2>

                                <div className={styles.autoStatusCard}>
                                    {(linkedAccount || email) && (
                                        <div className={styles.accountInfoBadge}>
                                            {linkedAccount && <span>Account: #{linkedAccount}</span>}
                                            {linkedAccount && email && <span>•</span>}
                                            {email && <span>{email}</span>}
                                        </div>
                                    )}

                                    <p className={styles.statusMessage}>
                                        {stage === 'lot_broker_inactive' ? (
                                            <>Lot credits are only available on the active broker.</>
                                        ) : stage === 'waiting' ? (
                                            <>Use your remaining <strong>{availableCredits ?? 0}</strong> credits to unlock lot credits.</>
                                        ) : tradeCreditsVal ? (
                                            <>Continue trading with your <strong>{brokerName}</strong> account and earn <strong>{tradeCreditsVal}</strong> credits for every closed lot.</>
                                        ) : (
                                            <>Continue trading with your <strong>{brokerName}</strong> account to earn credits for your closed lots.</>
                                        )}
                                    </p>

                                    {latestRejectedForStage && (
                                        <div className={styles.rejectedBanner} role="alert">
                                            <strong>Previous lot request rejected:</strong>{' '}
                                            {latestRejectedForStage.rejected_reason || 'Please check your closed lots and submit again.'}
                                        </div>
                                    )}

                                    {error && <p className={styles.error} role="alert">{error}</p>}

                                    {stage !== 'lot_broker_inactive' && (
                                        <div className={styles.statusIndicator}>
                                            {stage === 'lot_pending' ? (
                                                <>
                                                    <div className={`${styles.pulseDot} ${styles.amberDot}`} />
                                                    <span>Lot verification in progress</span>
                                                    <button type="button" className={styles.recheckBtn} disabled>
                                                        Claim lot credits
                                                    </button>
                                                </>
                                            ) : stage === 'waiting' ? (
                                                <>
                                                    <span>Remaining credits: {availableCredits ?? 0}</span>
                                                    <button type="button" className={styles.recheckBtn} disabled>
                                                        Claim lot credits
                                                    </button>
                                                </>
                                            ) : submitting ? (
                                                <>
                                                    <div className={styles.pulseDot} />
                                                    <span>{isApi ? 'Syncing trading volume...' : 'Submitting lot request...'}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>{lastNotice || 'Ready to claim closed lot credits.'}</span>
                                                    <button
                                                        type="button"
                                                        className={styles.recheckBtn}
                                                        onClick={handlePhase2Or3Action}
                                                        disabled={submitting}
                                                    >
                                                        {isApi ? 'Sync Credits' : 'Claim lot credits'}
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Optional Compact Request History Drawer */}
                        {allRequests.length > 0 && (
                            <div className={styles.historyFooter}>
                                <button
                                    type="button"
                                    className={styles.historyToggleLink}
                                    onClick={() => setShowHistory((prev) => !prev)}
                                >
                                    {showHistory
                                        ? 'Hide request history'
                                        : `View my credit requests (${allRequests.length})`}
                                </button>
                                {showHistory && (
                                    <BrokerRequestsHistory
                                        brokerName={brokerName}
                                        brokerRequests={brokerRequests}
                                        allRequests={allRequests}
                                        loading={requestsLoading}
                                    />
                                )}
                            </div>
                        )}
                    </>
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
