
import React, { useRef, useEffect, useState } from 'react';
import { useInfiniteMap } from '../hooks/useInfiniteMap';
import { useZoomGesture } from '../hooks/useZoomGesture';
import { CHUNK_CONFIG, BIOME_COLORS, getLevelPosition, getBiomeAt } from '../utils/MapGen';
import { MapNode, WorldType, MapQuest } from '../types';
import { TrailPoint } from '../hooks/usePlayerTrail';
import { drawBossNode } from './BossNode';
import { drawEventNode } from './EventNode';
import { drawWormholeNode } from './WormholeNode';
import { drawQuestPin } from './QuestPin';
import { usePortal } from '../hooks/usePortal';
import { useBiomeParticles } from '../hooks/useBiomeParticles';
import { drawBiomeBackground } from './BiomeBackground';
import { useQuality } from '../hooks/useQuality';

interface ZoomCanvasProps {
    currentLevel: number;
    maxReachedLevel: number;
    onNodeSelect: (level: number, world: WorldType) => void;
    trail: TrailPoint[];
    exploredPercent: number;
    avatarHead: TrailPoint;
    quests?: MapQuest[]; // New Prop
}

const ZoomCanvas: React.FC<ZoomCanvasProps> = ({ 
    currentLevel, 
    maxReachedLevel, 
    onNodeSelect, 
    trail, 
    exploredPercent,
    avatarHead,
    quests = []
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const { isWormholeUnlocked } = usePortal();
    const { updateParticles, drawParticles } = useBiomeParticles();
    
    // Quality settings for performance optimization
    const { quality, isLowQuality } = useQuality();
    const frameCounter = useRef<number>(0);
    
    // Map State
    const { chunks, updateViewport } = useInfiniteMap(maxReachedLevel);
    
    // Gestures & Transform
    const { transformRef, handlers, zoomTo } = useZoomGesture((x, y, k) => {
        if (dimensions.width > 0) {
            updateViewport(x, y, k, dimensions.width, dimensions.height);
        }
    });

    // Resize Observer
    useEffect(() => {
        if (!containerRef.current) return;
        const obs = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            if (canvasRef.current) {
                canvasRef.current.width = width;
                canvasRef.current.height = height;
            }
            setDimensions({ width, height });
        });
        obs.observe(containerRef.current);
        return () => obs.disconnect();
    }, []);

    // Initial Zoom to Player
    useEffect(() => {
        if (dimensions.width > 0) {
            const pos = getLevelPosition(currentLevel);
            zoomTo(pos.x, pos.y, 1, dimensions.width, dimensions.height);
        }
    }, [dimensions.width, currentLevel]);

    // Render Loop - always run at full FPS for smooth experience
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        
        // Ensure pixel-art look
        ctx.imageSmoothingEnabled = false;

        let frameId: number;
        const startTime = Date.now();

        const render = () => {
            const now = Date.now();
            const time = (now - startTime) / 1000;

            frameCounter.current++;

            const { width, height } = canvas;
            const { x, y, k } = transformRef.current;
            
            // 1. Determine Biome at Center of Screen
            // Viewport Center in Screen Coords: width/2, height/2
            // Viewport Center in World Coords: (width/2 - x) / k, (height/2 - y) / k
            const centerWorldX = (width / 2 - x) / k;
            const centerWorldY = (height / 2 - y) / k;
            const currentBiome = getBiomeAt(centerWorldX, centerWorldY);

            // 2. Update Particles & Draw Background Layer
            // Skip particle updates on LOW quality or when zoomed out (k < 0.4)
            const shouldDrawParticles = !isLowQuality && k > 0.4;
            
            if (shouldDrawParticles) {
                updateParticles(currentBiome, width, height);
            }
            drawBiomeBackground(ctx, currentBiome, width, height, x, y, k);
            
            // 3. Draw Particles (Behind map content) - skip on LOW quality or when zoomed out
            if (shouldDrawParticles) {
                drawParticles(ctx);
            }

            ctx.save();
            ctx.translate(x, y);
            ctx.scale(k, k);

            // Level of Detail - more aggressive LOD thresholds on low quality
            const lodThresholds = isLowQuality 
                ? { galaxy: 0.3, sector: 0.7 } 
                : { galaxy: 0.2, sector: 0.6 };
            const lod = k < lodThresholds.galaxy ? 0 : k < lodThresholds.sector ? 1 : 2;

            // 4. Draw Chunks (Terrain only, transparent to show background)
            chunks.forEach(chunk => {
                if (lod === 0) {
                    // In Galaxy view, we still draw faint chunk boxes to show explored area structure
                    ctx.fillStyle = 'rgba(255,255,255,0.02)';
                    ctx.fillRect(chunk.worldX, chunk.worldY, chunk.size, chunk.size);
                } else {
                    const tileSize = CHUNK_CONFIG.TILE_SIZE;
                    if (k > 0.4) {
                        // Draw Biome Tiles
                        chunk.tiles.forEach((row, r) => {
                            row.forEach((biome, c) => {
                                if (!biome) return;
                                // Use biome color but with opacity to blend with parallax bg
                                ctx.fillStyle = BIOME_COLORS[biome];
                                ctx.globalAlpha = 0.3; // Semi-transparent
                                ctx.fillRect(chunk.worldX + c * tileSize, chunk.worldY + r * tileSize, tileSize + 1, tileSize + 1);
                                ctx.globalAlpha = 1.0;
                            });
                        });
                    } else {
                        // Simplified chunk block
                        ctx.fillStyle = BIOME_COLORS[chunk.tiles[0][0]];
                        ctx.globalAlpha = 0.2;
                        ctx.fillRect(chunk.worldX, chunk.worldY, chunk.size, chunk.size);
                        ctx.globalAlpha = 1.0;
                    }
                }
            });

            // 5. Draw Trail (Glowing Neon Line)
            if (trail.length > 1) {
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                
                // Outer Glow - skip shadow on LOW quality
                if (quality.enableShadows) {
                    ctx.shadowBlur = 15;
                    ctx.shadowColor = '#06b6d4'; // Cyan glow
                }
                ctx.lineWidth = lod === 0 ? 20 : 6;
                ctx.strokeStyle = '#06b6d4';
                
                ctx.beginPath();
                ctx.moveTo(trail[0].x, trail[0].y);
                for (let i = 1; i < trail.length; i++) {
                    ctx.lineTo(trail[i].x, trail[i].y);
                }
                ctx.stroke();

                // Inner Core
                ctx.shadowBlur = 0;
                ctx.lineWidth = lod === 0 ? 10 : 2;
                ctx.strokeStyle = '#cffafe'; // White-cyan core
                ctx.stroke();
            }

            // 6. Draw Nodes
            chunks.forEach(chunk => {
                 chunk.nodes.forEach(node => {
                     // Check if boss or event, use special renderers
                     if (node.isWormhole && lod > 0) {
                         drawWormholeNode(ctx, node.x, node.y, time, isWormholeUnlocked);
                         return;
                     }

                     if (node.isBoss && lod > 0) {
                         drawBossNode(ctx, node.x, node.y, time, node.level === currentLevel);
                         return; // Skip default draw
                     }

                     if (node.event && lod > 0) {
                         drawEventNode(ctx, node.x, node.y, node.event, time);
                         return; // Skip default draw
                     }

                     // Default Node Drawing
                     if (lod === 0) {
                        // Simple Dots for Galaxy View
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, node.isBoss ? 60 : 25, 0, Math.PI * 2);
                        ctx.fillStyle = node.level <= maxReachedLevel ? '#22d3ee' : '#475569';
                        if (node.isBoss) ctx.fillStyle = '#ef4444';
                        if (node.event) ctx.fillStyle = node.event.color;
                        if (node.isWormhole) ctx.fillStyle = '#a855f7';
                        ctx.fill();
                     } else {
                        const isCurrent = node.level === currentLevel;
                        const isUnlocked = node.level <= maxReachedLevel;
                        const radius = 20;
                        const baseColor = isUnlocked ? '#10b981' : '#334155';

                        // Pulsing Current Level Indicator
                        if (isCurrent) {
                            ctx.beginPath();
                            const pulse = 10 + Math.sin(time * 3) * 5;
                            ctx.arc(node.x, node.y, radius + pulse, 0, Math.PI * 2);
                            ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
                            ctx.fill();
                        }

                        // Node Circle
                        ctx.beginPath();
                        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
                        ctx.fillStyle = baseColor;
                        ctx.fill();
                        ctx.strokeStyle = '#fff';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                        
                        // Level Text
                        if (lod === 2) {
                            ctx.fillStyle = 'white';
                            ctx.font = `bold 12px "Outfit", sans-serif`;
                            ctx.textAlign = 'center';
                            ctx.textBaseline = 'middle';
                            ctx.fillText(node.level.toString(), node.x, node.y);
                        }
                     }
                 });
            });

            // 6.5 Draw Quest Pins (New)
            if (quests && lod > 0) {
                quests.forEach(quest => {
                    drawQuestPin(ctx, quest.x, quest.y, quest, time);
                });
            }

            // 7. Draw Avatar (Pet)
            if (avatarHead) {
                const px = avatarHead.x;
                // Skip animation on LOW quality
                const py = isLowQuality 
                    ? avatarHead.y - 30 
                    : avatarHead.y - 30 + Math.sin(time * 2) * 10; // Floating bounce
                
                // Skip shadow on LOW quality
                if (quality.enableShadows) {
                    ctx.shadowBlur = 20;
                    ctx.shadowColor = '#a855f7'; // Purple glow
                }
                
                // Pet Body
                ctx.beginPath();
                ctx.arc(px, py, 15, 0, Math.PI * 2);
                ctx.fillStyle = '#d8b4fe';
                ctx.fill();
                
                // Pet Eyes
                ctx.fillStyle = '#000';
                ctx.beginPath(); ctx.arc(px - 5, py - 2, 2, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(px + 5, py - 2, 2, 0, Math.PI * 2); ctx.fill();
                
                // Pet Wings (Animated) - skip on LOW quality
                if (!isLowQuality) {
                    const wingFlap = Math.sin(time * 10) * 5;
                    ctx.fillStyle = 'rgba(216, 180, 254, 0.5)';
                    ctx.beginPath();
                    ctx.ellipse(px - 18, py, 10, 5, -0.2 + wingFlap * 0.05, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.ellipse(px + 18, py, 10, 5, 0.2 - wingFlap * 0.05, 0, Math.PI * 2);
                    ctx.fill();
                }

                ctx.shadowBlur = 0;
            }

            ctx.restore();

            // 8. Draw Mini-map (Overlay)
            const mmSize = 120;
            const mmPadding = 16;
            const mmX = width - mmSize - mmPadding;
            const mmY = mmPadding;

            // Background
            ctx.save();
            ctx.translate(mmX, mmY);
            
            ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
            ctx.strokeStyle = 'rgba(255,255,255,0.2)';
            ctx.lineWidth = 1;
            
            // Clip round shape
            ctx.beginPath();
            ctx.arc(mmSize/2, mmSize/2, mmSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.clip();

            // Calculate mini-map scale/offset
            // Center mini-map on avatar
            const mmScale = 0.05; 
            const centerOffsetX = mmSize/2 - avatarHead.x * mmScale;
            const centerOffsetY = mmSize/2 - avatarHead.y * mmScale;

            // Draw simplified chunks on minimap
            chunks.forEach(chunk => {
                 const mx = chunk.worldX * mmScale + centerOffsetX;
                 const my = chunk.worldY * mmScale + centerOffsetY;
                 const mSize = chunk.size * mmScale;
                 
                 // Only draw if roughly visible in minimap
                 if (mx + mSize < 0 || mx > mmSize || my + mSize < 0 || my > mmSize) return;

                 ctx.fillStyle = BIOME_COLORS[chunk.tiles[0][0]];
                 ctx.fillRect(mx, my, mSize, mSize);
            });

            // Draw Trail on minimap
            if (trail.length > 1) {
                ctx.beginPath();
                ctx.moveTo(trail[0].x * mmScale + centerOffsetX, trail[0].y * mmScale + centerOffsetY);
                for(let i=1; i<trail.length; i++) {
                    ctx.lineTo(trail[i].x * mmScale + centerOffsetX, trail[i].y * mmScale + centerOffsetY);
                }
                ctx.strokeStyle = '#06b6d4';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

            // Draw Avatar Indicator
            ctx.beginPath();
            ctx.arc(mmSize/2, mmSize/2, 3, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();

            // Draw Quest Pins on Minimap
            if (quests) {
                quests.forEach(q => {
                    const qx = q.x * mmScale + centerOffsetX;
                    const qy = q.y * mmScale + centerOffsetY;
                    ctx.beginPath();
                    ctx.arc(qx, qy, 4, 0, Math.PI * 2);
                    ctx.fillStyle = q.isCompleted ? '#fbbf24' : '#f43f5e';
                    ctx.fill();
                });
            }

            // Viewport Box
            const vpW = width / k * mmScale;
            const vpH = height / k * mmScale;
            ctx.strokeStyle = 'rgba(255,255,255,0.5)';
            ctx.lineWidth = 1;
            ctx.strokeRect(mmSize/2 - vpW/2, mmSize/2 - vpH/2, vpW, vpH);

            ctx.restore();

            frameId = requestAnimationFrame(render);
        };

        frameId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(frameId);
    }, [chunks, currentLevel, maxReachedLevel, trail, avatarHead, isWormholeUnlocked, quests]);

    const handleCanvasClick = (e: React.MouseEvent) => {
        const rect = canvasRef.current?.getBoundingClientRect();
        if (!rect) return;
        
        const clickX = e.clientX - rect.left;
        const clickY = e.clientY - rect.top;
        
        const { x, y, k } = transformRef.current;
        const worldX = (clickX - x) / k;
        const worldY = (clickY - y) / k;
        
        let clickedNode: MapNode | null = null;
        
        for (const chunk of chunks) {
            for (const node of chunk.nodes) {
                const dist = Math.sqrt((node.x - worldX) ** 2 + (node.y - worldY) ** 2);
                if (dist < 40) {
                    clickedNode = node;
                    break;
                }
            }
            if (clickedNode) break;
        }

        if (clickedNode) {
             if (clickedNode.isWormhole || clickedNode.level <= maxReachedLevel) {
                 onNodeSelect(clickedNode.level, clickedNode.biome);
             }
        }
    };

    return (
        <div ref={containerRef} className="w-full h-full bg-slate-950 overflow-hidden relative touch-none select-none">
            <canvas
                ref={canvasRef}
                className="block w-full h-full cursor-move"
                {...handlers}
                onClick={handleCanvasClick}
            />
            
            {/* Top Right Mini-map Label */}
            <div className="absolute top-[140px] right-4 text-right pointer-events-none">
                <div className="text-[10px] text-cyan-400 font-bold uppercase tracking-widest">Explored</div>
                <div className="text-xl font-black text-white font-mono">{exploredPercent}%</div>
            </div>

            {/* Top Left Stats */}
            <div className="absolute top-4 left-4 pointer-events-none flex flex-col gap-1">
                 <div className="bg-black/50 backdrop-blur text-white text-xs px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-3 w-fit">
                     <span>LOD: {transformRef.current.k < 0.2 ? 'GALAXY' : transformRef.current.k < 0.6 ? 'SECTOR' : 'SYSTEM'}</span>
                     <span className="text-slate-500">|</span>
                     <span>Chunks: {chunks.length}</span>
                 </div>
            </div>
        </div>
    );
};

export default ZoomCanvas;
