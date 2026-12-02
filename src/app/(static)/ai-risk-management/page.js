import RiskManagementOuter from '@/rendering/riskManagementOuter';

export const metadata = {
    title: 'AI Risk Management — Institutional Pre-Trade Audit & Position Sizing',
    description:
        'Calculate institutional lot sizes floored to broker steps, apply 14-period Wilder ATR volatility buffers, and run Gemini AI pre-trade risk verification before every trade.',
};

export default function AiRiskManagementPage() {
    return <RiskManagementOuter />;
}
