
import { PowerupType } from '../types';

export interface MilestoneReward {
    level: number;
    coins: number;
    powerups: { type: PowerupType; count: number }[];
    xp: number;
}

export const getMilestoneReward = (level: number): MilestoneReward => {
    // Scaling rewards based on level (Every 100 levels)
    const multiplier = Math.max(1, Math.floor(level / 100));
    
    // Base rewards
    let coins = 200 + (multiplier * 100);
    let xp = 1000 + (multiplier * 500);
    let powerups: { type: PowerupType; count: number }[] = [];

    // Scale powerups
    powerups.push({ type: 'AIM_ASSIST', count: 2 });
    
    if (multiplier >= 2) {
        powerups.push({ type: 'BOMB', count: Math.floor(multiplier / 2) + 1 });
    }
    
    if (multiplier >= 3) {
        powerups.push({ type: 'RAINBOW', count: Math.floor(multiplier / 3) });
    }
    
    if (multiplier >= 5) {
        powerups.push({ type: 'LIGHTNING', count: 1 });
    }

    // Cap rewards to avoid economy breaking at level 10000+
    coins = Math.min(coins, 2000);
    xp = Math.min(xp, 25000);

    return {
        level,
        coins,
        powerups,
        xp
    };
};
