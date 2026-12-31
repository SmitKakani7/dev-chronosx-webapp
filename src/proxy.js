import { NextResponse } from "next/server";
import { getMaintenanceStatus } from "@/lib/maintenanceService";

// Routes that require a logged-in user
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/lunar-arena",
  "/marketplace",
  "/risk-management",
  "/chart-scanner",
  "/trade-advisor",
  "/trade-audit",
  "/market-assistant",
  "/signal-terminal",
  "/live-scanner",
  "/strategy-core",
  "/trading-signal",
  "/strategy-signal",
  "/predefined-strategies",
  "/strategy-hub",
  "/strategy-studio",
  "/my-bots",
  "/bot-builder",
  "/manual-bot-builder",
  "/bot-library",
  "/browse-bots",
  "/backtest",
  "/calendar",
  "/calculator",
  "/news",
  "/tools",
  "/credit-history",
  "/subscription-plans",
  "/broker",
  "/brokers",
  "/affiliate",
  "/communities",
  "/telegram/link",
  "/support",
  "/technical-support",
  "/profile",
  "/settings",
  "/onboarding",
  "/steper",
  "/my-recorded-classes",
  "/admin",
];

// Auth routes — already-logged-in users should be bounced to /dashboard or their intended redirect
const AUTH_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
];

// Routes excluded from maintenance mode
const MAINTENANCE_EXCLUDED_PREFIXES = [
  "/_next",
  "/assets",
  "/icons",
  "/favicon",
  "/icon",
  "/sw.js",
  "/manifest",
  "/robots.txt",
  "/sitemap.xml",
  "/api/health",
  "/api/maintenance",
  "/maintenance",
];

// Language route aliases (e.g. /arabic, /spanish, /ar, /ru, /zh)
const LANGUAGE_ALIASES = {
  en: "en",
  english: "en",
  ar: "ar",
  arabic: "ar",
  ary: "ary",
  darija: "ary",
  moroccan: "ary",
  "moroccan-arabic": "ary",
  es: "es",
  spanish: "es",
  espanol: "es",
  ru: "ru",
  russian: "ru",
  zh: "zh",
  chinese: "zh",
  mandarin: "zh",
  vi: "vi",
  vietnamese: "vi",
  id: "id",
  indonesian: "id",
  fil: "fil",
  filipino: "fil",
  tagalog: "fil",
  ph: "fil",
  th: "th",
  thai: "th",
  ms: "ms",
  malay: "ms",
  melayu: "ms",
  km: "km",
  khmer: "km",
  cambodian: "km",
};

