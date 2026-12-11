import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Community — Global Traders & Affiliates | Lunar Wolf',
  description: 'Join the Lunar Wolf global trading community, share strategies, and connect with quantitative traders worldwide.',
};

export default function CommunityPage() {
  return (
    <LunarSectionPage
      badge="GLOBAL NETWORK"
      title1="Lunar Wolf"
      title2="Community."
      description="Connect with active forex, gold, and quantitative traders sharing strategy playbooks, market setups, and execution insights."
      highlights={[
        {
          title: 'Trader Discussions',
          desc: 'Collaborate on technical setups, macro catalysts, and automated trading workflows across global sessions.',
        },
        {
          title: 'Shared Playbooks',
          desc: 'Explore community-tested strategy templates and adapt indicator rules to your trading style.',
        },
        {
          title: 'Partner & Affiliate Network',
          desc: 'Grow alongside the Lunar Wolf ecosystem with transparent referral and IB partnership programs.',
        },
      ]}
    />
  );
}
