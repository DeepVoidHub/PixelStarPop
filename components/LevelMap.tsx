
import React, { useState } from 'react';
import RetroIcon from './RetroIcon';
import { WorldType } from '../types';
import InfiniteMapScreen from './InfiniteMapScreen';
import { usePlayerTrail } from '../hooks/usePlayerTrail';
import { usePortal } from '../hooks/usePortal';
import { useQuestTracker } from '../hooks/useQuestTracker';
import { soundManager } from '../utils/SoundManager';
import MilestoneModal from './MilestoneModal';
import { getMilestoneReward, MilestoneReward } from '../utils/MilestoneHub';

interface LevelMapProps {
    currentLevel: number;
    maxReachedLevel: number;
    onSelectLevel: (level: number, world: WorldType) => void;
    onBack: () => void;
    currentWorld: WorldType;
    unlockedWorlds: WorldType[];
    onClaimMilestone?: (reward: MilestoneReward) => void;
}

const LevelMap: React.FC<LevelMapProps> = ({
    currentLevel,
    maxReachedLevel,
    onSelectLevel,
    onBack,
    onClaimMilestone
}) => {
    const { trail, exploredPercent, head } = usePlayerTrail(maxReachedLevel);
    const { isWormholeUnlocked, teleport } = usePortal();
    const { quests } = useQuestTracker(maxReachedLevel);

    const [activeMilestone, setActiveMilestone] = useState<MilestoneReward | null>(null);

    const handleNodeSelect = (level: number, world: WorldType) => {

        // Check for Milestone
        if (level % 100 === 0) {

            const reward = getMilestoneReward(level);
            setActiveMilestone(reward);
            return;
        }

        // Check for Wormhole
        const isWormhole = level % 50 === 0;

        if (isWormhole) {

            if (!isWormholeUnlocked) {
                soundManager.playClick();
                alert("Wormhole locked! Unlock 'Void Walker' in the Skill Tree.");
                return;
            }

            if (confirm(`Enter Wormhole to warp to Level ${level + 1000}?`)) {
                teleport(level + 1000, maxReachedLevel, (newLevel) => {
                    soundManager.playWin();
                    onSelectLevel(newLevel, world); // Warp!
                });
            }
        } else {
            // Standard Level or Secret (Void Nexus)

            onSelectLevel(level, world);
        }
    };

    const claimMilestone = () => {
        if (activeMilestone && onClaimMilestone) {
            onClaimMilestone(activeMilestone);
        }
        setActiveMilestone(null);
    };

    return (
        <div className="absolute inset-0 z-40 bg-[#000022] flex flex-col animate-in slide-in-from-bottom duration-500">

            {activeMilestone && (
                <MilestoneModal
                    reward={activeMilestone}
                    onClose={() => setActiveMilestone(null)}
                    onClaim={claimMilestone}
                />
            )}

            {/* Retro HUD Layer */}
            <div className="absolute top-0 left-0 right-0 p-4 z-50 flex justify-between items-center bg-[#000033] border-b-4 border-[#4444AA]">
                <button onClick={onBack} className="w-10 h-10 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]">
                    <RetroIcon name="arrow-left" size={18} />
                </button>
                <h1 className="text-lg text-[#00AAAA] retro-font" style={{ textShadow: '2px 2px 0 #004444' }}>STAGE SELECT</h1>
                <div className="w-10"></div>
            </div>

            {/* Infinite Map Engine */}
            <div className="flex-1 relative overflow-hidden bg-[#000011] mt-16">
                <InfiniteMapScreen
                    currentLevel={currentLevel}
                    maxReachedLevel={maxReachedLevel}
                    onNodeSelect={handleNodeSelect}
                    trail={trail}
                    exploredPercent={exploredPercent}
                    avatarHead={head}
                    quests={quests}
                />
            </div>

            {/* Retro Legend */}
            <div className="absolute bottom-4 left-4 z-50 pointer-events-none">
                <div className="retro-panel bg-[#000033] p-2">
                    <div className="text-[8px] text-[#AAAAAA] retro-font mb-2 border-b border-[#4444AA] pb-1">LEGEND</div>
                    <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-[#00AAAA] border border-[#00FFFF]"></div>
                            <span className="text-[8px] text-[#00AAAA] retro-font">CURRENT</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-[#FF4444] border border-[#FF6666]"></div>
                            <span className="text-[8px] text-[#FF4444] retro-font">BOSS</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-[#AA44FF] border border-[#CC66FF]"></div>
                            <span className="text-[8px] text-[#AA44FF] retro-font">WORMHOLE</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 bg-[#FFFF00] border border-[#FFFF66]"></div>
                            <span className="text-[8px] text-[#FFFF00] retro-font">MILESTONE</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LevelMap;
