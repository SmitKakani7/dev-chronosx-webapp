import React, { Suspense } from 'react';
import EaMarketplace from '@/rendering/eaMarketplace';
// import AboutEaBanner from './aboutEaBanner'
// import Whylunar from './whylunar'
// import RiskAndRecovery from './riskAndRecovery'
// import ValidationMethodology from './validationMethodology'
// import RealMarket from './realMarket'
// import LivePortfolios from './livePortfolios'
// import FaqSection from './faqSection'
// import Ourvalidationindex from './ourvalidation'
import styles from './ourEa.module.scss';

export default function OurEa() {
    return (
        <div className={styles.ourEaPage}>
            <Suspense fallback={null}>
                <EaMarketplace />
            </Suspense>
            {/* <AboutEaBanner /> */}
            {/* <Whylunar /> */}
            {/* <RiskAndRecovery /> */}
            {/* <Ourvalidationindex /> */}
            {/* <ValidationMethodology /> */}
            {/* <RealMarket /> */}
            {/* <LivePortfolios bgblack title='Performance Transparency' description='Track Lunar Wolf EA activity through third-party monitored accounts. Performance records are shared for transparency only and should not be interpreted as guaranteed future results. Actual results may vary due to broker execution, spreads, slippage, leverage, market volatility, latency, liquidity, and account settings.' /> */}
            {/* <FaqSection bgblack /> */}
        </div>
    );
}
