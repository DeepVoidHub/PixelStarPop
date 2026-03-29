
import { MapQuest, MapQuestType } from '../types';
import { getLevelPosition } from './MapGen';

export const generateDailyMapQuests = (currentMaxLevel: number): MapQuest[] => {
    const quests: MapQuest[] = [];
    const now = new Date();
    const dateSeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    
    // Simple deterministic random
    const seededRandom = (offset: number) => {
        const x = Math.sin(dateSeed + offset) * 10000;
        return x - Math.floor(x);
    };

    // Quest 1: Short Reach (5-10 levels ahead)
    const q1Levels = Math.floor(seededRandom(1) * 5) + 5;
    const q1Target = currentMaxLevel + q1Levels;
    const pos1 = getLevelPosition(q1Target);
    
    quests.push({
        id: `dq_${dateSeed}_1`,
        type: 'REACH_LEVEL',
        targetLevel: q1Target,
        description: `Reach Level ${q1Target}`,
        isCompleted: false,
        reward: 100,
        x: pos1.x,
        y: pos1.y
    });

    // Quest 2: Boss Hunt (Next Boss Level)
    // Find next multiple of 50
    const nextBoss = Math.ceil((currentMaxLevel + 1) / 50) * 50;
    const q2Target = nextBoss;
    const pos2 = getLevelPosition(q2Target);

    quests.push({
        id: `dq_${dateSeed}_2`,
        type: 'CLEAR_BOSS',
        targetLevel: q2Target,
        description: `Defeat Boss at Level ${q2Target}`,
        isCompleted: false,
        reward: 300,
        x: pos2.x,
        y: pos2.y
    });

    // Quest 3: Long Reach (20-30 levels ahead)
    const q3Levels = Math.floor(seededRandom(3) * 10) + 20;
    const q3Target = currentMaxLevel + q3Levels;
    const pos3 = getLevelPosition(q3Target);

    quests.push({
        id: `dq_${dateSeed}_3`,
        type: 'EXPLORE_BIOME',
        targetLevel: q3Target,
        description: `Scout Level ${q3Target}`,
        isCompleted: false,
        reward: 200,
        x: pos3.x,
        y: pos3.y
    });

    return quests;
};
