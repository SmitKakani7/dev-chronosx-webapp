import StrategyDetail from '@/rendering/eaMarketplace/StrategyDetail';

export const metadata = {
    title: 'Strategy Details | EA Marketplace — Lunar Wolf',
    description:
        'View full strategy overview, key features, multilingual setup tutorials, and available plans on the Lunar Wolf EA Marketplace.',
};

export default async function EaMarketplaceDetailPage({ params }) {
    const resolvedParams = await params;
    const slug = typeof resolvedParams?.slug === 'string' ? decodeURIComponent(resolvedParams.slug) : '';
    return <StrategyDetail slug={slug} />;
}
