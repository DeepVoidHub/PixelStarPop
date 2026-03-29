import React from 'react';
import RetroIcon from './RetroIcon';
import { soundManager } from '../utils/SoundManager';

interface CreditsProps {
    onClose: () => void;
}

const Credits: React.FC<CreditsProps> = ({ onClose }) => {
    const handleClose = () => {
        soundManager.playClick();
        onClose();
    };

    return (
        <div className="absolute inset-0 z-[60] flex items-center justify-center bg-[#000022]/95 animate-in fade-in duration-200">
            <div className="retro-panel bg-[#000033] p-6 w-full max-w-sm relative border-2 border-[#4444AA] shadow-2xl">

                {/* Header */}
                <div className="flex justify-between items-center mb-6 border-b-2 border-[#4444AA] pb-3">
                    <h2 className="text-xl text-[#FFFF00] retro-font" style={{ textShadow: '2px 2px 0 #666600' }}>CREDITS</h2>
                    <button
                        onClick={handleClose}
                        className="w-8 h-8 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]"
                    >
                        <RetroIcon name="x" size={16} />
                    </button>
                </div>

                {/* Content */}
                <div className="space-y-6 text-center max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">

                    <section>
                        <h3 className="text-[#00FFFF] retro-font text-sm mb-2">DEVELOPMENT</h3>
                        <p className="text-white text-sm">Created with ❤️ for the Pop3 Community</p>
                    </section>

                    <section>
                        <h3 className="text-[#00FFFF] retro-font text-sm mb-2">BETA TESTERS</h3>
                        <div className="space-y-1">
                            <p className="text-white text-sm">A huge thank you to all our</p>
                            <p className="text-[#FFFF00] font-bold text-base">Amazing Beta Testers</p>
                            <p className="text-white text-xs opacity-80">for helping make this game possible!</p>
                        </div>
                    </section>

                    <section>
                        <h3 className="text-[#00FFFF] retro-font text-sm mb-2">MUSIC</h3>
                        <div className="bg-[#4444AA]/20 p-3 rounded-lg border border-[#4444AA]/50">
                            <p className="text-white text-sm font-bold">Karl Casey</p>
                            <p className="text-[#AAAAAA] text-xs">@ White Bat Audio</p>
                        </div>
                    </section>

                    <section>
                        <h3 className="text-[#00FFFF] retro-font text-sm mb-2">SPECIAL THANKS</h3>
                        <p className="text-white text-xs italic opacity-70">
                            To everyone who played, popped, and provided feedback.
                            You are the core of the Nebula!
                        </p>
                    </section>

                </div>

                {/* Footer */}
                <div className="mt-8">
                    <button
                        onClick={handleClose}
                        className="w-full py-3 bg-[#4444AA] border-2 border-[#6666CC] text-white font-bold retro-font hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[4px_4px_0_#000000] flex items-center justify-center gap-2"
                    >
                        <RetroIcon name="rotate" size={18} />
                        BACK TO OPTIONS
                    </button>
                </div>

            </div>

            <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(68, 68, 170, 0.1);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #4444AA;
          border-radius: 10px;
        }
      `}</style>
        </div>
    );
};

export default Credits;
