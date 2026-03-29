
import React, { useRef, useEffect, useState } from 'react';
import { useInfiniteMap } from '../hooks/useInfiniteMap';
import { useZoomGesture } from '../hooks/useZoomGesture';
import { getLevelPosition } from '../utils/MapGen';
import { WorldType, MapQuest, MapNode } from '../types';
import { TrailPoint } from '../hooks/usePlayerTrail';
import CanvasOverlay from './CanvasOverlay';
import ChunkCell from './ChunkCell';
import { SecretRevealEffect } from './SecretRevealEffect';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

interface InfiniteMapScreenProps {
    currentLevel: number;
    maxReachedLevel: number;
    onNodeSelect: (level: number, world: WorldType) => void;
    trail: TrailPoint[];
    exploredPercent: number;
    avatarHead: TrailPoint;
    quests?: MapQuest[];
}

const InfiniteMapScreen: React.FC<InfiniteMapScreenProps> = ({
    currentLevel,
    maxReachedLevel,
    onNodeSelect,
    trail,
    exploredPercent,
    avatarHead,
    quests = []
}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const domLayerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const [isRevealing, setIsRevealing] = useState(false);

    // 0 = Galaxy (Dots), 1 = Sector (Nodes), 2 = System (Nodes + Labels)
    const [lodTier, setLodTier] = useState(1);

    // Map Logic
    const { chunks, updateViewport } = useInfiniteMap(maxReachedLevel);

    // Check for secrets when transform changes
    const checkForSecrets = (dx: number, dy: number, dk: number, dw: number, dh: number) => {
        if (dk < 2.5 || isRevealing) return; // Must be very zoomed in

        const cx = (dw / 2 - dx) / dk;
        const cy = (dh / 2 - dy) / dk;

        for (const chunk of chunks) {
            for (const node of chunk.nodes) {
                if (node.isSecret) {
                    const dist = Math.sqrt((node.x - cx) ** 2 + (node.y - cy) ** 2);
                    if (dist < 40) { // Near center
                        triggerSecret(node);
                        return;
                    }
                }
            }
        }
    };

    const triggerSecret = (node: MapNode) => {
        setIsRevealing(true);
        soundManager.playShoot();

        setTimeout(() => {
            soundManager.playWin();
            setIsRevealing(false);
            onNodeSelect(node.level, 'VOID_NEXUS');
        }, 2000);
    };

    // Gestures
    const { transformRef, handlers, zoomTo } = useZoomGesture((zx, zy, zk) => {
        // Imperatively update DOM layer for performance (Fixes Bug 1: Stuck Nodes)
        if (domLayerRef.current) {
            domLayerRef.current.style.transform = `translate(${zx}px, ${zy}px) scale(${zk})`;
        }

        // Handle LOD Switching
        let newTier = 0;
        if (zk >= 0.8) newTier = 2;
        else if (zk >= 0.25) newTier = 1;

        if (newTier !== lodTier) {
            setLodTier(newTier);
        }

        if (dimensions.width > 0) {
            updateViewport(zx, zy, zk, dimensions.width, dimensions.height);
            checkForSecrets(zx, zy, zk, dimensions.width, dimensions.height);
        }
    });

    // Resize Observer
    useEffect(() => {
        if (!containerRef.current) return;
        const obs = new ResizeObserver(entries => {
            const { width, height } = entries[0].contentRect;
            setDimensions({ width, height });
        });
        obs.observe(containerRef.current);
        return () => obs.disconnect();
    }, []);

    // Initial Center
    useEffect(() => {
        if (dimensions.width > 0) {
            handleRecenter();
        }
    }, [dimensions.width]);

    const handleRecenter = () => {
        const pos = getLevelPosition(currentLevel);
        zoomTo(pos.x, pos.y, 1, dimensions.width, dimensions.height);
        soundManager.playClick();
    };

    const { x, y, k } = transformRef.current;

    return (
        <div
            ref={containerRef}
            className="w-full h-full bg-[#000022] relative overflow-hidden select-none"
            {...handlers}
        >
            <SecretRevealEffect active={isRevealing} />

            {/* 1. Canvas Layer */}
            <CanvasOverlay
                width={dimensions.width}
                height={dimensions.height}
                transform={transformRef.current}
                chunks={chunks}
                trail={trail}
                avatarHead={avatarHead}
                quests={quests}
                currentLevel={currentLevel}
            />

            {/* 2. Virtualized DOM Layer - Buttons need pointer events */}
            <div
                ref={domLayerRef}
                className="absolute top-0 left-0 w-full h-full origin-top-left will-change-transform"
                style={{
                    transform: `translate(${x}px, ${y}px) scale(${k})`,
                    pointerEvents: 'auto'
                }}
            >
                {chunks.map(chunk => (
                    <ChunkCell
                        key={chunk.id}
                        chunk={chunk}
                        currentLevel={currentLevel}
                        maxReachedLevel={maxReachedLevel}
                        onNodeSelect={onNodeSelect}
                        lodTier={lodTier}
                        quests={quests}
                    />
                ))}
            </div>

            {/* 3. HUD Layer */}
            <div className="absolute top-4 right-4 text-right pointer-events-none">
                <div className="text-[10px] text-[#00AAAA] font-bold uppercase tracking-widest retro-font mb-1">Explored</div>
                <div className="text-xl font-black text-white retro-font">{exploredPercent}%</div>
            </div>

            <div className="absolute top-4 left-4 pointer-events-none flex flex-col gap-2">
                <div className="retro-panel bg-[#000033]/80 backdrop-blur text-white text-[8px] show-scanlines px-2 py-1 border border-[#4444AA] flex items-center gap-2 w-fit retro-font">
                    <span>LOD: {lodTier === 0 ? 'GALAXY' : lodTier === 1 ? 'SECTOR' : 'SYSTEM'}</span>
                    <span className="text-[#4444AA]">|</span>
                    <span>CHUNKS: {chunks.length}</span>
                </div>
                {k > 2.0 && (
                    <div className="bg-[#440044]/80 text-[#FF00FF] text-[8px] px-3 py-1 border border-[#FF00FF] animate-pulse retro-font">
                        SCANNING FOR ANOMALIES...
                    </div>
                )}
            </div>

            {/* Recenter Button */}
            <div className="absolute bottom-6 right-6 z-50">
                <button
                    onClick={handleRecenter}
                    className="retro-btn w-12 h-12 flex items-center justify-center p-0 rounded-none shadow-[4px_4px_0_#000000]"
                >
                    <RetroIcon name="compass" size={20} />
                </button>
            </div>
        </div>
    );
};

export default InfiniteMapScreen;
