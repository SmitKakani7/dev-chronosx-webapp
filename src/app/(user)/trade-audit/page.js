import TradeAnalysis from '@/rendering/tradeAnalysis';

export const metadata = {
    title: 'AI Past Trade Analyzer | Lunar Wolf',
    description: 'Institutional statement decoder & behavioral edge auditor. Upload MT5 or broker CSV/Excel statements to decode performance edge and trading psychology.',
};

export default function TradeAuditPage() {
    return <TradeAnalysis />;
}
