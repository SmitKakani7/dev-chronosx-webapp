'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
    getStoredUserId,
    getStoredUser,
    clearAuthSession,
    fetchUserOnboardingStatus,
    setOnboardingCompletedInSession,
    clearOnboardingInSession
} from '@/lib/authSession';
import { fetchCommunitiesStatus } from '@/services/communitiesService';
import { fetchVisibleTabNames, checkPermissionInSet } from '@/lib/useTabPermission';
import { COMMUNITY_JOIN_POPUP_TAB_NAME } from '@/hooks/useCommunityGate';
import {
    saveTelegramLinkReturnRoute,
    consumeTelegramPostLinkCheck,
} from '@/lib/telegramReturnRoute';
import { toast } from '@/components/toast';
import { tr } from '@/lib/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { stripLocalePrefix, getLocalizedHref } from '@/components/sidebar/sidebarNavConfig';

function hasActiveSession() {
    if (typeof window === 'undefined') return false;
    const hasCookie = document.cookie.split(';').some((c) => c.trim().startsWith('auth_token='));
    const user = getStoredUser();
    const uid = getStoredUserId() || user?.id || '';
    const token = localStorage.getItem('token') || localStorage.getItem('access_token');
    return Boolean(hasCookie || uid || user?.email || token);
}

export default function AuthGuard({ children }) {
    const router = useRouter();
    const { language } = useLanguage();
    const [authorized, setAuthorized] = useState(false);
    const loginRedirectStarted = useRef(false);
    const telegramRedirectStarted = useRef(false);

    useEffect(() => {
        let active = true;
        const redirectToLogin = (includeReturnPath = true) => {
            if (loginRedirectStarted.current) return;
            loginRedirectStarted.current = true;
            setAuthorized(false);
            const currentPath = typeof window !== 'undefined' ? window.location.pathname : '';
            const loginPath = getLocalizedHref('/login', language);
            router.replace(loginPath + (includeReturnPath && currentPath && stripLocalePrefix(currentPath) !== '/' ? `?redirect=${encodeURIComponent(currentPath)}` : ''));
        };

        if (!hasActiveSession()) {
            redirectToLogin();
            return;
        }

        setAuthorized(true);

        const handleUnauthorized = () => redirectToLogin();
        window.addEventListener('auth:unauthorized', handleUnauthorized);

        const checkUserStatus = async () => {
            const user = getStoredUser();
            const uid = getStoredUserId() || user?.id || '';
            const email = user?.email || '';

            if (uid || email) {
                try {
                    const status = await fetchUserOnboardingStatus(uid, email);
                    if (!active || loginRedirectStarted.current) return;

                    // User inactive
                    if (status.exists && !status.is_active) {
                        clearAuthSession();
                        toast.error(tr('authGuard.accountInactive', 'Your account is inactive. Please contact admin.'));
                        redirectToLogin(false);
                        return;
                    }

                    if (status.exists) {
                        const rawPath = typeof window !== 'undefined' ? window.location.pathname : '';
                        const currentPath = stripLocalePrefix(rawPath);

                        if (status.onboarding_completed) {
                            setOnboardingCompletedInSession();
                            if (currentPath === '/onboarding' || currentPath === '/steper') {
                                router.replace(getLocalizedHref('/dashboard', language));
                                return;
                            }
                        } else {
                            clearOnboardingInSession();
                            if (currentPath !== '/onboarding' && currentPath !== '/steper') {
                                router.replace(getLocalizedHref('/onboarding', language));
                                return;
                            }
                        }

                        // Sync verified status
                        if (user && status.user) {
                            user.phone_number = status.user.phone_number || user.phone_number || '';
                            user.is_phone_verified = Boolean(status.user.is_phone_verified);
                            user.onboarding_completed = status.onboarding_completed;
                            localStorage.setItem('user', JSON.stringify(user));
                            window.dispatchEvent(new CustomEvent('user:updated'));
                        }

                        // Enforce mandatory Telegram account linking only when "Community Join PopUp" is enabled.
                        if (
                            status.onboarding_completed &&
                            currentPath !== '/onboarding' &&
                            currentPath !== '/steper' &&
                            !telegramRedirectStarted.current
                        ) {
                            try {
                                const visibleTabs = await fetchVisibleTabNames();
                                if (!active || loginRedirectStarted.current) return;
                                const isTgRequired = Boolean(
                                    visibleTabs && checkPermissionInSet(visibleTabs, COMMUNITY_JOIN_POPUP_TAB_NAME)
                                );
                                if (!isTgRequired) {
                                    return;
                                }

                                const forceCheck = consumeTelegramPostLinkCheck();
                                const tgStatus = await fetchCommunitiesStatus({
                                    requestLoginChallenge: false,
                                    forceRefresh: forceCheck,
                                });
                                if (!active || loginRedirectStarted.current) return;
                                if (tgStatus?.telegram_linked === false) {
                                    telegramRedirectStarted.current = true;
                                    const currentFullPath =
                                        typeof window !== 'undefined'
                                            ? `${window.location.pathname}${window.location.search}`
                                            : '/dashboard';
                                    saveTelegramLinkReturnRoute(currentFullPath);
                                    router.replace(`${getLocalizedHref('/onboarding', language)}?step=telegram`);
                                    return;
                                }
                            } catch (tgErr) {
                                console.warn('AuthGuard Telegram status check error:', tgErr);
                            }
                        }
                    }
                } catch (e) {
                    console.error('AuthGuard status check error:', e);
                }
            }
        };

        checkUserStatus();

        return () => {
            active = false;
            window.removeEventListener('auth:unauthorized', handleUnauthorized);
        };
    }, [router, language]);

    if (!authorized) {
        return null;
    }

    return children;
}
