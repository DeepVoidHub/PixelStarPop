
import React, { useState } from 'react';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

interface SettingsProps {
  onClose: () => void;
  isSfxMuted: boolean;
  toggleSfx: () => void;
  hapticsEnabled: boolean;
  toggleHaptics: () => void;

  onFactoryReset?: () => void;
  onRedeemCode?: (code: string) => Promise<{ success: boolean; reward?: any; error?: string }>;
}

const Settings: React.FC<SettingsProps> = ({ onClose, isSfxMuted, toggleSfx, hapticsEnabled, toggleHaptics, onFactoryReset, onRedeemCode }) => {

  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeMessage, setCodeMessage] = useState<{ type: 'success' | 'error' | null; text: string }>({ type: null, text: '' });
  const [isRedeeming, setIsRedeeming] = useState(false);

  const handleFactoryReset = () => {
    if (onFactoryReset) {
      onFactoryReset();
      setShowResetConfirm(false);
    }
  };

  const handleRedeemCode = async () => {
    if (!onRedeemCode || !codeInput.trim()) return;

    setIsRedeeming(true);
    setCodeMessage({ type: null, text: '' });

    try {
      const result = await onRedeemCode(codeInput.trim());
      if (result.success) {
        setCodeMessage({ type: 'success', text: 'Code redeemed successfully!' });
        setCodeInput('');
        soundManager.playWin();
      } else {
        setCodeMessage({ type: 'error', text: result.error || 'Failed to redeem code' });
        soundManager.playClick();
      }
    } catch (error) {
      setCodeMessage({ type: 'error', text: 'An error occurred while redeeming the code' });
      soundManager.playClick();
    } finally {
      setIsRedeeming(false);
    }
  };


  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#000022]/95 animate-in fade-in duration-200">
      <div className="retro-panel bg-[#000033] p-4 w-full max-w-sm relative">

        <div className="flex justify-between items-center mb-4 border-b-2 border-[#4444AA] pb-3">
          <h2 className="text-xl text-[#FFFF00] retro-font" style={{ textShadow: '2px 2px 0 #666600' }}>OPTIONS</h2>
          <button onClick={onClose} className="w-8 h-8 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]">
            <RetroIcon name="x" size={16} />
          </button>
        </div>

        <div className="space-y-3 relative z-10 max-h-[70vh] overflow-y-auto">
          {/* Audio */}
          {/* Sound Effects */}
          <div className="bg-slate-800/50 p-4 rounded-xl flex items-center justify-between border border-white/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
                <RetroIcon name={isSfxMuted ? 'volume-off' : 'volume-on'} size={20} />
              </div>
              <div>
                <div className="font-bold text-slate-200">Sound Effects</div>
                <div className="text-xs text-slate-500">Enable SFX</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={!isSfxMuted} onChange={toggleSfx} className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          {/* Haptics */}
          <div className="bg-slate-800/50 p-4 rounded-xl flex items-center justify-between border border-white/5">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg text-green-400">
                <RetroIcon name="phone" size={20} />
              </div>
              <div>
                <div className="font-bold text-slate-200">Haptics</div>
                <div className="text-xs text-slate-500">Vibration feedback</div>
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={hapticsEnabled} onChange={toggleHaptics} className="sr-only peer" />
              <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
            </label>
          </div>

          {/* Code Redemption Section */}
          {onRedeemCode && (
            <div className="bg-slate-800/50 p-4 rounded-xl border border-white/5">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400">
                  <RetroIcon name="gift" size={20} />
                </div>
                <div>
                  <div className="font-bold text-slate-200">Redeem Code</div>
                  <div className="text-xs text-slate-500">Enter a promo code for rewards</div>
                </div>
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter code here..."
                  className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-purple-500 transition-colors"
                  disabled={isRedeeming}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isRedeeming) {
                      handleRedeemCode();
                    }
                  }}
                />

                {codeMessage.text && (
                  <div className={`text-sm px-3 py-2 rounded-lg ${codeMessage.type === 'success'
                    ? 'bg-green-500/20 border border-green-500/30 text-green-300'
                    : 'bg-red-500/20 border border-red-500/30 text-red-300'
                    }`}>
                    {codeMessage.text}
                  </div>
                )}

                <button
                  onClick={handleRedeemCode}
                  disabled={!codeInput.trim() || isRedeeming}
                  className="w-full py-2 px-4 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white font-bold rounded-lg transition-colors"
                >
                  {isRedeeming ? 'Redeeming...' : 'Redeem Code'}
                </button>
              </div>
            </div>
          )}

          {/* Factory Reset Button */}
          {onFactoryReset && (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="w-full bg-red-900/30 hover:bg-red-900/50 p-4 rounded-xl flex items-center justify-between border border-red-500/30 transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-500/20 rounded-lg text-red-400 group-hover:bg-red-500/30 transition-colors">
                  <RetroIcon name="rotate" size={20} />
                </div>
                <div className="text-left">
                  <div className="font-bold text-red-200">Factory Reset</div>
                  <div className="text-xs text-red-400/70">Delete all game data</div>
                </div>
              </div>
              <div className="text-red-500 group-hover:text-red-400">→</div>
            </button>
          )}
        </div>

        {/* Factory Reset Confirmation Modal */}
        {showResetConfirm && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <div className="bg-slate-900 border border-red-500/50 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-red-500/20 rounded-lg text-red-400">
                  <RetroIcon name="warning" size={24} />
                </div>
                <h3 className="text-xl font-black text-white">Factory Reset</h3>
              </div>
              <p className="text-slate-300 mb-6">
                This will delete <span className="font-bold text-red-400">ALL</span> game data including:
              </p>
              <ul className="text-slate-400 text-sm mb-6 space-y-1 list-disc list-inside">
                <li>Progress, levels, and scores</li>
                <li>Coins, powerups, and inventory</li>
                <li>Achievements and quests</li>
                <li>Skills and unlocks</li>
                <li>Settings and preferences</li>
              </ul>
              <p className="text-slate-300 mb-6 font-bold">
                This action cannot be undone. Are you sure?
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleFactoryReset}
                  className="flex-1 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold transition-colors"
                >
                  Reset All Data
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Settings;
