
import { QuestType, Rarity, BubbleColor } from '../types';

export interface MissionTemplate {
    id: string;
    type: QuestType;
    title: string;
    description: string;
    baseTarget: number;
    rarity: Rarity;
    baseReward: number;
    category: 'DAILY' | 'WEEKLY';
    meta?: any;
}

// Helper to get color name
const getColorName = (color: BubbleColor): string => {
    if (color === BubbleColor.RED) return "Red";
    if (color === BubbleColor.BLUE) return "Blue";
    if (color === BubbleColor.GREEN) return "Green";
    if (color === BubbleColor.YELLOW) return "Yellow";
    if (color === BubbleColor.PURPLE) return "Purple";
    if (color === BubbleColor.CYAN) return "Cyan";
    return "Colored";
};

// DAILY MISSION TEMPLATES (~60 templates)
export const DAILY_MISSION_TEMPLATES: MissionTemplate[] = [
    // POP_COLOR - COMMON (15)
    { id: 'daily_color_red', type: 'POP_COLOR', title: 'Red Hunter', description: 'Pop {target} Red bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.RED } },
    { id: 'daily_color_blue', type: 'POP_COLOR', title: 'Blue Hunter', description: 'Pop {target} Blue bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.BLUE } },
    { id: 'daily_color_green', type: 'POP_COLOR', title: 'Green Hunter', description: 'Pop {target} Green bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.GREEN } },
    { id: 'daily_color_yellow', type: 'POP_COLOR', title: 'Yellow Hunter', description: 'Pop {target} Yellow bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.YELLOW } },
    { id: 'daily_color_purple', type: 'POP_COLOR', title: 'Purple Hunter', description: 'Pop {target} Purple bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.PURPLE } },
    { id: 'daily_color_cyan', type: 'POP_COLOR', title: 'Cyan Hunter', description: 'Pop {target} Cyan bubbles.', baseTarget: 25, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { color: BubbleColor.CYAN } },
    { id: 'daily_color_mixed_1', type: 'POP_COLOR', title: 'Color Collector', description: 'Pop {target} bubbles of any color.', baseTarget: 50, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY' },
    { id: 'daily_color_mixed_2', type: 'POP_COLOR', title: 'Bubble Popper', description: 'Pop {target} bubbles total.', baseTarget: 75, rarity: Rarity.COMMON, baseReward: 60, category: 'DAILY' },
    { id: 'daily_color_red_rare', type: 'POP_COLOR', title: 'Red Specialist', description: 'Pop {target} Red bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.RED } },
    { id: 'daily_color_blue_rare', type: 'POP_COLOR', title: 'Blue Specialist', description: 'Pop {target} Blue bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.BLUE } },
    { id: 'daily_color_green_rare', type: 'POP_COLOR', title: 'Green Specialist', description: 'Pop {target} Green bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.GREEN } },
    { id: 'daily_color_yellow_rare', type: 'POP_COLOR', title: 'Yellow Specialist', description: 'Pop {target} Yellow bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.YELLOW } },
    { id: 'daily_color_purple_rare', type: 'POP_COLOR', title: 'Purple Specialist', description: 'Pop {target} Purple bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.PURPLE } },
    { id: 'daily_color_cyan_rare', type: 'POP_COLOR', title: 'Cyan Specialist', description: 'Pop {target} Cyan bubbles.', baseTarget: 50, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { color: BubbleColor.CYAN } },
    { id: 'daily_color_master', type: 'POP_COLOR', title: 'Rainbow Master', description: 'Pop {target} bubbles of any color.', baseTarget: 100, rarity: Rarity.EPIC, baseReward: 125, category: 'DAILY' },

    // USE_POWERUP - COMMON/RARE (10)
    { id: 'daily_powerup_any', type: 'USE_POWERUP', title: 'Power User', description: 'Use {target} Powerups of any kind.', baseTarget: 3, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY' },
    { id: 'daily_powerup_rainbow', type: 'USE_POWERUP', title: 'Prismatic', description: 'Use {target} Rainbow Bubbles.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 45, category: 'DAILY', meta: { powerupType: 'RAINBOW' } },
    { id: 'daily_powerup_bomb', type: 'USE_POWERUP', title: 'Demolitionist', description: 'Use {target} Bombs.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 55, category: 'DAILY', meta: { powerupType: 'BOMB' } },
    { id: 'daily_powerup_lightning', type: 'USE_POWERUP', title: 'Zeus', description: 'Use {target} Lightning Bolts.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY', meta: { powerupType: 'LIGHTNING' } },
    { id: 'daily_powerup_fireball', type: 'USE_POWERUP', title: 'Pyromaniac', description: 'Use {target} Fireballs.', baseTarget: 2, rarity: Rarity.RARE, baseReward: 75, category: 'DAILY', meta: { powerupType: 'FIREBALL' } },
    { id: 'daily_powerup_push', type: 'USE_POWERUP', title: 'Grav-Lift User', description: 'Use {target} Grav-Lifts.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 45, category: 'DAILY', meta: { powerupType: 'PUSH_BACK' } },
    { id: 'daily_powerup_aim', type: 'USE_POWERUP', title: 'Laser Sight User', description: 'Use {target} Laser Sights.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 40, category: 'DAILY', meta: { powerupType: 'AIM_ASSIST' } },
    { id: 'daily_powerup_color_match', type: 'USE_POWERUP', title: 'Chameleon User', description: 'Use {target} Chameleons.', baseTarget: 2, rarity: Rarity.COMMON, baseReward: 48, category: 'DAILY', meta: { powerupType: 'COLOR_MATCH' } },
    { id: 'daily_powerup_mixed', type: 'USE_POWERUP', title: 'Powerup Collector', description: 'Use {target} different Powerups.', baseTarget: 4, rarity: Rarity.RARE, baseReward: 90, category: 'DAILY' },
    { id: 'daily_powerup_master', type: 'USE_POWERUP', title: 'Powerup Master', description: 'Use {target} Powerups total.', baseTarget: 8, rarity: Rarity.EPIC, baseReward: 150, category: 'DAILY' },

    // SCORE - COMMON/RARE (8)
    { id: 'daily_score_1', type: 'SCORE', title: 'Star Gatherer', description: 'Accumulate {target} points.', baseTarget: 2000, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY' },
    { id: 'daily_score_2', type: 'SCORE', title: 'Point Collector', description: 'Accumulate {target} points.', baseTarget: 3000, rarity: Rarity.COMMON, baseReward: 60, category: 'DAILY' },
    { id: 'daily_score_3', type: 'SCORE', title: 'High Scorer', description: 'Accumulate {target} points.', baseTarget: 5000, rarity: Rarity.RARE, baseReward: 100, category: 'DAILY' },
    { id: 'daily_score_4', type: 'SCORE', title: 'Score Champion', description: 'Accumulate {target} points.', baseTarget: 7500, rarity: Rarity.RARE, baseReward: 125, category: 'DAILY' },
    { id: 'daily_score_5', type: 'SCORE', title: 'Elite Scorer', description: 'Accumulate {target} points.', baseTarget: 10000, rarity: Rarity.EPIC, baseReward: 175, category: 'DAILY' },
    { id: 'daily_score_6', type: 'SCORE', title: 'Master Scorer', description: 'Accumulate {target} points.', baseTarget: 15000, rarity: Rarity.EPIC, baseReward: 225, category: 'DAILY' },
    { id: 'daily_score_7', type: 'SCORE', title: 'Legendary Scorer', description: 'Accumulate {target} points.', baseTarget: 20000, rarity: Rarity.LEGENDARY, baseReward: 300, category: 'DAILY' },
    { id: 'daily_score_8', type: 'SCORE', title: 'Cosmic Scorer', description: 'Accumulate {target} points.', baseTarget: 30000, rarity: Rarity.MYTHIC, baseReward: 400, category: 'DAILY' },

    // COMBO - RARE/EPIC (8)
    { id: 'daily_combo_1', type: 'COMBO', title: 'Combo Starter', description: 'Get {target} combos of 3+ bubbles.', baseTarget: 5, rarity: Rarity.COMMON, baseReward: 60, category: 'DAILY' },
    { id: 'daily_combo_2', type: 'COMBO', title: 'Combo Master', description: 'Get {target} combos of 5+ bubbles.', baseTarget: 3, rarity: Rarity.RARE, baseReward: 90, category: 'DAILY' },
    { id: 'daily_combo_3', type: 'COMBO', title: 'Combo Expert', description: 'Get {target} combos of 5+ bubbles.', baseTarget: 5, rarity: Rarity.RARE, baseReward: 110, category: 'DAILY' },
    { id: 'daily_combo_4', type: 'COMBO', title: 'Combo Legend', description: 'Get {target} combos of 7+ bubbles.', baseTarget: 3, rarity: Rarity.EPIC, baseReward: 150, category: 'DAILY' },
    { id: 'daily_combo_5', type: 'COMBO', title: 'Combo God', description: 'Get {target} combos of 7+ bubbles.', baseTarget: 5, rarity: Rarity.EPIC, baseReward: 200, category: 'DAILY' },
    { id: 'daily_combo_6', type: 'COMBO', title: 'Chain Master', description: 'Get {target} combos of 10+ bubbles.', baseTarget: 2, rarity: Rarity.LEGENDARY, baseReward: 250, category: 'DAILY' },
    { id: 'daily_combo_7', type: 'COMBO', title: 'Unstoppable', description: 'Get {target} combos of 10+ bubbles.', baseTarget: 3, rarity: Rarity.LEGENDARY, baseReward: 300, category: 'DAILY' },
    { id: 'daily_combo_8', type: 'COMBO', title: 'Combo Perfectionist', description: 'Get {target} combos of 15+ bubbles.', baseTarget: 1, rarity: Rarity.MYTHIC, baseReward: 400, category: 'DAILY' },

    // CLEAR_LEVEL - COMMON/RARE (6)
    { id: 'daily_clear_1', type: 'CLEAR_LEVEL', title: 'Level Clearer', description: 'Clear {target} levels.', baseTarget: 3, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY' },
    { id: 'daily_clear_2', type: 'CLEAR_LEVEL', title: 'Progress Maker', description: 'Clear {target} levels.', baseTarget: 5, rarity: Rarity.COMMON, baseReward: 75, category: 'DAILY' },
    { id: 'daily_clear_3', type: 'CLEAR_LEVEL', title: 'Level Master', description: 'Clear {target} levels.', baseTarget: 7, rarity: Rarity.RARE, baseReward: 110, category: 'DAILY' },
    { id: 'daily_clear_4', type: 'CLEAR_LEVEL', title: 'Level Expert', description: 'Clear {target} levels.', baseTarget: 10, rarity: Rarity.RARE, baseReward: 150, category: 'DAILY' },
    { id: 'daily_clear_5', type: 'CLEAR_LEVEL', title: 'Level Champion', description: 'Clear {target} levels.', baseTarget: 15, rarity: Rarity.EPIC, baseReward: 225, category: 'DAILY' },
    { id: 'daily_clear_6', type: 'CLEAR_LEVEL', title: 'Level Legend', description: 'Clear {target} levels.', baseTarget: 20, rarity: Rarity.EPIC, baseReward: 300, category: 'DAILY' },

    // PERFECT_AIM - RARE/EPIC (5)
    { id: 'daily_perfect_1', type: 'PERFECT_AIM', title: 'Sharpshooter', description: 'Get a streak of {target} hits without missing.', baseTarget: 3, rarity: Rarity.RARE, baseReward: 100, category: 'DAILY' },
    { id: 'daily_perfect_2', type: 'PERFECT_AIM', title: 'Precision Master', description: 'Get a streak of {target} hits without missing.', baseTarget: 5, rarity: Rarity.EPIC, baseReward: 175, category: 'DAILY' },
    { id: 'daily_perfect_3', type: 'PERFECT_AIM', title: 'Perfect Aim', description: 'Get a streak of {target} hits without missing.', baseTarget: 7, rarity: Rarity.EPIC, baseReward: 225, category: 'DAILY' },
    { id: 'daily_perfect_4', type: 'PERFECT_AIM', title: 'Flawless', description: 'Get a streak of {target} hits without missing.', baseTarget: 10, rarity: Rarity.LEGENDARY, baseReward: 300, category: 'DAILY' },
    { id: 'daily_perfect_5', type: 'PERFECT_AIM', title: 'Impossible Shot', description: 'Get a streak of {target} hits without missing.', baseTarget: 15, rarity: Rarity.MYTHIC, baseReward: 400, category: 'DAILY' },

    // WIN_UNDER_SHOTS - EPIC/LEGENDARY (4)
    { id: 'daily_shots_1', type: 'WIN_UNDER_SHOTS', title: 'Efficient Clear', description: 'Win a level using under {target} shots.', baseTarget: 30, rarity: Rarity.RARE, baseReward: 125, category: 'DAILY', meta: { limit: 30 } },
    { id: 'daily_shots_2', type: 'WIN_UNDER_SHOTS', title: 'Precision Strike', description: 'Win a level using under {target} shots.', baseTarget: 25, rarity: Rarity.EPIC, baseReward: 200, category: 'DAILY', meta: { limit: 25 } },
    { id: 'daily_shots_3', type: 'WIN_UNDER_SHOTS', title: 'Sniper Elite', description: 'Win a level using under {target} shots.', baseTarget: 20, rarity: Rarity.LEGENDARY, baseReward: 300, category: 'DAILY', meta: { limit: 20 } },
    { id: 'daily_shots_4', type: 'WIN_UNDER_SHOTS', title: 'One Shot Wonder', description: 'Win a level using under {target} shots.', baseTarget: 15, rarity: Rarity.MYTHIC, baseReward: 400, category: 'DAILY', meta: { limit: 15 } },

    // PLAY_TIME - COMMON (4)
    { id: 'daily_time_1', type: 'PLAY_TIME', title: 'Quick Session', description: 'Play for {target} minutes.', baseTarget: 5, rarity: Rarity.COMMON, baseReward: 50, category: 'DAILY' },
    { id: 'daily_time_2', type: 'PLAY_TIME', title: 'Dedicated Player', description: 'Play for {target} minutes.', baseTarget: 10, rarity: Rarity.COMMON, baseReward: 75, category: 'DAILY' },
    { id: 'daily_time_3', type: 'PLAY_TIME', title: 'Long Session', description: 'Play for {target} minutes.', baseTarget: 15, rarity: Rarity.RARE, baseReward: 100, category: 'DAILY' },
    { id: 'daily_time_4', type: 'PLAY_TIME', title: 'Marathon', description: 'Play for {target} minutes.', baseTarget: 30, rarity: Rarity.EPIC, baseReward: 175, category: 'DAILY' },
];

// WEEKLY MISSION TEMPLATES (~40 templates)
export const WEEKLY_MISSION_TEMPLATES: MissionTemplate[] = [
    // POP_COLOR - RARE/EPIC (8)
    { id: 'weekly_color_master', type: 'POP_COLOR', title: 'Color Master', description: 'Pop {target} bubbles of any color.', baseTarget: 500, rarity: Rarity.RARE, baseReward: 325, category: 'WEEKLY' },
    { id: 'weekly_color_red', type: 'POP_COLOR', title: 'Red Dominator', description: 'Pop {target} Red bubbles.', baseTarget: 200, rarity: Rarity.RARE, baseReward: 260, category: 'WEEKLY', meta: { color: BubbleColor.RED } },
    { id: 'weekly_color_blue', type: 'POP_COLOR', title: 'Blue Dominator', description: 'Pop {target} Blue bubbles.', baseTarget: 200, rarity: Rarity.RARE, baseReward: 260, category: 'WEEKLY', meta: { color: BubbleColor.BLUE } },
    { id: 'weekly_color_green', type: 'POP_COLOR', title: 'Green Dominator', description: 'Pop {target} Green bubbles.', baseTarget: 200, rarity: Rarity.RARE, baseReward: 260, category: 'WEEKLY', meta: { color: BubbleColor.GREEN } },
    { id: 'weekly_color_rainbow', type: 'POP_COLOR', title: 'Rainbow Destroyer', description: 'Pop {target} bubbles total.', baseTarget: 1000, rarity: Rarity.EPIC, baseReward: 530, category: 'WEEKLY' },
    { id: 'weekly_color_all', type: 'POP_COLOR', title: 'Complete Spectrum', description: 'Pop {target} bubbles of each color.', baseTarget: 150, rarity: Rarity.EPIC, baseReward: 470, category: 'WEEKLY' },
    { id: 'weekly_color_legend', type: 'POP_COLOR', title: 'Color Legend', description: 'Pop {target} bubbles of any color.', baseTarget: 2000, rarity: Rarity.LEGENDARY, baseReward: 800, category: 'WEEKLY' },
    { id: 'weekly_color_mythic', type: 'POP_COLOR', title: 'Color God', description: 'Pop {target} bubbles total.', baseTarget: 5000, rarity: Rarity.MYTHIC, baseReward: 1400, category: 'WEEKLY' },

    // USE_POWERUP - RARE/EPIC (6)
    { id: 'weekly_powerup_master', type: 'USE_POWERUP', title: 'Powerup Master', description: 'Use {target} Powerups of any kind.', baseTarget: 25, rarity: Rarity.RARE, baseReward: 390, category: 'WEEKLY' },
    { id: 'weekly_powerup_rainbow', type: 'USE_POWERUP', title: 'Prismatic Master', description: 'Use {target} Rainbow Bubbles.', baseTarget: 15, rarity: Rarity.RARE, baseReward: 325, category: 'WEEKLY', meta: { powerupType: 'RAINBOW' } },
    { id: 'weekly_powerup_bomb', type: 'USE_POWERUP', title: 'Bomb Specialist', description: 'Use {target} Bombs.', baseTarget: 15, rarity: Rarity.RARE, baseReward: 358, category: 'WEEKLY', meta: { powerupType: 'BOMB' } },
    { id: 'weekly_powerup_all', type: 'USE_POWERUP', title: 'Powerup Collector', description: 'Use {target} different Powerup types.', baseTarget: 20, rarity: Rarity.EPIC, baseReward: 530, category: 'WEEKLY' },
    { id: 'weekly_powerup_legend', type: 'USE_POWERUP', title: 'Powerup Legend', description: 'Use {target} Powerups total.', baseTarget: 50, rarity: Rarity.LEGENDARY, baseReward: 800, category: 'WEEKLY' },
    { id: 'weekly_powerup_mythic', type: 'USE_POWERUP', title: 'Powerup God', description: 'Use {target} Powerups total.', baseTarget: 100, rarity: Rarity.MYTHIC, baseReward: 1400, category: 'WEEKLY' },

    // SCORE - EPIC/LEGENDARY (6)
    { id: 'weekly_score_1', type: 'SCORE', title: 'Weekly Scorer', description: 'Accumulate {target} points.', baseTarget: 50000, rarity: Rarity.RARE, baseReward: 390, category: 'WEEKLY' },
    { id: 'weekly_score_2', type: 'SCORE', title: 'Elite Scorer', description: 'Accumulate {target} points.', baseTarget: 100000, rarity: Rarity.EPIC, baseReward: 650, category: 'WEEKLY' },
    { id: 'weekly_score_3', type: 'SCORE', title: 'Master Scorer', description: 'Accumulate {target} points.', baseTarget: 200000, rarity: Rarity.EPIC, baseReward: 1000, category: 'WEEKLY' },
    { id: 'weekly_score_4', type: 'SCORE', title: 'Legendary Scorer', description: 'Accumulate {target} points.', baseTarget: 500000, rarity: Rarity.LEGENDARY, baseReward: 1330, category: 'WEEKLY' },
    { id: 'weekly_score_5', type: 'SCORE', title: 'Cosmic Scorer', description: 'Accumulate {target} points.', baseTarget: 1000000, rarity: Rarity.LEGENDARY, baseReward: 2000, category: 'WEEKLY' },
    { id: 'weekly_score_6', type: 'SCORE', title: 'Universal Scorer', description: 'Accumulate {target} points.', baseTarget: 2000000, rarity: Rarity.MYTHIC, baseReward: 3500, category: 'WEEKLY' },

    // COMBO - EPIC/LEGENDARY (6)
    { id: 'weekly_combo_1', type: 'COMBO', title: 'Combo Weekly', description: 'Get {target} combos of 5+ bubbles.', baseTarget: 20, rarity: Rarity.RARE, baseReward: 390, category: 'WEEKLY' },
    { id: 'weekly_combo_2', type: 'COMBO', title: 'Combo Expert', description: 'Get {target} combos of 7+ bubbles.', baseTarget: 15, rarity: Rarity.EPIC, baseReward: 600, category: 'WEEKLY' },
    { id: 'weekly_combo_3', type: 'COMBO', title: 'Combo Master', description: 'Get {target} combos of 10+ bubbles.', baseTarget: 10, rarity: Rarity.EPIC, baseReward: 800, category: 'WEEKLY' },
    { id: 'weekly_combo_4', type: 'COMBO', title: 'Combo Legend', description: 'Get {target} combos of 15+ bubbles.', baseTarget: 5, rarity: Rarity.LEGENDARY, baseReward: 1200, category: 'WEEKLY' },
    { id: 'weekly_combo_5', type: 'COMBO', title: 'Combo God', description: 'Get {target} combos of 20+ bubbles.', baseTarget: 3, rarity: Rarity.LEGENDARY, baseReward: 1670, category: 'WEEKLY' },
    { id: 'weekly_combo_6', type: 'COMBO', title: 'Combo Perfectionist', description: 'Get {target} combos of 25+ bubbles.', baseTarget: 1, rarity: Rarity.MYTHIC, baseReward: 2800, category: 'WEEKLY' },

    // CLEAR_LEVEL - RARE/EPIC (5)
    { id: 'weekly_clear_1', type: 'CLEAR_LEVEL', title: 'Weekly Progress', description: 'Clear {target} levels.', baseTarget: 30, rarity: Rarity.RARE, baseReward: 455, category: 'WEEKLY' },
    { id: 'weekly_clear_2', type: 'CLEAR_LEVEL', title: 'Level Master', description: 'Clear {target} levels.', baseTarget: 50, rarity: Rarity.EPIC, baseReward: 800, category: 'WEEKLY' },
    { id: 'weekly_clear_3', type: 'CLEAR_LEVEL', title: 'Level Expert', description: 'Clear {target} levels.', baseTarget: 75, rarity: Rarity.EPIC, baseReward: 1200, category: 'WEEKLY' },
    { id: 'weekly_clear_4', type: 'CLEAR_LEVEL', title: 'Level Legend', description: 'Clear {target} levels.', baseTarget: 100, rarity: Rarity.LEGENDARY, baseReward: 1670, category: 'WEEKLY' },
    { id: 'weekly_clear_5', type: 'CLEAR_LEVEL', title: 'Level God', description: 'Clear {target} levels.', baseTarget: 150, rarity: Rarity.MYTHIC, baseReward: 2800, category: 'WEEKLY' },

    // PERFECT_AIM - EPIC/LEGENDARY (4)
    { id: 'weekly_perfect_1', type: 'PERFECT_AIM', title: 'Perfect Weekly', description: 'Get {target} streaks of 5+ hits without missing.', baseTarget: 10, rarity: Rarity.EPIC, baseReward: 650, category: 'WEEKLY' },
    { id: 'weekly_perfect_2', type: 'PERFECT_AIM', title: 'Precision Master', description: 'Get {target} streaks of 10+ hits without missing.', baseTarget: 5, rarity: Rarity.LEGENDARY, baseReward: 1200, category: 'WEEKLY' },
    { id: 'weekly_perfect_3', type: 'PERFECT_AIM', title: 'Flawless Master', description: 'Get {target} streaks of 15+ hits without missing.', baseTarget: 3, rarity: Rarity.LEGENDARY, baseReward: 1670, category: 'WEEKLY' },
    { id: 'weekly_perfect_4', type: 'PERFECT_AIM', title: 'Impossible Master', description: 'Get {target} streaks of 20+ hits without missing.', baseTarget: 1, rarity: Rarity.MYTHIC, baseReward: 2800, category: 'WEEKLY' },

    // WIN_UNDER_SHOTS - LEGENDARY/MYTHIC (3)
    { id: 'weekly_shots_1', type: 'WIN_UNDER_SHOTS', title: 'Efficiency Master', description: 'Win {target} levels using under 25 shots each.', baseTarget: 5, rarity: Rarity.EPIC, baseReward: 800, category: 'WEEKLY', meta: { limit: 25 } },
    { id: 'weekly_shots_2', type: 'WIN_UNDER_SHOTS', title: 'Sniper Master', description: 'Win {target} levels using under 20 shots each.', baseTarget: 3, rarity: Rarity.LEGENDARY, baseReward: 1330, category: 'WEEKLY', meta: { limit: 20 } },
    { id: 'weekly_shots_3', type: 'WIN_UNDER_SHOTS', title: 'One Shot Master', description: 'Win {target} levels using under 15 shots each.', baseTarget: 1, rarity: Rarity.MYTHIC, baseReward: 2800, category: 'WEEKLY', meta: { limit: 15 } },

    // PLAY_TIME - RARE/EPIC (2)
    { id: 'weekly_time_1', type: 'PLAY_TIME', title: 'Dedicated Player', description: 'Play for {target} minutes this week.', baseTarget: 60, rarity: Rarity.RARE, baseReward: 520, category: 'WEEKLY' },
    { id: 'weekly_time_2', type: 'PLAY_TIME', title: 'Marathon Runner', description: 'Play for {target} minutes this week.', baseTarget: 120, rarity: Rarity.EPIC, baseReward: 1000, category: 'WEEKLY' },
];

// All templates combined
export const ALL_MISSION_TEMPLATES: MissionTemplate[] = [
    ...DAILY_MISSION_TEMPLATES,
    ...WEEKLY_MISSION_TEMPLATES
];
