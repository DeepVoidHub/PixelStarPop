
import { WorldType } from '../types';

interface BiomeTheme {
    topColor: string;
    bottomColor: string;
    gridColor?: string;
    horizon?: boolean;
}

const THEMES: Record<WorldType, BiomeTheme> = {
    'NEBULA_PRIME': { topColor: '#020617', bottomColor: '#1e1b4b' }, // Dark Blue Space
    'NEON_CITY': { topColor: '#1a0b2e', bottomColor: '#2e022d', gridColor: '#a855f7', horizon: true }, // Cyber Purple
    'LAVA_JUNGLE': { topColor: '#2a0a0a', bottomColor: '#450a0a' }, // Deep Red
    'OCEAN_ABYSS': { topColor: '#020617', bottomColor: '#083344' }, // Deep Teal
    'CRYSTAL_CAVERNS': { topColor: '#1e1b4b', bottomColor: '#312e81' }, // Indigo
    'VOID_NEXUS': { topColor: '#000000', bottomColor: '#1a0b2e', gridColor: '#ef4444' } // Void Red/Black
};

// Helper to draw the infinite background
// x, y are the VIEWPORT offset (camera position)
export const drawBiomeBackground = (
    ctx: CanvasRenderingContext2D,
    biome: WorldType,
    width: number,
    height: number,
    x: number,
    y: number,
    zoom: number
) => {
    const theme = THEMES[biome];
    
    // 1. Static Gradient Background
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, theme.topColor);
    grad.addColorStop(1, theme.bottomColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 2. Parallax Grid / Horizon (For Neon City & others)
    if (theme.gridColor || theme.horizon) {
        ctx.save();
        ctx.strokeStyle = theme.gridColor || 'rgba(255,255,255,0.05)';
        ctx.lineWidth = 1;
        
        // Perspective Grid Effect
        // We move the grid opposite to camera movement
        const parallaxX = x * 0.5;
        const parallaxY = y * 0.5;
        const gridSize = 100 * zoom;
        
        ctx.beginPath();
        
        // Vertical Lines
        const offsetX = parallaxX % gridSize;
        for (let i = offsetX; i < width; i += gridSize) {
            ctx.moveTo(i, 0);
            ctx.lineTo(i, height);
        }
        
        // Horizontal Lines (Simulating floor if horizon)
        const offsetY = parallaxY % gridSize;
        for (let i = offsetY; i < height; i += gridSize) {
            ctx.moveTo(0, i);
            ctx.lineTo(width, i);
        }
        
        ctx.globalAlpha = 0.2;
        ctx.stroke();
        ctx.restore();
    }

    // 3. Distant Planets / shapes (Parallax Layer 2)
    // Only draw simple shapes for performance
    ctx.save();
    const p2x = x * 0.1; // Slow parallax
    const p2y = y * 0.1;
    
    if (biome === 'NEBULA_PRIME' || biome === 'OCEAN_ABYSS') {
        // Draw a "Moon" or "Planet" that moves very slowly
        const cx = (width * 0.8 + p2x) % (width * 2) - width * 0.5;
        const cy = (height * 0.2 + p2y) % (height * 2) - height * 0.5;
        
        ctx.fillStyle = biome === 'NEBULA_PRIME' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(6, 182, 212, 0.1)';
        ctx.beginPath();
        ctx.arc(cx, cy, 100 * zoom, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();
};