// ==========================================
// RETRO RENDERER
// Pixel art style rendering utilities for classic arcade aesthetic
// ==========================================

import { RETRO_PALETTE, RETRO_RENDER, CRT_SETTINGS, RETRO_FONT } from '../constants';
import { BubbleColor, BubbleType, PowerupType } from '../types';

// Pre-calculate dithering patterns for shadows
const DITHER_PATTERNS = {
    light: [
        [0, 1],
        [1, 0],
    ],
    medium: [
        [1, 0],
        [0, 1],
    ],
    heavy: [
        [1, 1],
        [1, 0],
    ],
};

/**
 * Draw a pixel-art style bubble with retro aesthetics
 */
// Sprite Cache for performance
const spriteCache: Record<string, HTMLCanvasElement | OffscreenCanvas> = {};
const CACHE_SIZE_MULTIPLIER = 0.7; // Render at 0.7x resolution for slight retro look

// === ANIMATED FRAME CACHE ===
// Cache animated skin renders keyed by (color + skinId + quantized time step)
// so all bubbles of the same color share one render per animation frame
const ANIM_FRAME_RATE = 8; // Cache at ~8 fps for smooth-enough animation
const animCache: Record<string, HTMLCanvasElement> = {};
const ANIM_CACHE_MAX = 200; // Max entries before cleanup
let animCacheCount = 0;

function getAnimCacheKey(color: string, skinId: string, radius: number, type: BubbleType, heldItem: string | undefined, time: number): string {
    const quantizedTime = Math.floor(time * ANIM_FRAME_RATE);
    return `A_${color}_${skinId}_${radius.toFixed(1)}_${type}_${heldItem || 'n'}_${quantizedTime}`;
}

function cleanAnimCache() {
    // Clear all entries when cache gets too large
    for (const key in animCache) {
        delete animCache[key];
    }
    animCacheCount = 0;
}

// === CANVAS POOL ===
// Recycle canvas elements instead of creating new ones every frame
const canvasPool: HTMLCanvasElement[] = [];
const POOL_MAX = 20;

function acquireCanvas(width: number, height: number): HTMLCanvasElement {
    let canvas = canvasPool.pop();
    if (canvas) {
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        } else {
            canvas.getContext('2d')?.clearRect(0, 0, width, height);
        }
    } else {
        canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
    }
    return canvas;
}

function releaseCanvas(canvas: HTMLCanvasElement) {
    if (canvasPool.length < POOL_MAX) {
        canvasPool.push(canvas);
    }
}

// === FAST RGB COLOR HELPERS ===
// Pre-parse hex once and use numeric RGB to avoid hex parsing on every pixel
type RGB = [number, number, number];

function parseHex(hex: string): RGB {
    if (!hex.startsWith('#') || hex.length < 7) return [128, 128, 128];
    return [
        parseInt(hex.slice(1, 3), 16),
        parseInt(hex.slice(3, 5), 16),
        parseInt(hex.slice(5, 7), 16)
    ];
}

