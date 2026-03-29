import React, { useState, useEffect, useRef } from 'react';
import { WheelReward, Rarity } from '../types';
import { WHEEL_REWARDS, WHEEL_SPIN_COST, RARITY_COLORS } from '../constants';
import Button from './Button';
import CoinDisplay from './CoinDisplay';
import { soundManager } from '../utils/SoundManager';
import RetroIcon from './RetroIcon';

// Utility function to calculate odds percentage
const calculateOdds = (weight: number, totalWeight: number): number => {
  return Math.round((weight / totalWeight) * 100 * 100) / 100; // Round to 2 decimal places
};

interface Props {
  onClose: () => void;
  onSpin: () => boolean; // Returns true if spin was successful (enough coins)
  onReward: (reward: WheelReward) => void;
  onRespin: () => void; // Triggered when respin reward is won
  canAffordSpin: boolean;
}

const WheelSpin: React.FC<Props> = ({ onClose, onSpin, onReward, onRespin, canAffordSpin }) => {
  const [spinning, setSpinning] = useState(false);
  const [selectedRewards, setSelectedRewards] = useState<WheelReward[]>([]);
  const [displayRewards, setDisplayRewards] = useState<WheelReward[]>(WHEEL_REWARDS);
  const [showResult, setShowResult] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showOddsTable, setShowOddsTable] = useState(false); // Start collapsed to save space
  const [oddsSortBy, setOddsSortBy] = useState<'odds' | 'rarity' | 'type'>('odds');
  const [oddsSortOrder, setOddsSortOrder] = useState<'asc' | 'desc'>('desc');

  // Calculate segment angle (360 degrees / number of rewards)
  const segmentAngle = 360 / WHEEL_REWARDS.length;

  // Weighted random selection - returns both reward and index
  const selectReward = (): { reward: WheelReward; index: number } => {
    const totalWeight = WHEEL_REWARDS.reduce((sum, reward) => sum + reward.weight, 0);
    let random = Math.random() * totalWeight;

    for (let i = 0; i < WHEEL_REWARDS.length; i++) {
      const reward = WHEEL_REWARDS[i];
      random -= reward.weight;
      if (random <= 0) {
        return { reward, index: i };
      }
    }

    // Fallback to first reward (shouldn't happen)
    return { reward: WHEEL_REWARDS[0], index: 0 };
  };

  const spin = () => {
    if (spinning || !canAffordSpin) return;

    const spinSuccess = onSpin();
    if (!spinSuccess) return;

    setSpinning(true);
    setShowResult(false);
    setSelectedRewards([]);

    soundManager.playShoot();

    // Visual spin effect - show different rewards during spin
    let steps = 0;
    const interval = setInterval(() => {
      // Randomly shuffle display rewards during spin
      const shuffled = [...WHEEL_REWARDS].sort(() => Math.random() - 0.5);
      setDisplayRewards(shuffled);
      soundManager.playClick();
      steps++;
      if (steps > 12) { // Shorter spin time like ModRoulette
        clearInterval(interval);
        finalize();
      }
    }, 150);
  };

  const finalize = () => {
    // Select final reward
    const { reward } = selectReward();
    setSelectedRewards([reward]);
    setDisplayRewards([reward]);
    setSpinning(false);
    soundManager.playWin();

    if (reward.type === 'RESPIN') {
      setTimeout(() => onRespin(), 1000); // Auto-respin
    } else {
      setShowResult(true); // Show result modal for other rewards
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto retro-scrollbar">
        {/* Retro Grid Background */}
        <div className="absolute inset-0 bg-slate-900 overflow-hidden">
          {/* Grid Lines */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `linear-gradient(rgba(51, 255, 51, 0.3) 1px, transparent 1px),
              linear-gradient(90deg, rgba(51, 255, 51, 0.3) 1px, transparent 1px)`,
              backgroundSize: '40px 40px',
              transform: 'perspective(500px) rotateX(20deg) scale(2)',
              transformOrigin: 'top center'
            }}
          />

          {/* Vignette */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]"></div>

          {/* Scanlines */}
          <div className="absolute inset-0 pointer-events-none z-10 opacity-10"
            style={{
              background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.06), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.06))',
              backgroundSize: '100% 2px, 3px 100%'
            }}
          />
        </div>

        <style>{`
        @keyframes crtFlicker {
          0% { opacity: 0.95; }
          5% { opacity: 0.8; }
          10% { opacity: 0.95; }
          100% { opacity: 0.95; }
        }
        @keyframes glitch {
          0% { transform: translate(0); }
          2% { transform: translate(-2px, 2px); }
          4% { transform: translate(2px, -2px); }
          6% { transform: translate(0); }
          100% { transform: translate(0); }
        }
        .retro-text {
          text-shadow: 2px 2px 0px rgba(0,0,0,1);
          font-family: 'Courier New', Courier, monospace;
        }
        .retro-scrollbar::-webkit-scrollbar {
          width: 8px;
          background: #0f172a;
        }
        .retro-scrollbar::-webkit-scrollbar-thumb {
          background: #334155; 
          border: 1px solid #4ade80;
        }
      `}</style>

        <div className="w-full max-w-sm relative flex flex-col items-center p-4 bg-slate-900 border-4 border-slate-700 shadow-[8px_8px_0_0_rgba(0,0,0,0.8)]"
          style={{
            animation: spinning ? 'glitch 0.2s infinite' : 'none'
          }}
        >
          {/* Retro Header */}
          <div className="flex justify-between items-center w-full mb-6 border-b-4 border-slate-700 pb-2 bg-slate-800/50 p-2">
            <button onClick={onClose} className="p-2 bg-slate-700 text-white hover:bg-red-600 hover:text-white border-2 border-slate-500 hover:border-red-400 transition-colors duration-0 shadow-[2px_2px_0_0_rgba(0,0,0,1)] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none">
              <RetroIcon name="arrow-left" size={20} />
            </button>
            <div className="relative">
              <div className="text-xl font-bold uppercase tracking-tighter text-yellow-500 retro-text">
                ARCADE LOOT
              </div>
            </div>
            <div className="w-10"></div>
          </div>

          {/* Retro Slot Screen */}
          <div className="grid grid-cols-1 gap-2 w-full mb-4 p-4 bg-black border-4 border-slate-700 shadow-[inset_0_0_20px_rgba(0,0,0,1)] relative">
            {/* Screen Glare */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-white opacity-5 rounded-bl-[100px] pointer-events-none"></div>

            {displayRewards && displayRewards.length > 0 ? displayRewards.slice(0, 1).map((reward, i) => (
              <div
                key={i}
                className={`
                aspect-[3/4] flex flex-col items-center justify-center p-3 text-center relative overflow-hidden
                transition-all duration-100
                ${spinning ? 'animate-pulse' : ''}
              `}
                style={{
                  backgroundColor: showResult ? '#1e293b' : '#0f172a',
                  border: `4px solid ${reward ? RARITY_COLORS[reward.rarity] : '#334155'}`,
                  boxShadow: showResult ? `0 0 0 2px black, 0 0 20px ${RARITY_COLORS[reward.rarity]}` : 'none'
                }}
              >
                {reward && (
                  <div className="relative z-10 w-full h-full flex flex-col items-center justify-center">

                    {/* Icon */}
                    <div className="flex items-center justify-center mb-4 relative">
                      <RetroIcon
                        name={reward.type === 'COIN' ? 'coin' : reward.icon as any}
                        size={64}
                        shadow={true}
                      />
                    </div>

                    {/* Retro Label */}
                    <div className="text-sm font-bold uppercase mb-2 mt-2 w-full px-2 text-center tracking-widest"
                      style={{
                        color: RARITY_COLORS[reward.rarity],
                        textShadow: '2px 2px 0 #000'
                      }}>
                      {reward.label}
                    </div>
                    <div className="text-xs font-mono text-slate-400 uppercase tracking-widest border-t border-slate-600 pt-1 w-full">{reward.rarity}</div>

                    {/* Value Badge */}
                    <div className={`absolute top-2 right-2 text-xs font-bold px-2 py-1 border-2 shadow-[2px_2px_0_0_rgba(0,0,0,1)] ${reward.type === 'COIN' ? 'bg-yellow-500 text-black border-yellow-700' :
                      'bg-slate-700 text-white border-slate-500'
                      }`}>
                      {reward.type === 'COIN' ? `${reward.value}x` :
                        reward.type === 'RESPIN' ? 'RSPN' :
                          `${reward.value}x`}
                    </div>

                    {/* Odds Badge */}
                    <div className="absolute top-2 left-2 text-xs font-bold px-2 py-1 bg-black text-white border-2 border-slate-600">
                      {calculateOdds(reward.weight, WHEEL_REWARDS.reduce((sum, r) => sum + r.weight, 0))}%
                    </div>
                  </div>
                )}
              </div>
            )) : (
              <div className="text-green-500 font-mono text-center p-4 animate-pulse">
                INITIALIZING_SYSTEM...
              </div>
            )}
          </div>

          {/* Retro Cost Display */}
          <div className="w-full bg-slate-900 p-4 border-4 border-yellow-600 mb-4 shadow-[4px_4px_0_0_rgba(180,83,9,1)] relative overflow-hidden">
            {/* LCD Display Background */}
            <div className="absolute inset-0 bg-[rgba(234,179,8,0.05)] pointer-events-none"
              style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.2) 3px)' }}></div>

            <div className="relative z-10 flex flex-col items-center">
              <div className="text-xs text-yellow-500 font-mono uppercase tracking-widest mb-1 border-b border-yellow-800 w-full text-center pb-1">
                INSERT COIN
              </div>
              <div className="text-3xl font-mono text-yellow-400 flex items-center justify-center gap-3 drop-shadow-[2px_2px_0_rgba(0,0,0,0.8)]">
                {WHEEL_SPIN_COST} <RetroIcon name="coin" size={24} />
              </div>
            </div>
          </div>

          {/* Spin Options - Retro Buttons */}
          {showResult ? (
            /* Claim Reward Button */
            <div className="w-full relative">
              <button
                onClick={() => {
                  if (selectedRewards[0]?.type === 'RESPIN') {
                    onRespin();
                  } else {
                    onReward(selectedRewards[0]);
                    setShowResult(false);
                    if (selectedRewards[0].type !== 'NOTHING') {
                      setShowCelebration(true);
                      setTimeout(() => setShowCelebration(false), 2000);
                    }
                  }
                }}
                className="
                w-full py-6 text-xl font-bold uppercase tracking-widest border-4 border-green-700
                bg-green-600 text-white shadow-[6px_6px_0_0_rgba(21,128,61,1)]
                active:translate-x-1 active:translate-y-1 active:shadow-none
                transition-transform font-mono hover:bg-green-500
              "
              >
                <div className="flex items-center justify-center gap-2">
                  <RetroIcon name="play" size={24} />
                  {selectedRewards[0]?.type === 'RESPIN' ? 'AUTO SPIN' : 'COLLECT'}
                </div>
              </button>
            </div>
          ) : (
            <div className="w-full">
              {/* Regular Spin Button */}
              <div className="relative">
                <button
                  onClick={() => spin()}
                  disabled={spinning || !canAffordSpin}
                  className={`
                  w-full py-6 text-xl font-bold uppercase tracking-widest border-4 border-purple-800
                  bg-purple-700 text-white shadow-[6px_6px_0_0_rgba(107,33,168,1)]
                  active:translate-x-1 active:translate-y-1 active:shadow-none
                  transition-transform font-mono hover:bg-purple-600
                  disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:transform-none
                `}
                >
                  <div className="flex flex-col items-center gap-1">
                    <RetroIcon name="lightning" size={28} />
                    <span>{canAffordSpin ? 'START SPIN' : 'NO COINS'}</span>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* Odds Table Toggle Button */}
          <div className="w-full mt-4">
            <button
              onClick={() => setShowOddsTable(!showOddsTable)}
              className="w-full py-2 px-6 bg-slate-800 border-2 border-slate-600 text-slate-400 hover:text-white hover:border-slate-400 font-mono transition-all duration-200 flex items-center justify-center gap-2"
            >
              <span className="text-xs uppercase tracking-wide">
                {showOddsTable ? '[-] HIDE_STATS' : '[+] VIEW_STATS'}
              </span>
            </button>
          </div>

          {/* Expandable Odds Table */}
          {showOddsTable && (
            <div className="w-full mt-2 animate-in slide-in-from-bottom duration-300">
              <div className="bg-slate-900 rounded-none border-2 border-slate-600 shadow-xl p-4 font-mono">
                <div className="flex items-center justify-between mb-4 border-b-2 border-slate-700 pb-2">
                  <h3 className="text-md font-bold text-green-400 uppercase tracking-wide">Odds Table</h3>
                  <div className="flex gap-2">
                    <select
                      value={`${oddsSortBy}-${oddsSortOrder}`}
                      onChange={(e) => {
                        const [sortBy, sortOrder] = e.target.value.split('-') as [typeof oddsSortBy, typeof oddsSortOrder];
                        setOddsSortBy(sortBy);
                        setOddsSortOrder(sortOrder);
                      }}
                      className="px-2 py-1 bg-slate-800 border border-slate-600 text-xs text-slate-300 focus:outline-none focus:border-green-500"
                    >
                      <option value="odds-desc">Odds (High)</option>
                      <option value="odds-asc">Odds (Low)</option>
                      <option value="rarity-desc">Rarity (High)</option>
                      <option value="rarity-asc">Rarity (Low)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto retro-scrollbar">
                  {(() => {
                    const totalWeight = WHEEL_REWARDS.reduce((sum, r) => sum + r.weight, 0);

                    // Group rewards by type for better organization
                    const groupedRewards = WHEEL_REWARDS.reduce((groups, reward) => {
                      const type = reward.type.toLowerCase();
                      if (!groups[type]) groups[type] = [];
                      groups[type].push(reward);
                      return groups;
                    }, {} as Record<string, WheelReward[]>);

                    // Sort rewards within each group
                    Object.keys(groupedRewards).forEach(type => {
                      groupedRewards[type].sort((a, b) => {
                        switch (oddsSortBy) {
                          case 'odds':
                            const oddsA = calculateOdds(a.weight, totalWeight);
                            const oddsB = calculateOdds(b.weight, totalWeight);
                            return oddsSortOrder === 'desc' ? oddsB - oddsA : oddsA - oddsB;
                          case 'rarity':
                            const rarityOrder = { 'COMMON': 1, 'RARE': 2, 'EPIC': 3, 'LEGENDARY': 4, 'MYTHIC': 5 };
                            const rarityA = rarityOrder[a.rarity as keyof typeof rarityOrder] || 0;
                            const rarityB = rarityOrder[b.rarity as keyof typeof rarityOrder] || 0;
                            return oddsSortOrder === 'desc' ? rarityB - rarityA : rarityA - rarityB;
                          case 'type':
                            return oddsSortOrder === 'desc' ? b.type.localeCompare(a.type) : a.type.localeCompare(b.type);
                          default:
                            return 0;
                        }
                      });
                    });

                    // Sort groups by type
                    const sortedTypes = Object.keys(groupedRewards).sort();

                    return sortedTypes.map(type => (
                      <div key={type} className="space-y-1">
                        <div className="text-xs font-bold uppercase tracking-wide text-slate-500 border-b border-slate-800 pb-1">
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </div>
                        {groupedRewards[type].map((reward, index) => (
                          <div
                            key={`${type}-${index}`}
                            className="flex items-center justify-between p-2 bg-slate-800 border border-slate-700 hover:border-green-500 transition-colors duration-150"
                          >
                            <div className="flex items-center gap-3">
                              <RetroIcon name={reward.type === 'COIN' ? 'coin' : reward.icon as any} size={24} />
                              <div>
                                <div className="font-bold text-white text-xs uppercase">{reward.label}</div>
                                <div
                                  className="text-[10px] font-medium uppercase px-1 inline-block mt-1"
                                  style={{
                                    backgroundColor: `${RARITY_COLORS[reward.rarity]}20`,
                                    color: RARITY_COLORS[reward.rarity],
                                    border: `1px solid ${RARITY_COLORS[reward.rarity]}40`
                                  }}
                                >
                                  {reward.rarity}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-sm text-white">
                                {calculateOdds(reward.weight, totalWeight)}%
                              </div>
                              <div className="text-[10px] text-slate-500">
                                W:{reward.weight}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ));
                  })()}
                </div>
              </div>
            </div>
          )}

          {/* Celebration Effects Overlay */}
          {showResult && selectedRewards.length > 0 && (
            <div className="absolute inset-0 pointer-events-none z-20">
              {/* Screen Flash Effect */}
              <div
                className="absolute inset-0 opacity-0 animate-[crtFlicker_0.2s_ease-in-out_infinite]"
                style={{
                  background: `${RARITY_COLORS[selectedRewards[0].rarity]}40`,
                }}
              />

              {/* Retro Particle Burst - Squares */}
              <div className="absolute inset-0">
                {[...Array(20)].map((_, i) => (
                  <div
                    key={i}
                    className="absolute w-2 h-2 animate-ping"
                    style={{
                      left: `${Math.random() * 100}%`,
                      top: `${Math.random() * 100}%`,
                      backgroundColor: RARITY_COLORS[selectedRewards[0].rarity],
                      animationDelay: `${Math.random() * 0.5}s`,
                      animationDuration: '0.8s',
                      boxShadow: `2px 2px 0 #000`
                    }}
                  />
                ))}
              </div>

              {/* Reward Claim Celebration - Retro Modal */}
              {showCelebration && selectedRewards[0].type !== 'NOTHING' && (
                <div className="absolute inset-0 pointer-events-none z-30 flex items-center justify-center">
                  <div className="absolute inset-0 bg-black/80 animate-in fade-in duration-200"></div>

                  <div className="relative z-10 bg-slate-900 p-8 border-4 animate-in zoom-in-95 duration-200 shadow-[10px_10px_0_0_rgba(0,0,0,1)]"
                    style={{ borderColor: RARITY_COLORS[selectedRewards[0].rarity] }}
                  >
                    <div className="text-center font-mono">
                      <div className="text-6xl mb-4 animate-bounce drop-shadow-[4px_4px_0_rgba(0,0,0,1)]">
                        <RetroIcon name={selectedRewards[0].type === 'COIN' ? 'coin' : selectedRewards[0].icon as any} size={64} />
                      </div>

                      <div className="text-xl font-bold mb-2 uppercase" style={{ color: RARITY_COLORS[selectedRewards[0].rarity], textShadow: '2px 2px 0 #000' }}>
                        {selectedRewards[0].label}
                      </div>

                      <div className="text-2xl text-white font-bold animate-pulse mb-6">
                        &gt; REWARD ACQUIRED &lt;
                      </div>

                      <div
                        className="inline-block px-4 py-2 text-sm font-bold border-2 uppercase bg-slate-800"
                        style={{
                          borderColor: RARITY_COLORS[selectedRewards[0].rarity],
                          color: RARITY_COLORS[selectedRewards[0].rarity],
                          boxShadow: `4px 4px 0 ${RARITY_COLORS[selectedRewards[0].rarity]}40`
                        }}
                      >
                        {selectedRewards[0].rarity}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default WheelSpin;