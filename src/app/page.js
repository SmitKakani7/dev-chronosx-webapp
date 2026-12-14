
import { headers, cookies } from "next/headers";
import Header from "@/components/header";
import Footer from "@/components/footer";
import LunarLanding from "@/rendering/lunarLanding";
import LandingFooterLinks from "@/rendering/lunarLanding/LandingFooterLinks";
import ArabicMetaPixel from "@/components/ArabicMetaPixel";

export const metadata = {
  title: {
    absolute: "Lunar Wolf — Trade Smarter With AI Signals That Never Sleep",
  },
  description:
    "Get real-time AI trading signals, market insights, and trade recommendations across Forex, Crypto, Stocks, and Global Markets.",
  alternates: {
    canonical: "https://lunarwolf.ai",
  },
  openGraph: {
    title: "Lunar Wolf — Trade Smarter With AI Signals That Never Sleep",
    description:
      "Get real-time AI trading signals, market insights, and trade recommendations across Forex, Crypto, Stocks, and Global Markets.",
    url: "https://lunarwolf.ai",
    siteName: "Lunar Wolf",
    images: [
      {
        url: "/assets/logo/logo.png",
        width: 1200,
        height: 630,
        alt: "Lunar Wolf AI Trading Platform",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lunar Wolf — Trade Smarter With AI Signals That Never Sleep",
    description:
      "Get real-time AI trading signals, market insights, and trade recommendations across Forex, Crypto, Stocks, and Global Markets.",
    images: ["/assets/logo/logo.png"],
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://lunarwolf.ai/#organization",
      "name": "Lunar Wolf",
      "url": "https://lunarwolf.ai",
      "logo": "https://lunarwolf.ai/assets/logo/logo.png",
      "description": "Next-Gen AI Trading Platform & Institutional Market Intelligence Desk."
    },
    {
      "@type": "WebSite",
      "@id": "https://lunarwolf.ai/#website",
      "url": "https://lunarwolf.ai",
      "name": "Lunar Wolf",
      "publisher": { "@id": "https://lunarwolf.ai/#organization" }
    },
    {
      "@type": "SoftwareApplication",
      "name": "Lunar Wolf AI Trading Platform",
      "operatingSystem": "Web",
      "applicationCategory": "FinanceApplication",
      "description": "Get real-time AI trading signals, market insights, and trade recommendations across Forex, Crypto, Stocks, and Global Markets.",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      }
    }
  ]
};

export default async function Home() {
  let isArabicSSR = false;
  try {
    const headerStore = await headers();
    const headerLang = headerStore.get('x-lunarwolf-lang');
    const cookieStore = await cookies();
    const cookieLang = cookieStore.get('app_language')?.value || cookieStore.get('NEXT_LOCALE')?.value;
    isArabicSSR = headerLang === 'ar' || headerLang === 'ary' || cookieLang === 'ar' || cookieLang === 'ary';
  } catch (_) {}

  return (
    <>
      <ArabicMetaPixel initialIsArabic={isArabicSSR} />
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Header />
      <LunarLanding />
      <Footer>
        <LandingFooterLinks />
      </Footer>
    </>
  );
}
