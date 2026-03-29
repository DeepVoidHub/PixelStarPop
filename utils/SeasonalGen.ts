
import { WorldType, LevelTheme, BubbleColor, PhysicsModifiers } from '../types';
import { BubbleColor as C } from '../types';

// Simple pseudo-random noise generator (Simplex-ish behavior)
class SimpleNoise {
    private seed: number;

    constructor(seed: number = 0) {
        this.seed = seed;
    }

    // Returns -1 to 1
    noise2D(x: number, y: number): number {
        const n = Math.sin(x * 12.9898 + y * 78.233 + this.seed) * 43758.5453;
        return n - Math.floor(n);
    }
}

export interface WorldConfig {
    name: string;
    description: string;
    theme: LevelTheme;
    backgroundGradient: [string, string];
    colors: BubbleColor[];
    particleType: string;
    physics: PhysicsModifiers;
    unlockLevel: number;
}

export const WORLD_CONFIGS: Record<WorldType, WorldConfig> = {
    'NEBULA_PRIME': {
        name: "Galactic Core",
        description: "The standard sector. Balanced physics and classic nebulas.",
        theme: 'Space',
        backgroundGradient: ['#0f172a', '#1e293b'],
        colors: [C.RED, C.BLUE, C.GREEN, C.YELLOW, C.PURPLE, C.CYAN],
        particleType: 'star',
        physics: {
            gravity: 0.5,
            friction: 0.98,
            bounceDamping: 0.6
        },
        unlockLevel: 0
    },
    'NEON_CITY': {
        name: "Neon City",
        description: "High-tech synthwave world. Bouncy walls and vibrant lights.",
        theme: 'Cyber',
        backgroundGradient: ['#2e022d', '#190028'], 
        colors: [C.CYAN, C.MAGENTA, C.PURPLE, C.YELLOW], 
        particleType: 'neon_bit',
        physics: {
            gravity: 0.4, 
            friction: 0.99, 
            bounceDamping: 0.9 
        },
        unlockLevel: 20
    },
    'LAVA_JUNGLE': {
        name: "Lava Jungle",
        description: "Unstable volcanic region. Heavy gravity and melting heat.",
        theme: 'Volcano',
        backgroundGradient: ['#2a0a0a', '#451a03'], 
        colors: [C.RED, C.YELLOW, C.GREEN, C.MAGENTA],
        particleType: 'ember',
        physics: {
            gravity: 0.7, 
            friction: 0.96, 
            bounceDamping: 0.4 
        },
        unlockLevel: 40
    },
    'OCEAN_ABYSS': {
        name: "Ocean Abyss",
        description: "Deep crushing pressure. Bubbles move slowly.",
        theme: 'Underwater',
        backgroundGradient: ['#020617', '#0c4a6e'], 
        colors: [C.BLUE, C.CYAN, C.GREEN, C.PURPLE],
        particleType: 'drop',
        physics: {
            gravity: 0.2, 
            friction: 0.9, 
            bounceDamping: 0.5 
        },
        unlockLevel: 60
    },
    'CRYSTAL_CAVERNS': {
        name: "Crystal Caverns",
        description: "Sharp crystalline structures. Unpredictable bounces.",
        theme: 'Crystal',
        backgroundGradient: ['#1e1b4b', '#312e81'], 
        colors: [C.CYAN, C.MAGENTA, C.BLUE, C.RED],
        particleType: 'star',
        physics: {
            gravity: 0.6, 
            friction: 0.98, 
            bounceDamping: 1.1 
        },
        unlockLevel: 80
    },
    'VOID_NEXUS': {
        name: "Void Nexus",
        description: "Unstable reality glitch. Physics are broken here.",
        theme: 'Void',
        backgroundGradient: ['#000000', '#2e022d'],
        colors: [C.PURPLE, C.MAGENTA, C.RED, C.CYAN],
        particleType: 'void',
        physics: {
            gravity: 0.3,
            friction: 0.99,
            bounceDamping: 1.2,
            ghostMode: true
        },
        unlockLevel: 999
    }
};

export const getWorldConfig = (type: WorldType) => WORLD_CONFIGS[type];

// RNG interface for deterministic randomness
export interface RNG {
    next(): number;
    chance(probability: number): boolean;
}

