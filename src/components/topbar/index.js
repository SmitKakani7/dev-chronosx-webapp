'use client';
import React, { useEffect, useState, useRef, useMemo } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import styles from './topbar.module.scss';
import { creditsApi, dashboardApi } from '@/lib/api';
import { getStoredUser, getStoredUserId, hydrateUserFromProfile } from '@/lib/authSession';
import {
  CREDITS_UPDATED_EVENT,
  LOW_CREDITS_THRESHOLD,
  extractAvailableCredits,
  notifyCreditsUpdated,
  openCreditsModal,
  refreshCreditsFromServer,
} from '@/lib/credits';
import { toast } from '@/components/toast';
import {
  fetchBrokerCreditSettings,
  brokerCreditsApi,
  isApiBroker,
  isFifoBroker,
  resolveBrokerName,
  BROKER_STATUS_REFRESH_EVENT,
} from '@/services/brokerCreditsService';
import { useLanguage } from '@/context/LanguageContext';
import { localizeServerText } from '@/lib/i18n';
import LanguageToggle from '@/components/languageToggle';
import ThemeToggle from '@/components/themeToggle';
import NotificationsModal from '@/components/notificationsModal';
import { getUnreadCount } from '@/services/notificationService';
import { fetchVisibleTabNames, getVisibleTabNamesSync, checkPermissionInSet } from '@/lib/useTabPermission';
import { CreditCardIcon } from '@/icons/creditIcon';
import { CrownIcon } from '@/icons/sidebarIcons';
import { isNavItemActive } from '@/components/sidebar/sidebarNavConfig';
import { ARENA } from '@/lib/tournamentHelpers';
import { WalletChip } from '@/rendering/lunarArena/arenaUi';

const WALLET_CHIP_ROUTES = [
  ARENA,
  '/dashboard',
  '/recorded-classes',
  '/my-recorded-classes',
  '/education',
  '/profile',
];

const ROUTE_TITLE_MAP = {
  '/dashboard': 'nav.dashboard|Dashboard',
  '/chart-scanner': 'nav.chartScanner|AI Chart Scanner',
  '/ai-chart-scanner': 'nav.chartScanner|AI Chart Scanner',
  '/trade-audit': 'nav.tradeAudit|AI Past Trade Analyzer',
  '/ai-trade-audit': 'nav.tradeAudit|AI Past Trade Analyzer',
  '/trade-advisor': 'nav.tradeAudit|AI Past Trade Analyzer',
  '/risk-management': 'nav.riskManagement|Risk Management',
  '/my-bots': 'nav.myBots|My Bots',
  '/ai-bot-builder': 'nav.aiBotBuilder|AI Bot Builder',
  '/manual-bot-builder': 'nav.customBotBuilder|Custom Bot Builder',
  '/custom-bot-builder': 'nav.customBotBuilder|Custom Bot Builder',
  '/ai-trading-bot-builder': 'nav.customBotBuilder|Custom Bot Builder',
  '/bot-library': 'nav.botLibrary|Browse Bots Library',
  '/browse-bots': 'nav.botLibrary|Browse Bots Library',
  '/bot-builder': 'nav.aiBotBuilder|AI Bot Builder',
  '/strategy-studio': 'nav.aiBotBuilder|AI Bot Builder',
  '/ai-strategy-studio': 'nav.aiBotBuilder|AI Bot Builder',
  '/backtest': 'nav.backtest|Backtest',
  '/market-assistant': 'nav.marketAssistant|AI Market Assistant',
  '/ai-market-assistant': 'nav.marketAssistant|AI Market Assistant',
  '/live-scanner': 'nav.liveMarketScanner|Signal Terminal',
  '/live-market-scanner': 'nav.liveMarketScanner|Signal Terminal',
  '/signal-terminal': 'nav.liveMarketScanner|Signal Terminal',
  '/trading-signal': 'nav.strategyHub|AI Trading Signal',
  '/ai-trading-signal': 'nav.strategyHub|AI Trading Signal',
  '/strategy-hub': 'nav.strategyHub|AI Trading Signal',
  '/ai-strategy-hub': 'nav.strategyHub|AI Trading Signal',
  '/strategy-core': 'nav.strategyHub|AI Trading Signal',
  '/ai-strategy-core': 'nav.strategyHub|AI Trading Signal',
  '/strategy-hub/live': 'nav.liveMarketScanner|Signal Terminal',
  '/strategy-hub/strategy': 'nav.strategyPlaybooks|Strategy Signal',
  '/strategy-signal': 'nav.strategyPlaybooks|Strategy Signal',
  '/predefined-strategies': 'nav.predefinedStrategies|Predefined Strategies',
  '/tools': 'nav.tools|Tools',
  '/calendar': 'nav.economicCalendar|Economic Calendar',
  '/economic-calendar': 'nav.economicCalendar|Economic Calendar',
  '/calculator': 'nav.forexCalculator|Forex Calculator',
  '/forex-calculator': 'nav.forexCalculator|Forex Calculator',
  '/news': 'nav.marketNews|Market News',
  '/market-news': 'nav.marketNews|Market News',
  '/credit-history': 'nav.creditHistory|Credit History',
  '/plans': 'nav.plans|Subscription Plans',
  '/subscription-plans': 'nav.plans|Subscription Plans',
  '/broker': 'nav.broker|Associated Brokers',
  '/brokers': 'nav.broker|Associated Brokers',
  '/communities': 'nav.community|Community',
  '/profile': 'nav.profile|Profile',
  '/settings': 'nav.settings|Settings',
  '/customer-support': 'nav.customerSupport|Customer Support',
  '/technical-support': 'nav.customerSupport|Customer Support',
  '/support': 'nav.customerSupport|Customer Support',
};

