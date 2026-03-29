
import React, { useEffect, useState } from 'react';
import { questManager } from '../utils/QuestManager';
import { Quest } from '../types';
import RetroIcon from './RetroIcon';

const QuestHUD: React.FC = () => {
    const [activeQuests, setActiveQuests] = useState<Quest[]>([]);
    const [minimizedQuests, setMinimizedQuests] = useState<Set<string>>(new Set());

    useEffect(() => {
        const update = () => {
            // Only show quests that are in progress or just completed (not claimed)
            const relevant = questManager.getActiveQuests()
                .filter(q => !q.isClaimed && q.currentValue > 0)
                .sort((a, b) => (b.currentValue / b.targetValue) - (a.currentValue / a.targetValue))
                .slice(0, 2); // Show top 2 relevant
            setActiveQuests(relevant);
        };

        update();
        const remove = questManager.addListener(update);
        return remove;
    }, []);

    const toggleMinimize = (questId: string) => {
        setMinimizedQuests(prev => {
            const newSet = new Set(prev);
            if (newSet.has(questId)) {
                newSet.delete(questId);
            } else {
                newSet.add(questId);
            }
            return newSet;
        });
    };

    if (activeQuests.length === 0) return null;

    return (
        <div className="absolute top-20 left-4 z-20 flex flex-col gap-2 pointer-events-none opacity-80 hover:opacity-100 transition-opacity">
            {activeQuests.map(q => {
                const percent = Math.min(100, (q.currentValue / q.targetValue) * 100);
                const isComplete = q.currentValue >= q.targetValue;
                const isMinimized = minimizedQuests.has(q.id);

                return (
                    <div key={q.id} className="bg-black/40 backdrop-blur-md rounded-lg border border-white/10 w-48 shadow-lg pointer-events-auto">
                        <div className="flex justify-between items-center mb-1">
                            <span className={`text-[10px] font-bold uppercase truncate ${isComplete ? 'text-green-400' : 'text-white'}`}>
                                {q.title}
                            </span>
                            <div className="flex items-center gap-1">
                                {isComplete && <RetroIcon name="check" size={10} color="#4ade80" shadow={false} />}
                                <button
                                    onClick={() => toggleMinimize(q.id)}
                                    className="p-0.5 hover:bg-white/10 rounded transition-colors"
                                    title={isMinimized ? "Expand" : "Minimize"}
                                >
                                    {isMinimized ? <RetroIcon name="chevron-down" size={12} color="#94a3b8" shadow={false} /> : <RetroIcon name="chevron-up" size={12} color="#94a3b8" shadow={false} />}
                                </button>
                            </div>
                        </div>
                        {!isMinimized && (
                            <div className="animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 ${isComplete ? 'bg-green-500' : 'bg-blue-400'}`}
                                        style={{ width: `${percent}%` }}
                                    ></div>
                                </div>
                                <div className="text-[9px] text-right text-slate-400 mt-0.5 font-mono">
                                    {q.currentValue}/{q.targetValue}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default QuestHUD;
