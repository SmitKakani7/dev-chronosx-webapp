import StrategyStudio from '@/rendering/strategyStudio';

export const metadata = {
    title: 'AI Bot Builder | Lunar Wolf',
    description: 'Design, validate, and simulate algorithmic forex & crypto trading strategies with AI Bot Builder on Lunar Wolf.',
};

export default function BotBuilderPage() {
    return <StrategyStudio isAiBot={true} />;
}