const Topbar = ({ onMenuClick }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const [credits, setCredits] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [visibleTabNames, setVisibleTabNames] = useState(() => getVisibleTabNamesSync());
  const [brokerStatus, setBrokerStatus] = useState(null);
  const [activeBroker, setActiveBroker] = useState('');
  const [isSyncingLots, setIsSyncingLots] = useState(false);
  const [isCreditsMenuOpen, setIsCreditsMenuOpen] = useState(false);
  const [availableBrokers, setAvailableBrokers] = useState([]);
  const creditsMenuRef = useRef(null);
  const loadingBrokerStatusRef = useRef(false);
  const lastBrokerStatusTimeRef = useRef(0);

  useEffect(() => {
    let isMounted = true;
    import('@/lib/brokersData').then(({ fetchBrokers }) => {
      fetchBrokers().then((list) => {
        if (isMounted && Array.isArray(list)) {
          const valid = list.filter((b) => b && b.is_active !== false);
          setAvailableBrokers(valid);
        }
      }).catch(() => {});
    }).catch(() => {});
    return () => { isMounted = false; };
  }, []);

  const effectiveBroker = useMemo(() => {
    if (activeBroker && availableBrokers.length > 0) {
      const found = availableBrokers.find(
        (b) => resolveBrokerName(b).toLowerCase() === String(activeBroker).toLowerCase()
      );
      if (found) return found;
    }
    if (availableBrokers.length === 1) {
      return availableBrokers[0];
    }
    if (activeBroker) {
      return { name: activeBroker };
    }
    return availableBrokers[0] || null;
  }, [activeBroker, availableBrokers]);

  const effectiveBrokerName = useMemo(() => {
    if (effectiveBroker) {
      return resolveBrokerName(effectiveBroker);
    }
    return activeBroker || (availableBrokers[0] ? resolveBrokerName(availableBrokers[0]) : '');
  }, [effectiveBroker, activeBroker, availableBrokers]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (creditsMenuRef.current && !creditsMenuRef.current.contains(e.target)) {
        setIsCreditsMenuOpen(false);
      }
    };
    if (isCreditsMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isCreditsMenuOpen]);

  useEffect(() => {
    setIsCreditsMenuOpen(false);
  }, [pathname]);

  const loadBrokerStatus = async () => {
    const now = Date.now();
    if (loadingBrokerStatusRef.current || (now - lastBrokerStatusTimeRef.current < 4000)) return;
    loadingBrokerStatusRef.current = true;
    lastBrokerStatusTimeRef.current = now;
    try {
      const [s, list] = await Promise.all([
        fetchBrokerCreditSettings().catch(() => null),
        availableBrokers.length > 0 ? Promise.resolve(availableBrokers) : import('@/lib/brokersData').then(m => m.fetchBrokers()).catch(() => [])
      ]);
      const validBrokers = Array.isArray(list) ? list.filter((b) => b && b.is_active !== false) : [];
      let bName = s?.activeBroker;
      if (!bName || (validBrokers.length > 0 && !validBrokers.some(b => resolveBrokerName(b).toLowerCase() === String(bName).toLowerCase()))) {
        if (validBrokers.length > 0) {
          bName = resolveBrokerName(validBrokers[0]);
        }
      }
      if (bName) {
        setActiveBroker(bName);
        const data = await brokerCreditsApi.getStatus(bName);
        if (data) {
          setBrokerStatus(data);
        }
      }
    } catch (_) {
      // Silently ignore if broker status isn't available
    } finally {
      loadingBrokerStatusRef.current = false;
    }
  };

  const handleSyncLots = async () => {
    if (isSyncingLots) return;
    const user = getStoredUser();
    let userEmail = brokerStatus?.email || user?.email;

    setIsSyncingLots(true);
    try {
      const bName = effectiveBrokerName || activeBroker;
      if (!bName) return;
      const isApi = isApiBroker(bName);
      const isFifo = isFifoBroker(bName);

      if (isFifo) {
        try {
          const requests = await brokerCreditsApi.getMyRequests();
          const lower = bName.toLowerCase();
          const fifoLinked = (Array.isArray(requests) ? requests : []).find((r) => {
            const rBroker = String(r?.broker_name || '').trim().toLowerCase();
            const rStatus = String(r?.status || '').toLowerCase();
            const rType = String(r?.request_type || '').toLowerCase();
            return (rBroker === lower || isFifoBroker(rBroker)) &&
              (rStatus === 'approved' || rStatus === 'completed') &&
              (rType === 'welcome' || rType === 'link') &&
              Boolean(r?.email);
          });
          if (fifoLinked?.email) {
            userEmail = String(fifoLinked.email).trim();
          }
        } catch (_) {
          // Fall back to user/status email if my-requests fails
        }
      }

      if (!userEmail) {
        toast.error(t('topbar.userEmailNotFound', 'User email not found. Please log in again.'));
        return;
      }

      let res;
      if (isApi) {
        res = await brokerCreditsApi.syncApiBroker({
          email: userEmail,
          broker_name: bName,
        });
      } else {
        res = await brokerCreditsApi.submitRequest({
          broker_name: bName,
          email: userEmail,
          request_type: null,
        });
      }

      const payload = res?.data || res || {};
      const creditsGiven = Number(
        res?.credits_given ?? payload?.credits_given ?? payload?.credits_awarded ?? res?.credits_awarded ?? 0
      );
      const resStatus = String(res?.status ?? payload?.status ?? '').toLowerCase();
      const msg = res?.message || payload?.message || '';

      if (res?.success === false) {
        if (msg) localizeServerText(msg).then((m) => toast.error(m));
        else toast.error(t('topbar.unableToSync', 'Unable to sync lot credits.'));
      } else if (resStatus === 'waiting' || resStatus === 'no_new_lots' || resStatus === 'insufficient_lots') {
        if (msg) localizeServerText(msg).then((m) => toast(m));
      } else if (creditsGiven > 0) {
        if (msg) localizeServerText(msg).then((m) => toast.success(m));
        else toast.success(t('topbar.syncedCredits', 'Successfully synced! You received {{count}} credits.', { count: creditsGiven }));
        const refreshed = await refreshCreditsFromServer(true);
        if (refreshed !== null) {
          setCredits(refreshed);
        }
        notifyCreditsUpdated(refreshed);
      } else if (msg) {
        localizeServerText(msg).then((m) => toast(m));
      } else {
        toast.success(t('topbar.accountSynced', 'Account synced successfully.'));
      }

      const nextStatus = await brokerCreditsApi.getStatus(bName);
      if (nextStatus) setBrokerStatus(nextStatus);
      const uid = getStoredUserId();
      if (uid) fetchCredits(uid, true);
    } catch (err) {
      const msg = err?.detail?.message || err?.detail || err?.message;
      if (msg && typeof msg === 'string') localizeServerText(msg).then((m) => toast.error(m));
      else if (msg) toast.error(t('topbar.syncFailedShort', 'Failed to sync lot credits.'));
      else toast.error(t('topbar.syncFailed', 'Failed to sync lot credits. Please try again.'));
    } finally {
      setIsSyncingLots(false);
    }
  };

  const isPhase3 = (() => {
    if (!brokerStatus) return false;
    const isApi = isApiBroker(effectiveBrokerName || activeBroker);
    const welcomeReceived = Boolean(brokerStatus?.welcome_received);
    const depositReceived = Boolean(brokerStatus?.deposit_received);
    const stage = brokerStatus?.stage;

    if (isApi) {
      const isPhase1 = !brokerStatus?.account_linked && !welcomeReceived;
      const isPhase2 = !isPhase1 && !depositReceived;
      return !isPhase1 && !isPhase2;
    }
    return stage === 'lot' || stage === 'lot_pending' || stage === 'waiting' || (welcomeReceived && depositReceived);
  })();

  const currentEntry = Object.entries(ROUTE_TITLE_MAP).find(([route]) =>
    pathname === route || pathname?.startsWith(`${route}/`)
  );

  const pageTitle = (() => {
    if (!currentEntry) return '';
    const [tKey, defaultVal] = currentEntry[1].split('|');
    return t(tKey, defaultVal);
  })();

  const fetchCredits = async (uid, force = false) => {
    if (!uid) return;
    try {
      const balData = await creditsApi.getBalance();
      const bal = extractAvailableCredits(balData);
      if (bal !== undefined && bal !== null) {
        setCredits(bal);
        return;
      }
      const res = await dashboardApi.getStats(uid, '7D', force);
      if (res?.data?.available_credits !== undefined && res?.data?.available_credits !== null) {
        setCredits(res.data.available_credits);
      }
    } catch (err) {
      if (!err?.message?.includes('Session expired')) { /* skip */ }
    }
  };

  const refreshUnreadCount = async (uid) => {
    if (visibleTabNames && !checkPermissionInSet(visibleTabNames, 'notifications')) return;
    const targetUid = uid || userId;
    if (!targetUid) return;
    try {
      const count = await getUnreadCount(targetUid);
      setUnreadCount(count || 0);
    } catch (_) {}
  };

  useEffect(() => {
    fetchVisibleTabNames().then((set) => {
      if (set) setVisibleTabNames(set);
    });
    const onTabPerms = (e) => {
      if (e?.detail) setVisibleTabNames(e.detail);
    };
    window.addEventListener('tab_permissions:updated', onTabPerms);
    return () => window.removeEventListener('tab_permissions:updated', onTabPerms);
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const parsed = getStoredUser();
        const uid = getStoredUserId();
        if (!parsed && !uid) {
          router.replace('/login');
          return;
        }
        setUserId(uid);
        await hydrateUserFromProfile(uid, parsed || { id: uid, user_id: uid });
        await fetchCredits(uid);
        await loadBrokerStatus();
        if (!visibleTabNames || checkPermissionInSet(visibleTabNames, 'notifications')) {
          await refreshUnreadCount(uid);
        }
      } catch { /* ignore */ } finally {
        setLoading(false);
      }
    };
    init();
    window.addEventListener('user:updated', init);
    window.addEventListener(BROKER_STATUS_REFRESH_EVENT, loadBrokerStatus);
    const onNotifSync = () => {
      const uid = getStoredUserId();
      if (uid) refreshUnreadCount(uid);
    };
    window.addEventListener('notification:updated', onNotifSync);
    return () => {
      window.removeEventListener('user:updated', init);
      window.removeEventListener(BROKER_STATUS_REFRESH_EVENT, loadBrokerStatus);
      window.removeEventListener('notification:updated', onNotifSync);
    };
  }, [router, visibleTabNames]);

  useEffect(() => {
    const onCreditsUpdated = (e) => {
      const next = e?.detail?.available_credits;
      if (next !== undefined && next !== null) {
        setCredits(next);
      } else {
        const uid = getStoredUserId();
        if (uid) fetchCredits(uid, true);
      }
    };
    window.addEventListener(CREDITS_UPDATED_EVENT, onCreditsUpdated);
    return () => window.removeEventListener(CREDITS_UPDATED_EVENT, onCreditsUpdated);
  }, []);

  // WebSocket live updates for instant credit changes (`credits_updated`)
  useEffect(() => {
    if (!userId || typeof window === 'undefined') return;
    const rawBase = (process.env.NEXT_PUBLIC_BACKEND_URL || '').trim().replace(/\/+$/, '');
    if (!rawBase) return;

    let ws = null;
    let reconnectTimer = null;
    let reconnectAttempt = 0;
    let isUnmounted = false;

    const buildWsUrl = (token) => {
      try {
        const parsed = new URL(rawBase);
        const wsProto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${wsProto}//${parsed.host}/ws/v1/notifications?token=${encodeURIComponent(token)}`;
      } catch (_) {
        const wsBase = rawBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
        return `${wsBase}/ws/v1/notifications?token=${encodeURIComponent(token)}`;
      }
    };

    const closeSocket = () => {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (ws) {
        try {
          ws.onclose = null;
          ws.onerror = null;
          ws.onmessage = null;
          ws.close();
        } catch (_) {}
        ws = null;
      }
    };

    const connect = () => {
      if (isUnmounted) return;
      const token = localStorage.getItem('access_token');
      if (!token) return;
      try {
        ws = new WebSocket(buildWsUrl(token));
        ws.onopen = () => {
          reconnectAttempt = 0;
        };
        ws.onmessage = (event) => {
          try {
            const parsed = typeof event.data === 'string' ? JSON.parse(event.data) : null;
            if (!parsed || parsed.type === 'ping' || parsed.type === 'pong') return;
            const eventType = String(parsed.event_type || parsed.type || '').toLowerCase().trim();
            if (eventType === 'credits_updated') {
              const updatedCredits = parsed?.data?.available_credits ?? parsed?.available_credits;
              if (updatedCredits !== undefined && updatedCredits !== null) {
                setCredits(updatedCredits);
                notifyCreditsUpdated(updatedCredits);
              }
            }
          } catch (_) {}
        };
        ws.onclose = (evt) => {
          ws = null;
          if (isUnmounted) return;
          if (evt && (evt.code === 1008 || evt.code === 4001 || evt.code === 4003)) return;
          const delay = Math.min(30000, 2000 * Math.pow(2, reconnectAttempt));
          reconnectAttempt = Math.min(reconnectAttempt + 1, 5);
          reconnectTimer = setTimeout(connect, delay);
        };
      } catch (_) {}
    };

    connect();
    window.addEventListener('auth:logout', closeSocket);
    window.addEventListener('auth:unauthorized', closeSocket);

    return () => {
      isUnmounted = true;
      window.removeEventListener('auth:logout', closeSocket);
      window.removeEventListener('auth:unauthorized', closeSocket);
      closeSocket();
    };
  }, [userId]);

  const hasPlansPermission = checkPermissionInSet(visibleTabNames, 'subscription plans');
  const hasNotificationsPermission = !visibleTabNames || checkPermissionInSet(visibleTabNames, 'notifications');

  if (loading) {
    return (
      <div className={styles.topbar}>
        <div className={styles.left}>
          <button className={styles.menuBtn} onClick={onMenuClick} aria-label={t('topbar.openMenu', 'Open menu')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          {pageTitle && <h1 className={styles.pageTitle}>{pageTitle}</h1>}
        </div>
        <div className={styles.right}>
          <div className={styles.skeletonCredits} />
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={styles.topbar}>
        <div className={styles.left}>
          <button className={styles.menuBtn} onClick={onMenuClick} aria-label={t('topbar.openMenu', 'Open menu')}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          </button>
          {pageTitle && <h1 className={styles.pageTitle}>{pageTitle}</h1>}
        </div>

        <div className={styles.right}>
          {/* Notification Bell */}
          {hasNotificationsPermission && (
            <button
              type="button"
              className={styles.bellBtn}
              onClick={() => setIsNotificationsOpen(true)}
              title={t('topbar.notifications', 'Notifications')}
              aria-label={t('topbar.notifications', 'Notifications')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadCount > 0 && (
                <span className={styles.bellBadge}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>
          )}

          {/* Language Selector */}
          <LanguageToggle />

          {/* Light / Dark Theme Toggle */}
          {/* <ThemeToggle /> */}
          {WALLET_CHIP_ROUTES.some((route) => isNavItemActive(pathname, route)) && <WalletChip />}

          {/* Credits Badge with 2-Option Dropdown */}
          <div className={styles.creditsWrapper} ref={creditsMenuRef}>
            <div
              className={`${styles.credits} ${isCreditsMenuOpen ? styles.creditsOpen : ''}`}
              onClick={() => {
                if (!hasPlansPermission) {
                  openCreditsModal();
                  return;
                }
                setIsCreditsMenuOpen((prev) => !prev);
              }}
              role="button"
              tabIndex={0}
              title={
                !hasPlansPermission
                  ? t('topbar.connectBrokerToEarn', 'Connect broker to earn credits')
                  : t('topbar.creditsTooltip', 'Manage your credits and subscription')
              }
              aria-expanded={isCreditsMenuOpen}
              aria-haspopup="true"
            >
              <CreditCardIcon />
              <span>{credits ?? 0} {t('topbar.credits', 'credits')}</span>
              {hasPlansPermission && (
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`${styles.caretIcon} ${isCreditsMenuOpen ? styles.caretUp : ''}`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              )}
            </div>

            {isCreditsMenuOpen && (
              <div className={styles.creditsDropdown} role="menu">
                {/* Option 1: Subscription Plans (Only visible if tab permission is granted) */}
                {hasPlansPermission && (
                  <button
                    type="button"
                    className={styles.creditsOption}
                    onClick={() => {
                      setIsCreditsMenuOpen(false);
                      router.push('/subscription-plans');
                    }}
                    role="menuitem"
                  >
                    <div className={styles.optionIcon}>
                      <CrownIcon width={18} height={18} />
                    </div>
                    <div className={styles.optionContent}>
                      <span className={styles.optionTitle}>
                        {t('topbar.subscriptionPlans', 'Subscription Plans')}
                      </span>
                      <span className={styles.optionDesc}>
                        {t('topbar.subscriptionPlansDesc', 'Upgrade plan for unlimited access & extra credits')}
                      </span>
                    </div>
                  </button>
                )}

                {/* Option 2: Broker Credits */}
                <button
                  type="button"
                  className={styles.creditsOption}
                  onClick={() => {
                    setIsCreditsMenuOpen(false);
                    const chosenBroker = availableBrokers.length > 1
                      ? null
                      : (effectiveBroker || availableBrokers[0] || null);
                    openCreditsModal(chosenBroker);
                  }}
                  role="menuitem"
                >
                  <div className={styles.optionIcon}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 12 20 22 4 22 4 12" />
                      <rect x="2" y="7" width="20" height="5" />
                      <line x1="12" y1="22" x2="12" y2="7" />
                      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                    </svg>
                  </div>
                  <div className={styles.optionContent}>
                    <div className={styles.optionTitleRow}>
                      <span className={styles.optionTitle}>
                        {availableBrokers.length > 1
                          ? t('topbar.partnerBrokers', 'Partner Brokers')
                          : (effectiveBrokerName ? t('topbar.brokerNameCredits', '{{broker}} Credits', { broker: effectiveBrokerName }) : t('topbar.brokerCredits', 'Broker Credits'))}
                      </span>
                      <span className={styles.freeBadge}>{t('topbar.freeBonus', 'Free')}</span>
                    </div>
                    <span className={styles.optionDesc}>
                      {availableBrokers.length > 1
                        ? t('topbar.multiBrokersDesc', 'Select broker to claim welcome bonus, deposit & lot credits')
                        : t('topbar.brokerCreditsDesc', 'Claim welcome bonus, deposit & trading lot credits')}
                    </span>
                  </div>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Notifications Modal */}
      {hasNotificationsPermission && (
        <NotificationsModal
          isOpen={isNotificationsOpen}
          onClose={() => setIsNotificationsOpen(false)}
          userId={userId}
          onUnreadCountChanged={() => refreshUnreadCount(userId)}
        />
      )}
    </>
  );
};

export default Topbar;
