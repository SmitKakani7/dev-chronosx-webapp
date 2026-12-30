import React, { Suspense } from 'react';
import EaMarketplace from '@/rendering/eaMarketplace';

export const metadata = {
    title: 'EA Marketplace | Lunar Wolf Dashboard',
    description: 'Browse automated Expert Advisors, review strategies, and manage your EA requests inside your workspace.',
};

export default function WorkspaceMarketplacePage() {
    return (
        <Suspense fallback={null}>
            <EaMarketplace isWorkspace={true} />
        </Suspense>
    );
}
