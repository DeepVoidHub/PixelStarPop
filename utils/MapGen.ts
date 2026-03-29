
import { WorldType, MapChunk, MapNode, SpecialMechanic } from '../types';
import { BOSS_LEVEL_INTERVAL } from '../constants';
import { eventSpawner } from './EventSpawner';
import { secretGen } from './SecretPathGen';

// --- CONFIGURATION ---
const SEED = 12345;
const TILE_SIZE = 50;
const CHUNK_TILES = 20;
const CHUNK_PIXELS = TILE_SIZE * CHUNK_TILES;
const LEVEL_SPACING = 150;

export const BIOME_COLORS: Record<WorldType, string> = {
    'NEBULA_PRIME': '#0f172a',
    'NEON_CITY': '#2e022d',
    'LAVA_JUNGLE': '#2a0a0a',
    'OCEAN_ABYSS': '#083344',
    'CRYSTAL_CAVERNS': '#1e1b4b',
    'VOID_NEXUS': '#000000'
};

class SimplePerlin {
    private perm: number[];

    constructor(seed: number) {
        this.perm = new Array(512);
        const p = new Array(256).fill(0).map((_, i) => i);

        for (let i = 255; i > 0; i--) {
            const r = Math.floor((Math.sin(seed + i) * 10000 - Math.floor(Math.sin(seed + i) * 10000)) * (i + 1));
            [p[i], p[r]] = [p[r], p[i]];
        }

        for (let i = 0; i < 512; i++) {
            this.perm[i] = p[i & 255];
        }
    }

    private fade(t: number) { return t * t * t * (t * (t * 6 - 15) + 10); }
    private lerp(t: number, a: number, b: number) { return a + t * (b - a); }
    private grad(hash: number, x: number, y: number, z: number) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }

    noise(x: number, y: number, z: number = 0) {
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const Z = Math.floor(z) & 255;

        x -= Math.floor(x);
        y -= Math.floor(y);
        z -= Math.floor(z);

        const u = this.fade(x);
        const v = this.fade(y);
        const w = this.fade(z);

        const A = this.perm[X] + Y;
        const AA = this.perm[A] + Z;
        const AB = this.perm[A + 1] + Z;
        const B = this.perm[X + 1] + Y;
        const BA = this.perm[B] + Z;
        const BB = this.perm[B + 1] + Z;

        return this.lerp(w,
            this.lerp(v,
                this.lerp(u, this.grad(this.perm[AA], x, y, z), this.grad(this.perm[BA], x - 1, y, z)),
                this.lerp(u, this.grad(this.perm[AB], x, y - 1, z), this.grad(this.perm[BB], x - 1, y - 1, z))),
            this.lerp(v,
                this.lerp(u, this.grad(this.perm[AA + 1], x, y, z - 1), this.grad(this.perm[BA + 1], x - 1, y, z - 1)),
                this.lerp(u, this.grad(this.perm[AB + 1], x, y - 1, z - 1), this.grad(this.perm[BB + 1], x - 1, y - 1, z - 1))));
    }
}

const perlin = new SimplePerlin(SEED);

export const getBiomeAt = (x: number, y: number): WorldType => {
    const scale = 0.0005;
    const n = perlin.noise(x * scale, y * scale, 0);
    const n2 = perlin.noise(x * scale + 100, y * scale + 100, 10);

    if (n < -0.3) return 'LAVA_JUNGLE';
    if (n > 0.4) return 'CRYSTAL_CAVERNS';
    if (n2 > 0.3) return 'OCEAN_ABYSS';
    if (n2 < -0.3) return 'NEON_CITY';
    return 'NEBULA_PRIME';
};

export const getLevelPosition = (level: number) => {
    const y = -level * LEVEL_SPACING;
    const pathNoise = perlin.noise(level * 0.1, 0, 0);
    const x = pathNoise * 600;
    return { x, y };
};

