import { getAllCourses, getCategories } from '@/services/educationService';

export default async function sitemap() {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://lunarwolf.ai';
    const lastModified = new Date();

    const [courses, categories] = await Promise.all([getAllCourses(), getCategories()]);
    const educationPaths = [
        '/education',
        '/education/courses',
<<<<<<< Updated upstream
        ...categories.map((category) => `/education/categories/${encodeURIComponent(category.slug)}`),
        ...courses.map((course) => `/education/courses/${encodeURIComponent(course.slug)}`),
=======
        '/education/classes',
        ...categories.map((category) => `/education/categories/${category.slug}`),
        ...courses.flatMap((course) => [
            `/education/courses/${course.slug}`,
            ...course.lessonSlugs.map((lesson) => `/education/courses/${course.slug}/lessons/${lesson}`),
        ]),
>>>>>>> Stashed changes
    ];

    return [
        {
            url: baseUrl,
            lastModified,
            changeFrequency: 'daily',
            priority: 1.0,
        },
        {
            url: `${baseUrl}/plans`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/capabilities`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/ai-chart-scanner`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/ai-trade-advisor`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/ai-trade-audit`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/ai-market-assistant`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/live-market-scanner`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/ai-trading-signal`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.9,
        },
        {
            url: `${baseUrl}/ai-strategy-hub`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/about-us`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/privacy-policy`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.5,
        },
        {
            url: `${baseUrl}/terms-and-conditions`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.5,
        },
        {
            url: `${baseUrl}/risk-disclosure`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.5,
        },
        {
            url: `${baseUrl}/blog`,
            lastModified,
            changeFrequency: 'daily',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/economic-calendar`,
            lastModified,
            changeFrequency: 'daily',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/forex-calculator`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.7,
        },
        {
            url: `${baseUrl}/market-news`,
            lastModified,
            changeFrequency: 'daily',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/backtesting`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.8,
        },
        {
            url: `${baseUrl}/contact-us`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.7,
        },
        {
            url: `${baseUrl}/customer-support`,
            lastModified,
            changeFrequency: 'weekly',
            priority: 0.7,
        },
        {
            url: `${baseUrl}/support-ticket`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.6,
        },
        ...educationPaths.map((path) => ({
            url: `${baseUrl}${path}`,
            lastModified,
            changeFrequency: 'monthly',
            priority: 0.7,
        })),
    ];
}
