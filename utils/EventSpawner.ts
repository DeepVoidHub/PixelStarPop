
import { MapEvent, EventNodeType } from '../types';

class EventSpawner {
    private dailySeed: number;

    constructor() {
        const today = new Date().toDateString(); // Resets daily
        this.dailySeed = this.hashString(today);
    }

    private hashString(str: string): number {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = (hash << 5) - hash + char;
            hash |= 0;
        }
        return Math.abs(hash);
    }

    // Pseudo-random based on level + daily seed
    private seededRandom(level: number): number {
        const x = Math.sin(level * 12.9898 + this.dailySeed * 78.233) * 43758.5453;
        return x - Math.floor(x);
    }

    public getEventForLevel(level: number): MapEvent | undefined {
        // Exclude very early levels from events
        if (level < 10) return undefined;

        // 15% chance per level to have an event (Balanced for infinite map)
        const chance = this.seededRandom(level);
        if (chance > 0.15) return undefined;

        // Determine Type deterministically for the day/level combo
        const typeRoll = this.seededRandom(level + 100);
        let type: EventNodeType;
        let icon: string;
        let color: string;
        let desc: string;

        if (typeRoll < 0.25) {
            type = 'DOUBLE_COINS';
            icon = '💰';
            color = '#facc15';
            desc = '2x Coin Yield';
        } else if (typeRoll < 0.5) {
            type = 'LOOT_CRATE';
            icon = '🎁';
            color = '#3b82f6';
            desc = 'Bonus Item Start';
        } else if (typeRoll < 0.75) {
            type = 'HARDCORE';
            icon = '☠️';
            color = '#ef4444';
            desc = 'Hard Mode (3x Rewards)';
        } else {
            type = 'MYSTERY';
            icon = '❓';
            color = '#a855f7';
            desc = 'Random Modifier';
        }

        return {
            id: `evt_${this.dailySeed}_${level}`,
            type,
            icon,
            color,
            description: desc
        };
    }
}

export const eventSpawner = new EventSpawner();
