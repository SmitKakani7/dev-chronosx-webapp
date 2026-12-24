import BrokerPage from '@/rendering/broker';

export const metadata = {
    title: 'Associated Brokers | Lunar Wolf Dashboard',
    description: 'Connect verified broker partners with Tier-1 liquidity, zero-latency bridges, and automated volume rebates.',
};

export default function UserBrokersPage() {
    return <BrokerPage isPublic={false} />;
}
