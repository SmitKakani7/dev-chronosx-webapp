import OurEa from '@/rendering/ourEa';
import StrategyDetail from '@/rendering/eaMarketplace/StrategyDetail';

export const metadata = {
    title: 'EA Marketplace | Automated Trading Strategies — Lunar Wolf',
    description:
        'Explore Lunar Wolf automated Expert Advisors and algorithmic trading strategies with transparent plan pricing, multilingual tutorials, and structured risk management.',
};

export default async function EaMarketplacePage({ searchParams }) {
    const resolvedSearch = await searchParams;
    const slug = typeof resolvedSearch?.slug === 'string' ? resolvedSearch.slug.trim() : '';

    if (slug) {
        return <StrategyDetail slug={slug} />;
    }

    return <OurEa />;
}
