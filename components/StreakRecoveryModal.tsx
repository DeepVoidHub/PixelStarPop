
import React from 'react';
import { StreakState } from '../types';
import { StreakStatus } from '../utils/StreakManager';
import Button from './Button';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

interface Props {
    status: StreakStatus;
    streakData: StreakState;
    onClose: () => void;
}

const StreakRecoveryModal: React.FC<Props> = ({ status, streakData, onClose }) => {
    // Play sound on mount
    React.useEffect(() => {
        if (status === 'MISSED_PITY') {
            soundManager.playWin();
        } else {
            soundManager.playPop(0.8);
        }
    }, [status]);

    const isPity = status === 'MISSED_PITY';

    return (
        <div className="absolute inset-0 z-[70] bg-[#000011]/95 backdrop-blur-md flex flex-col items-center justify-center animate-in fade-in duration-300 px-4 sm:px-8">
            <div className="w-full max-w-sm retro-panel bg-[#000033] p-4 sm:p-8 flex flex-col items-center text-center relative overflow-hidden">
                {/* Decorative Background Elements */}
                <div className="absolute inset-0 opacity-10 pointer-events-none bg-[url('https://www.transparenttextures.com/patterns/stardust.png')]"></div>

                <div className="relative z-10 w-full">
                    <div className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center mb-3 sm:mb-6 mx-auto ${isPity ? 'bg-orange-500/20 border-2 border-orange-500/50 shadow-[0_0_20px_rgba(249,115,22,0.3)]' : 'bg-red-500/20 border-2 border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]'}`}>
                        {isPity ? (
                            <RetroIcon name="heart" size={32} color="#f97316" />
                        ) : (
                            <RetroIcon name="rotate" size={32} color="#ef4468" />
                        )}
                    </div>

                    <h2 className={`text-xl sm:text-2xl font-black retro-font mb-2 sm:mb-4 ${isPity ? 'text-orange-400' : 'text-red-400'}`} style={{ textShadow: `3px 3px 0 ${isPity ? '#663300' : '#440000'}` }}>
                        {isPity ? 'STREAK RECOVERED!' : 'STREAK RESET'}
                    </h2>

                    <div className="bg-black/40 border border-white/10 rounded-xl p-3 sm:p-4 mb-4 sm:mb-6">
                        <p className="text-slate-300 text-[10px] sm:text-xs retro-font leading-relaxed">
                            {isPity
                                ? "YOU MISSED A DAY, BUT YOUR DREAM STREAK SAVED YOU! WE'VE RECOVERED HALF OF YOUR PROGRESS."
                                : "IT'S BEEN A WHILE! YOUR STREAK HAS RESET TO DAY 1."}
                        </p>
                    </div>

                    <div className="flex justify-center items-center gap-4 sm:gap-8 mb-4 sm:mb-8">
                        <div className="flex flex-col items-center">
                            <div className="flex items-center gap-1 text-orange-500 mb-1">
                                <RetroIcon name="flame" size={16} />
                                <span className="text-lg sm:text-xl font-bold retro-font">{streakData.count}</span>
                            </div>
                            <div className="text-[8px] text-slate-500 uppercase font-bold tracking-widest">Current Streak</div>
                        </div>
                        <div className="w-px h-8 bg-white/10"></div>
                        <div className="flex flex-col items-center">
                            <div className="flex items-center gap-1 text-blue-400 mb-1">
                                <RetroIcon name="calendar" size={16} />
                                <span className="text-lg sm:text-xl font-bold retro-font">x{streakData.multiplier.toFixed(1)}</span>
                            </div>
                            <div className="text-[8px] text-slate-500 uppercase font-bold tracking-widest">Bonus Multi</div>
                        </div>
                    </div>

                    <Button onClick={onClose} variant={isPity ? 'primary' : 'secondary'} size="lg" className="w-full">
                        {isPity ? 'THANK YOU!' : 'START OVER'}
                    </Button>
                </div>
            </div>

            {/* Retro Scanlines Overlay */}
            <div className="absolute inset-0 pointer-events-none opacity-20 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%]"></div>
        </div>
    );
};

export default StreakRecoveryModal;
