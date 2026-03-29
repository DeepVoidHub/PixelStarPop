
import React, { useRef, useEffect } from 'react';
import { MapChunk, MapQuest, SpecialMechanic } from '../types';
import { TrailPoint } from '../hooks/usePlayerTrail';
import { useBiomeParticles } from '../hooks/useBiomeParticles';
import { drawBiomeBackground } from './BiomeBackground';
import { BIOME_COLORS, CHUNK_CONFIG, getBiomeAt } from '../utils/MapGen';
import { drawWormholeNode } from './WormholeNode';
import { drawBossNode } from './BossNode';
import { drawEventNode } from './EventNode';
import { drawMilestoneNode } from './MilestoneNode';
import { drawCurrentNode } from './CurrentNode';
import { drawQuestPin } from './QuestPin';

const drawSpecialMechanicNode = (ctx: CanvasRenderingContext2D, x: number, y: number, mechanic: SpecialMechanic, time: number) => {
    ctx.save();
    ctx.translate(x, y);

    const size = 30;
    const pulse = 0.8 + Math.sin(time * 2) * 0.2;

    switch (mechanic) {
        case SpecialMechanic.SPIKES:
            ctx.fillStyle = '#ff6b81';
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2;
                ctx.save();
                ctx.rotate(angle);
                ctx.beginPath();
                ctx.moveTo(0, -size * pulse);
                ctx.lineTo(-8, size * pulse * 0.5);
                ctx.lineTo(8, size * pulse * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
            }
            break;
        case SpecialMechanic.CHAIN_BOMBS:
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#dc2626';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 20px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('💣', 0, 0);
            break;
        case SpecialMechanic.CHAIN_EXPLOSIONS:
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#ea580c';
            ctx.lineWidth = 2;
            ctx.stroke();
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * Math.PI * 2 + time;
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * size * pulse, Math.sin(angle) * size * pulse);
                ctx.stroke();
            }
            break;
        case SpecialMechanic.SIDE_CANNONS:
            ctx.fillStyle = '#475569';
            ctx.fillRect(-size * pulse, -size * pulse * 0.5, size * pulse * 2, size * pulse);
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.arc(size * pulse, 0, size * pulse * 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(-size * pulse, 0, size * pulse * 0.4, 0, Math.PI * 2);
            ctx.fill();
            break;
        case SpecialMechanic.ORBITING_WHEEL:
            ctx.strokeStyle = '#a855f7';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = 'rgba(168, 85, 247, 0.3)';
            ctx.fill();
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 + time;
                ctx.fillStyle = '#a855f7';
                ctx.beginPath();
                ctx.arc(Math.cos(angle) * size * pulse * 0.7, Math.sin(angle) * size * pulse * 0.7, 5, 0, Math.PI * 2);
                ctx.fill();
            }
            break;
        case SpecialMechanic.WIND_GUSTS:
            ctx.strokeStyle = '#06b6d4';
            ctx.lineWidth = 2;
            for (let i = 0; i < 4; i++) {
                const offset = i * 15 - 22.5;
                ctx.beginPath();
                ctx.moveTo(offset, -size * pulse);
                ctx.quadraticCurveTo(offset + 10, 0, offset, size * pulse);
                ctx.stroke();
            }
            break;
        case SpecialMechanic.BLACK_HOLE:
            const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * pulse);
            grad.addColorStop(0, '#000000');
            grad.addColorStop(0.7, '#1a1a2e');
            grad.addColorStop(1, 'rgba(26, 26, 46, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            for (let i = 0; i < 3; i++) {
                const ringR = size * pulse * (0.8 + i * 0.2);
                ctx.strokeStyle = `rgba(168, 85, 247, ${0.6 - i * 0.2})`;
                ctx.lineWidth = 2 - i * 0.5;
                ctx.beginPath();
                ctx.arc(0, 0, ringR, 0, Math.PI * 2);
                ctx.stroke();
            }
            break;
        case SpecialMechanic.GRAVITY_WELLS:
            ctx.fillStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1e40af';
            ctx.lineWidth = 2;
            ctx.stroke();
            for (let i = 0; i < 4; i++) {
                const angle = (i / 4) * Math.PI * 2;
                ctx.strokeStyle = '#60a5fa';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * size * pulse, Math.sin(angle) * size * pulse);
                ctx.stroke();
            }
            break;
        case SpecialMechanic.COLOR_ROTATORS:
            const hue = (time * 60) % 360;
            ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = `hsl(${(hue + 120) % 360}, 70%, 50%)`;
            ctx.lineWidth = 2;
            ctx.stroke();
            break;
        case SpecialMechanic.SHIELD_BUBBLES:
            ctx.fillStyle = '#3b82f6';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1e40af';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse + 5, 0, Math.PI * 2);
            ctx.stroke();
            break;
        case SpecialMechanic.TELEPORTING_BUBBLES:
            ctx.fillStyle = '#a855f7';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#7c3aed';
            ctx.lineWidth = 2;
            ctx.setLineDash([5, 5]);
            ctx.stroke();
            ctx.setLineDash([]);
            break;
        case SpecialMechanic.GROWING_BUBBLES:
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath();
            ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2;
            ctx.stroke();
            break;
    }

    ctx.restore();
};

