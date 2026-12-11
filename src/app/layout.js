import { headers, cookies } from "next/headers";
import { Inter, Roboto } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { LanguageProvider } from "@/context/LanguageContext";
import { ThemeProvider } from "@/context/ThemeContext";
import SmoothScrollProvider from "@/components/smoothScroll";
import ClientOnlyWidgets from "@/components/ClientOnlyWidgets";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { normalizeLocale, SUPPORTED_LOCALES, RTL_LOCALES } from "@/locales";

const interSans = Inter({
  fallback: ["Noto Sans Thai", "Noto Sans Khmer", "system-ui", "sans-serif"],
  variable: "--font-inter-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: 'swap',
});

const robotoSans = Roboto({
  fallback: ["Noto Sans Thai", "Noto Sans Khmer", "system-ui", "sans-serif"],
  variable: "--font-roboto-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: 'swap',
});

export const viewport = {
  themeColor: "#040709",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://lunarwolf.ai'),
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Lunar Wolf',
  },
  title: {
    default: "Lunar Wolf — Next-Gen AI Trading Platform & Intelligence Desk",
    template: "%s | Lunar Wolf"
  },
  description: "Next-gen AI trading platform providing real-time AI trading signals, instant neural chart pattern recognition, and multi-market insights across Forex, Stocks, and Commodities.",
  authors: [{ name: "Lunar Wolf Financial Technologies FZ-LLC", url: "https://lunarwolf.ai" }],
  creator: "Lunar Wolf Financial Technologies FZ-LLC",
  publisher: "Lunar Wolf Financial Technologies FZ-LLC",
  category: "Finance & Trading Technology",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: {
    canonical: 'https://lunarwolf.ai',
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://lunarwolf.ai",
    title: "Lunar Wolf — Next-Gen AI Trading Platform & Intelligence Desk",
    description: "Trade smarter with AI that never sleeps. Real-time AI trading signals, instant neural chart insights, and algorithmic market analysis.",
    siteName: "Lunar Wolf",
    images: [
      {
        url: "/assets/logo/logo.png",
        width: 1200,
        height: 630,
        alt: "Lunar Wolf AI Trading Desk"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Lunar Wolf — Next-Gen AI Trading Platform & Intelligence Desk",
    description: "Trade smarter with AI that never sleeps. Real-time AI trading signals, instant neural chart insights, and algorithmic market analysis.",
    images: ["/assets/logo/logo.png"],
    creator: "@Lunarwolf_ai",
    site: "@Lunarwolf_ai",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/assets/logo/smallLogo.png", type: "image/png" },
    ],
    shortcut: "/favicon.svg",
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/assets/logo/smallLogo.png", type: "image/png" },
    ],
  },
};

