'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './pageLoader.module.scss';

const Logo = '/assets/logo/loader-logo.png';

const CENTER_DURATION_MS = 2000;
const NAV_CENTER_DURATION_MS = 350;
const MOVE_DURATION_MS = 650;
const MAX_PENDING_NAV_MS = 8000;

// Normalized wolf emblem bounding ratios inside /assets/logo/logo.png & darklogo.png (588x148)
const WORDMARK_ICON_CENTER_X_RATIO = 64 / 588;
const WORDMARK_ICON_CENTER_Y_RATIO = 73.5 / 148;
const WORDMARK_ICON_WIDTH_RATIO = 117 / 588;

function getFallbackMoveTarget(isMobile) {
    return {
        opacity: 1,
        scale: 0.4,
        x: isMobile ? 'calc(-50vw + 38px)' : 'calc(-50vw + 70px)',
        y: 'calc(-50vh + 40px)',
    };
}

function isElementVisible(el) {
    if (!el || typeof window === 'undefined') return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
        return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
}

function findVisibleBrandLogo() {
    if (typeof document === 'undefined') return null;

    const selectorGroups = [
        'header a img',
        'aside img[src*="logo" i]',
        'img[src*="/assets/logo/logo.png"], img[src*="/assets/logo/darklogo.png"], img[src*="/assets/logo/smallLogo.png"]',
    ];

    for (const selector of selectorGroups) {
        const candidates = document.querySelectorAll(selector);
        for (const el of candidates) {
            if (el.closest('[role="status"][aria-label="Loading"]')) continue;
            if (el.closest('footer')) continue;
            if (!isElementVisible(el)) continue;

            const rect = el.getBoundingClientRect();
            const inHeader = Boolean(el.closest('header'));
            // Header may be temporarily translated upward by .headerHidden; allow measuring it
            if (!inHeader && (rect.bottom < 0 || rect.top > window.innerHeight)) continue;

            return el;
        }
    }

    return null;
}

function computeLogoMoveTarget(loaderEl, loaderImgEl, isMobile) {
    if (typeof window === 'undefined') {
        return getFallbackMoveTarget(isMobile);
    }

    const targetImg = findVisibleBrandLogo();
    if (!targetImg) {
        return getFallbackMoveTarget(isMobile);
    }

    const rect = targetImg.getBoundingClientRect();
    if (!rect.width || !rect.height) {
        return getFallbackMoveTarget(isMobile);
    }

    let restingTop = rect.top;
    const headerEl = targetImg.closest('header');
    if (headerEl) {
        const headerRect = headerEl.getBoundingClientRect();
        const headerCssTop = parseFloat(window.getComputedStyle(headerEl).top);
        const safeCssTop = Number.isFinite(headerCssTop) ? headerCssTop : 0;
        if (headerRect.top < safeCssTop - 2) {
            restingTop = safeCssTop + (rect.top - headerRect.top);
        }
    }

    const isWordmark = rect.width / rect.height > 2;
    const targetCenterX = isWordmark
        ? rect.left + rect.width * WORDMARK_ICON_CENTER_X_RATIO
        : rect.left + rect.width / 2;
    const targetCenterY = isWordmark
        ? restingTop + rect.height * WORDMARK_ICON_CENTER_Y_RATIO
        : restingTop + rect.height / 2;
    const targetIconWidth = isWordmark
        ? rect.width * WORDMARK_ICON_WIDTH_RATIO
        : rect.width;

    const loaderRect = loaderEl?.getBoundingClientRect();
    const loaderCenterX = loaderRect ? loaderRect.left + loaderRect.width / 2 : window.innerWidth / 2;
    const loaderCenterY = loaderRect ? loaderRect.top + loaderRect.height / 2 : window.innerHeight / 2;
    const loaderBaseWidth = loaderImgEl?.offsetWidth || (isMobile ? 60 : 80);

    const x = Math.round((targetCenterX - loaderCenterX) * 100) / 100;
    const y = Math.round((targetCenterY - loaderCenterY) * 100) / 100;
    const scale = Math.max(0.2, Math.min(1, Number((targetIconWidth / loaderBaseWidth).toFixed(4))));

    return { opacity: 1, scale, x, y };
}

const SUPPORTED_LOCALES = new Set([
    'en', 'ar', 'ary', 'es', 'ru', 'zh', 'vi', 'id', 'fil', 'th', 'ms', 'km',
    'arabic', 'spanish', 'russian', 'chinese', 'vietnamese', 'indonesian',
    'filipino', 'thai', 'malay', 'khmer', 'darija',
]);

