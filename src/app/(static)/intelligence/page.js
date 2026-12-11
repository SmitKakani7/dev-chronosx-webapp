import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Intelligence — AI Market Intelligence | Lunar Wolf',
  description: 'Real-time multi-timeframe chart scanning, order-flow liquidity tracking, and conversational AI market intelligence.',
};

export default function IntelligencePage() {
  return (
    <LunarSectionPage
      badge="LUNAR WOLF INTELLIGENCE"
      title1="Real-Time Market"
      title2="Intelligence."
      description="Multi-timeframe confluence, smart-money liquidity sweeps, and neural chart vision unified into one institutional decision engine."
      highlights={[
        {
          title: 'AI Chart Vision',
          desc: 'Instant pattern recognition across M15, 1H, 4H, and Daily market structures with key entry and target zones.',
        },
        {
          title: 'Order-Flow Telemetry',
          desc: 'Track institutional volume surges, fair value gaps, and liquidity sweeps before breakouts accelerate.',
        },
        {
          title: 'Live AI Analyst',
          desc: 'Query live setups, macro catalysts, and pre-trade risk ratios in real time.',
        },
      ]}
    />
  );
}
