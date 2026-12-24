import { permanentRedirect } from 'next/navigation';
import { getLearningHubPath } from '@/lib/learningHubPaths';

export default async function LegacyBlogsPage() {
    permanentRedirect(await getLearningHubPath());
}


/* Legacy blog page kept for reference.
import BlogsListing from '@/rendering/blogs';

export const metadata = {
    title: 'Institutional Research & Trading Insights',
    description: 'Expert analysis, Smart Money Concepts, Order Block breakdowns, and algorithmic FX strategies from institutional trading veterans.',
    alternates: {
        canonical: 'https://lunarwolf.ai/blogs',
    },
    openGraph: {
        title: 'Institutional Research & Trading Insights | Lunar Wolf',
        description: 'Expert analysis, Smart Money Concepts, Order Block breakdowns, and algorithmic FX strategies from institutional trading veterans.',
        url: 'https://lunarwolf.ai/blogs',
        siteName: 'Lunar Wolf',
        images: [
            {
                url: '/assets/logo/logo.png',
                width: 1200,
                height: 630,
                alt: 'Lunar Wolf Institutional Research & Trading Insights',
            },
        ],
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Institutional Research & Trading Insights | Lunar Wolf',
        description: 'Expert analysis, Smart Money Concepts, Order Block breakdowns, and algorithmic FX strategies.',
        images: ['/assets/logo/logo.png'],
    },
};

const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    'name': 'Lunar Wolf Institutional Research & Trading Insights',
    'url': 'https://lunarwolf.ai/blogs',
    'description': 'Expert analysis, Smart Money Concepts, Order Block breakdowns, and algorithmic FX strategies from institutional trading veterans.',
    'publisher': {
        '@type': 'Organization',
        'name': 'Lunar Wolf',
        'url': 'https://lunarwolf.ai',
        'logo': 'https://lunarwolf.ai/assets/logo/logo.png'
    }
};

export default function BlogsPage() {
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            <BlogsListing />
        </>
    );
}
*/