const USER_PANEL_ROUTES = [
    '/affiliate',
    '/ai-bot-builder',
    '/backtest',
    '/bot-builder',
    '/bot-library',
    '/broker',
    '/brokers',
    '/browse-bots',
    '/calculator',
    '/calendar',
    '/chart-scanner',
    '/credit-history',
    '/dashboard',
    '/live-scanner',
    '/manual-bot-builder',
    '/market-assistant',
    '/my-bots',
    '/news',
    '/predefined-strategies',
    '/profile',
    '/risk-management',
    '/settings',
    '/signal-terminal',
    '/strategy-core',
    '/strategy-hub',
    '/strategy-signal',
    '/strategy-studio',
    '/subscription-plans',
    '/support',
    '/technical-support',
    '/tools',
    '/trade-advisor',
    '/trade-audit',
    '/trading-signal',
];

function splitLocalePath(path) {
    const clean = (path || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
    const parts = clean.split('/').filter(Boolean);
    if (parts.length > 0 && SUPPORTED_LOCALES.has(parts[0].toLowerCase())) {
        return {
            locale: parts[0].toLowerCase(),
            route: '/' + parts.slice(1).join('/'),
        };
    }
    return { locale: null, route: clean };
}

function isUserPanelPath(path) {
    if (!path) return false;
    const { route } = splitLocalePath(path);
    if (!route || route === '/') return false;
    return USER_PANEL_ROUTES.some((prefix) => route === prefix || route.startsWith(`${prefix}/`));
}

function isUserPanelNavigation(fromPath, toPath) {
    if (isUserPanelPath(fromPath) || isUserPanelPath(toPath)) {
        return true;
    }
    if (typeof document !== 'undefined' && document.querySelector('.user-layout')) {
        return true;
    }
    return false;
}

function isEducationPath(path) {
    const { route } = splitLocalePath(path);
    return route === '/education' || route.startsWith('/education/');
}

// Moving between lessons and courses should be instant, so the splash only plays on entering or leaving education.
function shouldSkipLoader(fromPath, toPath) {
    return isUserPanelNavigation(fromPath, toPath) || (isEducationPath(fromPath) && isEducationPath(toPath));
}

function isSameRouteTarget(currentPath, targetPath) {
    const cur = splitLocalePath(currentPath);
    const tgt = splitLocalePath(targetPath);
    if (cur.locale && tgt.locale && cur.locale !== tgt.locale) {
        return false;
    }
    return cur.route === tgt.route;
}

export default function PageLoader() {
    const pathname = usePathname();
    const [phase, setPhase] = useState('center'); // 'center' -> 'move' -> 'done'
    const [cycleId, setCycleId] = useState(0);
    const [isMobile, setIsMobile] = useState(false);
    const [moveTarget, setMoveTarget] = useState(() => getFallbackMoveTarget(false));

    const loaderRef = useRef(null);
    const loaderImgRef = useRef(null);
    const isMobileRef = useRef(false);
    const phaseRef = useRef('center');
    const moveTimerRef = useRef(null);
    const doneTimerRef = useRef(null);
    const safetyTimerRef = useRef(null);
    const navStartTimeRef = useRef(0);
    const awaitingPathChangeRef = useRef(false);
    const pendingTargetRef = useRef(null);
    const lastCompletedNavRef = useRef({ target: null, at: 0 });
    const isInitialLoadRef = useRef(true);
    const prevPathnameRef = useRef(pathname);
    const currentPathRef = useRef(pathname);

    const clearSequenceTimers = () => {
        if (moveTimerRef.current) {
            clearTimeout(moveTimerRef.current);
            moveTimerRef.current = null;
        }
        if (doneTimerRef.current) {
            clearTimeout(doneTimerRef.current);
            doneTimerRef.current = null;
        }
        if (safetyTimerRef.current) {
            clearTimeout(safetyTimerRef.current);
            safetyTimerRef.current = null;
        }
    };

    const scheduleMoveAndDone = (delayBeforeMoveMs) => {
        if (moveTimerRef.current) clearTimeout(moveTimerRef.current);
        if (doneTimerRef.current) clearTimeout(doneTimerRef.current);

        moveTimerRef.current = setTimeout(() => {
            setMoveTarget(computeLogoMoveTarget(loaderRef.current, loaderImgRef.current, isMobileRef.current));
            phaseRef.current = 'move';
            setPhase('move');

            doneTimerRef.current = setTimeout(() => {
                phaseRef.current = 'done';
                setPhase('done');
                document.body.style.overflow = '';
                doneTimerRef.current = null;
            }, MOVE_DURATION_MS);

            moveTimerRef.current = null;
        }, Math.max(0, delayBeforeMoveMs));
    };

    const startCenterPhase = ({ awaitPathChange, targetPath = null, isInitial = false }) => {
        clearSequenceTimers();
        navStartTimeRef.current = Date.now();
        awaitingPathChangeRef.current = awaitPathChange;
        pendingTargetRef.current = targetPath;
        isInitialLoadRef.current = isInitial;
        document.body.style.overflow = 'hidden';

        if (phaseRef.current !== 'center') {
            setCycleId((prev) => prev + 1);
            phaseRef.current = 'center';
            setPhase('center');
        }

        if (awaitPathChange) {
            // Fallback in case a clicked navigation is cancelled or doesn't update pathname
            safetyTimerRef.current = setTimeout(() => {
                safetyTimerRef.current = null;
                if (awaitingPathChangeRef.current) {
                    const timedOutTarget = pendingTargetRef.current;
                    awaitingPathChangeRef.current = false;
                    lastCompletedNavRef.current = { target: timedOutTarget, at: Date.now() };
                    const elapsed = Date.now() - navStartTimeRef.current;
                    scheduleMoveAndDone(NAV_CENTER_DURATION_MS - elapsed);
                }
            }, MAX_PENDING_NAV_MS);
        } else {
            scheduleMoveAndDone(isInitial ? CENTER_DURATION_MS : NAV_CENTER_DURATION_MS);
        }
    };

    // Initial Lunar Wolf splash entrance sequence
    useEffect(() => {
        const handleResize = () => {
            const mobile = window.innerWidth <= 767;
            isMobileRef.current = mobile;
            setIsMobile(mobile);
            if (phaseRef.current === 'move') {
                setMoveTarget(computeLogoMoveTarget(loaderRef.current, loaderImgRef.current, mobile));
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);

        startCenterPhase({ awaitPathChange: false, isInitial: true });

        return () => {
            clearSequenceTimers();
            document.body.style.overflow = '';
            window.removeEventListener('resize', handleResize);
        };
    }, []);

    // Complete or start transition sequence whenever pathname changes
    useEffect(() => {
        if (pathname === prevPathnameRef.current) return;

        const previousPath = prevPathnameRef.current;
        prevPathnameRef.current = pathname;
        currentPathRef.current = pathname;

        if (safetyTimerRef.current) {
            clearTimeout(safetyTimerRef.current);
            safetyTimerRef.current = null;
        }

        // Ignore locale-prefix-only URL syncs (e.g. /intelligence -> /en/intelligence)
        // so the loader never fires a second time after a soft navigation completes.
        if (isSameRouteTarget(previousPath, pathname)) {
            if (awaitingPathChangeRef.current || phaseRef.current === 'center') {
                awaitingPathChangeRef.current = false;
                pendingTargetRef.current = null;
                const elapsed = Date.now() - navStartTimeRef.current;
                const minCenter = isInitialLoadRef.current ? CENTER_DURATION_MS : NAV_CENTER_DURATION_MS;
                scheduleMoveAndDone(minCenter - elapsed);
            }
            return;
        }

        if (awaitingPathChangeRef.current || phaseRef.current === 'center') {
            awaitingPathChangeRef.current = false;
            pendingTargetRef.current = null;
            const elapsed = Date.now() - navStartTimeRef.current;
            const minCenter = isInitialLoadRef.current ? CENTER_DURATION_MS : NAV_CENTER_DURATION_MS;
            scheduleMoveAndDone(minCenter - elapsed);
        } else if (phaseRef.current === 'move') {
            // Loader is already finishing for this navigation — never restart it.
            return;
        } else if (
            lastCompletedNavRef.current.target &&
            isSameRouteTarget(lastCompletedNavRef.current.target, pathname) &&
            Date.now() - lastCompletedNavRef.current.at < 10000
        ) {
            // Safety timer already finished the loader for this exact clicked route.
            lastCompletedNavRef.current = { target: null, at: 0 };
            return;
        } else if (!shouldSkipLoader(previousPath, pathname)) {
            // Route changed programmatically (router.push) or via browser history outside User Panel
            startCenterPhase({ awaitPathChange: false, isInitial: false });
        }
    }, [pathname]);

    // Listen to link clicks & custom navigation events across the application
    useEffect(() => {
        const handleClick = (e) => {
            const anchor = e.target.closest('a');
            if (!anchor) return;

            const rawHref = anchor.getAttribute('href');
            if (!rawHref) return;

            if (
                rawHref.startsWith('#') ||
                rawHref.startsWith('mailto:') ||
                rawHref.startsWith('tel:') ||
                rawHref.startsWith('javascript:') ||
                anchor.hasAttribute('download') ||
                anchor.target === '_blank' ||
                e.ctrlKey ||
                e.metaKey ||
                e.shiftKey ||
                e.altKey ||
                e.defaultPrevented
            ) {
                return;
            }

            let targetUrl;
            try {
                targetUrl = new URL(anchor.href, window.location.href);
            } catch {
                return;
            }

            if (targetUrl.origin !== window.location.origin) return;

            const currentPath = currentPathRef.current || window.location.pathname;
            if (shouldSkipLoader(currentPath, targetUrl.pathname)) {
                return;
            }
            if (!isSameRouteTarget(currentPath, targetUrl.pathname)) {
                if (awaitingPathChangeRef.current && pendingTargetRef.current && isSameRouteTarget(pendingTargetRef.current, targetUrl.pathname)) {
                    return;
                }
                startCenterPhase({ awaitPathChange: true, targetPath: targetUrl.pathname, isInitial: false });
            }
        };

        const handleStartLoading = (e) => {
            const currentPath = currentPathRef.current || window.location.pathname;
            const targetPath = e?.detail?.targetPath || null;
            if (shouldSkipLoader(currentPath, targetPath)) {
                return;
            }
            startCenterPhase({ awaitPathChange: true, targetPath, isInitial: false });
        };

        const handleStopLoading = () => {
            if (safetyTimerRef.current) {
                clearTimeout(safetyTimerRef.current);
                safetyTimerRef.current = null;
            }
            if (awaitingPathChangeRef.current || phaseRef.current === 'center') {
                awaitingPathChangeRef.current = false;
                pendingTargetRef.current = null;
                const elapsed = Date.now() - navStartTimeRef.current;
                const minCenter = isInitialLoadRef.current ? CENTER_DURATION_MS : NAV_CENTER_DURATION_MS;
                scheduleMoveAndDone(minCenter - elapsed);
            }
        };

        document.addEventListener('click', handleClick, true);
        window.addEventListener('page:loading:start', handleStartLoading);
        window.addEventListener('page:loading:stop', handleStopLoading);

        return () => {
            document.removeEventListener('click', handleClick, true);
            window.removeEventListener('page:loading:start', handleStartLoading);
            window.removeEventListener('page:loading:stop', handleStopLoading);
        };
    }, []);

    const isVisible = phase !== 'done';
    const activePhase = phase;

    return (
        <AnimatePresence>
            {isVisible && (
                <motion.div
                    ref={loaderRef}
                    key={cycleId}
                    className={styles.loader}
                    data-page-loader="true"
                    initial={{ opacity: 1 }}
                    animate={{ opacity: 1 }}
                    exit={{
                        opacity: 0,
                        transition: {
                            duration: 0.6,
                            ease: [0.76, 0, 0.24, 1],
                        },
                    }}
                    aria-label="Loading"
                    role="status"
                >
                    {/* Subtle glow behind logo */}
                    <motion.div
                        className={styles.glowOrb}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={
                            activePhase === 'center'
                                ? {
                                    opacity: [0, 0.4, 0.2, 0.4],
                                    scale: [0.5, 1.2, 1, 1.2],
                                }
                                : {
                                    opacity: 0,
                                    scale: 0.3,
                                }
                        }
                        transition={
                            activePhase === 'center'
                                ? {
                                    duration: 2.5,
                                    ease: 'easeInOut',
                                    repeat: Infinity,
                                }
                                : {
                                    duration: 0.8,
                                    ease: 'easeOut',
                                }
                        }
                    />

                    {/* Logo: center -> brand logo position animation */}
                    <motion.img
                        ref={loaderImgRef}
                        src={Logo}
                        alt="Lunar Wolf"
                        className={styles.logo}
                        initial={{ opacity: 0, scale: 0.3, x: 0, y: 0 }}
                        animate={
                            activePhase === 'center'
                                ? {
                                    opacity: 1,
                                    scale: 1,
                                    x: 0,
                                    y: 0,
                                }
                                : moveTarget
                        }
                        transition={
                            activePhase === 'center'
                                ? {
                                    duration: 1.2,
                                    ease: [0.34, 1.56, 0.64, 1],
                                }
                                : {
                                    duration: 1.0,
                                    ease: [0.65, 0, 0.35, 1],
                                }
                        }
                    />

                    {/* Pulsing ring */}
                    <motion.div
                        className={styles.pulseRing}
                        initial={{ opacity: 0, scale: 0.5 }}
                        animate={
                            activePhase === 'center'
                                ? {
                                    opacity: [0, 0.5, 0],
                                    scale: [0.5, 2, 2.5],
                                }
                                : {
                                    opacity: 0,
                                    scale: 0,
                                }
                        }
                        transition={
                            activePhase === 'center'
                                ? {
                                    duration: 2,
                                    ease: 'easeOut',
                                    repeat: Infinity,
                                    repeatDelay: 0.5,
                                    delay: 0.5,
                                }
                                : {
                                    duration: 0.4,
                                }
                        }
                    />
                </motion.div>
            )}
        </AnimatePresence>
    );
}
