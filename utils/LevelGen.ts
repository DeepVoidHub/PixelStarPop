
import { BubbleColor, BubbleType, LevelConfig, LevelTheme, PowerupType, WorldType, SpecialMechanic, BubbleShape } from '../types';
import { COLORS, GRID_COLS, OBSTACLE_CONFIG } from '../constants';
import { generateWorldPattern, getWorldConfig } from './SeasonalGen';


// Linear Congruential Generator for deterministic seeded randomness
class LCGRandom {
    private seed: number;

    constructor(seed: number) {
        this.seed = seed;
    }

    // Returns float between 0 and 1
    next(): number {
        this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
        return this.seed / 4294967296;
    }

    // Returns integer between min (inclusive) and max (exclusive)
    range(min: number, max: number): number {
        return Math.floor(this.next() * (max - min) + min);
    }

    // Returns boolean based on probability 0-1
    chance(probability: number): boolean {
        return this.next() < probability;
    }
}


export const generateLevel = (levelNumber: number, difficultyMultiplier: number = 1.0, worldType: WorldType = 'NEBULA_PRIME', specialMechanic?: SpecialMechanic): LevelConfig => {
    // 1. Initialize Seed based on level
    const seed = levelNumber * 982451653 + 12345;
    const rng = new LCGRandom(seed);

    // 2. Get World Config
    const worldConfig = getWorldConfig(worldType);
    const theme = worldConfig.theme;

    let availableColors = [...worldConfig.colors];



    // SPECIAL MECHANIC: ORBITING_WHEEL - Limit to 2 colors
    if (specialMechanic === SpecialMechanic.ORBITING_WHEEL) {
        availableColors = availableColors.slice(0, 2);
    }

    // Early level color limiting (for easier gameplay)
    const isEarlyLevel = levelNumber <= 15;
    let limitedColorsForGeneration: BubbleColor[] | undefined = undefined;
    if (isEarlyLevel) {
        if (levelNumber <= 5) {
            // Levels 1-5: Use 2-3 colors
            availableColors = availableColors.slice(0, 3);
            limitedColorsForGeneration = availableColors;
        } else if (levelNumber <= 10) {
            // Levels 6-10: Use 3-4 colors
            availableColors = availableColors.slice(0, 4);
            limitedColorsForGeneration = availableColors;
        } else {
            // Levels 11-15: Use 4-5 colors
            availableColors = availableColors.slice(0, 5);
            limitedColorsForGeneration = availableColors;
        }
    }

    // SPECIAL MECHANIC: Update limitedColorsForGeneration for ORBITING_WHEEL
    if (specialMechanic === SpecialMechanic.ORBITING_WHEEL) {
        limitedColorsForGeneration = availableColors;
    }

    // 3. Determine Grid Dimensions
    const baseRows = Math.min(18, 5 + Math.floor(levelNumber / 25));
    const effectiveRows = Math.max(5, Math.floor(baseRows * (difficultyMultiplier > 0.8 ? 1 : 0.9)));

    // 4. Generate Grid Pattern (pass RNG for deterministic patterns and limited colors for early levels)
    const proceduralMap = generateWorldPattern(worldType, levelNumber, effectiveRows, GRID_COLS, rng, limitedColorsForGeneration);

    let grid: { r: number, c: number, color: BubbleColor, type: BubbleType, heldItem?: PowerupType, shape?: BubbleShape, isBomb?: boolean, shieldHits?: number, maxShieldHits?: number }[] = [];

    // 5. Place Obstacles & Powerups
    const allowStone = levelNumber >= OBSTACLE_CONFIG.STONE_START_LEVEL || worldType === 'LAVA_JUNGLE';
    const allowIce = levelNumber >= OBSTACLE_CONFIG.ICE_START_LEVEL || worldType === 'NEON_CITY';
    const allowIron = levelNumber >= OBSTACLE_CONFIG.IRON_START_LEVEL;

    const obstacleChance = Math.min(0.15, (levelNumber * 0.002)) * difficultyMultiplier;

    // Balancing Algo: Power-ups spawn 20% more in hard levels
    let basePowerupChance = 0.03;
    if (difficultyMultiplier >= 0.9) {
        basePowerupChance *= 1.25;
    }
    if (worldType === 'NEON_CITY') basePowerupChance *= 1.5;

    for (let r = 0; r < effectiveRows; r++) {
        const colsInRow = GRID_COLS - (r % 2);
        for (let c = 0; c < colsInRow; c++) {
            const baseColor = proceduralMap[r][c];
            if (!baseColor) continue;

            let type = BubbleType.NORMAL;
            const color = rng.chance(0.95) ? baseColor : availableColors[rng.range(0, availableColors.length)];
            let heldItem: PowerupType | undefined;

            if (rng.chance(obstacleChance)) {
                const roll = rng.next();
                if (allowIron && roll < 0.2) type = BubbleType.IRON;
                else if (allowStone && roll < 0.6) type = BubbleType.STONE;
                else if (allowIce) type = BubbleType.ICE;
            }

            // Powerup Spawning
            if (type === BubbleType.NORMAL && rng.chance(basePowerupChance)) {
                const roll = rng.next();
                if (roll < 0.25) heldItem = 'BOMB';
                else if (roll < 0.5) heldItem = 'LIGHTNING';
                else if (roll < 0.75) heldItem = 'FIREBALL';
                else heldItem = 'RAINBOW';
            }

            if (r < 2 && type === BubbleType.IRON) type = BubbleType.NORMAL;

            const bubbleData: { r: number, c: number, color: BubbleColor, type: BubbleType, heldItem?: PowerupType, shape?: BubbleShape, isBomb?: boolean, shieldHits?: number, maxShieldHits?: number } = { r, c, color, type, heldItem };

            // Apply special mechanics during generation
            if (specialMechanic === SpecialMechanic.CHAIN_BOMBS && rng.chance(0.2)) {
                bubbleData.isBomb = true;
            }

            if (specialMechanic === SpecialMechanic.SHIELD_BUBBLES && rng.chance(0.15)) {
                bubbleData.shieldHits = 0;
                bubbleData.maxShieldHits = 2;
            }

            grid.push(bubbleData);
        }
    }

    // 5.5. Shape Pattern Generation (for SHAPE_BUBBLES special mechanic)

    // 6. Connectivity Check (Pruning) - Ensure all bubbles connect to top row
    if (true) {
        const attached = new Set<string>();
        const topRowBubbles = grid.filter(b => b.r === 0);

        // Ensure top row has at least some bubbles for connectivity
        if (topRowBubbles.length === 0 && effectiveRows > 0) {
            // Fallback: add bubbles to top row if completely empty
            const colsInTopRow = GRID_COLS - (0 % 2);
            for (let c = 0; c < colsInTopRow; c++) {
                grid.push({
                    r: 0,
                    c,
                    color: availableColors[rng.range(0, availableColors.length)],
                    type: BubbleType.NORMAL
                });
            }
        }

        // Start connectivity check from all top row bubbles
        const queue = grid.filter(b => b.r === 0);
        queue.forEach(b => attached.add(`${b.r},${b.c}`));

        let head = 0;
        while (head < queue.length) {
            const curr = queue[head++];
            const neighbors = getNeighbors(curr.r, curr.c);

            for (const n of neighbors) {
                const key = `${n.r},${n.c}`;
                if (!attached.has(key)) {
                    const neighborBubble = grid.find(b => b.r === n.r && b.c === n.c);
                    if (neighborBubble) {
                        attached.add(key);
                        queue.push(neighborBubble);
                    }
                }
            }
        }

        // Remove all bubbles that aren't connected to the top row
        grid = grid.filter(b => attached.has(`${b.r},${b.c}`));

        // Safety fallback
        if (grid.length === 0) {
            for (let c = 0; c < GRID_COLS; c++) {
                grid.push({
                    r: 0,
                    c,
                    color: availableColors[rng.range(0, availableColors.length)],
                    type: BubbleType.NORMAL
                });
            }
        }

        // Early level minimum bubble count enforcement (20-30 bubbles)
        if (isEarlyLevel && grid.length < 20) {
            const targetBubbles = 25; // Target middle of 20-30 range
            const maxBubbles = 30;

            // Create a set of existing bubble positions for quick lookup
            const existingPositions = new Set<string>();
            grid.forEach(b => existingPositions.add(`${b.r},${b.c}`));

            // Get all connected positions (all positions that could connect to existing grid)
            const connectedPositions = new Set<string>();
            grid.forEach(b => {
                const neighbors = getNeighbors(b.r, b.c);
                neighbors.forEach(n => {
                    if (n.r >= 0 && n.r < effectiveRows && n.c >= 0 && n.c < (GRID_COLS - (n.r % 2))) {
                        const key = `${n.r},${n.c}`;
                        if (!existingPositions.has(key)) {
                            connectedPositions.add(key);
                        }
                    }
                });
            });

            // Convert to array and shuffle to add randomness
            const positionsToFill = Array.from(connectedPositions).sort(() => rng.next() - 0.5);

            // Add bubbles until we reach target or run out of positions
            let bubblesAdded = 0;
            for (const posKey of positionsToFill) {
                if (grid.length >= targetBubbles) break;

                const [r, c] = posKey.split(',').map(Number);

                // Verify this position is still valid and connectable
                const neighbors = getNeighbors(r, c);
                const hasNeighbor = neighbors.some(n => existingPositions.has(`${n.r},${n.c}`));

                if (hasNeighbor) {
                    grid.push({
                        r,
                        c,
                        color: availableColors[rng.range(0, availableColors.length)],
                        type: BubbleType.NORMAL
                    });
                    existingPositions.add(posKey);
                    bubblesAdded++;
                }
            }

            // If we still don't have enough, add to top row
            if (grid.length < 20 && effectiveRows > 0) {
                const colsInTopRow = GRID_COLS - (0 % 2);
                for (let c = 0; c < colsInTopRow && grid.length < maxBubbles; c++) {
                    const key = `0,${c}`;
                    if (!existingPositions.has(key)) {
                        grid.push({
                            r: 0,
                            c,
                            color: availableColors[rng.range(0, availableColors.length)],
                            type: BubbleType.NORMAL
                        });
                        existingPositions.add(key);
                    }
                }
            }
        }
    }

    // MODIFIER: Grid Scale
    const scale = 1.0;

    return {
        rows: effectiveRows,
        cols: GRID_COLS,
        bubbles: grid,
        theme,
        availableColors,
        difficultyMultiplier,
        worldType,
        gridScale: scale,
        specialMechanic: specialMechanic
    };
};

const getNeighbors = (r: number, c: number) => {
    const directions = r % 2 === 0
        ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
        : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];

    return directions.map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
};
