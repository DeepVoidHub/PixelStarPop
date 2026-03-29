
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Inventory, PowerupType, Skin, Rarity, BubbleColor } from '../types';
import { POWERUPS_DATA, HINTS_DATA, SKINS_DATA, RARITY_COLORS } from '../constants';
import { soundManager } from '../utils/SoundManager';
import Button from './Button';
import CoinDisplay from './CoinDisplay';
import { drawRetroBubble } from '../utils/RetroRenderer';
import RetroIcon from './RetroIcon';

import BuyNotificationToast, { BuyNotification } from './BuyNotificationToast';

interface ShopProps {
  inventory: Inventory;
  onClose: () => void;
  onBuy: (cost: number, item: PowerupType) => boolean;
  onBuyHint: (cost: number) => boolean;
  onEquipSkin: (skinId: string) => void;
  onUnlockSkin: (skinId: string) => void;
  onCoinUpdate: (amount: number) => void;
  notifications: BuyNotification[];
  onNotificationComplete: (timestamp: number) => void;
}

// ... (CanvasSkinPreview is unchanged, I will skip it in replacement content by using StartLine appropriately)


// --- Canvas-based Skin Renderer (matches in-game appearance) ---
const CanvasSkinPreview: React.FC<{ skin: Skin; size?: number; colorOverride?: string }> = ({ skin, size = 64, colorOverride = '#3b82f6' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const r = size / 2;
    const centerX = size / 2;
    const centerY = size / 2;
    const color = colorOverride;
    const skinId = skin.id;

    const draw = () => {
      // Clear canvas
      ctx.clearRect(0, 0, size, size);

      const time = (Date.now() - startTimeRef.current) / 1000;

      // Use the unified retro renderer
      drawRetroBubble(ctx, centerX, centerY, r - 4, color, {
        skinId: skin.id,
        time: time,
        highlight: true
      });

      // Continue animation for animated skins
      const needsAnimation = ['HOLO', 'RGB', 'GALAXY', 'VOID', 'ANTIMATTER', 'PLASMA', 'CRYSTAL', 'GLITCH', 'MATRIX', 'HOLOTAPE', 'GLITCH_CORE', 'NEON_PULSE', 'CRT_STATIC', 'CHROMA_SHIFT'].includes(skin.id);
      if (needsAnimation) {
        animationFrameRef.current = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [skin, size, colorOverride]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="rounded-full shrink-0 transition-transform duration-500 hover:scale-110"
      style={{ imageRendering: 'auto' }}
    />
  );
};

const Shop: React.FC<ShopProps> = ({ inventory, onClose, onBuy, onBuyHint, onEquipSkin, onUnlockSkin, onCoinUpdate, notifications, onNotificationComplete }) => {
  const [activeTab, setActiveTab] = useState<'powerups' | 'skins'>('skins');
  const [previewSkin, setPreviewSkin] = useState<Skin | null>(null);

  // Sorting skins: Owned first, then by rarity value (approx)
  const sortedSkins = useMemo(() => {
    const rarityValue = { [Rarity.MYTHIC]: 5, [Rarity.LEGENDARY]: 4, [Rarity.EPIC]: 3, [Rarity.RARE]: 2, [Rarity.COMMON]: 1 };
    return [...SKINS_DATA].sort((a, b) => {
      const aOwned = inventory.unlockedSkins.includes(a.id) ? 1 : 0;
      const bOwned = inventory.unlockedSkins.includes(b.id) ? 1 : 0;
      // Premium skins go first
      const aPremium = a.isPremium ? 1 : 0;
      const bPremium = b.isPremium ? 1 : 0;
      if (aPremium !== bPremium) return bPremium - aPremium;
      if (aOwned !== bOwned) return bOwned - aOwned; // Owned first
      return rarityValue[b.rarity] - rarityValue[a.rarity]; // Then high rarity
    });
  }, [inventory.unlockedSkins]);

  const handleBuyPowerup = (item: typeof POWERUPS_DATA[0]) => {
    if (inventory.coins >= item.cost) {
      const success = onBuy(item.cost, item.id);
      if (success) {
        soundManager.playPop(1.5);
      }
    } else {
      soundManager.playClick();
    }
  };

  const handleBuyHint = () => {
    if (inventory.coins >= HINTS_DATA.cost) {
      const success = onBuyHint(HINTS_DATA.cost);
      if (success) {
        soundManager.playPop(1.5);
      }
    } else {
      soundManager.playClick();
    }
  };

  const handleBuySkin = (skin: Skin) => {
    if (inventory.coins >= skin.cost) {
      onCoinUpdate(-skin.cost);
      onUnlockSkin(skin.id);
      soundManager.playPop(1.5);
      soundManager.playWin(); // Extra fanfare for skin
    } else {
      soundManager.playClick();
      // Maybe show error shake or toast?
    }
  };

  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null);

  const handlePremiumPurchase = async (productId: string) => {
    // Disabled
  };



  const handlePreview = (skin: Skin) => {
    setPreviewSkin(skin);
    soundManager.playClick();
  };

  return (
    <div className="absolute inset-0 z-40 bg-slate-900 flex flex-col animate-in slide-in-from-bottom duration-300 font-mono">
      <BuyNotificationToast notifications={notifications} onNotificationComplete={onNotificationComplete} />

      {/* Retro CRT Overlays */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(rgba(16, 185, 129, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(16, 185, 129, 0.1) 1px, transparent 1px)`,
            backgroundSize: '20px 20px',
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)]"></div>
      </div>

      <style>{`
        .retro-text-shadow { text-shadow: 2px 2px 0px #000; }
        .retro-box-shadow { box-shadow: 4px 4px 0px 0px rgba(0,0,0,0.5); }
        .retro-active-shadow { transform: translate(2px, 2px); box-shadow: 0px 0px 0px 0px rgba(0,0,0,0.5); }
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Retro Header */}
      <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-center bg-slate-800 border-b-4 border-slate-600 shadow-md">
        <button
          onClick={onClose}
          className="w-12 h-12 bg-slate-700 border-2 border-slate-500 flex items-center justify-center text-white hover:bg-slate-600 hover:text-yellow-400 hover:border-yellow-400 transition-all retro-box-shadow active:retro-active-shadow"
        >
          <RetroIcon name="arrow-left" size={24} />
        </button>

        <div className="flex flex-col items-center">
          <h1 className="text-2xl font-black text-yellow-500 uppercase tracking-widest retro-text-shadow">ITEM SHOP</h1>
          <div className="h-1 w-24 bg-gradient-to-r from-transparent via-yellow-500 to-transparent"></div>
        </div>

        <div className="bg-black/40 border-2 border-slate-600 px-4 py-2 flex items-center gap-3 rounded-none retro-box-shadow">
          <CoinDisplay amount={inventory.coins} size="sm" showLabel={false} />
          <span className="text-yellow-400 font-bold font-mono text-lg tracking-wider">{inventory.coins.toLocaleString()}</span>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col pt-24">

        {/* Navigation Tabs - Retro Style */}
        <div className="px-4 mb-4 z-10">
          <div className="flex gap-2 p-2 bg-slate-800/80 border-2 border-slate-600 retro-box-shadow">
            {[
              { id: 'skins', icon: 'palette', label: 'SKINS' },
              { id: 'powerups', icon: 'lightning', label: 'ITEMS' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setActiveTab(tab.id as any); soundManager.playClick(); }}
                className={`flex-1 py-3 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider transition-all border-2
                  ${activeTab === tab.id
                    ? 'bg-yellow-500 text-black border-yellow-600 retro-active-shadow translate-y-[2px] translate-x-[2px]'
                    : 'bg-slate-700 text-slate-300 border-slate-500 hover:bg-slate-600 hover:text-white retro-box-shadow'
                  }`}
              >
                <RetroIcon name={tab.icon as any} size={16} />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable View */}
        <div className="flex-1 overflow-y-auto px-6 pb-24 no-scrollbar space-y-4">

          {activeTab === 'skins' && (
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 px-2">
              {sortedSkins.map((skin) => {
                const isUnlocked = inventory.unlockedSkins.includes(skin.id);
                const isEquipped = inventory.activeSkin === skin.id;
                const rarityColor = RARITY_COLORS[skin.rarity];

                return (
                  <button
                    key={skin.id}
                    onClick={() => handlePreview(skin)}
                    className={`
                      relative group flex flex-col items-center bg-slate-800 border-4 border-slate-600 p-2 transition-all duration-100
                      ${isEquipped
                        ? 'border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.4)] scale-[1.02]'
                        : 'hover:border-slate-400 hover:-translate-y-1 retro-box-shadow'
                      }
                    `}
                  >
                    {/* Retro "Monitor" Frame */}
                    <div className="w-full aspect-square bg-slate-950 border-b-4 border-r-4 border-slate-900 border-l border-t border-slate-700 relative overflow-hidden mb-2">
                      {/* Checkered Background */}
                      <div className="absolute inset-0 opacity-20"
                        style={{ backgroundImage: 'repeating-linear-gradient(45deg, #333 25%, transparent 25%, transparent 75%, #333 75%, #333), repeating-linear-gradient(45deg, #333 25%, #000 25%, #000 75%, #333 75%, #333)', backgroundPosition: '0 0, 10px 10px', backgroundSize: '20px 20px' }}></div>

                      {/* Skin Content */}
                      <div className={`relative z-10 w-full h-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${!isUnlocked ? 'grayscale brightness-50 contrast-125' : ''}`}>
                        <CanvasSkinPreview skin={skin} size={typeof window !== 'undefined' && window.innerWidth < 640 ? 70 : 100} />
                      </div>

                      {/* Locked Overlay */}
                      {!isUnlocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                          <RetroIcon name="lock" size={32} />
                        </div>
                      )}

                      {/* Equipped Stamp */}
                      {isEquipped && (
                        <div className="absolute top-2 right-2 bg-green-500 text-black text-[10px] font-black px-2 py-0.5 border-2 border-black -rotate-6 shadow-md uppercase">
                          Equipped
                        </div>
                      )}
                    </div>

                    {/* Skin Info */}
                    <div className="w-full bg-black/20 p-2 border-t-2 border-slate-700">
                      <div className="flex justify-between items-center mb-1">
                        <div className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-current" style={{ color: rarityColor, backgroundColor: `${rarityColor}10` }}>
                          {skin.rarity.substring(0, 3)}
                        </div>
                        {isUnlocked ? (
                          <div className="text-[10px] text-green-400 font-bold uppercase">OWNED</div>
                        ) : skin.isPremium ? (
                          <div className="text-[10px] font-bold uppercase flex items-center gap-1" style={{ color: '#f59e0b' }}>
                            <RetroIcon name="gem" size={10} /> PREMIUM
                          </div>
                        ) : (
                          <div className="text-[10px] text-yellow-400 font-bold uppercase flex items-center gap-1">
                            {skin.cost} <RetroIcon name="coin" size={10} />
                          </div>
                        )}
                      </div>
                      <div className="text-white font-bold text-xs sm:text-sm uppercase tracking-wider text-left truncate mb-2">
                        {skin.name}
                      </div>

                      {!isUnlocked && (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBuySkin(skin);
                          }}
                          size="sm"
                          disabled={inventory.coins < skin.cost}
                          className="w-full text-[10px] py-1 h-auto"
                        >
                          BUY
                        </Button>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {activeTab === 'powerups' && (
            <div className="space-y-4 px-2">
              {/* AI Hints */}
              <div className="group relative bg-slate-800 border-4 border-slate-600 p-3 flex flex-col sm:flex-row items-center gap-4 retro-box-shadow">

                <div className="h-full bg-slate-900 border-2 border-slate-700 p-2 flex items-center justify-center shrink-0">
                  <div className="w-16 h-16 bg-slate-800 flex items-center justify-center text-yellow-400 border border-slate-600 relative">
                    <RetroIcon name="brain" size={32} />
                    <div className="absolute -bottom-2 -right-2 bg-red-600 text-white text-xs font-black px-1.5 border border-white">
                      x{inventory.hints}
                    </div>
                  </div>
                </div>

                <div className="flex-1 text-center sm:text-left">
                  <h3 className="font-bold text-yellow-400 text-lg uppercase tracking-wider retro-text-shadow">
                    {HINTS_DATA.name}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono leading-tight mt-1 border-t border-slate-700 pt-1">
                    {HINTS_DATA.desc}
                  </p>
                </div>

                <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
                  <button
                    onClick={handleBuyHint}
                    disabled={inventory.coins < HINTS_DATA.cost}
                    className={`
                        px-6 py-3 font-bold text-xs uppercase tracking-widest border-2 transition-all active:translate-y-1 active:shadow-none
                        ${inventory.coins >= HINTS_DATA.cost
                        ? 'bg-yellow-500 text-black border-yellow-700 shadow-[4px_4px_0_#b45309] hover:bg-yellow-400'
                        : 'bg-slate-700 text-slate-500 border-slate-600 shadow-none cursor-not-allowed'}
                    `}
                  >
                    <div className="flex flex-col items-center">
                      <span>BUY</span>
                      <div className="flex items-center gap-1">
                        <span>{HINTS_DATA.cost}</span>
                        <RetroIcon name="coin" size={10} />
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              {POWERUPS_DATA.map((item) => {
                const canAfford = inventory.coins >= item.cost;
                return (
                  <div key={item.id} className="group relative bg-slate-800 border-4 border-slate-600 p-3 flex flex-col sm:flex-row items-center gap-4 retro-box-shadow">

                    <div className="h-full bg-slate-900 border-2 border-slate-700 p-2 flex items-center justify-center shrink-0">
                      <div className="w-16 h-16 bg-slate-800 flex items-center justify-center border border-slate-600 relative" style={{ color: item.color }}>
                        <RetroIcon name={item.icon as any} size={48} />
                        <div className="absolute -bottom-2 -right-2 bg-slate-700 text-white text-xs font-black px-1.5 border border-slate-500">
                          x{inventory.powerups[item.id]}
                        </div>
                      </div>
                    </div>

                    <div className="flex-1 text-center sm:text-left">
                      <h3 className="font-bold text-white text-lg uppercase tracking-wider retro-text-shadow">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono leading-tight mt-1 border-t border-slate-700 pt-1">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
                      <button
                        onClick={() => handleBuyPowerup(item)}
                        disabled={!canAfford}
                        className={`
                            px-6 py-3 font-bold text-xs uppercase tracking-widest border-2 transition-all active:translate-y-1 active:shadow-none
                            ${canAfford
                            ? 'bg-yellow-500 text-black border-yellow-700 shadow-[4px_4px_0_#b45309] hover:bg-yellow-400'
                            : 'bg-slate-700 text-slate-500 border-slate-600 shadow-none cursor-not-allowed'}
                        `}
                      >
                        <div className="flex flex-col items-center">
                          <span>BUY</span>
                          <div className="flex items-center gap-1">
                            <span>{item.cost}</span>
                            <RetroIcon name="coin" size={10} />
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}



          {/* Premium tab content was here */}

        </div>
      </div>

      {/* SKIN INSPECT PREVIEW MODAL */}
      {previewSkin && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-900/95 backdrop-blur-md p-6 animate-in zoom-in-95 duration-200 font-mono">
          <div className="w-full max-w-sm relative bg-slate-800 border-4 border-slate-600 p-1 retro-box-shadow">
            <div className="bg-slate-900 border-2 border-slate-700 p-6">
              <button
                onClick={() => setPreviewSkin(null)}
                className="absolute -top-6 -right-6 w-12 h-12 bg-red-600 text-white flex items-center justify-center border-4 border-slate-900 shadow-lg hover:bg-red-500 active:translate-y-1 transition-all"
              >
                <RetroIcon name="x" size={24} />
              </button>

              <div className="text-center mb-6 border-b-2 border-slate-700 pb-4">
                <div className="text-xs font-black uppercase tracking-widest text-slate-500 mb-1">
                  ITEM DETAILS
                </div>
                <h2 className="text-2xl font-black text-white leading-tight break-words retro-text-shadow uppercase tracking-wide">
                  {previewSkin.name}
                </h2>
                <div className="inline-block mt-2 px-2 py-0.5 text-xs font-bold border border-current" style={{ color: RARITY_COLORS[previewSkin.rarity] }}>
                  {previewSkin.rarity}
                </div>
              </div>

              {/* Tri-Color Preview */}
              <div className="bg-slate-950 border-4 border-slate-800 mb-6 relative overflow-hidden group h-48 flex items-center justify-center">
                {/* Grid BG */}
                <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

                {/* Ambient Glow */}
                <div
                  className="absolute top-0 inset-x-0 h-full opacity-10 bg-gradient-to-b from-current to-transparent"
                  style={{ color: RARITY_COLORS[previewSkin.rarity] }}
                ></div>

                <div className="relative z-10 flex justify-center items-center gap-4">
                  <div className="animate-bounce-slow delay-0 opacity-50 blur-[1px]">
                    <CanvasSkinPreview skin={previewSkin} size={60} colorOverride={BubbleColor.RED} />
                  </div>
                  <div className="animate-bounce-slow delay-100 z-10 scale-125 drop-shadow-[0_10px_0_rgba(0,0,0,0.5)]">
                    <CanvasSkinPreview skin={previewSkin} size={80} colorOverride={BubbleColor.BLUE} />
                  </div>
                  <div className="animate-bounce-slow delay-200 opacity-50 blur-[1px]">
                    <CanvasSkinPreview skin={previewSkin} size={60} colorOverride={BubbleColor.GREEN} />
                  </div>
                </div>
              </div>

              <div className="text-center text-slate-400 text-xs font-mono mb-6 italic leading-relaxed px-4">
                "{previewSkin.description}"
              </div>

              {inventory.unlockedSkins.includes(previewSkin.id) ? (
                <Button
                  onClick={() => { onEquipSkin(previewSkin.id); setPreviewSkin(null); soundManager.playClick(); }}
                  size="lg"
                  className="w-full rounded-none border-4 border-b-8 active:border-b-4 uppercase tracking-widest"
                  icon={inventory.activeSkin === previewSkin.id ? <RetroIcon name="check" size={20} /> : undefined}
                  variant={inventory.activeSkin === previewSkin.id ? 'secondary' : 'primary'}
                >
                  {inventory.activeSkin === previewSkin.id ? 'EQUIPPED' : 'EQUIP SKIN'}
                </Button>
              ) : (
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 text-slate-500 font-bold mb-4 uppercase text-xs">
                    <RetroIcon name="lock" size={14} /> LOCKED ITEM
                  </div>
                  <Button
                    onClick={() => {
                      handleBuySkin(previewSkin);
                      if (inventory.coins >= previewSkin.cost) {
                        setPreviewSkin(null);
                      }
                    }}
                    disabled={inventory.coins < previewSkin.cost}
                    variant="primary"
                    className="w-full rounded-none border-4 border-b-8 active:border-b-4 uppercase tracking-widest flex items-center justify-center gap-2"
                  >
                    BUY {previewSkin.cost} <RetroIcon name="coin" size={16} />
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

export default Shop;