export default async function RootLayout({ children }) {
  let lang = 'en';
  let initialTheme = 'dark';
  try {
    const headerStore = await headers();
    const headerLang = headerStore.get('x-chronosx-lang');
    const cookieStore = await cookies();
    const cookieTheme = cookieStore.get('theme')?.value;
    if (cookieTheme === 'light' || cookieTheme === 'dark') {
      initialTheme = cookieTheme;
    }
    const cookieLang = cookieStore.get('app_language')?.value || cookieStore.get('NEXT_LOCALE')?.value;
    const candidate = normalizeLocale(headerLang || cookieLang);
    if (candidate && SUPPORTED_LOCALES.includes(candidate)) {
      lang = candidate;
    }
  } catch (_) {}

  const isRtl = RTL_LOCALES.includes(lang);
  const dir = isRtl ? 'rtl' : 'ltr';

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://lunarwolf.ai/#organization",
        "name": "Lunar Wolf Financial Technologies FZ-LLC",
        "alternateName": "Lunar Wolf AI Trading Platform",
        "url": "https://lunarwolf.ai",
        "logo": "https://lunarwolf.ai/assets/logo/logo.png",
        "description": "Lunar Wolf is a financial technology software provider delivering non-custodial AI market intelligence, neural chart pattern recognition, and quantitative trading signals.",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Dubai Silicon Oasis, IFZA Business Park, Building A1",
          "addressLocality": "Dubai",
          "addressCountry": "AE"
        },
        "contactPoint": {
          "@type": "ContactPoint",
          "email": "contact@lunarwolf.ai",
          "contactType": "customer support"
        },
        "sameAs": [
          "https://x.com/Lunarwolf_ai",
          "https://t.me/lunarwolfai",
          "https://www.youtube.com/@Lunarwolf_ai",
          "https://www.instagram.com/lunarwolf.ai/",
          "https://www.facebook.com/lunarwolfai",
          "https://discord.gg/uPTwM59wY"
        ]
      },
      {
        "@type": "WebSite",
        "@id": "https://lunarwolf.ai/#website",
        "url": "https://lunarwolf.ai",
        "name": "Lunar Wolf",
        "publisher": { "@id": "https://lunarwolf.ai/#organization" }
      }
    ]
  };

  return (
    <html lang={lang} dir={dir} data-theme={initialTheme} className={`${initialTheme} ${interSans.variable} ${robotoSans.variable}`} suppressHydrationWarning>
      <head>
        {/* Thai & Khmer glyph coverage (unicode-range: only downloaded when those scripts render) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;500;600;700&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
        />
        <Script
          id="theme-initializer"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var storedTheme = localStorage.getItem('theme') || (document.cookie.match(/(?:^|; )theme=([^;]+)/) || [])[1] || 'dark';
                document.documentElement.classList.remove(storedTheme === 'light' ? 'dark' : 'light');
                document.documentElement.classList.add(storedTheme);
                document.documentElement.setAttribute('data-theme', storedTheme);

                var pathSeg = (window.location.pathname.split('/')[1] || '').toLowerCase();
                var queryMatch = ((window.location.search.match(/[?&](?:lang|locale)=([a-zA-Z_-]+)/) || [])[1] || '').toLowerCase();
                var aliases = {
                  ar: 'ar', arabic: 'ar',
                  ary: 'ary', darija: 'ary', moroccan: 'ary',
                  es: 'es', spanish: 'es', espanol: 'es',
                  ru: 'ru', russian: 'ru',
                  zh: 'zh', chinese: 'zh',
                  vi: 'vi', vietnamese: 'vi',
                  id: 'id', indonesian: 'id',
                  fil: 'fil', filipino: 'fil', tagalog: 'fil', ph: 'fil',
                  th: 'th', thai: 'th',
                  ms: 'ms', malay: 'ms', melayu: 'ms',
                  km: 'km', khmer: 'km', cambodian: 'km',
                  en: 'en', english: 'en'
                };
                var matched = aliases[queryMatch] || aliases[pathSeg];
                var storedLang = matched || localStorage.getItem('app_language') || (document.cookie.match(/app_language=([a-z]+)/) || [])[1] || '${lang}';
                var canonical = aliases[storedLang] || '${lang}';
                if (matched) {
                  localStorage.setItem('app_language', canonical);
                  document.cookie = 'app_language=' + canonical + '; path=/; max-age=31536000; SameSite=Lax';
                }
                document.documentElement.setAttribute('lang', canonical);
                document.documentElement.setAttribute('dir', (canonical === 'ar' || canonical === 'ary') ? 'rtl' : 'ltr');
              } catch (_) {}
            `,
          }}
        />
        <Script
          id="reduced-motion-detector"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
                if (mq.matches) {
                  document.documentElement.classList.add('reduce-motion');
                }
                mq.addEventListener('change', function(e) {
                  if (e.matches) {
                    document.documentElement.classList.add('reduce-motion');
                  } else {
                    document.documentElement.classList.remove('reduce-motion');
                  }
                });
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body suppressHydrationWarning>
        <Script
          id="pwa-sw-registration"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').catch(function(e) {});
                });
              }
            `,
          }}
        />
        <Script
          id="microsoft-clarity"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                (function(c,l,a,r,i,t,y){
                  c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                  t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                  t.onerror=function(){};
                  y=l.getElementsByTagName(r)[0];if(y&&y.parentNode)y.parentNode.insertBefore(t,y);
                })(window, document, "clarity", "script", "yrb44c8pan");
              } catch (e) {}
            `,
          }}
        />
        <ThemeProvider>
          <LanguageProvider initialLanguage={lang}>
            <ToastProvider>
              <SmoothScrollProvider>
                <GoogleAnalytics />
                {children}
                <ClientOnlyWidgets />
              </SmoothScrollProvider>
            </ToastProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
