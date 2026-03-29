
import React, { useState } from 'react';
import SkillTreeRenderer from '../components/SkillTreeRenderer';
import { useSkillStore } from '../store/skillStore';
import { SkillNode } from '../types';
import Button from '../components/Button';
import RetroIcon from '../components/RetroIcon';
import { soundManager } from '../utils/SoundManager';

interface Props {
    onBack: () => void;
}

const AscendancyScreen: React.FC<Props> = ({ onBack }) => {
    const [selectedNode, setSelectedNode] = useState<SkillNode | null>(null);
    const { essence, skillPoints, unlockNode, getCanUnlock } = useSkillStore();

    const handleUnlock = () => {
        if (!selectedNode) return;
        const success = unlockNode(selectedNode.id);
        if (success) {
            soundManager.playWin();
        } else {
            soundManager.playClick();
        }
    };

    const canUnlockInfo = selectedNode ? getCanUnlock(selectedNode.id) : { allowed: false, reason: '' };

    return (
        <div className="absolute inset-0 z-50 bg-slate-950 flex flex-col animate-in fade-in duration-300">
            {/* HUD Header */}
            <div className="absolute top-0 left-0 right-0 z-50 p-4 flex justify-between items-start pointer-events-none">
                <div className="pointer-events-auto">
                    <Button onClick={onBack} size="sm" icon={<RetroIcon name="arrow-left" size={20} />} className="bg-slate-900 border border-white/10">
                        BACK
                    </Button>
                </div>

                <div className="flex gap-4">
                    <div className="bg-slate-900 border border-green-500/30 px-4 py-2 rounded-xl flex flex-col items-end shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                        <span className="text-[10px] text-green-400 font-bold uppercase tracking-wider">Essence</span>
                        <span className="text-xl font-black text-white font-mono">{essence.toLocaleString()}</span>
                    </div>
                    <div className="bg-slate-900 border border-yellow-500/30 px-4 py-2 rounded-xl flex flex-col items-end shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                        <span className="text-[10px] text-yellow-400 font-bold uppercase tracking-wider">Skill Points</span>
                        <span className="text-xl font-black text-white font-mono">{skillPoints}</span>
                    </div>
                </div>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 w-full h-full relative">
                <SkillTreeRenderer
                    onNodeSelect={setSelectedNode}
                    selectedNodeId={selectedNode?.id || null}
                />
            </div>

            {/* Bottom Inspector Panel */}
            {selectedNode && (
                <div className="absolute bottom-0 left-0 right-0 z-50 p-6 bg-slate-900 backdrop-blur-xl border-t border-white/10 animate-in slide-in-from-bottom duration-300 shadow-2xl">
                    <div className="max-w-2xl mx-auto flex flex-col md:flex-row gap-6 items-center">
                        <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                                <h2 className="text-3xl font-black text-white">{selectedNode.name}</h2>
                                {selectedNode.type === 'KEYSTONE' && <RetroIcon name="hexagon" size={24} color="#facc15" className="animate-spin-slow" />}
                            </div>

                            <div className="flex items-center gap-2 mb-4">
                                <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider ${selectedNode.type === 'KEYSTONE' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-slate-800 text-slate-400 border border-white/10'
                                    }`}>
                                    {selectedNode.branch} • {selectedNode.type}
                                </span>
                            </div>

                            <div className="text-slate-300 text-lg leading-relaxed">{selectedNode.description}</div>
                        </div>

                        <div className="flex flex-col gap-4 min-w-[200px]">
                            {canUnlockInfo.reason === 'Already Unlocked' ? (
                                <div className="text-green-400 font-bold flex items-center justify-center gap-2 bg-green-500/10 py-3 rounded-xl border border-green-500/30">
                                    <RetroIcon name="unlock" size={20} shadow={false} /> UNLOCKED
                                </div>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                                        <div className={`p-2 rounded bg-black/40 text-center border ${essence >= selectedNode.cost ? 'border-white/10 text-white' : 'border-red-500/30 text-red-400'}`}>
                                            {selectedNode.cost} Ess
                                        </div>
                                        <div className={`p-2 rounded bg-black/40 text-center border ${skillPoints >= selectedNode.reqPoints ? 'border-white/10 text-white' : 'border-red-500/30 text-red-400'}`}>
                                            {selectedNode.reqPoints} SP
                                        </div>
                                    </div>

                                    <Button
                                        onClick={handleUnlock}
                                        disabled={!canUnlockInfo.allowed}
                                        className={`w-full ${!canUnlockInfo.allowed ? 'opacity-50 grayscale' : 'shadow-[0_0_20px_rgba(59,130,246,0.5)]'}`}
                                        icon={<RetroIcon name={canUnlockInfo.allowed ? "lightning" : "lock"} size={18} shadow={false} />}
                                        size="lg"
                                    >
                                        {canUnlockInfo.allowed ? 'ASCEND' : canUnlockInfo.reason || 'LOCKED'}
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AscendancyScreen;
