import React, { useEffect, useState } from 'react';
import { MilestoneReward } from '../utils/MilestoneHub';
import Button from './Button';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

interface Props {
    reward: MilestoneReward;
    onClose: () => void;
    onClaim: () => void;
}

const MilestoneModal: React.FC<Props> = ({ reward, onClose, onClaim }) => {
    const [phase, setPhase] = useState<'IDLE' | 'OPENING' | 'REVEAL'>('IDLE');

    useEffect(() => {
        // Auto start sequence
        const t = setTimeout(() => {
            setPhase('OPENING');
            soundManager.playShoot();
            const t2 = setTimeout(() => {
                setPhase('REVEAL');
                soundManager.playWin();
            }, 2000);
            return () => clearTimeout(t2);
        }, 500);
        return () => clearTimeout(t);
    }, []);

    return (
        <div className="absolute inset-0 z-[100] bg-slate-950/95 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
            {phase !== 'REVEAL' ? (
                <div className="flex flex-col items-center gap-8">
                    <h2 className="text-3xl font-black text-yellow-400 tracking-widest uppercase animate-pulse">
                        Milestone Reached!
                    </h2>

                    <div className={`relative w-48 h-48 transition-all duration-1000 ${phase === 'OPENING' ? 'scale-110 animate-bounce-slow' : 'scale-100'}`}>
                        {/* Radiant Background */}
                        <div className="absolute inset-0 bg-yellow-500/30 rounded-full blur-[60px] animate-pulse"></div>

                        {/* Chest Icon */}
                        <div className="relative z-10 w-full h-full flex items-center justify-center drop-shadow-[0_10px_30px_rgba(0,0,0,0.5)]">
                            <RetroIcon name="crown" size={120} />
                        </div>
                    </div>

                    <div className="text-xl font-bold text-white/50">Level {reward.level}</div>
                </div>
            ) : (
                <div className="w-full max-w-sm flex flex-col items-center animate-in zoom-in duration-500">
                    {/* Confetti Burst Effect (CSS) */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden">
                        {[...Array(20)].map((_, i) => (
                            <div
                                key={i}
                                className="absolute w-2 h-2 bg-yellow-400 rounded-full animate-ping"
                                style={{
                                    left: `${50 + (Math.random() - 0.5) * 80}%`,
                                    top: `${50 + (Math.random() - 0.5) * 80}%`,
                                    animationDelay: `${Math.random()}s`,
                                    animationDuration: `${1 + Math.random()}s`
                                }}
                            ></div>
                        ))}
                    </div>

                    <div className="mb-8 relative">
                        <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 via-orange-500 to-red-500 rounded-full blur-[80px] opacity-40"></div>
                        <RetroIcon name="crown" size={80} color="#fde047" className="relative z-10 animate-bounce-slow" />
                        <RetroIcon name="sparkles" size={40} className="absolute -top-4 -right-8 animate-pulse" />
                    </div>

                    <h2 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-yellow-100 to-yellow-500 mb-2 italic">
                        LEGENDARY
                    </h2>
                    <p className="text-yellow-200/60 font-bold uppercase tracking-widest text-sm mb-8">Hub Rewards</p>

                    <div className="bg-slate-900 border border-yellow-500/30 rounded-2xl p-6 w-full shadow-2xl flex flex-col gap-4 relative overflow-hidden mb-8">
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>

                        <div className="relative z-10 grid grid-cols-2 gap-4">
                            <div className="bg-black/30 p-3 rounded-xl border border-white/5 flex flex-col items-center">
                                <RetroIcon name="coin" size={24} className="mb-1" />
                                <span className="text-lg font-black text-white">{reward.coins}</span>
                                <span className="text-[10px] text-slate-500 uppercase font-bold">Coins</span>
                            </div>
                            <div className="bg-black/30 p-3 rounded-xl border border-white/5 flex flex-col items-center">
                                <RetroIcon name="star" size={24} className="mb-1" />
                                <span className="text-lg font-black text-white">{reward.xp}</span>
                                <span className="text-[10px] text-slate-500 uppercase font-bold">XP</span>
                            </div>
                        </div>

                        {reward.powerups.length > 0 && (
                            <div className="relative z-10 border-t border-white/10 pt-4 mt-2">
                                <div className="text-center text-[10px] text-slate-500 uppercase font-bold mb-3">Supplies</div>
                                <div className="flex justify-center gap-3">
                                    {reward.powerups.map((p, i) => (
                                        <div key={i} className="flex flex-col items-center bg-slate-800 p-2 rounded-lg min-w-[60px]">
                                            <RetroIcon name={p.type === 'BOMB' ? 'bomb' : p.type === 'RAINBOW' ? 'rainbow' : p.type === 'LIGHTNING' ? 'lightning' : 'aim'} size={24} className="mb-1" />
                                            <span className="text-xs font-bold text-white">x{p.count}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <Button onClick={onClaim} size="lg" className="w-full shadow-lg shadow-yellow-600/20">
                        CLAIM REWARDS
                    </Button>
                </div>
            )}
        </div>
    );
};

export default MilestoneModal;
