import PrivacyPolicy from '@/rendering/privacyPolicy';

export const metadata = {
    title: 'Privacy Policy',
    description: 'Learn how Lunar Wolf collects, uses, and safeguards your personal data and trading privacy.',
    alternates: {
        canonical: 'https://lunarwolf.ai/privacy-policy',
    },
    openGraph: {
        title: 'Privacy Policy | Lunar Wolf',
        description: 'Learn how Lunar Wolf collects, uses, and safeguards your personal data and trading privacy.',
        url: 'https://lunarwolf.ai/privacy-policy',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Privacy Policy',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Privacy Policy | Lunar Wolf',
        description: 'Learn how Lunar Wolf collects, uses, and safeguards your personal data and trading privacy.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    'name': 'Lunar Wolf Privacy Policy',
    'url': 'https://lunarwolf.ai/privacy-policy',
    'description': 'Learn how Lunar Wolf collects, uses, and safeguards your personal data and trading privacy.',
    'publisher': {
        '@type': 'Organization',
        'name': 'Lunar Wolf',
        'url': 'https://lunarwolf.ai'
    }
};

export default function Page() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <PrivacyPolicy />
        </>
    );
}