const getSpecialMechanic = (level: number, isBoss: boolean, isWormhole: boolean, isMilestone: boolean): SpecialMechanic | undefined => {
    // Don't assign mechanics to special nodes
    if (isBoss || isMilestone) return undefined;

    // Check intervals in order of priority (smaller intervals first)

    // SPIKES: every 20 levels
    if (level % 20 === 0) return SpecialMechanic.SPIKES;

    // CHAIN_BOMBS: every 25 levels
    if (level % 25 === 0) return SpecialMechanic.CHAIN_BOMBS;

    // CHAIN_EXPLOSIONS: every 30 levels
    if (level % 30 === 0) return SpecialMechanic.CHAIN_EXPLOSIONS;

    // SIDE_CANNONS: every 35 levels
    if (level % 35 === 0) return SpecialMechanic.SIDE_CANNONS;

    // ORBITING_WHEEL: every 40 levels
    if (level % 40 === 0) return SpecialMechanic.ORBITING_WHEEL;

    // WIND_GUSTS: every 45 levels
    if (level % 45 === 0) return SpecialMechanic.WIND_GUSTS;

    // BLACK_HOLE: every 50 levels (but not on wormhole levels)
    if (level % 50 === 0 && !isWormhole) return SpecialMechanic.BLACK_HOLE;

    // GRAVITY_WELLS: every 55 levels
    if (level % 55 === 0) return SpecialMechanic.GRAVITY_WELLS;

    // COLOR_ROTATORS: every 60 levels
    if (level % 60 === 0) return SpecialMechanic.COLOR_ROTATORS;

    // SHIELD_BUBBLES: every 65 levels
    if (level % 65 === 0) return SpecialMechanic.SHIELD_BUBBLES;

    // TELEPORTING_BUBBLES: every 70 levels
    if (level % 70 === 0) return SpecialMechanic.TELEPORTING_BUBBLES;

    // GROWING_BUBBLES: every 75 levels
    if (level % 75 === 0) return SpecialMechanic.GROWING_BUBBLES;

    return undefined;
};

export const generateChunk = (chunkX: number, chunkY: number): MapChunk => {
    const worldX = chunkX * CHUNK_PIXELS;
    const worldY = chunkY * CHUNK_PIXELS;

    const tiles: WorldType[][] = [];
    const nodes: MapNode[] = [];

    for (let r = 0; r < CHUNK_TILES; r++) {
        const row: WorldType[] = [];
        for (let c = 0; c < CHUNK_TILES; c++) {
            const tx = worldX + c * TILE_SIZE;
            const ty = worldY + r * TILE_SIZE;
            row.push(getBiomeAt(tx, ty));
        }
        tiles.push(row);
    }

    const minLevelInChunk = Math.floor(-(worldY + CHUNK_PIXELS) / LEVEL_SPACING);
    const maxLevelInChunk = Math.ceil(-worldY / LEVEL_SPACING);
    const startLvl = Math.max(1, minLevelInChunk - 2);
    const endLvl = maxLevelInChunk + 2;

    for (let l = startLvl; l <= endLvl; l++) {
        const pos = getLevelPosition(l);

        if (
            pos.x >= worldX && pos.x < worldX + CHUNK_PIXELS &&
            pos.y >= worldY && pos.y < worldY + CHUNK_PIXELS
        ) {
            const dailyEvent = eventSpawner.getEventForLevel(l);
            const isMilestone = l % 100 === 0;
            const isWormhole = l % 50 === 0 && !isMilestone;
            const isBoss = l % BOSS_LEVEL_INTERVAL === 0 && !isMilestone && !isWormhole;

            // Check for Secret
            const isSecret = !isBoss && !isWormhole && !isMilestone && secretGen.isSecretNode(l, pos.x, pos.y);

            // Get special mechanic for this level
            const specialMechanic = getSpecialMechanic(l, isBoss, isWormhole, isMilestone);

            nodes.push({
                level: l,
                x: pos.x,
                y: pos.y,
                biome: getBiomeAt(pos.x, pos.y),
                isBoss: isBoss,
                isWormhole: isWormhole,
                isMilestone: isMilestone,
                isSecret: isSecret,
                hasChest: !isBoss && !isWormhole && !isMilestone && !isSecret && l % 8 === 0,
                event: dailyEvent,
                specialMechanic: specialMechanic,
                unlocked: true,
                stars: 0
            });
        }
    }

    return {
        id: `${chunkX},${chunkY}`,
        x: chunkX,
        y: chunkY,
        worldX,
        worldY,
        size: CHUNK_PIXELS,
        tiles,
        nodes
    };
};

export const CHUNK_CONFIG = {
    PIXEL_SIZE: CHUNK_PIXELS,
    TILE_SIZE: TILE_SIZE
};
