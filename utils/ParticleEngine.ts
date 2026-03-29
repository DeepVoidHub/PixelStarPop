
import { WorldType } from '../types';
import { getQualitySettings, getQualityLevel } from '../hooks/useQuality';
import { RETRO_RENDER } from '../constants';

// High-performance particle engine using TypedArrays
// Storing data in a single buffer for cache locality
// MAX_PARTICLES now dynamically adjusted based on quality settings
const getMaxParticles = () => getQualitySettings().maxParticles;
const FIELDS = 7; // x, y, vx, vy, life, size, type
const STRIDE = FIELDS;

// Particle Types (mapped to float for buffer)
const TYPE_STAR = 0;
const TYPE_RAIN = 1;
const TYPE_EMBER = 2;
const TYPE_BUBBLE = 3;
const TYPE_CRYSTAL = 4;

export class ParticleEngine {
    private data: Float32Array;
    private count: number = 0;
    private width: number = 0;
    private height: number = 0;
    private currentBiome: WorldType = 'NEBULA_PRIME';
    private maxParticles: number;

    constructor() {
        this.maxParticles = getMaxParticles();
        this.data = new Float32Array(this.maxParticles * STRIDE);
    }

    // Call this when quality settings change to update the particle cap
    public updateQuality() {
        const newMax = getMaxParticles();
        if (newMax !== this.maxParticles) {
            this.maxParticles = newMax;
            // If we have more particles than new max, trim them
            if (this.count > this.maxParticles) {
                this.count = this.maxParticles;
            }
            // Resize buffer if needed (only grow, never shrink to avoid reallocation)
            if (this.data.length < this.maxParticles * STRIDE) {
                const newData = new Float32Array(this.maxParticles * STRIDE);
                newData.set(this.data.subarray(0, this.count * STRIDE));
                this.data = newData;
            }
        }
    }

    public setDimensions(w: number, h: number) {
        this.width = w;
        this.height = h;
    }

    public setBiome(biome: WorldType) {
        this.currentBiome = biome;
    }

    public update() {
        // Spawn new particles based on biome
        this.spawn();

        // Update existing
        for (let i = 0; i < this.count; i++) {
            const idx = i * STRIDE;
            
            // Update Position
            this.data[idx] += this.data[idx + 2]; // x += vx
            this.data[idx + 1] += this.data[idx + 3]; // y += vy
            this.data[idx + 4] -= 1; // life--

            // Boundary checks / Wrapping
            const type = this.data[idx + 6];
            
            if (type === TYPE_RAIN) {
                if (this.data[idx + 1] > this.height) {
                    this.data[idx + 1] = -10;
                    this.data[idx] = Math.random() * this.width;
                }
            } else if (type === TYPE_EMBER || type === TYPE_BUBBLE) {
                if (this.data[idx + 1] < -10) {
                    this.data[idx + 1] = this.height + 10;
                    this.data[idx] = Math.random() * this.width;
                }
            } else {
                // Stars/Crystals wrap both ways
                if (this.data[idx] < 0) this.data[idx] = this.width;
                if (this.data[idx] > this.width) this.data[idx] = 0;
                if (this.data[idx + 1] < 0) this.data[idx + 1] = this.height;
                if (this.data[idx + 1] > this.height) this.data[idx + 1] = 0;
            }

            // Remove dead particles (swap with last)
            if (this.data[idx + 4] <= 0) {
                this.remove(i);
                i--;
            }
        }
    }

    private spawn() {
        if (this.count >= this.maxParticles) return;

        // Get quality settings for spawn rate adjustment
        const qualityLevel = getQualityLevel();
        const spawnRateMultiplier = qualityLevel === 'LOW' ? 0.3 : qualityLevel === 'MEDIUM' ? 0.6 : 1.0;

        // Spawn rate varies by biome
        let baseSpawnRate = 1;
        let type = TYPE_STAR;

        switch (this.currentBiome) {
            case 'NEBULA_PRIME': baseSpawnRate = 2; type = TYPE_STAR; break;
            case 'NEON_CITY': baseSpawnRate = 5; type = TYPE_RAIN; break;
            case 'LAVA_JUNGLE': baseSpawnRate = 4; type = TYPE_EMBER; break;
            case 'OCEAN_ABYSS': baseSpawnRate = 3; type = TYPE_BUBBLE; break;
            case 'CRYSTAL_CAVERNS': baseSpawnRate = 2; type = TYPE_CRYSTAL; break;
        }

        // Apply quality multiplier to spawn rate
        const spawnRate = Math.max(1, Math.floor(baseSpawnRate * spawnRateMultiplier));

        for (let i = 0; i < spawnRate; i++) {
            if (this.count >= this.maxParticles) break;
            this.addParticle(type);
        }
    }

