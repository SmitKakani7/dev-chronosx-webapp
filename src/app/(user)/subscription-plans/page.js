import SubscriptionPlansView from '@/rendering/plans';

export const metadata = {
    title: 'Subscription Plans & CX Credits | ChronosX Dashboard',
    description: 'Manage your active subscription plan and CX Credits directly inside your user dashboard.',
};

export default function UserSubscriptionPlansPage() {
    return <SubscriptionPlansView />;
}
