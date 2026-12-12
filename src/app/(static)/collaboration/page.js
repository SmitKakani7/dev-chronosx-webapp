import LunarSectionPage from '@/rendering/lunarSectionPage';

export const metadata = {
  title: 'Collaboration — Algorithmic Partnerships & IB Network | Lunar Wolf',
  description: 'Explore pricing, EA rentals, IB partnerships, and algorithmic collaboration opportunities with Lunar Wolf.',
};

export default function CollaborationPage() {
  return (
    <LunarSectionPage
      badge="PARTNERSHIPS & RENTALS"
      title1="Lunar Wolf"
      title2="Collaboration."
      description="Partner with Lunar Wolf for automated EA rentals, introducing broker collaborations, and scalable institutional distribution."
      highlights={[
        {
          title: 'Flexible EA Rentals',
          desc: 'Access Lunar Wolf EA deployment plans tailored for individual traders and funded desks.',
        },
        {
          title: 'IB & Affiliate Growth',
          desc: 'Earn recurring commissions through our transparent multi-tier partner and referral ecosystem.',
        },
        {
          title: 'Dedicated Partner Support',
          desc: 'Receive direct onboarding, technical setup assistance, and broker integration guidance.',
        },
      ]}
    />
  );
}