interface CanvasOverlayProps {
    width: number;
    height: number;
    transform: { x: number, y: number, k: number };
    chunks: MapChunk[];
    trail: TrailPoint[];
    avatarHead: TrailPoint;
    quests: MapQuest[];
    currentLevel?: number; // Added to highlight specific current node
}

const CanvasOverlay: React.FC<CanvasOverlayProps> = ({
    width,
    height,
    transform,
    chunks,
    trail,
    avatarHead,
    quests,
    currentLevel
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const { updateParticles, drawParticles } = useBiomeParticles();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;

        // Ensure pixel-art look for the map
        ctx.imageSmoothingEnabled = false;

        let frameId: number;
        const startTime = Date.now();

        const render = () => {
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
            }

            const time = (Date.now() - startTime) / 1000;
            const { x, y, k } = transform;

            // 1. Background & Parallax
            const centerWorldX = (width / 2 - x) / k;
            const centerWorldY = (height / 2 - y) / k;
            const currentBiome = getBiomeAt(centerWorldX, centerWorldY);

            updateParticles(currentBiome, width, height);
            drawBiomeBackground(ctx, currentBiome, width, height, x, y, k);
            drawParticles(ctx);

            ctx.save();
            ctx.translate(x, y);
            ctx.scale(k, k);

            // 2. Terrain Tiles
            const tileSize = CHUNK_CONFIG.TILE_SIZE;

            chunks.forEach(chunk => {
                if (k > 0.4) {
                    chunk.tiles.forEach((row, r) => {
                        row.forEach((biome, c) => {
                            if (!biome) return;
                            const tx = chunk.worldX + c * tileSize;
                            const ty = chunk.worldY + r * tileSize;

                            // Retro: scanline style opacity
                            ctx.fillStyle = BIOME_COLORS[biome];
                            ctx.globalAlpha = 0.1;
                            // Draw grid-like tiles
                            ctx.fillRect(tx + 1, ty + 1, tileSize - 2, tileSize - 2);
                            ctx.globalAlpha = 1.0;
                        });
                    });
                } else {
                    ctx.fillStyle = BIOME_COLORS[chunk.tiles[0][0]];
                    ctx.globalAlpha = 0.05;
                    ctx.fillRect(chunk.worldX, chunk.worldY, chunk.size, chunk.size);
                    ctx.globalAlpha = 1.0;

                    // Add a retro border to the chunk
                    ctx.strokeStyle = BIOME_COLORS[chunk.tiles[0][0]];
                    ctx.lineWidth = 1;
                    ctx.strokeRect(chunk.worldX, chunk.worldY, chunk.size, chunk.size);
                }

                // 2.5 Secret Hints
                if (k > 1.8) {
                    chunk.nodes.forEach(node => {
                        if (node.isSecret && Math.random() > 0.9) {
                            const gx = node.x + (Math.random() - 0.5) * 40;
                            const gy = node.y + (Math.random() - 0.5) * 40;
                            ctx.fillStyle = '#f0f';
                            ctx.fillRect(gx, gy, Math.random() * 10, Math.random() * 5);
                        }
                    });
                }

                // LOD 0 Dots (GALAXY VIEW) - Fade out as we zoom in
                if (k < 0.8) {
                    let alpha = 1.0;
                    if (k > 0.5) alpha = Math.max(0, 1 - (k - 0.5) / 0.3);

                    chunk.nodes.forEach(node => {
                        // Skip complex nodes in dot view to prevent overlap clutter
                        if (node.isWormhole || node.isBoss || node.isMilestone) return;

                        // Retro Square Dots
                        const size = 30; // Slightly larger for squares
                        ctx.fillStyle = node.level === currentLevel ? '#00FFFF' : '#475569';
                        if (node.event) ctx.fillStyle = node.event.color;

                        ctx.globalAlpha = alpha;
                        ctx.fillRect(node.x - size / 2, node.y - size / 2, size, size);

                        // Inner pixel
                        ctx.fillStyle = '#000000';
                        ctx.fillRect(node.x - 4, node.y - 4, 8, 8);

                        ctx.globalAlpha = 1.0;
                    });
                }
            });

            // 3. Trail
            if (trail.length > 1) {
                if (trail.length > 1) {
                    // Retro Trail: Jagged lines, no rounded caps
                    ctx.lineCap = 'butt';
                    ctx.lineJoin = 'miter';
                    ctx.shadowBlur = 0; // Performance + Retro look

                    // Outer glow simulated with wider lines
                    ctx.lineWidth = k < 0.2 ? 24 : 8;
                    ctx.strokeStyle = '#00AAAA'; // Darker cyan
                    ctx.beginPath();
                    ctx.moveTo(trail[0].x, trail[0].y);
                    for (let i = 1; i < trail.length; i++) {
                        // Create a stepped line for retro feel? 
                        // No, straight lines are fine for vector arcade look, but let's make them segments
                        ctx.lineTo(trail[i].x, trail[i].y);
                    }
                    ctx.stroke();

                    // Inner bright line
                    ctx.lineWidth = k < 0.2 ? 12 : 4;
                    ctx.strokeStyle = '#00FFFF'; // Bright cyan
                    ctx.stroke();
                }
            }

            // 4. SPECIAL NODE FX (Rendered on Canvas for AAA Quality)
            // We iterate again to draw these ON TOP of terrain/trail
            chunks.forEach(chunk => {
                chunk.nodes.forEach(node => {
                    const isVisible = k > 0.2; // Don't draw complex FX too far out
                    if (!isVisible) return;

                    if (node.level === currentLevel) {
                        drawCurrentNode(ctx, node.x, node.y, time);
                    } else if (node.isBoss) {
                        drawBossNode(ctx, node.x, node.y, time, true);
                    } else if (node.isWormhole) {
                        drawWormholeNode(ctx, node.x, node.y, time, true); // Assuming unlocked for visuals
                    } else if (node.isMilestone) {
                        drawMilestoneNode(ctx, node.x, node.y, time);
                    } else if (node.event) {
                        drawEventNode(ctx, node.x, node.y, node.event, time);
                    } else if (node.specialMechanic) {
                        drawSpecialMechanicNode(ctx, node.x, node.y, node.specialMechanic, time);
                    }
                });
            });

            // 5. Quest Pins
            if (quests && k > 0.3) {
                quests.forEach(quest => {
                    drawQuestPin(ctx, quest.x, quest.y, quest, time);
                });
            }

            // 6. Avatar (Flying Pet)
            if (avatarHead) {
                if (avatarHead) {
                    const px = avatarHead.x;
                    const py = avatarHead.y - 40 + Math.sin(time * 4) * 5; // Faster, snappier bob

                    // Retro Avatar: Triangle/Ship shape
                    ctx.save();
                    ctx.translate(px, py);
                    // Rotate based on movement? For now just point up/forward

                    ctx.shadowColor = '#FF00FF';
                    ctx.shadowBlur = 10;

                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.moveTo(0, -15);
                    ctx.lineTo(-10, 10);
                    ctx.lineTo(0, 5); // Indent
                    ctx.lineTo(10, 10);
                    ctx.closePath();
                    ctx.fill();

                    // Engine flame
                    ctx.fillStyle = `rgba(255, 0, 255, ${0.5 + Math.random() * 0.5})`;
                    ctx.beginPath();
                    ctx.moveTo(-5, 10);
                    ctx.lineTo(0, 15 + Math.random() * 10);
                    ctx.lineTo(5, 10);
                    ctx.fill();

                    ctx.restore();
                }
            }

            ctx.restore();
            frameId = requestAnimationFrame(render);
        };

        frameId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(frameId);
    }, [width, height, transform, chunks, trail, avatarHead, quests, currentLevel]);

    return (
        <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none"
        />
    );
};

export default CanvasOverlay;
