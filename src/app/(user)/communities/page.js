import DashboardCommunityView from '@/rendering/community/DashboardCommunityView';
import { fetchActiveCommunities } from '@/services/communitiesService';

export const metadata = {
  title: 'Community — Global Traders & Affiliates | Lunar Wolf',
  description: 'Join the Lunar Wolf global trading community, share strategies, and connect with quantitative traders worldwide.',
};

export default async function DashboardCommunitiesPage() {
  const communities = await fetchActiveCommunities();
  return <DashboardCommunityView communities={communities} />;
}