function rgbToHex(r: number, g: number, b: number): string {
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function interpolateRGB(c1: RGB, c2: RGB, f: number): string {
    return rgbToHex(
        Math.round(c1[0] + f * (c2[0] - c1[0])),
        Math.round(c1[1] + f * (c2[1] - c1[1])),
        Math.round(c1[2] + f * (c2[2] - c1[2]))
    );
}

function lightenRGB(rgb: RGB, factor: number): string {
    return rgbToHex(
        Math.min(255, Math.round(rgb[0] + (255 - rgb[0]) * factor)),
        Math.min(255, Math.round(rgb[1] + (255 - rgb[1]) * factor)),
        Math.min(255, Math.round(rgb[2] + (255 - rgb[2]) * factor))
    );
}

function darkenRGB(rgb: RGB, factor: number): string {
    return rgbToHex(
        Math.round(rgb[0] * (1 - factor)),
        Math.round(rgb[1] * (1 - factor)),
        Math.round(rgb[2] * (1 - factor))
    );
}

// Import SKINS_DATA to look up configs
import { SKINS_DATA } from '../constants';
import { RetroSkinConfig, Skin } from '../types';

function getCacheKey(color: string, type: BubbleType, radius: number, skinId: string = 'NEBULA', heldItem?: string): string {
    return `${color}_${type}_${radius.toFixed(1)}_${skinId}_${heldItem || 'none'}`;
}

/**
 * Draw a pixel-art style bubble using the new styling template
 */
export function drawRetroBubble(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string,
    options: {
        type?: BubbleType;
        heldItem?: PowerupType;
        isProjectile?: boolean;
        highlight?: boolean;
        skinId?: string;
        time?: number; // For animated skins
    } = {}
) {
    const { type = BubbleType.NORMAL, heldItem, isProjectile = false, highlight = true, skinId = 'NEBULA', time = 0 } = options;

    // Find the skin configuration
    const skin = SKINS_DATA.find(s => s.id === skinId) || SKINS_DATA[0];
    const config = skin.config;

    // Check if animation is needed (based on config or if it's projectile/game state dependent)
    const needsAnimation = config?.pulse ?? false;

    // 1. Try to get from cache (skip for animated skins to ensure they animate properly)
    const cacheKey = getCacheKey(color, type, radius, skinId, heldItem);

    if (!spriteCache[cacheKey] && !needsAnimation) {
        // 2. Render to cache if missing
        const canvasRadius = radius * CACHE_SIZE_MULTIPLIER;
        const canvasSize = Math.ceil(canvasRadius * 2 + 8); // +8 for border/glow space

        const offscreen = document.createElement('canvas');
        offscreen.width = canvasSize;
        offscreen.height = canvasSize;
        const oCtx = offscreen.getContext('2d');

        if (oCtx && config) {
            // Center drawing in the offscreen canvas
            const ox = canvasSize / 2;
            const oy = canvasSize / 2;
            const or = canvasRadius; // Use scaled radius

            oCtx.save();
            oCtx.translate(ox, oy);

            // --- CALL TEMPLATE RENDERER ---
            renderSkinTemplate(oCtx, or, color, config, time);

            // --- OVERLAYS (Shadows, Highlights, Items) ---
            renderOverlays(oCtx, or, color, type, heldItem, highlight, config);

            oCtx.restore();
        }

        spriteCache[cacheKey] = offscreen;
    }

    // 3. Draw from cache or manually if animated
    let source: HTMLCanvasElement | OffscreenCanvas | null = needsAnimation ? null : spriteCache[cacheKey];

    if (needsAnimation) {
        // Use time-quantized animation cache — all bubbles with same color+skin share one render
        const animKey = getAnimCacheKey(color, skinId, radius, type, heldItem as string | undefined, time);

        if (!animCache[animKey]) {
            // Only re-render when the quantized time step changes
            if (animCacheCount > ANIM_CACHE_MAX) cleanAnimCache();

            const canvasRadius = radius * CACHE_SIZE_MULTIPLIER;
            const canvasSize = Math.ceil(canvasRadius * 2 + 8);
            const tempCanvas = acquireCanvas(canvasSize, canvasSize);
            const oCtx = tempCanvas.getContext('2d');

            if (oCtx && config) {
                const ox = canvasSize / 2;
                const oy = canvasSize / 2;
                const or = canvasRadius;

                oCtx.save();
                oCtx.translate(ox, oy);
                renderSkinTemplate(oCtx, or, color, config, time);
                renderOverlays(oCtx, or, color, type, heldItem, highlight, config);

                if (config.pulse) {
                    const pulse = Math.sin(time * 5) * 0.2 + 0.8;
                    oCtx.strokeStyle = color;
                    oCtx.lineWidth = 1;
                    oCtx.globalAlpha = 0.5;
                    oCtx.beginPath(); oCtx.arc(0, 0, or * pulse, 0, Math.PI * 2); oCtx.stroke();
                    oCtx.globalAlpha = 1.0;
                }
                oCtx.restore();
            }

            animCache[animKey] = tempCanvas;
            animCacheCount++;
        }
        source = animCache[animKey];
    }

    if (source) {
        const canvasRadius = radius * CACHE_SIZE_MULTIPLIER;
        const canvasSize = Math.ceil(canvasRadius * 2 + 8);
        const logicalSize = canvasSize / CACHE_SIZE_MULTIPLIER;

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
            source,
            0, 0, canvasSize, canvasSize,
            Math.round(x - logicalSize / 2), Math.round(y - logicalSize / 2), logicalSize, logicalSize
        );
        ctx.restore();
    }
}