export async function proxy(request) {
  const { pathname, searchParams } = request.nextUrl;

  // Security: scrub any sensitive credentials (passwords, tokens) passed in URL query params
  if (
    searchParams.has("password") ||
    searchParams.has("new_password") ||
    searchParams.has("confirm_password") ||
    searchParams.has("confirmPassword") ||
    searchParams.has("pwd") ||
    searchParams.has("pass")
  ) {
    const cleanUrl = new URL(request.url);
    cleanUrl.searchParams.delete("password");
    cleanUrl.searchParams.delete("new_password");
    cleanUrl.searchParams.delete("confirm_password");
    cleanUrl.searchParams.delete("confirmPassword");
    cleanUrl.searchParams.delete("pwd");
    cleanUrl.searchParams.delete("pass");
    cleanUrl.searchParams.delete("email");
    return NextResponse.redirect(cleanUrl);
  }

  // Early bypass for static PWA assets, service worker, manifest, and robots
  if (
    pathname === "/sw.js" ||
    pathname === "/manifest.json" ||
    pathname === "/manifest.webmanifest" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/_next/") ||
    pathname.startsWith("/.well-known/")
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get("auth_token")?.value;
  const isLoggedIn = Boolean(token);

  // Detect Next.js App Router client-side RSC navigations & prefetches.
  // Note: Next.js strips internal FLIGHT_HEADERS (rsc, next-router-prefetch) and `_rsc`
  // before invoking proxy(), so we detect client fetches using standard headers.
  const acceptHeader = (request.headers.get("accept") || "").toLowerCase();
  const secFetchDest = (request.headers.get("sec-fetch-dest") || "").toLowerCase();
  const secFetchMode = (request.headers.get("sec-fetch-mode") || "").toLowerCase();
  const purposeHeader = (
    request.headers.get("purpose") ||
    request.headers.get("sec-purpose") ||
    ""
  ).toLowerCase();

  const isRscPrefetch = purposeHeader.includes("prefetch");
  const isDocumentNavigation =
    secFetchDest === "document" ||
    secFetchMode === "navigate" ||
    acceptHeader.includes("text/html");
  const isRscRequest =
    isRscPrefetch ||
    acceptHeader.includes("text/x-component") ||
    (secFetchDest === "empty" && !isDocumentNavigation);

  // --- 1. Dynamic Maintenance Mode Check (Highest Priority, stale-while-revalidate cached) ---
  const isMaintenanceEnv =
    process.env.MAINTENANCE_MODE === "true" ||
    process.env.NEXT_PUBLIC_MAINTENANCE_MODE === "true";
  const forceMaintenanceCookie = request.cookies.get("chronosx_maintenance")?.value === "true";
  const forceMaintenanceQuery = searchParams.get("force_maintenance") === "true";
  const maintenanceStatus = await getMaintenanceStatus();
  const isMaintenanceActive =
    maintenanceStatus.isActive ||
    isMaintenanceEnv ||
    forceMaintenanceCookie ||
    forceMaintenanceQuery;

  // Check Developer / Admin Bypass Key
  const bypassParam = searchParams.get("bypass_maintenance");
  const bypassCookie = request.cookies.get("maintenance_bypass")?.value;
  const validBypassSecret = process.env.MAINTENANCE_BYPASS_KEY || "chronosx-secret";
  const isBypassed =
    bypassCookie === "true" ||
    bypassCookie === validBypassSecret ||
    bypassParam === validBypassSecret ||
    bypassParam === "true";

  const isExcludedFromMaintenance = MAINTENANCE_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`) || pathname.startsWith(prefix)
  );

  // If site is in maintenance mode and not bypassed, immediately lock all routes
  if (isMaintenanceActive && !isBypassed && !isExcludedFromMaintenance) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        {
          error: "Service Temporarily Unavailable",
          status: "maintenance",
          retryAfter: 120,
        },
        {
          status: 503,
          headers: {
            "Retry-After": "120",
            "Cache-Control": "no-store, no-cache, must-revalidate",
          },
        }
      );
    }

    const maintenanceUrl = new URL("/maintenance", request.url);
    return NextResponse.rewrite(maintenanceUrl, {
      status: 503,
      headers: {
        "Retry-After": "120",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  }

  // --- 2. Language Path Prefix Detection & Normalization ---
  const pathSegments = pathname.split("/").filter(Boolean);
  const firstSegment = pathSegments[0]?.toLowerCase();
  const matchedLocale = LANGUAGE_ALIASES[firstSegment];
  const rawAppLangCookie = request.cookies.get("app_language")?.value;
  const rawNextLocaleCookie = request.cookies.get("NEXT_LOCALE")?.value;
  const cookieLang = rawAppLangCookie || rawNextLocaleCookie;
  const preferredLang = (cookieLang && LANGUAGE_ALIASES[cookieLang.toLowerCase()]) || null;

  let normalizedPathname = pathname;
  if (matchedLocale && !pathname.startsWith("/api/")) {
    const remainingSegments = pathSegments.slice(1);
    normalizedPathname = remainingSegments.length > 0 ? "/" + remainingSegments.join("/") : "/";
  }

  const activeLocale = matchedLocale || preferredLang || "en";
  const prefixLang = `/${activeLocale}`;

  // Keep `/telegram/link` exact (no locale prefix or trailing-slash redirect) while
  // still enforcing normal website authentication and allowing Telegram popup replies.
  const normalizedNoSlash =
    normalizedPathname.length > 1 ? normalizedPathname.replace(/\/+$/, "") : normalizedPathname;
  if (normalizedNoSlash === "/telegram/link") {
    if (pathname !== "/telegram/link") {
      const exactUrl = new URL("/telegram/link", request.url);
      exactUrl.search = request.nextUrl.search;
      return NextResponse.redirect(exactUrl);
    }
    if (!isLoggedIn) {
      const loginUrl = new URL(`${prefixLang}/login`, request.url);
      loginUrl.searchParams.set("redirect", "/telegram/link");
      return NextResponse.redirect(loginUrl);
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-lunarwolf-lang", activeLocale);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set("x-lunarwolf-lang", activeLocale);
    response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
    return response;
  }

  // If user has a non-en saved language preference in cookies, but hit a default /en/... route, bounce to preferred language (existing behavior)
  if (matchedLocale === "en" && preferredLang && preferredLang !== "en" && !pathname.startsWith("/api/")) {
    const localizedPath = normalizedPathname === "/" ? `/${preferredLang}` : `/${preferredLang}${normalizedPathname}`;
    const redirectUrl = new URL(localizedPath, request.url);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl);
  }

  // If no locale prefix is present on a non-API route:
  // - For full document GET requests, redirect to include the active language prefix (SEO & URL consistency).
  // - For client-side RSC/prefetch requests, DO NOT issue a cross-path 307 redirect (which causes slow double round-trips
  //   and forces Next.js App Router to fall back to a full page reload); handle them directly below with x-lunarwolf-lang.
  if (!matchedLocale && !pathname.startsWith("/api/") && !isRscRequest) {
    const targetLang = preferredLang || "en";
    const localizedPath = pathname === "/" ? `/${targetLang}` : `/${targetLang}${pathname}`;
    const redirectUrl = new URL(localizedPath, request.url);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl);
  }

  const redirectWithSearch = (targetPath) => {
    const redirectUrl = new URL(targetPath, request.url);
    redirectUrl.search = request.nextUrl.search;
    return NextResponse.redirect(redirectUrl);
  };

  // --- 3. Route Aliases & Standardizations ---
  if (normalizedPathname === "/broker") {
    return redirectWithSearch(`${prefixLang}/brokers`);
  }
  if (normalizedPathname.startsWith("/broker/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/broker/", "/brokers/")}`);
  }
  if (normalizedPathname === "/ourea" || normalizedPathname === "/our-ea") {
    return redirectWithSearch(`${prefixLang}/ea-marketplace`);
  }
  if (normalizedPathname.startsWith("/our-ea/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/our-ea/", "/ea-marketplace/")}`);
  }
  if (normalizedPathname === "/tools") {
    return redirectWithSearch(`${prefixLang}/calculator`);
  }
  if (normalizedPathname === "/strategy-hub/strategy") {
    return redirectWithSearch(`${prefixLang}/strategy-signal`);
  }
  if (normalizedPathname === "/strategy-hub/live") {
    return redirectWithSearch(`${prefixLang}/signal-terminal`);
  }
  if (normalizedPathname === "/strategy-hub" || normalizedPathname.startsWith("/strategy-hub/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/strategy-hub", "/strategy-core")}`);
  }
  if (normalizedPathname === "/ai-strategy-hub" || normalizedPathname.startsWith("/ai-strategy-hub/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/ai-strategy-hub", "/ai-trading-signal")}`);
  }
  if (normalizedPathname === "/ai-strategy-core" || normalizedPathname.startsWith("/ai-strategy-core/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/ai-strategy-core", "/ai-trading-signal")}`);
  }
  if (normalizedPathname === "/live-scanner" || normalizedPathname.startsWith("/live-scanner/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/live-scanner", "/signal-terminal")}`);
  }
  if (normalizedPathname === "/live-market-scanner" || normalizedPathname.startsWith("/live-market-scanner/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/live-market-scanner", "/signal-terminal")}`);
  }
  if (normalizedPathname === "/trade-audit" || normalizedPathname.startsWith("/trade-audit/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/trade-audit", "/trade-advisor")}`);
  }
  if (normalizedPathname === "/ai-trade-audit" || normalizedPathname.startsWith("/ai-trade-audit/")) {
    return redirectWithSearch(`${prefixLang}${normalizedPathname.replace("/ai-trade-audit", "/ai-trade-advisor")}`);
  }
  if (
    normalizedPathname === "/predefine-strategy" ||
    normalizedPathname === "/predefined-strategy" ||
    normalizedPathname === "/predefine-strategies" ||
    normalizedPathname.startsWith("/predefine-strategy/") ||
    normalizedPathname.startsWith("/predefined-strategy/") ||
    normalizedPathname.startsWith("/predefine-strategies/")
  ) {
    return redirectWithSearch(`${prefixLang}/predefined-strategies`);
  }

  // --- 4. Protected Route & Auth Redirections ---
  const showArenaOverview = !isLoggedIn && normalizedPathname === "/lunar-arena";
  const isProtected = !showArenaOverview && PROTECTED_PREFIXES.some((p) => normalizedPathname === p || normalizedPathname.startsWith(`${p}/`));
  const isAuthRoute = AUTH_ROUTES.some((p) => normalizedPathname === p || normalizedPathname.startsWith(`${p}/`));

  if (isProtected && !isLoggedIn) {
    const loginUrl = new URL(`${prefixLang}/login`, request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && isLoggedIn) {
    const defaultDashboardUrl = new URL(`${prefixLang}/dashboard`, request.url);
    const rawRedirect = request.nextUrl.searchParams.get("redirect");
    let finalRedirectUrl = defaultDashboardUrl;

    if (rawRedirect) {
      try {
        const parsedTarget = new URL(rawRedirect, request.url);
        const isSameOrigin = parsedTarget.origin === request.nextUrl.origin;
        const isRelativePath = rawRedirect.startsWith("/");

        if (isSameOrigin && isRelativePath) {
          const targetSegs = parsedTarget.pathname.split("/").filter(Boolean);
          const targetLocale = LANGUAGE_ALIASES[targetSegs[0]?.toLowerCase()];
          const targetClean = targetLocale
            ? (targetSegs.length > 1 ? "/" + targetSegs.slice(1).join("/") : "/")
            : parsedTarget.pathname;
          const isOnboardingPath =
            targetClean === "/onboarding" ||
            targetClean === "/steper" ||
            targetClean.startsWith("/onboarding/") ||
            targetClean.startsWith("/steper/");

          if (!isOnboardingPath) {
            finalRedirectUrl = parsedTarget;
          }
        }
      } catch {
        finalRedirectUrl = defaultDashboardUrl;
      }
    }

    return NextResponse.redirect(finalRedirectUrl);
  }

  // --- 5. Rewrite Localized Path to Canonical Next.js Page ---
  if (matchedLocale && !pathname.startsWith("/api/")) {
    const targetUrl = new URL(showArenaOverview ? "/lunar-arena-overview" : normalizedPathname, request.url);
    targetUrl.search = request.nextUrl.search;

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-lunarwolf-lang", matchedLocale);

    const response = NextResponse.rewrite(targetUrl, {
      request: {
        headers: requestHeaders,
      },
    });
    if (rawAppLangCookie !== matchedLocale) {
      response.cookies.set("app_language", matchedLocale, { path: "/", maxAge: 31536000, sameSite: "lax" });
    }
    if (rawNextLocaleCookie !== matchedLocale) {
      response.cookies.set("NEXT_LOCALE", matchedLocale, { path: "/", maxAge: 31536000, sameSite: "lax" });
    }
    response.headers.set("x-lunarwolf-lang", matchedLocale);
    return response;
  }

  // Unlocalized RSC navigation request: pass through with active locale header (no 307 reload)
  if (!matchedLocale && !pathname.startsWith("/api/") && isRscRequest) {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-lunarwolf-lang", activeLocale);
    const targetResponse = showArenaOverview
      ? NextResponse.rewrite(new URL("/lunar-arena-overview", request.url), { request: { headers: requestHeaders } })
      : NextResponse.next({ request: { headers: requestHeaders } });
    targetResponse.headers.set("x-lunarwolf-lang", activeLocale);
    return targetResponse;
  }

  return NextResponse.next();
}

export const middleware = proxy;

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|favicon.png|favicon.svg|assets|icons|sw\\.js|manifest\\.json|manifest\\.webmanifest|robots\\.txt|sitemap\\.xml).*)",
  ],
};