export const generateWorldPattern = (world: WorldType, level: number, rows: number, cols: number, rng?: RNG, limitedColors?: BubbleColor[]): (BubbleColor | null)[][] => {
    const noise = new SimpleNoise(level * 1337);
    const config = WORLD_CONFIGS[world];
    const map: (BubbleColor | null)[][] = [];
    
    // Early level detection (levels 1-15)
    const isEarlyLevel = level <= 15;
    
    // Adjust density for early levels to ensure 20-30 bubbles minimum
    const baseDensity = isEarlyLevel ? 0.78 : 0.6;
    const topRowDensity = isEarlyLevel ? 0.9 : 0.85; // Higher density for top row to ensure connectivity
    
    // Use limited colors if provided (for early levels), otherwise use all world colors
    const activeColors = limitedColors || config.colors;
    const numColors = activeColors.length;
    
    // Helper to get random value (use RNG if provided, otherwise fallback to noise-based)
    let fallbackCounter = 0;
    const getRandom = () => {
        if (rng) return rng.next();
        // Fallback: use noise with incrementing counter for deterministic randomness
        const val = (noise.noise2D(fallbackCounter * 0.1, (fallbackCounter * 0.3) + 1000) + 1) / 2;
        fallbackCounter++;
        return val;
    };
    const getChance = (prob: number) => rng ? rng.chance(prob) : getRandom() < prob;
    
    // For early levels, implement region-based color clustering
    // Divide grid into zones and assign dominant colors to each zone
    let regionMap: number[][] = [];
    let regionColors: BubbleColor[] = [];
    
    if (isEarlyLevel && numColors <= 3) {
        // Create 3-4 regions for color clustering
        const numRegions = Math.min(4, Math.max(3, numColors + 1));
        regionMap = [];
        regionColors = [];
        
        // Assign a color to each region (with some regions sharing colors for clustering)
        for (let i = 0; i < numRegions; i++) {
            regionColors.push(activeColors[i % numColors]);
        }
        
        // Create region assignments based on horizontal position
        for (let r = 0; r < rows; r++) {
            regionMap[r] = [];
            const colsInRow = cols - (r % 2);
            for (let c = 0; c < colsInRow; c++) {
                // Divide columns into regions
                const normalizedPos = c / colsInRow;
                const regionIdx = Math.floor(normalizedPos * numRegions);
                regionMap[r][c] = Math.min(regionIdx, numRegions - 1);
            }
        }
    }
    
    for (let r = 0; r < rows; r++) {
        map[r] = [];
        const colsInRow = cols - (r % 2);
        // Use higher density for top row to ensure connectivity
        const density = r === 0 ? topRowDensity : baseDensity;
        
        for (let c = 0; c < colsInRow; c++) {
            const n = noise.noise2D(c * 0.2, r * 0.2);
            let isActive = getChance(density);
            
            if (isActive) {
                let color: BubbleColor;
                
                if (isEarlyLevel && numColors <= 3 && regionMap.length > 0) {
                    // Use region-based clustering for early levels
                    const regionIdx = regionMap[r][c];
                    const regionColor = regionColors[regionIdx];
                    
                    // 75% chance to use region color, 25% chance for other colors (adds some variation)
                    if (getChance(0.75)) {
                        color = regionColor;
                    } else {
                        // Pick from nearby colors in the palette for smoother transitions
                        const colorIdx = Math.floor(Math.abs(noise.noise2D(r * 0.1, c * 0.1)) * numColors);
                        color = activeColors[colorIdx % numColors];
                    }
                } else {
                    // Standard color assignment for later levels
                    const colorIdx = Math.floor(Math.abs(noise.noise2D(r * 0.1, c * 0.1)) * numColors);
                    color = activeColors[colorIdx % numColors];
                }
                
                map[r][c] = color;
            } else {
                map[r][c] = null;
            }
        }
    }
    
    // Ensure top row has at least a minimum number of bubbles for connectivity
    const topRow = map[0];
    const topRowBubbles = topRow.filter(c => c !== null).length;
    const minTopRowBubbles = Math.max(3, Math.floor(cols * 0.5)); // At least 50% of top row or 3 bubbles
    
    if (topRowBubbles < minTopRowBubbles && rows > 0) {
        // Fill gaps in top row to ensure connectivity
        const colsInTopRow = cols - (0 % 2);
        let bubblesAdded = 0;
        for (let c = 0; c < colsInTopRow && topRowBubbles + bubblesAdded < minTopRowBubbles; c++) {
            if (topRow[c] === null) {
                const colorIdx = Math.floor(Math.abs(noise.noise2D(0.1, c * 0.1)) * numColors);
                topRow[c] = activeColors[colorIdx % numColors];
                bubblesAdded++;
            }
        }
    }
    
    return map;
};