/**
 * Generic Skin Template Renderer - PIXEL PERFECT VERSION
 */
function renderSkinTemplate(
    ctx: CanvasRenderingContext2D,
    radius: number,
    baseColor: string,
    config: RetroSkinConfig,
    time: number
) {
    const rSquared = radius * radius;
    const pixelSize = 1; // 1x1 logical pixel in the cached canvas

    // We iterate over the bounding box of the circle
    // Since we are translated to center (0,0), we go from -radius to +radius
    for (let y = -radius; y < radius; y += pixelSize) {
        for (let x = -radius; x < radius; x += pixelSize) {

            // 1. Circle Check (Pixel Perfect)
            // Use slightly smaller radius for check to avoid single-pixel outliers
            if (x * x + y * y > rSquared) continue;

            const px = Math.floor(x);
            const py = Math.floor(y);

            // 2. Determine Color based on Pattern
            let pixelColor = baseColor;

            if (config.border) {
                // Border Check: If this pixel is on the edge
                // Simple edge check: if x*x + y*y is close to rSquared
                if (x * x + y * y > (radius - 1.5) * (radius - 1.5)) {
                    ctx.fillStyle = '#000000';
                    ctx.fillRect(px, py, pixelSize, pixelSize);
                    continue; // Skip inner logic
                }
            }

            // Pattern Logic
            if (config.pattern === 'striped') {
                // Vertical stripes every 4 pixels
                // Use slight rotation or just vertical? Vertical is classic.
                if (Math.abs(px) % 5 < 2) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'sparkles') {
                // Random noise deterministic by position (Static)
                const hash = Math.sin(px * 12.9898 + py * 78.233) * 43758.5453;
                if ((hash - Math.floor(hash)) > 0.8) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'plasma') {
                // Animated liquid-like noise
                // value = sin(x/8 + time) + sin(y/8 + time) + ...
                const t = time * 0.005;
                const v = Math.sin(px * 0.1 + t) + Math.sin(py * 0.1 - t) + Math.sin((px + py) * 0.05 + t);
                // v ranges roughly -3 to 3. Map to bands.
                if (v > 1) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'grid') {
                // Perfect grid lines
                const gridSize = 6;
                if (px % gridSize === 0 || py % gridSize === 0) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'portal') {
                // Swirling spiral
                const angle = Math.atan2(py, px);
                const dist = Math.sqrt(px * px + py * py);
                // Spiral equation: r = a + b * theta
                // Animated offset
                const spiral = (dist * 0.2 + angle * 2 + time * 0.005) % (Math.PI * 2);
                if (Math.abs(spiral - Math.PI) < 1.0) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'galaxy') {
                // Mythic Galaxy: Rotating spiral arms + noise + pulsing center
                // Complex combination for the "alive" feel
                const angle = Math.atan2(py, px) + time * 0.002;
                const dist = Math.sqrt(px * px + py * py);
                const spiral = Math.sin(dist * 0.3 + angle * 3);

                // Noise
                const hash = Math.sin(px * 12.9898 + py * 78.233 + time * 0.01) * 43758.5453;

                // Combine spiral bands with noise
                if (spiral > 0.5 || (hash - Math.floor(hash)) > 0.9) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
                // Core glow
                if (dist < radius * 0.3) {
                    pixelColor = interpolateColor(baseColor, '#FFFFFF', 0.5);
                }
            } else if (config.pattern === 'scales') {
                // Dragon Scales: Overlapping "U" shapes
                const s = 4; // Scale height
                const yRow = Math.floor(py / s);
                const xShift = (yRow % 2 === 0) ? 0 : 3;

                // Pixel within pattern cell
                const lx = (px + xShift) % 6;
                const ly = py % s;

                const dist = Math.abs(lx - 2.5);
                if (dist < 3 - ly * 0.5) {
                    pixelColor = config.colors[1] || '#FFD700';
                    if (lx === 2 && ly === 1) pixelColor = '#FFFFFF';
                }

                // ========== PREMIUM ANIMATED PATTERNS ==========
                // All premium patterns use baseColor as dominant color.
                // PERFORMANCE: Parse baseColor once, use fast RGB helpers for per-pixel ops.

            } else if (config.pattern === 'holotape') {
                // VHS Holographic: baseColor tinted with shifting rainbow sheen + scan lines
                const t = time * 2.0;
                const bc = parseHex(baseColor);
                const white: RGB = [255, 255, 255];
                // Pre-parsed rainbow colors as RGB for fast per-pixel blending
                const rainbowRGB: RGB[] = [[255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255]];
                const rainbowNextRGB: RGB[] = [[255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255], [255, 0, 0]];

                pixelColor = baseColor;

                const sheenPhase = (px * 0.5 + py * 0.3 + t * 60);
                const sheenStrength = (Math.sin(sheenPhase * 0.05) * 0.5 + 0.5) * 0.35;
                const hue = ((sheenPhase % 360) + 360) % 360;
                const h = hue / 60;
                const sector = Math.floor(h) % 6;
                const f = h - Math.floor(h);
                const sheenRGB = rainbowRGB[sector];
                const sheenNextRGB = rainbowNextRGB[sector];
                // Blend rainbow sheen with baseColor
                const sr = Math.round(sheenRGB[0] + f * (sheenNextRGB[0] - sheenRGB[0]));
                const sg = Math.round(sheenRGB[1] + f * (sheenNextRGB[1] - sheenRGB[1]));
                const sb = Math.round(sheenRGB[2] + f * (sheenNextRGB[2] - sheenRGB[2]));
                const sheenC: RGB = [sr, sg, sb];
                pixelColor = interpolateRGB(bc, sheenC, sheenStrength);

                if (Math.abs(Math.sin(py * 0.3 + t * 2)) > 0.92) {
                    pixelColor = interpolateRGB(parseHex(pixelColor), white, 0.6);
                }

                if (Math.abs(((py + Math.floor(t * 8)) % 12)) < 1) {
                    pixelColor = lightenRGB(bc, 0.7);
                }

            } else if (config.pattern === 'glitch') {
                const t = time * 3.0;
                const bc = parseHex(baseColor);
                const red: RGB = [255, 0, 0];
                const green: RGB = [0, 255, 0];
                const blue: RGB = [0, 0, 255];

                pixelColor = baseColor;

                const blockY = Math.floor(py / 3);
                const glitchHash = Math.sin(blockY * 45.17 + Math.floor(t * 4) * 12.34) * 43758.5453;
                const glitchStrength = (glitchHash - Math.floor(glitchHash));

                let shiftX = px;
                if (glitchStrength > 0.85) {
                    shiftX = px + Math.floor((glitchStrength - 0.85) * 40 * Math.sin(t * 7));
                }

                const flicker = Math.sin(t * 11 + py * 0.3) > 0.3 ? 1.0 : 0.7;
                const dist2 = Math.sqrt(shiftX * shiftX + py * py);
                const normDist = dist2 / radius;

                if (normDist < 0.4) {
                    pixelColor = interpolateRGB(bc, red, 0.3 * flicker);
                } else if (normDist < 0.7) {
                    pixelColor = interpolateRGB(bc, green, 0.25 * flicker);
                } else {
                    pixelColor = interpolateRGB(bc, blue, 0.3 * flicker);
                }

                if (flicker < 1.0) {
                    pixelColor = darkenRGB(parseHex(pixelColor), 0.2);
                }

                if (Math.abs(((py + Math.floor(t * 12)) % 8)) < 1) {
                    pixelColor = glitchStrength > 0.5 ? lightenRGB(bc, 0.8) : '#000000';
                }

            } else if (config.pattern === 'neon_pulse') {
                const t = time * 2.5;
                const bc = parseHex(baseColor);
                const dist2 = Math.sqrt(px * px + py * py);
                const normDist = dist2 / radius;
                const pulsePhase = Math.sin(t * 1.5) * 0.15 + 0.85;

                const plasma1 = Math.sin(px * 0.2 + t);
                const plasma2 = Math.sin(py * 0.2 - t * 0.7);
                const plasma3 = Math.sin((px + py) * 0.1 + t * 1.3);
                const plasmaVal = (plasma1 + plasma2 + plasma3) / 3;

                if (normDist < 0.6) {
                    if (plasmaVal > 0.3) {
                        pixelColor = lightenRGB(bc, 0.3);
                    } else {
                        pixelColor = darkenRGB(bc, 0.5);
                    }
                } else if (normDist < 0.85) {
                    const edgeBright = Math.sin((normDist - 0.6) * 12 + t * 2) * 0.5 + 0.5;
                    if (edgeBright * pulsePhase > 0.4) {
                        pixelColor = lightenRGB(bc, 0.7);
                    } else {
                        pixelColor = baseColor;
                    }
                } else {
                    pixelColor = lightenRGB(bc, 0.5);
                }

            } else if (config.pattern === 'crt_static') {
                const t = time * 4.0;
                const bc = parseHex(baseColor);
                const white: RGB = [255, 255, 255];
                const black: RGB = [0, 0, 0];

                const noiseHash = Math.sin(px * 127.1 + py * 311.7 + Math.floor(t * 15) * 43.37) * 43758.5453;
                const noise = (noiseHash - Math.floor(noiseHash));

                if (noise > 0.5) {
                    pixelColor = interpolateRGB(bc, white, noise * 0.5);
                } else {
                    pixelColor = interpolateRGB(bc, black, (1 - noise) * 0.6);
                }

                const bandPhase = ((py + Math.floor(t * 20)) % 40);
                if (bandPhase < 3) {
                    pixelColor = noise > 0.3 ? lightenRGB(bc, 0.6) : darkenRGB(bc, 0.4);
                } else if (bandPhase > 18 && bandPhase < 21) {
                    pixelColor = noise > 0.3 ? interpolateRGB(bc, white, 0.4) : darkenRGB(bc, 0.3);
                } else if (bandPhase > 32 && bandPhase < 35) {
                    pixelColor = noise > 0.3 ? lightenRGB(bc, 0.4) : darkenRGB(bc, 0.5);
                }

                if (Math.abs(((py + Math.floor(t * 6)) % 30)) < 1) {
                    pixelColor = lightenRGB(bc, 0.9);
                }

            } else if (config.pattern === 'chroma_shift') {
                const t = time * 1.5;
                const bc = parseHex(baseColor);
                const white: RGB = [255, 255, 255];
                const dist2 = Math.sqrt(px * px + py * py);
                const angle = Math.atan2(py, px);

                const rainbowRGB: RGB[] = [[255, 0, 0], [255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255]];
                const rainbowNextRGB: RGB[] = [[255, 255, 0], [0, 255, 0], [0, 255, 255], [0, 0, 255], [255, 0, 255], [255, 0, 0]];

                const hueShift = ((angle * 57.3 + t * 80 + dist2 * 2) % 360 + 360) % 360;
                const h2 = hueShift / 60;
                const sector2 = Math.floor(h2) % 6;
                const f2 = h2 - Math.floor(h2);
                const sc = rainbowRGB[sector2];
                const snc = rainbowNextRGB[sector2];
                const shiftC: RGB = [
                    Math.round(sc[0] + f2 * (snc[0] - sc[0])),
                    Math.round(sc[1] + f2 * (snc[1] - sc[1])),
                    Math.round(sc[2] + f2 * (snc[2] - sc[2]))
                ];

                pixelColor = interpolateRGB(bc, shiftC, 0.35);

                const rayAngle = (angle + t * 0.5) * 3;
                if (Math.abs(Math.sin(rayAngle)) > 0.92) {
                    pixelColor = interpolateRGB(parseHex(pixelColor), white, 0.6);
                }

                if (dist2 < radius * 0.2) {
                    const centerPulse = Math.sin(t * 3) * 0.3 + 0.7;
                    if (centerPulse > 0.6) {
                        pixelColor = lightenRGB(bc, 0.8);
                    }
                }

            } else if (config.pattern === 'cracked') {
                // Voronoi-ish or simple random lines
                // Simple hash check for "cracks"
                const noise = Math.sin(px * 5.1 + py * 2.3);
                const noise2 = Math.cos(px * 1.5 - py * 3.1);
                if (Math.abs(noise + noise2) < 0.2) {
                    pixelColor = config.colors[1] || '#000000';
                }
            } else if (config.pattern === 'dots') {
                // Grid of dots
                if (Math.abs(px) % 6 < 2 && Math.abs(py) % 6 < 2) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            } else if (config.pattern === 'checkered') {
                // 4x4 Checkerboard
                const cx = Math.floor((px + radius) / 4);
                const cy = Math.floor((py + radius) / 4);
                if ((cx + cy) % 2 === 0) {
                    pixelColor = config.colors[1] || '#000000';
                }
            } else if (config.pattern === 'ring') {
                const dist = Math.sqrt(x * x + y * y);
                if (dist > radius * 0.5 && dist < radius * 0.7) {
                    pixelColor = config.colors[1] || '#FFFFFF';
                }
            }

            // 3. Overlay Logic (Shadows/Highlights) applied PER PIXEL
            // Retro "Shine" (Top Left)
            if (config.overlay === 'shine') {
                if (x > -radius * 0.6 && x < -radius * 0.2 && y > -radius * 0.6 && y < -radius * 0.2) {
                    pixelColor = '#FFFFFF';
                }
            } else if (config.overlay === 'glare') {
                // Curved glare (top left arc)
                if (x * x + y * y < (radius * 0.8) * (radius * 0.8) && x < 0 && y < 0) {
                    // Cutout for arc shape
                    if (x * x + y * y > (radius * 0.6) * (radius * 0.6)) {
                        pixelColor = 'rgba(255,255,255,0.4)';
                    }
                }
            } else if (config.overlay === 'matte') {
                // No extra shine, but maybe a shadow rim
            }

            // Draw Base Pixel
            ctx.fillStyle = pixelColor;
            ctx.fillRect(px, py, pixelSize, pixelSize);

            // Apply Matte Shadow (if needed, draws on top)
            if (config.overlay === 'matte') {
                if (x * x + y * y > (radius * 0.85) * (radius * 0.85)) {
                    ctx.fillStyle = 'rgba(0,0,0,0.2)';
                    ctx.fillRect(px, py, pixelSize, pixelSize);
                }
            }
        }
    }
}

