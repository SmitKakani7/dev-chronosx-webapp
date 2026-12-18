import React from 'react';
import BrokersSection from '@/rendering/home/brokersSection';
import Testimonials from '@/rendering/home/testimonials';
import HeroSection from './HeroSection';
import EcosystemOverview from './EcosystemOverview';
import AutomatedEaSection from './AutomatedEaSection';
import WhyChooseSection from './WhyChooseSection';
import AutomatedEaExploreSection from './AutomatedEaExploreSection';
import LunarIntelligenceSection from './LunarIntelligenceSection';
import TradingCompetitionsSection from './TradingCompetitionsSection';
import TelegramCommunitiesSection from './TelegramCommunitiesSection';
import CoursesSection from './CoursesSection';
import FinalCtaSection from './FinalCtaSection';

export default function LunarLanding() {
  return (
    <main>
      <HeroSection />
      <EcosystemOverview />
      <AutomatedEaSection />
      <WhyChooseSection />
      <BrokersSection limit={2} />
      <AutomatedEaExploreSection />
      <LunarIntelligenceSection />
      <TradingCompetitionsSection />
      <TelegramCommunitiesSection />
      <CoursesSection />
      <Testimonials />
      <FinalCtaSection />
    </main>
  );
}
