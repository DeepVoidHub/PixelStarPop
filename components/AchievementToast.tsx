
import React, { useEffect, useState } from 'react';
import { Achievement } from '../types';
import { achievementManager } from '../utils/AchievementManager';
import RetroIcon from './RetroIcon';

const AchievementToast: React.FC = () => {
    const [queue, setQueue] = useState<Achievement[]>([]);
    const [current, setCurrent] = useState<Achievement | null>(null);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const remove = achievementManager.addListener((ach) => {
            setQueue(prev => [...prev, ach]);
        });
        return remove;
    }, []);

    useEffect(() => {
        if (!current && queue.length > 0) {
            setCurrent(queue[0]);
            setQueue(prev => prev.slice(1));
            setVisible(true);

            // Hide after duration
            setTimeout(() => {
                setVisible(false);
                setTimeout(() => {
                    setCurrent(null); // Clear to allow next one
                }, 300); // Wait for exit animation
            }, 4000);
        }
    }, [queue, current]);

    if (!current) return null;

    return (
        <div
            className={`fixed top-16 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform ${visible ? 'translate-y-0 opacity-100' : '-translate-y-10 opacity-0'}`}
        >
            <div
                className="relative bg-[#000044] border-2 border-yellow-500 p-2 flex items-center gap-3 shadow-[4px_4px_0px_rgba(0,0,0,0.5)] min-w-[240px]"
                style={{
                    imageRendering: 'pixelated',
                    fontFamily: '"Press Start 2P", monospace'
                }}
            >
                {/* Decoration Lines */}
                <div className="absolute inset-0.5 border border-white/10 pointer-events-none" />
                <div className="absolute -top-0.5 -left-0.5 w-1 h-1 bg-yellow-500" />
                <div className="absolute -top-0.5 -right-0.5 w-1 h-1 bg-yellow-500" />
                <div className="absolute -bottom-0.5 -left-0.5 w-1 h-1 bg-yellow-500" />
                <div className="absolute -bottom-0.5 -right-0.5 w-1 h-1 bg-yellow-500" />

                {/* Icon */}
                <div className="w-8 h-8 bg-black/40 border border-yellow-500 flex items-center justify-center relative shrink-0">
                    <div className="animate-bounce">
                        <RetroIcon name={current.icon as any} size={16} />
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <div className="flex items-center gap-1.5 mb-1">
                        <RetroIcon name="trophy" size={8} color="#facc15" shadow={false} />
                        <span className="text-yellow-400 text-[8px] uppercase tracking-widest leading-none">Unlocked!</span>
                    </div>
                    <div className="text-white text-[10px] leading-tight truncate drop-shadow-md">{current.name}</div>
                </div>

                {/* Reward */}
                <div className="flex flex-col items-end justify-center border-l border-white/10 pl-2">
                    <div className="text-yellow-500 font-bold text-[10px] leading-none">
                        +{current.xpReward}
                    </div>
                    <div className="text-[6px] text-slate-500 uppercase mt-0.5">XP</div>
                </div>
            </div>
        </div>
    );
};

export default AchievementToast;