/**
 * Standard Overlays (Shadows, Types, Items) - PIXELATED
 */
function renderOverlays(
    ctx: CanvasRenderingContext2D,
    radius: number,
    color: string,
    type: BubbleType,
    heldItem: PowerupType | undefined,
    highlight: boolean,
    config: RetroSkinConfig
) {
    const pixelSize = 1;

    // Dithered Shadow (Bottom Right)
    if (RETRO_RENDER.BUBBLE_DITHER_SHADOW && config.overlay !== 'matte') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; // Shadow color

        // Iterate bottom-right quadrant roughly
        for (let y = 0; y < radius; y += 2) { // Skip pixels for dither effect naturally?
            for (let x = 0; x < radius; x += 2) {
                // Check if inside circle
                if (x * x + y * y < radius * radius) {
                    // Check 'crescent' area (far from center)
                    if (x * x + y * y > (radius * 0.6) * (radius * 0.6)) {
                        // Dither Check (Checkerboard)
                        if (((x + y) / 2) % 2 === 0) {
                            ctx.fillRect(x, y, pixelSize, pixelSize);
                            ctx.fillRect(x + 1, y + 1, pixelSize, pixelSize); // 2x2 pixels for chunkiness
                        }
                    }
                }
            }
        }
    }

    // Type Icons - Simple Pixel approximations
    if (type === BubbleType.ICE) {
        ctx.fillStyle = '#AADDFF';
        // Draw an 'X'
        const s = Math.round(radius * 0.4);
        for (let i = -s; i <= s; i++) {
            ctx.fillRect(i, i, 2, 2);
            ctx.fillRect(i, -i, 2, 2);
        }
    } else if (type === BubbleType.STONE) {
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(-radius * 0.5, -radius * 0.2, radius, radius * 0.4);
    } else if (type === BubbleType.IRON) {
        ctx.fillStyle = '#555'; // Dark Grey Bolts
        const offset = radius * 0.4;
        ctx.fillRect(offset, offset, 4, 4);
        ctx.fillRect(-offset, offset, 4, 4);
        ctx.fillRect(offset, -offset, 4, 4);
        ctx.fillRect(-offset, -offset, 4, 4);
    }

    // Held Item (Text is fine, it's retro enough usually, but maybe pixelate?)
    if (heldItem) {
        const iconMap: Record<PowerupType, string> = {
            BOMB: '💣', LIGHTNING: '⚡', FIREBALL: '🔥', RAINBOW: '🌈',
            PUSH_BACK: '🔼', AIM_ASSIST: '🎯', COLOR_MATCH: '🦎',
        };
        ctx.font = `${Math.round(radius * 0.8)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFF';
        ctx.fillText(iconMap[heldItem] || '?', 0, 0);
    }
}

/**
 * Draw retro-style pixel particles
 */
export function drawRetroParticle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number = 1
) {
    const px = RETRO_RENDER.ANIMATION_SNAP ? Math.round(x) : x;
    const py = RETRO_RENDER.ANIMATION_SNAP ? Math.round(y) : y;
    const ps = Math.max(2, Math.round(size));

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;

    if (RETRO_RENDER.PARTICLE_STYLE === 'square') {
        // Square pixel particles
        ctx.fillRect(px - ps / 2, py - ps / 2, ps, ps);
    } else {
        // Circle particles
        ctx.beginPath();
        ctx.arc(px, py, ps / 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
}

/**
 * Draw retro-style shooter/cannon
 */
export function drawRetroShooter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number,
    recoil: number = 0,
    options: {
        width?: number;
        color?: string;
    } = {}
) {
    const { width = 60, color = RETRO_PALETTE.BORDER } = options;

    const px = Math.round(x);
    const py = Math.round(y);
    const recoilOffset = Math.round(recoil * 5);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(angle + Math.PI / 2);
    ctx.translate(0, recoilOffset);

    // Cannon base (retro style)
    const cannonLength = width * 0.7;
    const cannonWidth = width * 0.4;

    // Main cannon body
    ctx.fillStyle = color;
    ctx.fillRect(-cannonWidth / 2, -cannonLength, cannonWidth, cannonLength);

    // Cannon tip (lighter shade)
    ctx.fillStyle = RETRO_PALETTE.BORDER_LIGHT;
    ctx.fillRect(-cannonWidth / 2 + 4, -cannonLength, cannonWidth - 8, 8);

    // Cannon base ring
    ctx.fillStyle = darkenColor(color, 0.3);
    ctx.fillRect(-cannonWidth / 2 - 4, -10, cannonWidth + 8, 20);

    // Highlight pixel
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-cannonWidth / 2 + 4, -cannonLength + 4, 4, 4);

    ctx.restore();
}

/**
 * Draw CRT scanline overlay effect
 */
export function drawCRTOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
) {
    if (!CRT_SETTINGS.ENABLED) return;

    ctx.save();

    // Scanlines
    ctx.fillStyle = `rgba(0, 0, 0, ${CRT_SETTINGS.LINE_OPACITY})`;
    for (let y = 0; y < height; y += CRT_SETTINGS.LINE_SPACING) {
        ctx.fillRect(0, y, width, 1);
    }

    // Vignette (corner darkening)
    if (CRT_SETTINGS.VIGNETTE_INTENSITY > 0) {
        const gradient = ctx.createRadialGradient(
            width / 2, height / 2, 0,
            width / 2, height / 2, Math.max(width, height) * 0.7
        );
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(0.7, 'rgba(0,0,0,0)');
        gradient.addColorStop(1, `rgba(0,0,0,${CRT_SETTINGS.VIGNETTE_INTENSITY})`);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
}

/**
 * Draw retro-style starfield background
 */
export function drawRetroStarfield(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    stars: Array<{ x: number; y: number; size: number; brightness: number }>,
    twinklePhase: number = 0
) {
    ctx.save();

    stars.forEach((star, i) => {
        // Twinkle effect - some stars blink on/off
        if (RETRO_RENDER.STARFIELD_TWINKLE) {
            const twinkle = Math.sin(twinklePhase + i * 0.5) > 0.3;
            if (!twinkle && star.brightness < 0.5) return;
        }

        ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
        const size = Math.max(1, Math.round(star.size));
        ctx.fillRect(Math.round(star.x), Math.round(star.y), size, size);
    });

    ctx.restore();
}

/**
 * Draw retro-style text with pixel font
 */
export function drawRetroText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    options: {
        size?: string;
        color?: string;
        align?: CanvasTextAlign;
        shadow?: boolean;
    } = {}
) {
    const {
        size = RETRO_FONT.SIZE_MEDIUM,
        color = RETRO_PALETTE.TEXT_PRIMARY,
        align = 'center',
        shadow = true,
    } = options;

    ctx.save();
    ctx.font = `${size} ${RETRO_FONT.PRIMARY}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';

    // Drop shadow
    if (shadow) {
        ctx.fillStyle = RETRO_PALETTE.SHADOW;
        ctx.fillText(text, x + 2, y + 2);
    }

    // Main text
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);

    ctx.restore();
}

