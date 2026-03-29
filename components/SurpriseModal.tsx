
import React, { useEffect, useState } from 'react';
import { NurtureReward } from '../utils/NurtureManager';
import { PetState } from '../types';
import Button from './Button';
import { soundManager } from '../utils/SoundManager';
import RetroIcon, { RetroIconName } from './RetroIcon';

interface Props {
    reward: NurtureReward;
    pet: PetState;
    onClose: () => void;
}

const SurpriseModal: React.FC<Props> = ({ reward, pet, onClose }) => {
    const [phase, setPhase] = useState<'WAITING' | 'REVEAL'>('WAITING');

    useEffect(() => {
        // Play sound on mount
        soundManager.playShoot();

        const t = setTimeout(() => {
            setPhase('REVEAL');
            soundManager.playWin();
        }, 1500);

        return () => clearTimeout(t);
    }, []);

    const petIcon: RetroIconName = pet.stage === 0 ? 'seed' : pet.stage === 1 ? 'leaf' : pet.stage === 2 ? 'flower' : 'dragon';

    return (
        <div className="absolute inset-0 z-[70] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center animate-in fade-in duration-500">

            <div className="w-full max-w-sm flex flex-col items-center text-center p-6">

                {phase === 'WAITING' ? (
                    <div className="flex flex-col items-center">
                        <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-8">
                            Syncing Neural Link...
                        </div>
                        <div className="relative w-32 h-32 flex items-center justify-center">
                            <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-xl animate-pulse"></div>
                            <div className="relative z-10">
                                <RetroIcon name={petIcon} size={64} />
                            </div>
                        </div>
                        <div className="mt-8 flex items-center gap-2 text-slate-500 text-xs">
                            <RetroIcon name="clock" size={12} />
                            <span>{Math.floor(reward.hoursElapsed)} hours offline</span>
                        </div>
                    </div>
                ) : (
                    <div className="animate-in zoom-in duration-500 flex flex-col items-center w-full">
                        <h2 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-br from-green-300 to-blue-500 italic mb-2">
                            WELCOME BACK!
                        </h2>
                        <p className="text-slate-300 text-sm mb-8">{reward.message}</p>

                        <div className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full shadow-2xl relative overflow-hidden mb-8">
                            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>

                            <div className="relative z-10 flex flex-col gap-4">

                                {/* XP Reward */}
                                <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-purple-500/20 rounded-full flex items-center justify-center text-purple-400">
                                            <RetroIcon name="sparkles" size={20} />
                                        </div>
                                        <div className="text-left">
                                            <div className="text-[10px] uppercase font-bold text-slate-500">Growth</div>
                                            <div className="font-black text-white text-lg">+{reward.xp} XP</div>
                                        </div>
                                    </div>
                                    {reward.xp > 50 && <RetroIcon name="arrow-up" size={20} color="#4ade80" shadow={false} />}
                                </div>

                                {/* Coin Reward */}
                                {reward.coins > 0 && (
                                    <div className="flex items-center justify-between bg-black/20 p-3 rounded-xl border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center text-yellow-400">
                                                <RetroIcon name="coin" size={20} />
                                            </div>
                                            <div className="text-left">
                                                <div className="text-[10px] uppercase font-bold text-slate-500">Treasures</div>
                                                <div className="font-black text-white text-lg">+{reward.coins}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Powerup Reward */}
                                {reward.powerup && (
                                    <div className="flex items-center justify-between bg-gradient-to-r from-blue-900/40 to-indigo-900/40 p-3 rounded-xl border border-blue-500/30 shadow-[0_0_15px_rgba(59,130,246,0.2)]">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-blue-500/20 rounded-full flex items-center justify-center text-white animate-pulse">
                                                <RetroIcon name="lightning" size={20} />
                                            </div>
                                            <div className="text-left">
                                                <div className="text-[10px] uppercase font-bold text-blue-300">Free Booster</div>
                                                <div className="font-black text-white text-lg">{reward.powerup}</div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <Button onClick={onClose} size="lg" className="w-full shadow-lg shadow-blue-500/20">
                            COLLECT
                        </Button>
                    </div>
                )}
            </div>
        </div>
    );
};

export default SurpriseModal;
