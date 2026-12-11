import PublicTechnicalSupport from '@/rendering/publicTechnicalSupport';

export const metadata = {
    title: 'Customer Support — Raise a Query | Lunar Wolf',
    description:
        'Submit a Lunar Wolf customer support query with your contact details and an optional screenshot. Our team responds within hours.',
    alternates: {
        canonical: 'https://lunarwolf.ai/customer-support',
    },
    openGraph: {
        title: 'Customer Support — Raise a Query | Lunar Wolf',
        description:
            'Submit a Lunar Wolf customer support query with your contact details and an optional screenshot. Our team responds within hours.',
        url: 'https://lunarwolf.ai/customer-support',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Customer Support',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Customer Support — Raise a Query | Lunar Wolf',
        description:
            'Submit a Lunar Wolf customer support query with your contact details and an optional screenshot for faster diagnosis.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Lunar Wolf Customer Support',
    url: 'https://lunarwolf.ai/customer-support',
    description:
        'Submit a Lunar Wolf customer support query with your contact details and an optional screenshot. Our team responds within hours.',
    mainEntity: {
        '@type': 'Organization',
        name: 'Lunar Wolf',
        url: 'https://lunarwolf.ai',
        logo: 'https://lunarwolf.ai/assets/logo/logo.png',
        contactPoint: {
            '@type': 'ContactPoint',
            contactType: 'Customer Support',
            availableLanguage: ['English', 'Arabic'],
        },
    },
};

export default function Page() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <PublicTechnicalSupport />
        </>
    );
}