/**
 * Draw retro-style border/frame
 */
export function drawRetroBorder(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    options: {
        color?: string;
        thickness?: number;
        emboss?: boolean;
    } = {}
) {
    const {
        color = RETRO_PALETTE.BORDER,
        thickness = RETRO_RENDER.UI_BORDER_WIDTH,
        emboss = RETRO_RENDER.UI_EMBOSS_EFFECT,
    } = options;

    ctx.save();

    // Outer border
    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.strokeRect(x, y, w, h);

    if (emboss) {
        // Light edge (top-left)
        ctx.strokeStyle = RETRO_PALETTE.BORDER_LIGHT;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.stroke();

        // Dark edge (bottom-right)
        ctx.strokeStyle = darkenColor(color, 0.4);
        ctx.beginPath();
        ctx.moveTo(x + w, y);
        ctx.lineTo(x + w, y + h);
        ctx.lineTo(x, y + h);
        ctx.stroke();
    }

    ctx.restore();
}

/**
 * Generate floating score text (arcade style)
 */
export function createScorePopup(
    score: number,
    x: number,
    y: number,
    combo: number = 1
): { text: string; color: string; scale: number } {
    const text = combo > 1 ? `${score} x${combo}!` : `+${score}`;
    const color = combo >= 5 ? RETRO_PALETTE.TEXT_HIGHLIGHT :
        combo >= 3 ? '#FF8800' :
            RETRO_PALETTE.TEXT_PRIMARY;
    const scale = Math.min(2, 1 + (combo - 1) * 0.2);

    return { text, color, scale };
}

