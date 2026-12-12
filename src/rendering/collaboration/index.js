'use client'
import React, { useCallback, useState } from 'react'
import CollaborationBanner from './collaborationBanner'
import EcosystemSection from './ecosystemSection'
import FeatureGrid from './featureGrid'
import GetStarted from './getStarted'
import EnquirySection from './enquirySection'
import FinalCta from './finalCta'
import FaqSection from '@/rendering/ourEa/faqSection'
import { WHY_COLLABORATE, PARTNER_PROFILES, FAQ_LEFT, FAQ_RIGHT, ENQUIRY_SECTION_ID } from './collaborationData'
import styles from '@/rendering/ourEa/ourEa.module.scss'

export default function Collaboration() {
    // Wrapped in an object so choosing the same type twice still re-triggers the form preselect.
    const [selectedType, setSelectedType] = useState(null);

    const goToEnquiry = useCallback((type) => {
        if (type) setSelectedType({ value: type });
        document.getElementById(ENQUIRY_SECTION_ID)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);

    return (
        <div className={styles.ourEaPage}>
            <CollaborationBanner onBecomePartner={goToEnquiry} />
            <EcosystemSection onSelect={goToEnquiry} />
            <FeatureGrid
                eyebrow="Why Collaborate With Lunar Wolf?"
                title="More Than a Partnership."
                highlight="A Technology-Driven Collaboration."
                description="We focus on combining algorithmic trading technology, technical expertise and business opportunities to create meaningful partnerships."
                items={WHY_COLLABORATE}
            />
            <FeatureGrid
                variant="alt"
                eyebrow="Who Can Partner With Us?"
                title="Opportunities for Traders,"
                highlight="Developers and Businesses"
                description="Our collaboration models are designed for different participants in the trading ecosystem."
                items={PARTNER_PROFILES}
            />
            <GetStarted />
            <EnquirySection selectedType={selectedType} />
            <FaqSection bgblack leftItems={FAQ_LEFT} rightItems={FAQ_RIGHT} />
            <FinalCta onBecomePartner={goToEnquiry} />
        </div>
    )
}
