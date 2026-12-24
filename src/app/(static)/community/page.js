import CommunityView from '@/rendering/community';
import { fetchActiveCommunities } from '@/services/communitiesService';

export const metadata = {
  title: 'Community — Global Traders & Affiliates | Lunar Wolf',
  description: 'Join the Lunar Wolf global trading community, share strategies, and connect with quantitative traders worldwide.',
};

export default async function CommunityPage() {
  const communities = await fetchActiveCommunities();
  return <CommunityView communities={communities} />;
}
