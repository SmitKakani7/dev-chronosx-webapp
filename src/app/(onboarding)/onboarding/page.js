import Onboarding from '@/rendering/onboarding';
import React from 'react';

export const metadata = {
    title: 'Onboarding | Lunar Wolf',
    description: 'Personalize your trading experience with Lunar Wolf AI trading tools and market insights.',
};

export default function OnboardingPage() {
    return (
        <main>
            <Onboarding />
        </main>
    );
}
