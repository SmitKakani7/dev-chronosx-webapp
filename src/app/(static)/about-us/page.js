import AboutUs from '@/rendering/aboutUs';

export const metadata = {
    title: 'About Us — Building a Smarter Trading Ecosystem',
    description: 'Lunar Wolf is a multi-dimensional trading technology ecosystem bringing together automated EA solutions, algorithmic collaborations, AI trading intelligence, and professional education.',
    alternates: {
        canonical: 'https://lunarwolf.ai/about-us',
    },
    openGraph: {
        title: 'About Us — Building a Smarter Trading Ecosystem | Lunar Wolf',
        description: 'Lunar Wolf is a multi-dimensional trading technology ecosystem bringing together automated EA solutions, algorithmic collaborations, AI trading intelligence, and professional education.',
        url: 'https://lunarwolf.ai/about-us',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'About Lunar Wolf Institutional AI Market Infrastructure',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'About Us — Institutional AI Market Infrastructure | Lunar Wolf',
        description: 'Learn about Lunar Wolf, our quantitative research team, deep learning chart vision models, and institutional trading architecture.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    'name': 'About Lunar Wolf',
    'url': 'https://lunarwolf.ai/about-us',
    'description': 'Learn about Lunar Wolf, our quantitative research team, deep learning chart vision models, and institutional trading architecture.',
    'mainEntity': {
        '@type': 'Organization',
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
            <AboutUs />
        </>
    );
}