// ==========================================
// UTILITY FUNCTIONS
// ==========================================

/**
 * Darken a hex color by a factor (0-1)
 */
function darkenColor(hex: string, factor: number): string {
    // Handle non-hex colors
    if (!hex.startsWith('#')) return hex;

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);

    const newR = Math.round(r * (1 - factor));
    const newG = Math.round(g * (1 - factor));
    const newB = Math.round(b * (1 - factor));

    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

/**
 * Lighten a hex color by a factor (0-1)
 */
export function lightenColor(hex: string, factor: number): string {
    if (!hex.startsWith('#')) return hex;

    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);

    const newR = Math.min(255, Math.round(r + (255 - r) * factor));
    const newG = Math.min(255, Math.round(g + (255 - g) * factor));
    const newB = Math.min(255, Math.round(b + (255 - b) * factor));

    return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

/**
 * Generate starfield array for background
 */
export function generateStarfield(width: number, height: number, density: number = 50): Array<{ x: number; y: number; size: number; brightness: number }> {
    const stars: Array<{ x: number; y: number; size: number; brightness: number }> = [];

    for (let i = 0; i < density; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            size: Math.random() > 0.7 ? 2 : 1,
            brightness: 0.3 + Math.random() * 0.7,
        });
    }

    return stars;
}
/**
 * Helper to interpolate two hex colors
 */
function interpolateColor(color1: string, color2: string, factor: number): string {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color1);
    const result2 = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color2);
    if (!result || !result2) return color1;

    const r1 = parseInt(result[1], 16);
    const g1 = parseInt(result[2], 16);
    const b1 = parseInt(result[3], 16);

    const r2 = parseInt(result2[1], 16);
    const g2 = parseInt(result2[2], 16);
    const b2 = parseInt(result2[3], 16);

    const r = Math.round(r1 + factor * (r2 - r1));
    const g = Math.round(g1 + factor * (g2 - g1));
    const b = Math.round(b1 + factor * (b2 - b1));

    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
