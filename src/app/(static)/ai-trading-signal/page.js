import AiStrategyPage from "@/rendering/aiStrategyPage";

export const metadata = {
    title: "AI Trading Signal — Algorithmic Playbooks & Strategy Engine",
    description:
        "Select custom algorithmic strategies, explore high-conviction quantitative rule playbooks, and execute data-backed trades with multi-factor confluence.",
    openGraph: {
        title: "AI Trading Signal — Algorithmic Playbooks & Strategy Engine | Lunar Wolf",
        description:
            "Select custom algorithmic strategies and deploy institutional rule playbooks with multi-factor confluence.",
        url: "https://lunarwolf.ai/ai-trading-signal",
        siteName: "Lunar Wolf",
        images: [
            {
                url: "/assets/images/ai-strategy.png",
                width: 1200,
                height: 630,
                alt: "Lunar Wolf AI Trading Signal"
            }
        ],
        locale: "en_US",
        type: "website"
    },
    twitter: {
        card: "summary_large_image",
        title: "AI Trading Signal — Lunar Wolf Strategy Engine",
        description:
            "Explore, backtest, and deploy algorithmic trading strategies with institutional accuracy metrics on Lunar Wolf.",
        images: ["/assets/images/ai-strategy.png"]
    },
    alternates: {
        canonical: "https://lunarwolf.ai/ai-trading-signal"
    }
};

const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "Lunar Wolf AI Trading Signal Engine",
    "operatingSystem": "Web",
    "applicationCategory": "FinanceApplication",
    "url": "https://lunarwolf.ai/ai-trading-signal",
    "description": "Select custom algorithmic strategies, explore high-conviction quantitative rule playbooks, and execute data-backed trades.",
    "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
    }
};

export default function AiTradingSignalPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <AiStrategyPage />
        </>
    );
}
