
import { GameStats, Inventory } from '../types';

export interface SettingsData {
    isSfxMuted: boolean;
    hapticsEnabled: boolean;
}


class SaveManager {
    private saveTimeout: NodeJS.Timeout | null = null;
    private readonly DEBOUNCE_MS = 100;
    private pendingStats: GameStats | null = null;
    private pendingInventory: Inventory | null = null;
    private pendingSettings: SettingsData | null = null;

    constructor() {
        // Set up window event listeners for immediate saves
        if (typeof window !== 'undefined') {
            window.addEventListener('beforeunload', () => {
                this.saveAll();
            });

            window.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    this.saveAll();
                }
            });
        }
    }

    // Debounced save for stats
    saveStats(stats: GameStats): void {
        this.pendingStats = stats;
        this.debouncedSave();
    }

    // Debounced save for inventory
    saveInventory(inventory: Inventory): void {
        this.pendingInventory = inventory;
        this.debouncedSave();
    }

    // Debounced save for settings
    saveSettings(settings: SettingsData): void {
        this.pendingSettings = settings;
        this.debouncedSave();
    }

    // Immediate save all pending data
    saveAll(): void {
        // Clear any pending debounced save
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
            this.saveTimeout = null;
        }

        // Save all pending data immediately
        if (this.pendingStats) {
            this.saveStatsImmediate(this.pendingStats);
            this.pendingStats = null;
        }

        if (this.pendingInventory) {
            this.saveInventoryImmediate(this.pendingInventory);
            this.pendingInventory = null;
        }

        if (this.pendingSettings) {
            this.saveSettingsImmediate(this.pendingSettings);
            this.pendingSettings = null;
        }
    }

    // Internal debounced save function
    private debouncedSave(): void {
        if (this.saveTimeout) {
            clearTimeout(this.saveTimeout);
        }

        this.saveTimeout = setTimeout(() => {
            this.saveAll();
        }, this.DEBOUNCE_MS);
    }

    // Immediate save implementations
    private saveStatsImmediate(stats: GameStats): void {
        try {
            localStorage.setItem('nebula-pop-highscore', stats.highScore.toString());
            localStorage.setItem('nebula-pop-max-level', stats.maxLevel.toString());
            localStorage.setItem('nebula-pop-level', stats.level.toString());
            localStorage.setItem('nebula-pop-selected-world', stats.selectedWorld);
            localStorage.setItem('nebula-pop-shots-fired', stats.shotsFired.toString());
        } catch (e) {
            console.error('Failed to save stats', e);
        }
    }

    private saveInventoryImmediate(inventory: Inventory): void {
        try {
            const invToSave = {
                ...inventory,
                pet: { ...inventory.pet, lastInteraction: Date.now() }
            };
            localStorage.setItem('nebula-pop-inventory-v6', JSON.stringify(invToSave));
        } catch (e) {
            console.error('Failed to save inventory', e);
        }
    }

    private saveSettingsImmediate(settings: SettingsData): void {
        try {
            localStorage.setItem('nebula-pop-sfx-muted', settings.isSfxMuted.toString());
            localStorage.setItem('nebula-pop-haptics-enabled', settings.hapticsEnabled.toString());
        } catch (e) {
            console.error('Failed to save settings', e);
        }
    }

    // Load all game data
    loadAll(): {
        stats: Partial<GameStats>;
        inventory: Inventory | null;
        settings: Partial<SettingsData>;
    } {
        const savedHigh = localStorage.getItem('nebula-pop-highscore');
        const savedMaxLevel = localStorage.getItem('nebula-pop-max-level');
        const savedLevel = localStorage.getItem('nebula-pop-level');
        const savedSelectedWorld = localStorage.getItem('nebula-pop-selected-world');
        const savedShotsFired = localStorage.getItem('nebula-pop-shots-fired');
        const savedInventory = localStorage.getItem('nebula-pop-inventory-v6');
        const savedMute = localStorage.getItem('nebula-pop-mute');

        const savedSfxMuted = localStorage.getItem('nebula-pop-sfx-muted');
        const savedHaptics = localStorage.getItem('nebula-pop-haptics-enabled');

        const stats: Partial<GameStats> = {};
        if (savedHigh) stats.highScore = parseInt(savedHigh);
        if (savedMaxLevel) stats.maxLevel = parseInt(savedMaxLevel);
        if (savedLevel) stats.level = parseInt(savedLevel);
        if (savedSelectedWorld) stats.selectedWorld = savedSelectedWorld as any;
        if (savedShotsFired) stats.shotsFired = parseInt(savedShotsFired);

        let inventory: Inventory | null = null;
        if (savedInventory) {
            try {
                inventory = JSON.parse(savedInventory);
            } catch (e) {
                console.error('Failed to parse inventory', e);
            }
        }

        const settings: Partial<SettingsData> = {};

        // Backward compatibility: if new keys don't exist, use old 'mute' key
        const oldMuted = savedMute === 'true';



        if (savedSfxMuted !== null) {
            settings.isSfxMuted = savedSfxMuted === 'true';
        } else {
            settings.isSfxMuted = oldMuted;
        }

        if (savedHaptics !== null) settings.hapticsEnabled = savedHaptics === 'true';

        return { stats, inventory, settings };
    }

    // Factory reset - clears all game data
    factoryReset(): void {
        try {
            // Get all localStorage keys
            const keys: string[] = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key) {
                    keys.push(key);
                }
            }

            // Remove all nebula-pop-* and nebula-ascendancy-* keys
            keys.forEach(key => {
                if (key.startsWith('nebula-pop-') || key.startsWith('nebula-ascendancy-')) {
                    localStorage.removeItem(key);
                }
            });

            console.log('Factory reset completed - all game data cleared');
        } catch (e) {
            console.error('Failed to factory reset', e);
        }
    }
}

// Export singleton instance
export const saveManager = new SaveManager();
