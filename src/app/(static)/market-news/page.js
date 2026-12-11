import PublicMarketNews from '@/rendering/publicNews';

export const metadata = {
    title: 'Live Market Intelligence & Financial News',
    description: 'Track breaking global macroeconomic catalysts, market developments, and institutional market sentiment in real time.',
    alternates: {
        canonical: 'https://lunarwolf.ai/market-news',
    },
    openGraph: {
        title: 'Live Market Intelligence & Financial News | Lunar Wolf',
        description: 'Track breaking global macroeconomic catalysts, market developments, and institutional market sentiment in real time.',
        url: 'https://lunarwolf.ai/market-news',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Live Market Intelligence & Financial News',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Live Market Intelligence & Financial News | Lunar Wolf',
        description: 'Track breaking global macroeconomic catalysts, market developments, and institutional market sentiment in real time.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    'name': 'Live Market Intelligence & Financial News',
    'url': 'https://lunarwolf.ai/market-news',
    'description': 'Track breaking global macroeconomic catalysts, market developments, and institutional market sentiment in real time.',
    'publisher': {
        '@type': 'NewsMediaOrganization',
        'name': 'Lunar Wolf',
        'url': 'https://lunarwolf.ai',
        'logo': 'https://lunarwolf.ai/assets/logo/logo.png'
    }
};

export default function Page() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <PublicMarketNews />
        </>
    );
}
