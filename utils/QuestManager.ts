
import { Quest, QuestType, Rarity, PowerupType, BubbleColor, QuestChain, QuestReward } from '../types';
import { soundManager } from './SoundManager';
import { COLORS } from '../constants';
import { DAILY_MISSION_TEMPLATES, WEEKLY_MISSION_TEMPLATES, MissionTemplate } from '../data/MissionTemplates';

class QuestManager {
    private quests: Quest[] = [];
    private chain: QuestChain = { currentProgress: 0, targetProgress: 5, totalCyclesCompleted: 0, lastUpdated: Date.now() };
    private lastGeneratedDay: string = '';
    private lastGeneratedWeek: string = '';
    private listeners: (() => void)[] = [];

    init() {
        try {
            const savedQuests = localStorage.getItem('nebula-pop-quests');
            const savedDay = localStorage.getItem('nebula-pop-quests-day');
            const savedWeek = localStorage.getItem('nebula-pop-quests-week');
            const savedChain = localStorage.getItem('nebula-pop-quest-chain');
            
            if (savedQuests) {
                this.quests = JSON.parse(savedQuests);
            }
            if (savedDay) {
                this.lastGeneratedDay = savedDay;
            }
            if (savedWeek) {
                this.lastGeneratedWeek = savedWeek;
            }
            if (savedChain) {
                this.chain = JSON.parse(savedChain);
            }

            this.checkAndRefresh();
        } catch (e) {
            console.error("Quest Manager Init Failed", e);
        }
    }

    addListener(cb: () => void) {
        this.listeners.push(cb);
        return () => {
            this.listeners = this.listeners.filter(c => c !== cb);
        };
    }

    private notify() {
        this.listeners.forEach(cb => cb());
        this.save();
    }

    private save() {
        localStorage.setItem('nebula-pop-quests', JSON.stringify(this.quests));
        localStorage.setItem('nebula-pop-quests-day', this.lastGeneratedDay);
        localStorage.setItem('nebula-pop-quests-week', this.lastGeneratedWeek);
        localStorage.setItem('nebula-pop-quest-chain', JSON.stringify(this.chain));
    }

    // --- AI QUEST GENERATION ---
    private checkAndRefresh() {
        const now = new Date();
        const todayKey = now.toDateString();
        
        // Calculate week key (year + week number)
        const weekKey = this.getWeekKey(now);
        
        // Refresh Dailies
        if (this.lastGeneratedDay !== todayKey) {
            // Remove old dailies
            this.quests = this.quests.filter(q => q.category !== 'DAILY');
            
            // Generate 10-15 new dailies from templates
            const dailyCount = 10 + Math.floor(Math.random() * 6); // 10-15
            const newDailies = this.generateDailyQuests(dailyCount);
            this.quests.push(...newDailies);
            this.lastGeneratedDay = todayKey;
            
            this.sendNotification("New Quests Available!", "Your daily cosmic missions are ready.");
            this.notify();
        }

        // Refresh Weeklies
        if (this.lastGeneratedWeek !== weekKey) {
            // Remove old weeklies
            this.quests = this.quests.filter(q => q.category !== 'WEEKLY');
            
            // Generate 5-8 weekly missions
            const weeklyCount = 5 + Math.floor(Math.random() * 4); // 5-8
            const newWeeklies = this.generateWeeklyQuests(weeklyCount);
            this.quests.push(...newWeeklies);
            this.lastGeneratedWeek = weekKey;
            
            this.sendNotification("Weekly Quests Available!", "New weekly challenges await!");
            this.notify();
        }

        // Cleanup expired
        const timestamp = Date.now();
        this.quests = this.quests.filter(q => q.expiresAt > timestamp);
    }

