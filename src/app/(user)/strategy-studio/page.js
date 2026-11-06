import StrategyStudio from '@/rendering/strategyStudio';

export const metadata = {
    title: 'AI Bot Builder | ChronosX',
    description: 'Design, validate, and simulate algorithmic forex & crypto trading strategies with AI Bot Builder on ChronosX.',
};

export default function StrategyStudioPage() {
    return <StrategyStudio isAiBot={true} />;
}
