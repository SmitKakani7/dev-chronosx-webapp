import SubscriptionPlansView from '@/rendering/plans';

export const metadata = {
    title: 'Subscription Plans & LW Credits | Lunar Wolf Dashboard',
    description: 'Manage your active subscription plan and LW Credits directly inside your user dashboard.',
};

export default function UserSubscriptionPlansPage() {
    return <SubscriptionPlansView />;
}
