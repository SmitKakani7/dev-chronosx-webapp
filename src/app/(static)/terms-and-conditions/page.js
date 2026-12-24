import TermsAndConditions from '@/rendering/termsAndConditions';

export const metadata = {
    title: 'Terms and Conditions',
    description: 'Read the terms and conditions governing your use of the Lunar Wolf AI trading platform.',
    alternates: {
        canonical: 'https://lunarwolf.ai/terms-and-conditions',
    },
    openGraph: {
        title: 'Terms and Conditions | Lunar Wolf',
        description: 'Read the terms and conditions governing your use of the Lunar Wolf AI trading platform.',
        url: 'https://lunarwolf.ai/terms-and-conditions',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Terms and Conditions',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Terms and Conditions | Lunar Wolf',
        description: 'Read the terms and conditions governing your use of the Lunar Wolf AI trading platform.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    'name': 'Lunar Wolf Terms and Conditions',
    'url': 'https://lunarwolf.ai/terms-and-conditions',
    'description': 'Read the terms and conditions governing your use of the Lunar Wolf AI trading platform.',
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
            <TermsAndConditions />
        </>
    );
}
