
import { StreakState } from '../types';

export type StreakStatus = 'SAME_DAY' | 'INCREMENT' | 'MISSED_PITY' | 'MISSED_RESET';

class StreakManager {
    // Defines the multiplier curve from Day 1 to Day 7+ (capped at 3x max)
    private readonly MULTIPLIERS = [1.1, 1.2, 1.5, 2.0, 2.5, 3.0, 3.0];

    /**
     * Calculates the new streak state based on the previous state.
     * Handles incrementing, resetting, and the "Pity" mechanic.
     */
    checkStreak(currentStreak: StreakState): { newState: StreakState; status: StreakStatus } {
        const now = new Date();
        const lastLogin = new Date(currentStreak.lastLoginDate);
        
        // Normalize to midnight for accurate day comparison
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const lastMidnight = new Date(lastLogin.getFullYear(), lastLogin.getMonth(), lastLogin.getDate());

        const diffTime = todayMidnight.getTime() - lastMidnight.getTime();
        const diffDays = diffTime / (1000 * 3600 * 24);

        if (diffDays === 0) {
            // Already logged in today
            return { newState: currentStreak, status: 'SAME_DAY' };
        }

        if (diffDays === 1) {
            // Perfect streak increment
            const newCount = currentStreak.count + 1;
            return {
                newState: {
                    count: newCount,
                    multiplier: this.getMultiplier(newCount),
                    lastLoginDate: now.toISOString(),
                    maxStreak: Math.max(currentStreak.maxStreak, newCount),
                    pityActive: false
                },
                status: 'INCREMENT'
            };
        }

        if (diffDays === 2) {
            // Missed 1 day - Trigger "Dream Streak" Pity Logic
            // Recover 50% of the streak instead of resetting to 1
            const recoveredCount = Math.max(1, Math.floor(currentStreak.count / 2));
            return {
                newState: {
                    count: recoveredCount,
                    multiplier: this.getMultiplier(recoveredCount),
                    lastLoginDate: now.toISOString(),
                    maxStreak: currentStreak.maxStreak, // Don't update max on pity
                    pityActive: true
                },
                status: 'MISSED_PITY'
            };
        }

        // Missed > 2 days - Hard Reset
        return {
            newState: {
                count: 1,
                multiplier: this.getMultiplier(1),
                lastLoginDate: now.toISOString(),
                maxStreak: currentStreak.maxStreak,
                pityActive: false
            },
            status: 'MISSED_RESET'
        };
    }

    private getMultiplier(day: number): number {
        const index = Math.min(day, 7) - 1;
        return this.MULTIPLIERS[Math.max(0, index)];
    }

    scheduleReminder() {
        // Schedule a web notification for tomorrow if supported
        if ('Notification' in window && Notification.permission === 'granted') {
            // We can't strictly schedule local notifications in pure web without Service Workers easily,
            // but we can simulate the request logic for when they return.
            // In a real mobile app (Expo), this would call Notifications.scheduleNotificationAsync
        } else if ('Notification' in window && Notification.permission !== 'denied') {
            Notification.requestPermission();
        }
    }
}

export const streakManager = new StreakManager();
