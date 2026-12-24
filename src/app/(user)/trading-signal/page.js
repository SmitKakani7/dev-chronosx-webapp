import AiStrategy from '@/rendering/aiStrategy';

export const metadata = {
    title: 'AI Trading Signal | Lunar Wolf',
    description: 'Explore, backtest, and deploy algorithmic trading strategies with institutional accuracy metrics on Lunar Wolf.',
};

export default function TradingSignalPage() {
    return <AiStrategy initialTab="strategy" />;
}
