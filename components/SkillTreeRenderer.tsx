
import React, { useRef, useState, useEffect, useMemo } from 'react';
import { SKILL_TREE_NODES } from '../data/SkillTreeData';
import { useSkillStore } from '../store/skillStore';
import { SkillNode } from '../types';
import RetroIcon from './RetroIcon';

interface Props {
    onNodeSelect: (node: SkillNode) => void;
    selectedNodeId: string | null;
}

const BRANCH_COLORS: Record<string, string> = {
    PRECISION: '#3b82f6',
    CHAOS: '#ef4444',
    SOVEREIGN: '#eab308',
    COMBO: '#a855f7',
    ESSENCE: '#22c55e',
    UTILITY: '#10b981',
    TIME: '#06b6d4'
};

const SkillTreeRenderer: React.FC<Props> = ({ onNodeSelect, selectedNodeId }) => {
    const unlockedIds = useSkillStore(s => s.unlockedNodeIds);
    const containerRef = useRef<HTMLDivElement>(null);

    const [transform, setTransform] = useState({ x: 0, y: 0, k: 0.6 });
    const [isDragging, setIsDragging] = useState(false);
    const lastPos = useRef({ x: 0, y: 0 });

    useEffect(() => {
        if (containerRef.current) {
            setTransform(t => ({
                ...t,
                x: containerRef.current!.offsetWidth / 2,
                y: containerRef.current!.offsetHeight / 2
            }));
        }
    }, []);

    const handleWheel = (e: React.WheelEvent) => {
        e.preventDefault();
        const scaleAmount = -e.deltaY * 0.001;
        const newScale = Math.min(2, Math.max(0.2, transform.k + scaleAmount));
        setTransform(prev => ({ ...prev, k: newScale }));
    };

    const handlePointerDown = (e: React.PointerEvent) => {
        setIsDragging(true);
        lastPos.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging) return;
        const dx = e.clientX - lastPos.current.x;
        const dy = e.clientY - lastPos.current.y;
        setTransform(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        lastPos.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = () => setIsDragging(false);

    // Render nodes using HTML/CSS for interactivity
    const nodes = useMemo(() => SKILL_TREE_NODES.map(node => {
        const isUnlocked = unlockedIds.includes(node.id);
        const isSelected = selectedNodeId === node.id;
        const isUnlockable = !isUnlocked && node.parentIds.some(pid => unlockedIds.includes(pid));
        const color = BRANCH_COLORS[node.branch];
        const size = node.type === 'KEYSTONE' ? 64 : node.type === 'MAJOR' ? 48 : 32;

        return (
            <div
                key={node.id}
                onClick={(e) => { e.stopPropagation(); onNodeSelect(node); }}
                className={`absolute flex items-center justify-center cursor-pointer transition-all duration-200
                    ${isSelected ? 'z-30 scale-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]' : 'z-20 hover:scale-110'}
                    ${isUnlocked ? '' : isUnlockable ? 'opacity-80' : 'opacity-40 grayscale'}
                `}
                style={{
                    left: node.x,
                    top: node.y,
                    width: size,
                    height: size,
                    transform: 'translate(-50%, -50%)',
                }}
            >
                {/* Outer Shape Frame */}
                <div
                    className={`absolute inset-0 flex items-center justify-center border-4 transition-colors duration-200
                        ${node.type === 'KEYSTONE' ? 'rotate-45' : ''}
                    `}
                    style={{
                        borderColor: isUnlocked || isSelected ? color : '#475569',
                        backgroundColor: isUnlocked ? `${color}20` : '#0f172a',
                        boxShadow: isUnlocked ? `0 0 10px ${color}40, inset 0 0 10px ${color}40` : 'none'
                    }}
                >
                    {/* Inner Fill */}
                    <div
                        className={`absolute inset-2 transition-all duration-200`}
                        style={{
                            backgroundColor: isUnlocked ? color : 'transparent',
                            opacity: isUnlocked ? 1 : 0
                        }}
                    ></div>
                </div>

                {/* Icon Container (Counter-rotate for keystones to keep icon upright) */}
                <div className={`relative z-10 ${node.type === 'KEYSTONE' ? '' : ''}`}>
                    {node.type === 'KEYSTONE' && <RetroIcon name="hexagon" size={32} color={isUnlocked ? '#fff' : color} shadow={false} />}
                    {node.type === 'MAJOR' && <RetroIcon name="star" size={24} color={isUnlocked ? '#fff' : color} shadow={false} />}
                    {node.type === 'MINOR' && <div className={`w-3 h-3 ${isUnlocked ? 'bg-white' : ''}`} style={{ backgroundColor: isUnlocked ? '#fff' : color }}></div>}
                </div>

                {/* Selection Indicator */}
                {isSelected && (
                    <div className={`absolute -inset-3 border-2 border-white animate-pulse pointer-events-none
                         ${node.type === 'KEYSTONE' ? 'rotate-45' : ''}
                    `}></div>
                )}

                {/* Unlockable Pulse */}
                {isUnlockable && !isSelected && (
                    <div className={`absolute -inset-2 border border-white/50 animate-ping pointer-events-none opacity-50
                        ${node.type === 'KEYSTONE' ? 'rotate-45' : ''}
                    `}></div>
                )}
            </div>
        );
    }), [unlockedIds, selectedNodeId]);

    // Render connections using SVG
    const lines = useMemo(() => {
        const renderedLines: React.ReactElement[] = [];
        SKILL_TREE_NODES.forEach(node => {
            node.parentIds.forEach(pid => {
                const parent = SKILL_TREE_NODES.find(n => n.id === pid);
                if (parent) {
                    const isUnlocked = unlockedIds.includes(node.id) && unlockedIds.includes(pid);
                    const color = BRANCH_COLORS[node.branch];

                    renderedLines.push(
                        <line
                            key={`${node.id}-${pid}`}
                            x1={node.x}
                            y1={node.y}
                            x2={parent.x}
                            y2={parent.y}
                            stroke={isUnlocked ? color : '#334155'}
                            strokeWidth={isUnlocked ? 4 : 2}
                            opacity={isUnlocked ? 0.8 : 0.3}
                            strokeLinecap="square"
                            filter={isUnlocked ? 'url(#glow)' : undefined}
                        />
                    );
                }
            });
        });
        return renderedLines;
    }, [unlockedIds]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full bg-[#050510] relative overflow-hidden cursor-move touch-none font-mono"
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onClick={() => onNodeSelect(null as any)}
        >
            {/* Retro Background Layer */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {/* Grid */}
                <div className="absolute inset-0 opacity-20"
                    style={{
                        backgroundImage: 'linear-gradient(#334155 1px, transparent 1px), linear-gradient(90deg, #334155 1px, transparent 1px)',
                        backgroundSize: '40px 40px'
                    }}>
                </div>
                {/* Scanlines */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] z-10 bg-[length:100%_4px,3px_100%] pointer-events-none"></div>
                {/* Vignette */}
                <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/80 z-20 pointer-events-none"></div>
            </div>

            <div
                style={{
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
                    transformOrigin: '0 0',
                    width: 0,
                    height: 0,
                    position: 'absolute',
                    zIndex: 30
                }}
            >
                {/* Connections Layer */}
                <svg className="overflow-visible absolute top-0 left-0 pointer-events-none">
                    <defs>
                        <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="2" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                    </defs>
                    {lines}
                </svg>

                {/* Nodes Layer */}
                {nodes}
            </div>
        </div>
    );
};

export default SkillTreeRenderer;
