
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { SkillNode, SkillStats } from '../types';
import { SKILL_TREE_NODES } from '../data/SkillTreeData';

interface SkillState {
    unlockedNodeIds: string[];
    essence: number;
    totalPops: number;
    skillPoints: number;
    stats: SkillStats;

    addEssence: (amount: number) => void;
    addPops: (amount: number) => void;
    unlockNode: (nodeId: string) => boolean;
    respec: () => void;
    getCanUnlock: (nodeId: string) => { allowed: boolean; reason?: string };
}

const DEFAULT_STATS: SkillStats = {
    aimLength: 1.0,
    projectileSpeed: 1.0,
    bounceCount: 1,
    hitboxRadius: 1.0,
    powerupSpawnRate: 1.0,
    explosionRadius: 1.0,
    volatileChance: 0,
    timeSlowFactor: 0,
    swapperChance: 0,
    comboWindow: 1.0,
    comboMultiplier: 1.0,
    essenceGain: 1.0,
    skillPointDropChance: 0
};

export const useSkillStore = create<SkillState>()(
    persist(
        (set, get) => ({
            unlockedNodeIds: ['CORE'],
            essence: 100, // Start with some essence for testing
            totalPops: 0,
            skillPoints: 0,
            stats: DEFAULT_STATS,

            addEssence: (amount) => set((state) => ({ essence: state.essence + amount })),

            addPops: (amount) => set((state) => {
                const newTotal = state.totalPops + amount;
                const oldPoints = Math.floor(state.totalPops / 5000);
                const newPoints = Math.floor(newTotal / 5000);
                const pointGain = Math.max(0, newPoints - oldPoints);

                return {
                    totalPops: newTotal,
                    skillPoints: state.skillPoints + pointGain
                };
            }),

            getCanUnlock: (nodeId) => {
                const state = get();
                if (state.unlockedNodeIds.includes(nodeId)) return { allowed: false, reason: 'Already Unlocked' };

                const node = SKILL_TREE_NODES.find(n => n.id === nodeId);
                if (!node) return { allowed: false, reason: 'Invalid Node' };

                if (state.essence < node.cost) return { allowed: false, reason: `Need ${node.cost} Essence` };
                if (state.skillPoints < node.reqPoints) return { allowed: false, reason: `Need ${node.reqPoints} Skill Points` };

                const hasParentUnlocked = node.parentIds.some(pid => state.unlockedNodeIds.includes(pid));
                if (!hasParentUnlocked) return { allowed: false, reason: 'Parent Locked' };

                return { allowed: true };
            },

            unlockNode: (nodeId) => {
                const check = get().getCanUnlock(nodeId);
                if (!check.allowed) return false;

                const node = SKILL_TREE_NODES.find(n => n.id === nodeId)!;

                set((state) => {
                    const newUnlocked = [...state.unlockedNodeIds, nodeId];

                    const newStats = { ...DEFAULT_STATS };
                    newUnlocked.forEach(id => {
                        const n = SKILL_TREE_NODES.find(x => x.id === id);
                        if (n) {
                            if (n.effect.op === 'ADD') {
                                (newStats as any)[n.effect.stat] += n.effect.value;
                            } else {
                                (newStats as any)[n.effect.stat] *= (1 + n.effect.value);
                            }
                        }
                    });

                    return {
                        unlockedNodeIds: newUnlocked,
                        essence: state.essence - node.cost,
                        skillPoints: state.skillPoints - node.reqPoints,
                        stats: newStats
                    };
                });
                return true;
            },

            respec: () => {
                set((state) => {
                    let essenceRefund = 0;
                    let spRefund = 0;
                    state.unlockedNodeIds.forEach(id => {
                        if (id === 'CORE') return;
                        const n = SKILL_TREE_NODES.find(x => x.id === id);
                        if (n) {
                            essenceRefund += Math.floor(n.cost * 0.5);
                            spRefund += n.reqPoints;
                        }
                    });

                    return {
                        unlockedNodeIds: ['CORE'],
                        stats: DEFAULT_STATS,
                        essence: state.essence + essenceRefund,
                        skillPoints: state.skillPoints + spRefund
                    };
                });
            }
        }),
        {
            name: 'nebula-ascendancy-storage',
            storage: createJSONStorage(() => localStorage)
        }
    )
);
