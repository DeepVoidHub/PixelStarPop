
import { Achievement, AchievementProgress } from '../types';
import { ACHIEVEMENTS_DATA, RANKS, Rank } from '../constants';
import { soundManager } from './SoundManager';

type AchievementCallback = (achievement: Achievement) => void;

class AchievementManager {
    private progress: Record<string, AchievementProgress> = {};
    private metrics: Record<string, number> = {};
    private listeners: AchievementCallback[] = [];
    private initialized = false;
    private optIn = true; // Default to true, but controllable

    constructor() {
        // Safe binding
        this.unlock = this.unlock.bind(this);
        this.track = this.track.bind(this);
    }

    init() {
        if (this.initialized) return;

        try {
            const savedProgress = localStorage.getItem('nebula-pop-achievements-progress');
            const savedMetrics = localStorage.getItem('nebula-pop-achievements-metrics');
            const savedOptIn = localStorage.getItem('nebula-pop-privacy-achievements');

            if (savedProgress) this.progress = JSON.parse(savedProgress);
            if (savedMetrics) this.metrics = JSON.parse(savedMetrics);
            if (savedOptIn !== null) this.optIn = savedOptIn === 'true';

            // Backfill new achievements into progress structure if missing
            ACHIEVEMENTS_DATA.forEach(a => {
                if (!this.progress[a.id]) {
                    this.progress[a.id] = { unlocked: false, currentValue: 0 };
                }
            });

            this.initialized = true;
        } catch (e) {
            console.error('Failed to init achievements', e);
        }
    }

    setOptIn(enabled: boolean) {
        this.optIn = enabled;
        localStorage.setItem('nebula-pop-privacy-achievements', enabled.toString());
    }

    getOptIn() {
        return this.optIn;
    }

    addListener(cb: AchievementCallback) {
        this.listeners.push(cb);
        return () => {
            this.listeners = this.listeners.filter(l => l !== cb);
        };
    }

    private notify(achievement: Achievement) {
        if (!this.optIn) return;
        this.listeners.forEach(cb => cb(achievement));
        soundManager.playWin(); // Use win sound for achievement
    }

    private save() {
        if (!this.initialized) return;
        localStorage.setItem('nebula-pop-achievements-progress', JSON.stringify(this.progress));
        localStorage.setItem('nebula-pop-achievements-metrics', JSON.stringify(this.metrics));
    }

    // Main tracking method called by game engine
    track(metricId: string, amount: number = 1, method: 'ADD' | 'SET' | 'MAX' = 'ADD') {
        if (!this.optIn) return;
        if (!this.metrics[metricId]) this.metrics[metricId] = 0;

        // Update Metric
        if (method === 'ADD') this.metrics[metricId] += amount;
        if (method === 'SET') this.metrics[metricId] = amount;
        if (method === 'MAX') this.metrics[metricId] = Math.max(this.metrics[metricId], amount);

        // Check related achievements
        const related = ACHIEVEMENTS_DATA.filter(a => a.metricId === metricId);

        related.forEach(ach => {
            const prog = this.progress[ach.id];
            if (prog && !prog.unlocked) {
                // Update internal progress value for UI display
                prog.currentValue = this.metrics[metricId];

                // Check unlock
                if (this.metrics[metricId] >= ach.targetValue) {
                    this.unlock(ach.id);
                }
            }
        });

        this.save();
    }


    unlock(id: string) {
        const ach = ACHIEVEMENTS_DATA.find(a => a.id === id);
        if (!ach) return;

        const prog = this.progress[id];
        if (prog && !prog.unlocked) {
            prog.unlocked = true;
            prog.unlockDate = new Date().toISOString();
            prog.currentValue = ach.targetValue; // Cap visual progress
            this.notify(ach);
            this.save();

        }
    }

    getProgress(id: string) {
        return this.progress[id] || { unlocked: false, currentValue: 0 };
    }

    getAllProgress() {
        return this.progress;
    }

    getScore() {
        // Calculate "Gamer Score" based on XP
        return ACHIEVEMENTS_DATA.reduce((acc, curr) => {
            if (this.progress[curr.id]?.unlocked) return acc + curr.xpReward;
            return acc;
        }, 0);
    }

    getAllUnlockedCount() {
        return Object.values(this.progress).filter(p => p.unlocked).length;
    }

    getMaxXP() {
        return ACHIEVEMENTS_DATA.reduce((acc, curr) => acc + curr.xpReward, 0);
    }

    getRank(): Rank {
        const totalXP = this.getScore();
        const maxXP = this.getMaxXP();
        const unlockedCount = this.getAllUnlockedCount();
        const totalAchievements = ACHIEVEMENTS_DATA.length;

        // Check for Grand Master first (all achievements unlocked)
        if (unlockedCount >= totalAchievements) {
            const grandMaster = RANKS.find(r => r.id === 'GRAND_MASTER');
            return grandMaster || RANKS[0]; // Fallback to first rank if not found
        }

        // Calculate XP percentage
        const xpPercentage = maxXP > 0 ? totalXP / maxXP : 0;

        // Find the highest rank the player qualifies for based on XP
        let currentRank = RANKS[0]; // Start with Rookie
        for (const rank of RANKS) {
            // Skip Grand Master in XP-based calculation
            if (rank.xpThreshold === -1) continue;

            if (xpPercentage >= rank.xpThreshold) {
                currentRank = rank;
            } else {
                break; // Ranks are in order, so we can stop here
            }
        }

        return currentRank;
    }
}

export const achievementManager = new AchievementManager();
