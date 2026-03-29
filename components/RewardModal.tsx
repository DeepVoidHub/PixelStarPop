
import React, { useEffect, useState } from 'react';
import Button from './Button';
import { soundManager } from '../utils/SoundManager';
import { PowerupType } from '../types';
import RetroIcon, { RetroIconName } from './RetroIcon';

interface Props {
    onClose: () => void;
    rewardType: 'CHAIN' | 'DAILY';
    rewards?: { type: PowerupType; count: number }[];
}

const RewardModal: React.FC<Props> = ({ onClose, rewardType, rewards = [] }) => {
    // Map powerup types to RetroIcon names
    const getPowerupIcon = (type: PowerupType): RetroIconName => {
        switch (type) {
            case 'BOMB': return 'bomb';
            case 'LIGHTNING': return 'lightning';
            case 'FIREBALL': return 'fireball';
            case 'RAINBOW': return 'rainbow';
            case 'AIM_ASSIST': return 'aim';
            case 'PUSH_BACK': return 'up_arrow';
            case 'COLOR_MATCH': return 'lizard';
            default: return 'package';
        }
    };

    // Determine main icon and title based on rewards
    const getMainDisplay = () => {
        if (rewards.length === 0) {
            // Fallback for old hardcoded behavior
            return { icon: 'bomb' as RetroIconName, title: 'BUNDLE PACK', subtitle: 'Milestone Achieved!' };
        }

        // For mixed rewards, show generic bundle
        if (rewards.length > 1) {
            return { icon: 'package' as RetroIconName, title: 'POWERUP BUNDLE', subtitle: 'Milestone Achieved!' };
        }

        // For single reward, show specific
        const reward = rewards[0];
        const iconName = getPowerupIcon(reward.type);
        const title = reward.type.replace('_', ' ').toUpperCase();
        return { icon: iconName, title: `${title} PACK`, subtitle: 'Milestone Achieved!' };
    };

    const { icon, title, subtitle } = getMainDisplay();
    const [phase, setPhase] = useState<'OPENING' | 'REVEAL'>('OPENING');

    useEffect(() => {
        soundManager.playShoot();
        const timer = setTimeout(() => {
            setPhase('REVEAL');
            soundManager.playWin();
        }, 2000);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="absolute inset-0 z-[60] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center animate-in fade-in duration-300">
            {phase === 'OPENING' ? (
                <div className="flex flex-col items-center">
                    <div className="relative w-40 h-40 mb-8">
                        <div className="absolute inset-0 bg-yellow-500/30 rounded-full blur-[50px] animate-pulse"></div>
                        <div className="relative z-10 w-full h-full flex items-center justify-center animate-bounce-slow">
                            <RetroIcon name="package" size={80} />
                        </div>
                    </div>
                    <h2 className="text-2xl font-black text-white uppercase tracking-widest animate-pulse">Opening Chest...</h2>
                </div>
            ) : (
                <div className="flex flex-col items-center w-full max-w-sm animate-in zoom-in duration-500">
                    <div className="relative mb-8">
                        {/* Light rays */}
                        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 rounded-full blur-[80px] opacity-40 animate-pulse"></div>

                        <div className="relative z-10 bg-slate-900 border border-yellow-500/30 p-8 rounded-[2rem] flex flex-col items-center shadow-2xl">
                            <div className="absolute -top-6 -right-6 text-yellow-400">
                                <RetroIcon name="star" size={40} color="#facc15" />
                            </div>

                            <div className="mb-4 drop-shadow-lg">
                                <RetroIcon name={icon as RetroIconName} size={64} />
                            </div>
                            <h3 className="text-2xl font-black text-white mb-1">{title}</h3>
                            <p className="text-slate-400 text-sm mb-4">{subtitle}</p>

                            <div className="flex gap-4 mb-2 flex-wrap justify-center">
                                {rewards.map((reward, index) => (
                                    <div key={index} className="flex flex-col items-center p-2 bg-slate-800 rounded-lg w-20">
                                        <RetroIcon name={getPowerupIcon(reward.type)} size={24} />
                                        <span className="text-xs font-bold text-white">x{reward.count}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-yellow-300 to-orange-500 italic tracking-tighter mb-8 drop-shadow-sm">
                        LEGENDARY!
                    </h2>

                    <Button onClick={onClose} size="lg" className="w-full shadow-lg shadow-yellow-500/20">
                        COLLECT
                    </Button>
                </div>
            )}
        </div>
    );
};

export default RewardModal;
