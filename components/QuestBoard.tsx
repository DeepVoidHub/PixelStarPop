
import React, { useEffect, useState } from 'react';
import { questManager } from '../utils/QuestManager';
import { Quest, Rarity } from '../types';
import Button from './Button';
import { RARITY_COLORS } from '../constants';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

interface Props {
    onClose: () => void;
    onCoinUpdate: (amount: number) => void;
    onOpenChainReward?: () => void;
}

const QuestBoard: React.FC<Props> = ({ onClose, onCoinUpdate, onOpenChainReward }) => {
    const [quests, setQuests] = useState<Quest[]>(questManager.getActiveQuests());
    const [chain, setChain] = useState(questManager.getChainState());

    useEffect(() => {
        const remove = questManager.addListener(() => {
            setQuests([...questManager.getActiveQuests()]);
            setChain({ ...questManager.getChainState() });
        });
        return remove;
    }, []);

    const handleClaim = (q: Quest) => {
        const result = questManager.claim(q.id);
        if (result) {
            if (result.reward.type === 'COIN') {
                onCoinUpdate(result.reward.value);
            }
            soundManager.playWin();
        }
    };

    const sortedQuests = [...quests].sort((a, b) => {
        // Sort: Claimable -> In Progress -> Claimed
        const aClaimable = a.currentValue >= a.targetValue && !a.isClaimed;
        const bClaimable = b.currentValue >= b.targetValue && !b.isClaimed;
        if (aClaimable && !bClaimable) return -1;
        if (!aClaimable && bClaimable) return 1;
        if (a.isClaimed && !b.isClaimed) return 1;
        if (!a.isClaimed && b.isClaimed) return -1;
        return 0;
    });

    const chainPercent = Math.min(100, (chain.currentProgress / chain.targetProgress) * 100);
    const chainReady = chain.currentProgress >= chain.targetProgress;

    return (
        <div className="absolute inset-0 z-50 bg-[#000022] flex flex-col animate-in slide-in-from-bottom duration-300">
            {/* Retro Header */}
            <div className="relative z-50 p-4 bg-[#000033] border-b-4 border-[#4444AA] flex flex-col gap-2">
                <div className="flex justify-between items-center">
                    <button
                        onClick={onClose}
                        className="w-10 h-10 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]"
                    >
                        <RetroIcon name="arrow-left" size={20} />
                    </button>
                    <div className="text-center">
                        <h1 className="text-xl text-[#00FF00] retro-font text-center" style={{ textShadow: '2px 2px 0 #004400' }}>
                            DAILY OPS
                        </h1>
                        <div className="text-[10px] text-[#00AAAA] retro-font text-center">
                            RESET IN 24H
                        </div>
                    </div>
                    <div className="w-10"></div>
                </div>
            </div>

            {/* RETRO MILESTONE BAR */}
            <div className="p-4 bg-[#000033] border-b-4 border-[#222244]">
                <div className="retro-panel bg-[#001122] p-3 border border-[#4444AA] relative overflow-hidden">
                    <div className="flex items-center gap-4 relative z-10">
                        {/* Text */}
                        <div className="flex-1">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-[10px] text-[#FFFF00] retro-font">BONUS CHEST</span>
                                <span className="text-[10px] text-white retro-font">{chain.currentProgress} / {chain.targetProgress}</span>
                            </div>
                            <div className="h-4 bg-[#000000] border-2 border-[#444444] relative">
                                <div
                                    className={`h-full ${chainReady ? 'bg-[#FFFF00] animate-pulse' : 'bg-[#00AAAA]'}`}
                                    style={{ width: `${chainPercent}%` }}
                                ></div>
                                {/* Grid lines for retro feel */}
                                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNCIgaGVpZ2h0PSI0IiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPjxwYXRoIGQ9Ik0zIDBWMNEiIHN0cm9rZT0icmdiYSgwLDAsMCwwLjIpIi8+PC9zdmc+')] opacity-50"></div>
                            </div>
                            <div className="text-[8px] text-[#888888] retro-font mt-1 uppercase">Complete missions for rewards</div>
                        </div>

                        {/* Chest Icon */}
                        <button
                            onClick={() => chainReady && onOpenChainReward && onOpenChainReward()}
                            disabled={!chainReady}
                            className={`
                                relative w-12 h-12 shrink-0 border-2 flex items-center justify-center transition-all
                                ${chainReady
                                    ? 'bg-[#4444AA] border-[#FFFF00] cursor-pointer animate-bounce'
                                    : 'bg-[#222222] border-[#444444] opacity-50 grayscale'
                                }
                             `}
                        >
                            <div className="text-2xl relative z-10">
                                <RetroIcon name={chainReady ? 'gift' : 'lock'} size={24} />
                            </div>
                        </button>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-3 bg-[#000022]">
                {sortedQuests.length === 0 && (
                    <div className="text-center text-[#444444] retro-font mt-20">
                        NO ACTIVE MISSIONS
                    </div>
                )}

                {sortedQuests.map(q => {
                    const progress = Math.min(100, Math.floor((q.currentValue / q.targetValue) * 100));
                    const isComplete = q.currentValue >= q.targetValue;

                    // Retro colors based on rarity
                    let borderColor = '#444444'; // Common (Gray)
                    if (q.rarity === 'RARE') borderColor = '#00AAAA'; // Blue
                    if (q.rarity === 'EPIC') borderColor = '#AA00AA'; // Purple
                    if (q.rarity === 'LEGENDARY') borderColor = '#FFFF00'; // Gold

                    return (
                        <div
                            key={q.id}
                            className={`
                                relative p-2 border-2 transition-all duration-300
                                ${isComplete && !q.isClaimed
                                    ? 'bg-[#001100] border-[#00FF00]'
                                    : 'bg-[#000011]'}
                                ${q.isClaimed ? 'opacity-50 border-[#222222]' : ''}
                            `}
                            style={!isComplete && !q.isClaimed ? { borderColor } : {}}
                        >
                            <div className="flex items-center gap-3">
                                {/* Icon Box */}
                                <div className={`
                                    w-10 h-10 border-2 flex items-center justify-center text-xl shrink-0
                                    ${isComplete ? 'bg-[#002200] border-[#00FF00] text-[#00FF00]' : 'bg-[#111111] border-[#333333] text-[#AAAAAA]'}
                                `}>
                                    {q.type === 'POP_COLOR' && <RetroIcon name="aim" size={18} />}
                                    {q.type === 'COMBO' && <RetroIcon name="lightning" size={18} />}
                                    {q.type === 'SCORE' && <span className="retro-font text-[10px]">PTS</span>}
                                    {q.type === 'USE_POWERUP' && <RetroIcon name="gift" size={18} />}
                                    {q.type === 'PERFECT_AIM' && <RetroIcon name="aim" size={18} />}
                                    {q.type === 'WIN_UNDER_SHOTS' && <RetroIcon name="shield" size={18} />}
                                </div>

                                {/* Text */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-center mb-1">
                                        <h3 className={`retro-font text-[10px] uppercase truncate max-w-[120px] ${isComplete ? 'text-[#00FF00]' : 'text-white'}`}>
                                            {q.title}
                                        </h3>
                                        <span className="text-[8px] retro-font uppercase px-1 bg-[#111111] text-[#AAAAAA] border border-[#333333]">
                                            {q.rarity}
                                        </span>
                                    </div>
                                    <p className="text-[8px] text-[#888888] retro-font mb-2 leading-normal pt-1 uppercase">{q.description}</p>

                                    {/* Retro Progress Bar */}
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 h-3 bg-[#000000] border border-[#333333] relative">
                                            <div
                                                className={`h-full ${isComplete ? 'bg-[#00FF00]' : 'bg-[#00AAAA]'}`}
                                                style={{ width: `${progress}%` }}
                                            ></div>
                                        </div>
                                        <div className="text-[8px] retro-font text-[#AAAAAA]">
                                            {q.currentValue}/{q.targetValue}
                                        </div>
                                    </div>
                                </div>

                                {/* Claim / Reward Button */}
                                <div className="shrink-0 ml-1">
                                    {q.isClaimed ? (
                                        <div className="w-10 h-10 border-2 border-[#004400] flex items-center justify-center text-[#004400]">
                                            <RetroIcon name="check" size={16} />
                                        </div>
                                    ) : isComplete ? (
                                        <button
                                            onClick={() => handleClaim(q)}
                                            className="h-10 px-2 bg-[#00AA00] border-b-4 border-[#006600] active:border-b-0 active:translate-y-1 text-white retro-font text-[10px] uppercase animate-pulse"
                                        >
                                            CLAIM
                                        </button>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center w-10 h-10 bg-[#111111] border border-[#333333]">
                                            <RetroIcon name="coin" size={12} />
                                            <span className="text-[10px] text-[#FFFF00] retro-font">{q.reward.value}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default QuestBoard;
