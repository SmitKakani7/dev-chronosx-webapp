import PublicAffiliateView from '@/rendering/publicAffiliate';

export const metadata = {
  title: 'Affiliate Program — Earn Recurring Commissions',
  description: 'Join the Lunar Wolf Affiliate Program and earn up to 20% recurring commissions by sharing AI-powered trading tools with your audience.',
  alternates: {
    canonical: 'https://lunarwolf.ai/affiliate-program',
  },
  openGraph: {
    title: 'Affiliate Program — Earn Recurring Commissions | Lunar Wolf',
    description: 'Join the Lunar Wolf Affiliate Program and earn up to 20% recurring commissions by sharing AI-powered trading tools with your audience.',
    url: 'https://lunarwolf.ai/affiliate-program',
    siteName: 'Lunar Wolf',
    images: [
      {
        url: '/assets/logo/logo.png',
        width: 1200,
        height: 630,
        alt: 'Lunar Wolf Affiliate Program',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Affiliate Program — Earn Recurring Commissions | Lunar Wolf',
    description: 'Join the Lunar Wolf Affiliate Program and earn up to 20% recurring commissions by sharing AI-powered trading tools with your audience.',
    images: ['/assets/logo/logo.png'],
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FinancialProduct',
  'name': 'Lunar Wolf Affiliate Program',
  'url': 'https://lunarwolf.ai/affiliate-program',
  'description': 'Earn up to 20% recurring commissions by sharing AI-powered trading tools with your audience.',
  'provider': {
    '@type': 'Organization',
    'name': 'Lunar Wolf',
    'url': 'https://lunarwolf.ai'
  }
};

export default function AffiliateProgramPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PublicAffiliateView />
    </>
  );
}
