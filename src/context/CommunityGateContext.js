'use client';

import React, { createContext, useContext } from 'react';
import { useCommunityGate } from '@/hooks/useCommunityGate';
import CommunityJoinModal from '@/components/communityJoinModal';

export const INTELLIGENCE_CHANNEL_SLUG = 'intelligence';
export const ARENA_CHANNEL_SLUG = 'arena';
export const ACADEMY_CHANNEL_SLUG = 'academy';
export const EA_STRATEGIES_CHANNEL_SLUG = 'ea_strategies';

const CommunityGateContext = createContext({
    requireCommunityAccess: async (onAllowed) => {
        if (typeof onAllowed === 'function') onAllowed();
        return true;
    },
    isOpen: false,
    checkingAccess: false,
    status: null,
});

export function CommunityGateProvider({ children }) {
    const gate = useCommunityGate({
        requiredSlug: INTELLIGENCE_CHANNEL_SLUG,
        featureName: 'this feature',
    });

    return (
        <CommunityGateContext.Provider value={gate}>
            {children}
            <CommunityJoinModal
                isOpen={gate.isOpen}
                onClose={gate.closeGate}
                status={gate.status}
                loading={gate.loading}
                verifying={gate.verifying}
                error={gate.error}
                requiredSlug={gate.requiredSlug}
                featureName={gate.featureName}
                onVerify={gate.refreshStatus}
                onLinkTelegram={gate.startTelegramLink}
                onExternalAction={gate.markAwaitingReturn}
            />
        </CommunityGateContext.Provider>
    );
}

export function useCommunityGateContext() {
    return useContext(CommunityGateContext);
}

export default CommunityGateContext;
