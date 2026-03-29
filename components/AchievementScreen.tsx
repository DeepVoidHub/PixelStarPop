
import React, { useMemo, useState } from 'react';
import { Achievement, AchievementCategory } from '../types';
import { ACHIEVEMENTS_DATA } from '../constants';
import { achievementManager } from '../utils/AchievementManager';
import RetroIcon from './RetroIcon';

interface Props {
    onClose: () => void;
}

const AchievementScreen: React.FC<Props> = ({ onClose }) => {
    const [activeFilter, setActiveFilter] = useState<AchievementCategory | 'ALL'>('ALL');
    const allProgress = achievementManager.getAllProgress();
    const totalXP = achievementManager.getScore();
    const currentRank = achievementManager.getRank();

    // Calculate total possible XP
    const maxXP = ACHIEVEMENTS_DATA.reduce((acc, curr) => acc + curr.xpReward, 0);
    const unlockedCount = Object.values(allProgress).filter(p => p.unlocked).length;
    const isGrandMaster = currentRank.id === 'GRAND_MASTER';

    const filteredAchievements = useMemo(() => {
        let data = ACHIEVEMENTS_DATA;
        if (activeFilter !== 'ALL') {
            data = data.filter(a => a.category === activeFilter);
        }
        // Sort: Unlocked first, then by XP reward
        return data.sort((a, b) => {
            const aUnlock = allProgress[a.id]?.unlocked ? 1 : 0;
            const bUnlock = allProgress[b.id]?.unlocked ? 1 : 0;
            if (aUnlock !== bUnlock) return bUnlock - aUnlock;
            return b.xpReward - a.xpReward;
        });
    }, [activeFilter, allProgress]);

    const categories: { id: AchievementCategory | 'ALL', label: string }[] = [
        { id: 'ALL', label: 'All' },
        { id: 'PROGRESSION', label: 'Progress' },
        { id: 'SKILL', label: 'Skill' },
        { id: 'USAGE', label: 'Stats' },
        { id: 'COLLECTION', label: 'Collect' }
    ];

    return (
        <div className="absolute inset-0 z-40 bg-[#000022] flex flex-col animate-in slide-in-from-bottom duration-300">
            {/* Retro Header */}
            <div className="p-4 bg-[#000033] border-b-4 border-[#4444AA] flex flex-col gap-4 relative z-50">
                <div className="flex justify-between items-center">
                    <button
                        onClick={onClose}
                        className="w-10 h-10 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]"
                    >
                        <RetroIcon name="arrow-left" size={20} />
                    </button>
                    <div className="flex items-center gap-2">
                        <RetroIcon name="trophy" size={20} color="#FFFF00" />
                        <h1 className="text-xl text-[#FFFF00] retro-font text-center" style={{ textShadow: '2px 2px 0 #666600' }}>
                            MEDALS
                        </h1>
                    </div>
                    <div className="w-10"></div>
                </div>

                {/* Score Panel */}
                <div className="retro-panel bg-[#000044] p-3 flex gap-3 relative overflow-hidden">
                    <div className={`w-14 h-14 border-2 flex items-center justify-center bg-[#000022] ${isGrandMaster ? 'border-[#FFFF00]' : 'border-[#00AAAA]'
                        }`}>
                        <RetroIcon name={currentRank.icon as any} size={32} />
                    </div>

                    <div className="flex-1 flex flex-col justify-center gap-1">
                        <div className="flex justify-between items-end">
                            <div className={`text-xs retro-font ${isGrandMaster ? 'text-[#FFFF00]' : 'text-[#00AAAA]'}`}>
                                {currentRank.name}
                            </div>
                            <div className="text-[10px] text-[#AAAAAA] retro-font">
                                {unlockedCount}/{ACHIEVEMENTS_DATA.length}
                            </div>
                        </div>

                        <div className="flex items-end gap-1">
                            <span className="text-lg text-white retro-font leading-none">{totalXP.toLocaleString()}</span>
                            <span className="text-[10px] text-[#666666] retro-font mb-0.5">/ {maxXP.toLocaleString()} XP</span>
                        </div>

                        {/* Retro Progress Bar */}
                        <div className="w-full h-2 bg-[#000000] border border-[#4444AA] relative">
                            <div
                                className={`h-full ${isGrandMaster ? 'bg-[#FFFF00]' : 'bg-[#00FF00]'}`}
                                style={{ width: `${(totalXP / maxXP) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                </div>

                {/* Retro Filters */}
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            onClick={() => setActiveFilter(cat.id)}
                            className={`px-3 py-1 border-2 text-[10px] retro-font whitespace-nowrap transition-all ${activeFilter === cat.id
                                ? 'bg-[#FFFF00] text-black border-[#AAAA00] shadow-[2px_2px_0_#000000]'
                                : 'bg-[#222244] text-[#AAAAAA] border-[#4444AA] hover:bg-[#333366]'
                                }`}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Retro List */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 bg-[#000022]">
                {filteredAchievements.map(ach => {
                    const prog = allProgress[ach.id] || { unlocked: false, currentValue: 0 };
                    const isHidden = ach.category === 'HIDDEN' && !prog.unlocked;
                    const percent = Math.min(100, Math.floor((prog.currentValue / ach.targetValue) * 100));

                    return (
                        <div
                            key={ach.id}
                            className={`
                                relative p-2 flex gap-3 border-b-2
                                ${prog.unlocked
                                    ? 'bg-[#001122] border-[#00AAAA]'
                                    : 'bg-[#000011] border-[#222244] opacity-70'
                                }
                            `}
                        >
                            {/* Icon Box */}
                            <div className={`
                                w-10 h-10 border-2 flex items-center justify-center text-xl shrink-0
                                ${prog.unlocked
                                    ? 'bg-[#002233] border-[#00FFFF]'
                                    : 'bg-[#111111] border-[#444444] text-[#444444]'
                                }
                            `}>
                                {isHidden ? '?' : <RetroIcon name={ach.icon as any} size={24} />}
                            </div>

                            {/* Content */}
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                                <div className="flex justify-between items-start mb-1">
                                    <div className={`text-[10px] retro-font truncate ${prog.unlocked ? 'text-[#FFFF00]' : 'text-[#888888]'}`}>
                                        {isHidden ? 'SECRET' : ach.name}
                                    </div>
                                    <div className={`text-[10px] retro-font ${prog.unlocked ? 'text-[#00FF00]' : 'text-[#444444]'}`}>
                                        {ach.xpReward}XP
                                    </div>
                                </div>

                                <div className="text-[8px] text-[#AAAAAA] retro-font leading-normal pt-1 mb-2 line-clamp-2 uppercase">
                                    {isHidden ? '???' : ach.description}
                                </div>

                                {/* Progress Bar */}
                                {!prog.unlocked && !isHidden && (
                                    <div className="w-full h-1 bg-[#000000] mb-1">
                                        <div
                                            className="h-full bg-[#4444AA]"
                                            style={{ width: `${percent}%` }}
                                        ></div>
                                    </div>
                                )}

                                {/* Status Text */}
                                <div className="flex justify-between items-center">
                                    {prog.unlocked ? (
                                        <div className="text-[8px] text-[#00FF00] retro-font uppercase">
                                            UNLOCKED
                                        </div>
                                    ) : (
                                        !isHidden && (
                                            <div className="text-[8px] text-[#666666] retro-font">
                                                {prog.currentValue}/{ach.targetValue}
                                            </div>
                                        )
                                    )}
                                </div>
                            </div>

                            {!prog.unlocked && (
                                <div className="absolute top-2 right-2 text-[#444444]">
                                    <RetroIcon name="lock" size={10} />
                                </div>
                            )}
                        </div>
                    );
                })}
                <div className="h-8"></div>
            </div>
        </div>
    );
};

export default AchievementScreen;
