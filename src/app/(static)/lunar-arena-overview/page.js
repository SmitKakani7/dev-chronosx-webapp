import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Lunar Arena — Live Strategy Leaderboard & Backtesting | Lunar Wolf',
  description: 'Benchmark automated trading strategies, compare verified performance metrics, and compete in the Lunar Arena.',
};

export default function LunarArenaPage() {
  return (
    <LunarSectionPage
      badge="PERFORMANCE ARENA"
      title1="Lunar"
      title2="Arena."
      description="Compare verified strategy performance, tick-level backtest metrics, Sharpe ratios, and live execution consistency across top models."
      highlights={[
        {
          title: 'Verified Strategy Benchmarks',
          desc: 'Inspect win rate, profit factor, max drawdown, and cumulative equity curves side by side.',
        },
        {
          title: 'Historical Tick Simulation',
          desc: 'Stress-test strategies across multiple market regimes before deploying live capital.',
        },
        {
          title: 'Top Model Rankings',
          desc: 'Discover high-conviction setups ranked by risk-adjusted return and drawdown resilience.',
        },
      ]}
    />
  );
}
