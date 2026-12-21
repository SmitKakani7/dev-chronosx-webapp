export default function robots() {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lunarwolf.ai';

    return {
        rules: [
            {
                userAgent: '*',
                allow: '/',
                disallow: ['/api/', '/dashboard/', '/profile/', '/credit-history/', '/onboarding/', '/admin/', '/my-recorded-classes'],
            },
        ],
        sitemap: `${baseUrl}/sitemap.xml`,
    };
}
