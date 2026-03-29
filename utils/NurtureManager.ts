
import { PetState, PowerupType } from '../types';

export interface NurtureReward {
    hasReward: boolean;
    xp: number;
    coins: number;
    powerup?: PowerupType;
    message: string;
    hoursElapsed: number;
    growthStageUp?: boolean;
}

class NurtureManager {
    
    // Calculates what the pet found while the user was offline
    checkGrowth(pet: PetState): NurtureReward {
        const now = Date.now();
        // Default to now if not set, to avoid instant huge reward on fresh start
        const last = pet.lastInteraction || now; 
        
        const diffMs = now - last;
        const hours = diffMs / (1000 * 60 * 60);

        // Debug: Uncomment to simulate 25 hours
        // const hours = 25;

        // < 1 Hour: No reward
        if (hours < 1) {
            return { hasReward: false, xp: 0, coins: 0, message: '', hoursElapsed: hours };
        }

        // 1-6 Hours: Small XP bump
        if (hours < 6) {
             const xpGain = Math.floor(hours * 5); // 5 XP per hour
             return {
                 hasReward: true,
                 xp: xpGain,
                 coins: 0,
                 message: "Your pet meditated while you were away.",
                 hoursElapsed: hours
             };
        }

        // 6-24 Hours: Medium Reward
        if (hours < 24) {
            const xpGain = Math.floor(hours * 8); 
            const coinGain = Math.floor(hours * 5);
            return {
                hasReward: true,
                xp: xpGain,
                coins: coinGain,
                message: "Your pet gathered some Stardust!",
                hoursElapsed: hours
            };
        }

        // > 24 Hours: BURST Reward (Free Booster)
        // Cap at 48 hours to prevent infinite scaling abuse
        const cappedHours = Math.min(hours, 48);
        const xpGain = Math.floor(cappedHours * 10);
        const coinGain = Math.floor(cappedHours * 10);
        
        return {
            hasReward: true,
            xp: xpGain,
            coins: coinGain,
            powerup: 'RAINBOW', // Free Rainbow Bubble
            message: "A Cosmic Bloom occurred in your absence!",
            hoursElapsed: hours
        };
    }
}

export const nurtureManager = new NurtureManager();
