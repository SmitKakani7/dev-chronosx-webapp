import SubscriptionPlansView from '@/rendering/plans';

export const metadata = {
    title: 'Pricing Plans & LW Credits',
    description: 'Choose from flexible credit packages to power your AI trading analyses, strategy backtests, and real-time market queries.',
    alternates: {
        canonical: 'https://lunarwolf.ai/plans',
    },
    openGraph: {
        title: 'Pricing Plans & LW Credits | Lunar Wolf',
        description: 'Choose from flexible credit packages to power your AI trading analyses, strategy backtests, and real-time market queries.',
        url: 'https://lunarwolf.ai/plans',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Pricing Plans and LW Credits',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Pricing Plans & LW Credits | Lunar Wolf',
        description: 'Choose from flexible credit packages to power your AI trading analyses, strategy backtests, and real-time market queries.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    'name': 'Lunar Wolf LW Credits & Subscriptions',
    'url': 'https://lunarwolf.ai/plans',
    'description': 'Choose from flexible credit packages to power your AI trading analyses, strategy backtests, and real-time market queries.',
    'brand': {
        '@type': 'Brand',
        'name': 'Lunar Wolf'
    },
    'offers': {
        '@type': 'AggregateOffer',
        'priceCurrency': 'USD',
        'lowPrice': '0',
        'highPrice': '299',
        'offerCount': '3'
    }
};

export default function PlansPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <SubscriptionPlansView />
        </>
    );
}
