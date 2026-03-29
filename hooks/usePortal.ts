
import { useCallback } from 'react';
import { useSkillStore } from '../store/skillStore';

const WORMHOLE_NODE_ID = 'CHAOS_L10_N0_WORMHOLE';

export const usePortal = () => {
    // Check if the specific Keystone is unlocked in the store
    const isWormholeUnlocked = useSkillStore(s => s.unlockedNodeIds.includes(WORMHOLE_NODE_ID));

    const teleport = useCallback((
        targetLevel: number, 
        currentMaxLevel: number, 
        onSuccess: (newLevel: number) => void
    ) => {
        if (!isWormholeUnlocked) return false;

        // Logic: 
        // We allow jumping to any level multiple of 1000, 
        // OR simply update the maxReachedLevel logic in the parent component.
        // For simplicity here, we assume the UI handles the logic and this just validates.
        
        onSuccess(targetLevel);
        return true;
    }, [isWormholeUnlocked]);

    return {
        isWormholeUnlocked,
        teleport
    };
};
