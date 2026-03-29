
import React, { useEffect, useState } from 'react';
import { StreakState } from '../types';
import RetroIcon from './RetroIcon';

interface FlameHUDProps {
    streak: StreakState;
    minimized?: boolean;
}

const FlameHUD: React.FC<FlameHUDProps> = ({ streak, minimized = false }) => {
    const [pulse, setPulse] = useState(false);

    useEffect(() => {
        // Pulse animation trigger on mount/update
        setPulse(true);
        const t = setTimeout(() => setPulse(false), 1000);
        return () => clearTimeout(t);
    }, [streak.count]);

    // Visual Intensity Logic
    // 1-3: Blue/Cyan (Cold/Warm)
    // 4-6: Orange/Red (Hot)
    // 7+: Purple/Pink (Plasma/Cosmic)
    const getTheme = () => {
        if (streak.count >= 7) return {
            bg: 'bg-gradient-to-br from-fuchsia-600 to-purple-800',
            text: 'text-fuchsia-100',
            icon: 'text-fuchsia-300',
            shadow: 'shadow-[0_0_20px_rgba(192,38,211,0.6)]',
            flameColor: '#e879f9'
        };
        if (streak.count >= 4) return {
            bg: 'bg-gradient-to-br from-orange-500 to-red-700',
            text: 'text-orange-50',
            icon: 'text-yellow-300',
            shadow: 'shadow-[0_0_20px_rgba(239,68,68,0.6)]',
            flameColor: '#fca5a5'
        };
        return {
            bg: 'bg-gradient-to-br from-cyan-500 to-blue-600',
            text: 'text-cyan-50',
            icon: 'text-cyan-200',
            shadow: 'shadow-[0_0_15px_rgba(6,182,212,0.4)]',
            flameColor: '#a5f3fc'
        };
    };

    const theme = getTheme();

    if (minimized) {
        return (
            <div className={`flex items-center gap-1.5 transition-all duration-500 ${pulse ? 'scale-110' : 'scale-100'}`}>
                <RetroIcon name="flame" size={14} color={theme.flameColor} shadow={false} />
                <span className="text-xs text-white retro-font">x{streak.count}</span>
            </div>
        );
    }

    return (
        <div className={`
            relative flex items-center gap-3 p-2 pr-4 transition-all duration-500
            ${pulse ? 'scale-105' : ''}
        `}>
            {/* Flame Icon Container */}
            <div className="relative w-10 h-10 flex items-center justify-center">
                <RetroIcon
                    name="flame"
                    size={24}
                    color={theme.flameColor}
                />
                <div className="absolute -bottom-1 -right-1 bg-black text-white px-1.5 text-[8px] border border-white/20 retro-font">
                    {streak.count}D
                </div>
            </div>

            <div className="flex flex-col">
                <div className="text-[8px] uppercase tracking-wider opacity-80 flex items-center gap-1 retro-font text-white/70">
                    STREAK <RetroIcon name="trending" size={10} shadow={false} className="text-white" />
                </div>
                <div className="text-xl leading-none flex items-center gap-1 retro-font">
                    <span className="text-white">x{streak.multiplier.toFixed(1)}</span>
                    <RetroIcon name="lightning" size={14} color="#fde047" shadow={false} />
                </div>
            </div>

            {streak.pityActive && (
                <div className="absolute -top-2 -right-2 bg-red-600 text-white text-[8px] px-2 py-0.5 shadow-sm animate-bounce retro-font border border-red-400">
                    RECOVERED
                </div>
            )}
        </div>
    );
};

export default FlameHUD;
