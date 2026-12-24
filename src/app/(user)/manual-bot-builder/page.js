import CustomBotBuilderView from '@/rendering/customBotBuilder';

export const metadata = {
    title: 'Custom Bot Builder — AI Trading Bot | Lunar Wolf',
    description: 'Design deterministic algorithmic trading bots with no-code indicator logic, risk controls, and automated backtesting.',
};

export default function ManualBotBuilderPage() {
    return <CustomBotBuilderView />;
}
