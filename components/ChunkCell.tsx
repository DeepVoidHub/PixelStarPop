
import React from 'react';
import { MapChunk, WorldType, MapQuest, SpecialMechanic } from '../types';
import RetroIcon from './RetroIcon';

const getMechanicName = (mechanic: SpecialMechanic): string => {
    const names: Record<SpecialMechanic, string> = {
        [SpecialMechanic.SPIKES]: 'SPIKES',
        [SpecialMechanic.CHAIN_BOMBS]: 'CHAIN BOMBS',
        [SpecialMechanic.CHAIN_EXPLOSIONS]: 'CHAIN EXPLOSIONS',
        [SpecialMechanic.SIDE_CANNONS]: 'SIDE CANNONS',
        [SpecialMechanic.ORBITING_WHEEL]: 'ORBITING WHEEL',
        [SpecialMechanic.WIND_GUSTS]: 'WIND GUSTS',
        [SpecialMechanic.BLACK_HOLE]: 'BLACK HOLE',
        [SpecialMechanic.GRAVITY_WELLS]: 'GRAVITY WELLS',
        [SpecialMechanic.COLOR_ROTATORS]: 'COLOR ROTATORS',
        [SpecialMechanic.SHIELD_BUBBLES]: 'SHIELD BUBBLES',
        [SpecialMechanic.TELEPORTING_BUBBLES]: 'TELEPORTING',
        [SpecialMechanic.GROWING_BUBBLES]: 'GROWING BUBBLES'
    };
    return names[mechanic] || 'SPECIAL';
};

interface ChunkCellProps {
    chunk: MapChunk;
    currentLevel: number;
    maxReachedLevel: number;
    onNodeSelect: (level: number, world: WorldType) => void;
    lodTier: number; // 0 = Hidden, 1 = Icons, 2 = Icons+Labels
    quests: MapQuest[];
}

const ChunkCell: React.FC<ChunkCellProps> = ({
    chunk,
    currentLevel,
    maxReachedLevel,
    onNodeSelect,
    lodTier,
    quests
}) => {
    // LOD 0: Dom hidden (Canvas uses dots)
    if (lodTier === 0) return null;

    return (
        <div
            className="absolute pointer-events-auto"
            style={{
                left: chunk.worldX,
                top: chunk.worldY,
                width: chunk.size,
                height: chunk.size,
            }}
        >
            {chunk.nodes.map(node => {
                const isUnlocked = node.level <= maxReachedLevel || node.level === currentLevel;
                const isCurrent = node.level === currentLevel;
                const isSpecial = node.isWormhole || node.isMilestone || node.isBoss || node.event || !!node.specialMechanic;
                const hasQuest = quests.some(q => !q.isCompleted && q.targetLevel === node.level);

                // Relativize coords
                const left = node.x - chunk.worldX;
                const top = node.y - chunk.worldY;
                const size = (isSpecial || isCurrent) ? 60 : 40;

                const isCanvasRendered = isSpecial || isCurrent;

                return (
                    <button
                        key={node.level}
                        onClick={(e) => {
                            e.stopPropagation();
                            onNodeSelect(node.level, node.biome);
                        }}
                        onPointerDown={(e) => {
                            e.stopPropagation();
                        }}
                        disabled={!isUnlocked && !node.isWormhole && !node.isMilestone}
                        className={`
                            absolute flex items-center justify-center transition-transform active:scale-95 group retro-font
                            ${isCanvasRendered ? 'bg-transparent' : (isUnlocked ? 'bg-[#000033] border-2 border-[#4444AA] hover:bg-[#000044] hover:border-[#6666CC] shadow-[2px_2px_0_#000000]' : 'bg-[#111111] border border-[#333333] opacity-60')}
                        `}
                        style={{
                            left: left,
                            top: top,
                            width: size,
                            height: size,
                            transform: 'translate(-50%, -50%)',
                        }}
                    >
                        {/* Only show content for Standard Non-Current Nodes here. 
                            Special nodes are drawn by CanvasOverlay. */}

                        {!isCanvasRendered && (
                            <>
                                {hasQuest && <div className="absolute -top-2 -right-1 text-yellow-400 animate-bounce"><RetroIcon name="lightning" size={16} color="currentColor" shadow={false} /></div>}
                                <span className={`text-[10px] font-bold ${isUnlocked ? 'text-white' : 'text-slate-600'}`}>
                                    {isUnlocked ? node.level : <RetroIcon name="lock" size={12} shadow={false} />}
                                </span>
                            </>
                        )}

                        {/* Floating Labels for canvas-rendered nodes (Text is better in DOM for readability) */}
                        {isCanvasRendered && lodTier >= 2 && (
                            <div className="absolute top-full mt-4 bg-black/80 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap backdrop-blur-sm pointer-events-none z-30 font-bold border border-white/10">
                                {node.isMilestone ? 'MILESTONE' : node.isWormhole ? 'WORMHOLE' : node.isBoss ? 'BOSS' : node.event ? 'EVENT' : node.specialMechanic ? getMechanicName(node.specialMechanic) : `LVL ${node.level}`}
                            </div>
                        )}

                        {/* Tooltip for special mechanics on hover */}
                        {node.specialMechanic && lodTier >= 1 && (
                            <div className="absolute bottom-full mb-2 bg-slate-900/95 text-white text-[9px] px-2 py-1 rounded whitespace-nowrap backdrop-blur-sm pointer-events-none z-30 border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity">
                                {getMechanicName(node.specialMechanic)}
                            </div>
                        )}
                    </button>
                );
            })}
        </div>
    );
};

export default ChunkCell;