    private getWeekKey(date: Date): string {
        const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = d.getUTCDay() || 7;
        d.setUTCDate(d.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
        const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
        return `${d.getUTCFullYear()}-W${weekNo}`;
    }

    private getStats() {
        return { winRate: 50, avgShots: 25 }; 
    }

    private generateDailyQuests(count: number): Quest[] {
        const stats = this.getStats();
        const generated: Quest[] = [];
        const usedTemplateIds = new Set<string>();
        
        // AI Logic Escalation
        const difficultyMod = stats.winRate > 60 ? 1.5 : stats.winRate < 40 ? 0.8 : 1.0;
        const isSniper = stats.avgShots > 0 && stats.avgShots < 25;
        const isStruggling = stats.winRate < 40;

        // Filter templates based on player stats
        let availableTemplates = [...DAILY_MISSION_TEMPLATES];
        
        // Adjust template selection based on player skill
        if (isStruggling) {
            // Prefer easier quests for struggling players
            availableTemplates = availableTemplates.filter(t => 
                t.rarity === Rarity.COMMON || 
                (t.rarity === Rarity.RARE && (t.type === 'POP_COLOR' || t.type === 'SCORE' || t.type === 'CLEAR_LEVEL'))
            );
        } else if (isSniper) {
            // Prefer skill-based quests for good players
            availableTemplates = availableTemplates.filter(t => 
                t.type === 'PERFECT_AIM' || 
                t.type === 'WIN_UNDER_SHOTS' || 
                t.type === 'COMBO' ||
                t.rarity === Rarity.EPIC ||
                t.rarity === Rarity.LEGENDARY
            );
        }

        // Shuffle templates
        const shuffled = [...availableTemplates].sort(() => Math.random() - 0.5);
        
        // Select templates ensuring variety
        const selectedTemplates: MissionTemplate[] = [];
        const typeCounts = new Map<QuestType, number>();
        const rarityCounts = new Map<Rarity, number>();
        
        for (const template of shuffled) {
            if (selectedTemplates.length >= count) break;
            
            // Ensure variety: max 3 of same type, max 5 of same rarity
            const typeCount = typeCounts.get(template.type) || 0;
            const rarityCount = rarityCounts.get(template.rarity) || 0;
            
            if (typeCount < 3 && rarityCount < 5 && !usedTemplateIds.has(template.id)) {
                selectedTemplates.push(template);
                usedTemplateIds.add(template.id);
                typeCounts.set(template.type, typeCount + 1);
                rarityCounts.set(template.rarity, rarityCount + 1);
            }
        }

        // If we don't have enough, fill with any remaining templates
        if (selectedTemplates.length < count) {
            for (const template of shuffled) {
                if (selectedTemplates.length >= count) break;
                if (!usedTemplateIds.has(template.id)) {
                    selectedTemplates.push(template);
                    usedTemplateIds.add(template.id);
                }
            }
        }

        // Generate quests from selected templates
        for (let i = 0; i < selectedTemplates.length && i < count; i++) {
            const template = selectedTemplates[i];
            const scaledTarget = Math.floor(template.baseTarget * difficultyMod);
            const scaledReward = Math.floor(template.baseReward * (1 + (difficultyMod - 1) * 0.3));
            
            // Handle special cases
            let meta = { ...template.meta };
            let description = template.description.replace('{target}', scaledTarget.toString());
            
            // Handle color-specific quests
            if (template.type === 'POP_COLOR' && !meta.color) {
                // Random color for generic color quests
                const color = COLORS[Math.floor(Math.random() * COLORS.length)];
                meta.color = color;
            }
            
            // Handle WIN_UNDER_SHOTS - scale limit based on player stats
            if (template.type === 'WIN_UNDER_SHOTS' && meta.limit) {
                const playerLimit = stats.avgShots > 0 ? Math.floor(stats.avgShots * 1.2) : meta.limit;
                meta.limit = Math.max(15, Math.min(meta.limit, playerLimit));
                description = description.replace('{target}', meta.limit.toString());
            }

            generated.push({
                id: `daily_${Date.now()}_${i}`,
                templateId: template.id,
                category: 'DAILY',
                title: template.title,
                description,
                type: template.type,
                targetValue: scaledTarget,
                currentValue: 0,
                reward: { type: 'COIN', value: scaledReward },
                rarity: template.rarity,
                expiresAt: new Date().setHours(23, 59, 59, 999) + 86400000,
                isClaimed: false,
                isNew: true,
                meta
            });
        }

        return generated;
    }

    private generateWeeklyQuests(count: number): Quest[] {
        const stats = this.getStats();
        const generated: Quest[] = [];
        const usedTemplateIds = new Set<string>();
        
        // Weekly quests are generally harder, so use a higher difficulty mod
        const difficultyMod = stats.winRate > 60 ? 1.3 : stats.winRate < 40 ? 0.9 : 1.0;

        // Shuffle weekly templates
        const shuffled = [...WEEKLY_MISSION_TEMPLATES].sort(() => Math.random() - 0.5);
        
        // Select templates ensuring variety
        const selectedTemplates: MissionTemplate[] = [];
        const typeCounts = new Map<QuestType, number>();
        
        for (const template of shuffled) {
            if (selectedTemplates.length >= count) break;
            
            const typeCount = typeCounts.get(template.type) || 0;
            
            if (typeCount < 2 && !usedTemplateIds.has(template.id)) {
                selectedTemplates.push(template);
                usedTemplateIds.add(template.id);
                typeCounts.set(template.type, typeCount + 1);
            }
        }

        // Generate quests from selected templates
        for (let i = 0; i < selectedTemplates.length && i < count; i++) {
            const template = selectedTemplates[i];
            const scaledTarget = Math.floor(template.baseTarget * difficultyMod);
            const scaledReward = Math.floor(template.baseReward * (1 + (difficultyMod - 1) * 0.2));
            
            let meta = { ...template.meta };
            let description = template.description.replace('{target}', scaledTarget.toString());
            
            // Handle color-specific quests
            if (template.type === 'POP_COLOR' && !meta.color) {
                const color = COLORS[Math.floor(Math.random() * COLORS.length)];
                meta.color = color;
            }
            
            // Handle WIN_UNDER_SHOTS
            if (template.type === 'WIN_UNDER_SHOTS' && meta.limit) {
                const playerLimit = stats.avgShots > 0 ? Math.floor(stats.avgShots * 1.1) : meta.limit;
                meta.limit = Math.max(15, Math.min(meta.limit, playerLimit));
                description = description.replace('{target}', meta.limit.toString());
            }

            // Weekly quests expire in 7 days
            const expiresAt = new Date();
            expiresAt.setDate(expiresAt.getDate() + 7);
            expiresAt.setHours(23, 59, 59, 999);

            generated.push({
                id: `weekly_${Date.now()}_${i}`,
                templateId: template.id,
                category: 'WEEKLY',
                title: template.title,
                description,
                type: template.type,
                targetValue: scaledTarget,
                currentValue: 0,
                reward: { type: 'COIN', value: scaledReward },
                rarity: template.rarity,
                expiresAt: expiresAt.getTime(),
                isClaimed: false,
                isNew: true,
                meta
            });
        }

        return generated;
    }

    private getColorName(color: BubbleColor): string {
        if (color === BubbleColor.RED) return "Red";
        if (color === BubbleColor.BLUE) return "Blue";
        if (color === BubbleColor.GREEN) return "Green";
        if (color === BubbleColor.YELLOW) return "Yellow";
        if (color === BubbleColor.PURPLE) return "Purple";
        if (color === BubbleColor.CYAN) return "Cyan";
        return "Colored";
    }

    private sendNotification(title: string, body: string) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, { body, icon: '/icon.png' });
        }
    }

    // --- TRACKING ---
    track(type: QuestType, amount: number = 1, meta?: any) {
        let dirty = false;
        
        this.quests.forEach(q => {
            if (q.isClaimed) return;
            if (q.type !== type) return;

            // Specific checks
            if (type === 'POP_COLOR' && q.meta?.color && meta?.color !== q.meta.color) {
                return;
            }
            
            // Check for powerup-specific quests
            if (type === 'USE_POWERUP' && q.meta?.powerupType && meta?.powerupType !== q.meta.powerupType) {
                return;
            }
            
            // Check for Shot Limit quests (AI Escalation)
            if (type === 'WIN_UNDER_SHOTS') {
                // amount passed here is `shotsTaken`
                // meta.limit is the threshold
                if (amount > q.meta.limit) return; // Failed constraint
                
                // If we are here, we passed the check, so increment progress by 1 (level cleared)
                amount = 1; 
            }

            if (q.currentValue < q.targetValue) {
                q.currentValue = Math.min(q.currentValue + amount, q.targetValue);
                dirty = true;
                
                if (q.currentValue >= q.targetValue) {
                    soundManager.playWin();
                }
            }
        });

        if (dirty) this.notify();
    }

    claim(questId: string): { reward: QuestReward, chainComplete: boolean } | null {
        const q = this.quests.find(x => x.id === questId);
        if (q && q.currentValue >= q.targetValue && !q.isClaimed) {
            q.isClaimed = true;
            
            // Update Chain
            this.chain.currentProgress++;
            let chainComplete = false;
            
            // Not completing/resetting chain here, just tracking. 
            // The UI will trigger the chain claim separately or we can trigger it automatically?
            // Let's allow UI to show "Ready to Claim" for the big chest.
            
            this.notify();
            return { reward: q.reward, chainComplete: this.chain.currentProgress >= this.chain.targetProgress };
        }
        return null;
    }
    
    // --- CHAIN SYSTEM ---
    getChainState(): QuestChain {
        return this.chain;
    }
    
    canClaimChainReward(): boolean {
        return this.chain.currentProgress >= this.chain.targetProgress;
    }
    
    claimChainReward(): QuestReward {
        if (!this.canClaimChainReward()) return { type: 'COIN', value: 0 };

        // Reset Chain
        this.chain.currentProgress -= this.chain.targetProgress; // Carry over excess?
        this.chain.totalCyclesCompleted++;
        this.notify();

        // Generate randomized powerup rewards (2-4 items)
        const rewardPowerups = this.generateRandomChainRewards();
        return {
            type: 'POWERUP_BUNDLE',
            powerups: rewardPowerups
        };
    }

    private generateRandomChainRewards(): { type: PowerupType; count: number }[] {
        const allPowerups: PowerupType[] = ['RAINBOW', 'BOMB', 'AIM_ASSIST', 'LIGHTNING', 'PUSH_BACK', 'FIREBALL', 'COLOR_MATCH'];

        // Weighted probabilities (higher = more common)
        const weights: Record<PowerupType, number> = {
            'BOMB': 25,        // Common
            'LIGHTNING': 25,   // Common
            'FIREBALL': 25,    // Common
            'AIM_ASSIST': 15,  // Uncommon
            'PUSH_BACK': 15,   // Uncommon
            'RAINBOW': 5,      // Rare
            'COLOR_MATCH': 5   // Rare
        };

        // Select 2-4 unique powerups (prefer variety, allow duplicates only for rare ones)
        const numRewards = Math.floor(Math.random() * 3) + 2; // 2-4 rewards
        const selectedPowerups: { type: PowerupType; count: number }[] = [];
        const usedTypes = new Set<PowerupType>();

        for (let i = 0; i < numRewards; i++) {
            let selectedType: PowerupType;
            let attempts = 0;

            do {
                // Weighted random selection
                const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
                let random = Math.random() * totalWeight;

                for (const [type, weight] of Object.entries(weights)) {
                    random -= weight;
                    if (random <= 0) {
                        selectedType = type as PowerupType;
                        break;
                    }
                }

                attempts++;
            } while (usedTypes.has(selectedType!) &&
                    !['RAINBOW', 'COLOR_MATCH'].includes(selectedType!) &&
                    attempts < 10); // Allow rare duplicates but avoid common ones

            if (selectedType!) {
                usedTypes.add(selectedType!);

                // Determine count (1-2, with 1 being more common)
                const count = Math.random() < 0.7 ? 1 : 2;

                selectedPowerups.push({
                    type: selectedType!,
                    count: count
                });
            }
        }

        return selectedPowerups;
    }

    getActiveQuests() {
        return this.quests;
    }

    hasUnclaimedRewards() {
        return this.quests.some(q => q.currentValue >= q.targetValue && !q.isClaimed) || this.canClaimChainReward();
    }
}

export const questManager = new QuestManager();