    private addParticle(type: number) {
        const idx = this.count * STRIDE;
        
        this.data[idx] = Math.random() * this.width; // x
        this.data[idx + 1] = Math.random() * this.height; // y
        this.data[idx + 6] = type; // type

        switch (type) {
            case TYPE_STAR:
                this.data[idx + 2] = (Math.random() - 0.5) * 0.2; // vx
                this.data[idx + 3] = (Math.random() - 0.5) * 0.2; // vy
                this.data[idx + 4] = 200 + Math.random() * 200; // life
                this.data[idx + 5] = Math.random() * 2 + 1; // size
                break;
            case TYPE_RAIN:
                this.data[idx + 1] = 0; // Start at top
                this.data[idx + 2] = 0;
                this.data[idx + 3] = Math.random() * 5 + 10; // Fast fall
                this.data[idx + 4] = 1000; // Long life (until wrap)
                this.data[idx + 5] = Math.random() * 2 + 10; // Length
                break;
            case TYPE_EMBER:
                this.data[idx + 1] = this.height; // Start at bottom
                this.data[idx + 2] = (Math.random() - 0.5) * 2;
                this.data[idx + 3] = -(Math.random() * 2 + 1); // Rise
                this.data[idx + 4] = 100 + Math.random() * 100;
                this.data[idx + 5] = Math.random() * 4 + 2;
                break;
            case TYPE_BUBBLE:
                this.data[idx + 1] = this.height;
                this.data[idx + 2] = Math.sin(Math.random() * 10); // Wobble init
                this.data[idx + 3] = -(Math.random() * 1 + 0.5);
                this.data[idx + 4] = 300;
                this.data[idx + 5] = Math.random() * 5 + 2;
                break;
            case TYPE_CRYSTAL:
                this.data[idx + 2] = 0;
                this.data[idx + 3] = 0;
                this.data[idx + 4] = 100 + Math.random() * 100;
                this.data[idx + 5] = Math.random() * 3 + 2;
                break;
        }

        this.count++;
    }

    private remove(index: number) {
        if (index < this.count - 1) {
            // Copy last particle to this slot
            const src = (this.count - 1) * STRIDE;
            const dst = index * STRIDE;
            for (let i = 0; i < STRIDE; i++) {
                this.data[dst + i] = this.data[src + i];
            }
        }
        this.count--;
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        
        const qualityLevel = getQualityLevel();
        const isLowQuality = qualityLevel === 'LOW';
        const useSquareParticles = RETRO_RENDER.PARTICLE_STYLE === 'square';
        
        // Batch drawing by type for better performance (reduces state changes)
        // Group particles by type and draw each type in a batch
        
        // Batch arrays to collect particles by type
        const stars: number[] = [];
        const rain: number[] = [];
        const embers: number[] = [];
        const bubbles: number[] = [];
        const crystals: number[] = [];
        
        // First pass: categorize particles
        for (let i = 0; i < this.count; i++) {
            const idx = i * STRIDE;
            const type = this.data[idx + 6];
            
            if (type === TYPE_STAR) stars.push(idx);
            else if (type === TYPE_RAIN) rain.push(idx);
            else if (type === TYPE_EMBER) embers.push(idx);
            else if (type === TYPE_BUBBLE) bubbles.push(idx);
            else if (type === TYPE_CRYSTAL) crystals.push(idx);
        }
        
        // Draw stars (batch fill operations)
        if (stars.length > 0) {
            for (const idx of stars) {
                const x = this.data[idx];
                const y = this.data[idx + 1];
                const size = this.data[idx + 5];
                const life = this.data[idx + 4];
                const alpha = Math.min(1, life / 100) * 0.8;
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                
                if (useSquareParticles) {
                    ctx.fillRect(Math.round(x - size/2), Math.round(y - size/2), size, size);
                } else {
                    ctx.beginPath(); ctx.arc(x, y, size/2, 0, Math.PI * 2); ctx.fill();
                }
            }
        }
        
        // Draw rain (batch stroke operations)
        if (rain.length > 0) {
            ctx.strokeStyle = `rgba(34, 211, 238, 0.5)`; // Cyan
            ctx.lineWidth = 1;
            for (const idx of rain) {
                const x = this.data[idx];
                const y = this.data[idx + 1];
                const size = this.data[idx + 5];
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - size); ctx.stroke();
            }
        }
        
        // Draw embers
        if (embers.length > 0) {
            for (const idx of embers) {
                const x = this.data[idx];
                const y = this.data[idx + 1];
                const size = this.data[idx + 5];
                const life = this.data[idx + 4];
                const alpha = Math.min(1, life / 50);
                ctx.fillStyle = `rgba(249, 115, 22, ${alpha})`; // Orange
                
                if (useSquareParticles) {
                    ctx.fillRect(Math.round(x - size/2), Math.round(y - size/2), size, size);
                } else {
                    ctx.beginPath(); ctx.arc(x, y, size/2, 0, Math.PI * 2); ctx.fill();
                }
            }
        }
        
        // Draw bubbles (batch stroke operations)
        if (bubbles.length > 0) {
            ctx.strokeStyle = `rgba(255, 255, 255, 0.3)`;
            ctx.lineWidth = 1;
            for (const idx of bubbles) {
                const x = this.data[idx];
                const y = this.data[idx + 1];
                const size = this.data[idx + 5];
                
                if (useSquareParticles) {
                   ctx.strokeRect(Math.round(x - size/2), Math.round(y - size/2), size, size);
                } else {
                   ctx.beginPath(); ctx.arc(x, y, size/2, 0, Math.PI * 2); ctx.stroke();
                }
            }
        }
        
        // Draw crystals (skip rotation on LOW quality for performance)
        if (crystals.length > 0) {
            for (const idx of crystals) {
                const x = this.data[idx];
                const y = this.data[idx + 1];
                const size = this.data[idx + 5];
                const life = this.data[idx + 4];
                const alpha = Math.abs(Math.sin(life * 0.05));
                ctx.fillStyle = `rgba(216, 180, 254, ${alpha})`; // Purple
                
                if (isLowQuality) {
                    // Simple rectangle without rotation on low quality
                    ctx.fillRect(x - size/2, y - size/2, size, size);
                } else {
                    ctx.save();
                    ctx.translate(x, y);
                    ctx.rotate(life * 0.02);
                    ctx.fillRect(-size/2, -size/2, size, size);
                    ctx.restore();
                }
            }
        }

        ctx.restore();
    }
}
