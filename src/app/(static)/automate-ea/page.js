import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Automate EA — Automated Expert Advisor Trading | Lunar Wolf',
  description: 'Deploy automated Expert Advisor strategies with institutional execution speed, risk controls, and multi-broker connectivity.',
};

export default function AutomateEaPage() {
  return (
    <LunarSectionPage
      badge="AUTOMATED EXECUTION"
      title1="Automate EA"
      title2="Precision 24/5."
      description="Run algorithmic Expert Advisors across Forex, Gold, and Indices with built-in risk guardrails and low-latency broker bridging."
      highlights={[
        {
          title: 'Zero-Code Strategy Rules',
          desc: 'Configure entries, trailing stops, and session filters in plain English or structured rule blocks.',
        },
        {
          title: 'Institutional Risk Guardrails',
          desc: 'Automatic drawdown limits, spread filters, and lot sizing protect capital during high-impact volatility.',
        },
        {
          title: 'MT4 / MT5 Bridge Ready',
          desc: 'Connect regulated brokerage accounts seamlessly with sub-second execution telemetry.',
        },
      ]}
    />
  );
}
