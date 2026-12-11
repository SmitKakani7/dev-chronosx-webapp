import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Education — Trading Academy & Guides | Lunar Wolf',
  description: 'Master algorithmic trading, risk management, backtesting, and AI chart analysis with Lunar Wolf Education.',
};

export default function EducationPage() {
  return (
    <LunarSectionPage
      badge="TRADING ACADEMY"
      title1="Lunar Wolf"
      title2="Education."
      description="Structured guides and quantitative playbooks covering AI chart analysis, backtesting methodology, and disciplined risk management."
      highlights={[
        {
          title: 'AI Chart Reading',
          desc: 'Learn how to interpret multi-timeframe confluence, liquidity zones, and breakout confirmation signals.',
        },
        {
          title: 'Backtesting Mastery',
          desc: 'Avoid overfitting and validate edge across varying volatility regimes using historical tick data.',
        },
        {
          title: 'Risk & Capital Protection',
          desc: 'Master position sizing, ATR stop placement, and drawdown control for consistent long-term growth.',
        },
      ]}
    />
  );
}
