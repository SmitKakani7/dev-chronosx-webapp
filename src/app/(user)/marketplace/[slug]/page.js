import StrategyDetail from '@/rendering/eaMarketplace/StrategyDetail';

export const metadata = {
    title: 'Strategy Details | EA Marketplace — Lunar Wolf',
    description: 'View full strategy overview, setup tutorials, and plans inside your Lunar Wolf workspace.',
};

export default async function WorkspaceMarketplaceDetailPage({ params }) {
    const resolvedParams = await params;
    const slug = typeof resolvedParams?.slug === 'string' ? decodeURIComponent(resolvedParams.slug) : '';
    return <StrategyDetail slug={slug} isWorkspace={true} />;
}
