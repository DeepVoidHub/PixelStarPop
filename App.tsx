
import React, { useState, useEffect, useRef } from 'react';
import { GameState, GameStats, Inventory, PowerupType, DailyReward, Rarity, SeasonalEvent, WorldType, PetState, StreakState, GameSnapshot, WheelReward } from './types';
import NebulaBubbleEngine, { NebulaBubbleEngineHandle } from './components/NebulaBubbleEngine';
import LevelMap from './components/LevelMap';
import Button from './components/Button';
import Shop from './components/Shop';
import Settings from './components/Settings';
import AchievementScreen from './components/AchievementScreen';
import AchievementToast from './components/AchievementToast';

import QuestBoard from './components/QuestBoard';
import RewardModal from './components/RewardModal';

import FlameHUD from './components/FlameHUD';
import StreakRecoveryModal from './components/StreakRecoveryModal';
import SurpriseModal from './components/SurpriseModal';

import WheelSpin from './components/WheelSpin';
import AscendancyScreen from './screens/AscendancyScreen';
import CoinDisplay from './components/CoinDisplay';
import { soundManager } from './utils/SoundManager';
import { hapticsManager } from './utils/HapticsManager';
import { achievementManager } from './utils/AchievementManager';
import { balancerAI } from './utils/BalancerAI';
import { eventManager } from './utils/EventManager';
import { questManager } from './utils/QuestManager';
import { streakManager, StreakStatus } from './utils/StreakManager';
import { nurtureManager, NurtureReward } from './utils/NurtureManager';

import { saveManager } from './utils/SaveManager';
import { codeRedemptionManager } from './utils/CodeRedemptionManager';
import { SKINS_DATA, BOSS_LEVEL_INTERVAL, DAILY_REWARDS_DATA, WHEEL_SPIN_COST, POWERUPS_DATA, isMobileDevice } from './constants';
import { WORLD_CONFIGS } from './utils/SeasonalGen';
import { MilestoneReward } from './utils/MilestoneHub';
import BuyNotificationToast, { BuyNotification } from './components/BuyNotificationToast';
import RetroIcon from './components/RetroIcon';
import { useTutorialStore } from './store/tutorialStore';
import LoadingScreen from './components/LoadingScreen';
import TutorialOverlay, { TutorialStep } from './components/TutorialOverlay';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isDataReady, setIsDataReady] = useState(false);
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const { hasSeenMainTutorial, hasSeenLevelTutorial, completeMainTutorial, completeLevelTutorial, skipAllTutorials } = useTutorialStore();
  const [stats, setStats] = useState<GameStats>({
    score: 0,
    highScore: 0,
    level: 1,
    maxLevel: 1,
    shotsFired: 0,
    selectedWorld: 'NEBULA_PRIME'
  });

  const [inventory, setInventory] = useState<Inventory>({
    coins: 1000,
    hints: 3,
    powerups: {
      RAINBOW: 1,
      BOMB: 1,
      AIM_ASSIST: 1,
      LIGHTNING: 0,
      PUSH_BACK: 0,
      FIREBALL: 0,
      COLOR_MATCH: 0
    },
    unlockedSkins: ['NEBULA', 'MATTE'],
    activeSkin: 'NEBULA',
    streak: {
      count: 1,
      multiplier: 1.0,
      lastLoginDate: new Date().toISOString(),
      maxStreak: 1,
      pityActive: false
    },
    pet: {
      stage: 0,
      xp: 0,
      name: 'Cosmic Seed',
      lastFedDate: '',
      lastInteraction: Date.now()
    },
    unlockedWorlds: ['NEBULA_PRIME']
  });

  // Track inventory state at level start to restore on restart
  const [levelStartInventory, setLevelStartInventory] = useState<Inventory | null>(null);

  const [shotsRemaining, setShotsRemaining] = useState(0);
  const [isSfxMuted, setIsSfxMuted] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [showDailyReward, setShowDailyReward] = useState(false);
  const [showRewardModal, setShowRewardModal] = useState(false);
  const [chainRewards, setChainRewards] = useState<{ type: PowerupType; count: number }[] | null>(null);
  const [streakStatus, setStreakStatus] = useState<StreakStatus | null>(null);
  const [showStreakModal, setShowStreakModal] = useState(false);
  const [nurtureReward, setNurtureReward] = useState<NurtureReward | null>(null);
  const [todaysReward, setTodaysReward] = useState<DailyReward | null>(null);
  const [activeEvent, setActiveEvent] = useState<SeasonalEvent | null>(null);
  const [questNotification, setQuestNotification] = useState(false);
  const [consecutiveFailures, setConsecutiveFailures] = useState(0);
  const [adjustedDifficulty, setAdjustedDifficulty] = useState(1.0);
  const [savedGameState, setSavedGameState] = useState<GameSnapshot | null>(null);

  const [showMissionsInGame, setShowMissionsInGame] = useState(false);
  const [wasPausedByMissions, setWasPausedByMissions] = useState(false);
  const [hideAllUI, setHideAllUI] = useState(false);


  const engineRef = useRef<NebulaBubbleEngineHandle>(null);

  // --- PWA & Mobile Optimization State ---
  const [showExitToast, setShowExitToast] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const gameStateRef = useRef(gameState);
  const lastBackPressRef = useRef(0);

  // Keep state ref in sync
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  // Handle PWA Lifecycle (Back Button, Visibility, Install)
  useEffect(() => {
    // 1. Hardware Back Button Handling
    const handleBackButton = (e: PopStateEvent) => {
      // Always prevent default by pushing state again (trap)
      // We conditionally allow exit only if double pressed in Menu

      const current = gameStateRef.current;

      if (current === GameState.PLAYING) {
        // Pause Game
        setGameState(GameState.PAUSED);
        window.history.pushState(null, '', window.location.href);
      } else if (current === GameState.MENU) {
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          // Double press detected: Allow exit (do nothing, letting the pop happen)
          // To be safe, we can try to close window, but usually popping the last state is enough
          // logic: The pop happened. We did NOT push state. So history goes back. 
          // If this was the only state, browser exits.
        } else {
          lastBackPressRef.current = now;
          setShowExitToast(true);
          setTimeout(() => setShowExitToast(false), 2000);
          window.history.pushState(null, '', window.location.href);
        }
      } else if (current === GameState.MAP || current === GameState.SHOP || current === GameState.SETTINGS) {
        // Navigate back to Menu
        setGameState(GameState.MENU);
        window.history.pushState(null, '', window.location.href);
      } else {
        // Default: Trap
        window.history.pushState(null, '', window.location.href);
      }
    };

    // Initial Trap
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', handleBackButton);

    // 2. Auto-Pause on Visibility Change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (gameStateRef.current === GameState.PLAYING) {
          setGameState(GameState.PAUSED);
        }
        soundManager.suspend();
      } else {
        soundManager.resume();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 3. Install Prompt Capture
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Optional: Show "Add to Home Screen" tooltip here
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('popstate', handleBackButton);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []); // Run once on mount

  // Sound restore helper (Separate effect to have access to isMuted without re-binding everything)
  const [adTickets, setAdTickets] = useState(0);

  const handleConsumeAdTicket = async (): Promise<boolean> => {
    return false;
  };
  useEffect(() => {
    const loadData = async () => {
      // Load all saved data using SaveManager
      const { stats: savedStats, inventory: savedInventory, settings: savedSettings } = saveManager.loadAll();

      // Load stats
      setStats(s => ({
        ...s,
        highScore: savedStats.highScore ?? 0,
        maxLevel: savedStats.maxLevel ?? 1,
        level: savedStats.level ?? (savedStats.maxLevel ?? 1),
        selectedWorld: savedStats.selectedWorld ?? 'NEBULA_PRIME',
        shotsFired: savedStats.shotsFired ?? 0
      }));

      // Load inventory
      if (savedInventory) {
        const parsed = savedInventory;
        if (parsed.hints === undefined) parsed.hints = 3;
        if (!parsed.pet) parsed.pet = { stage: 0, xp: 0, name: 'Cosmic Seed', lastFedDate: '', lastInteraction: Date.now() };
        if (!parsed.pet.lastInteraction) parsed.pet.lastInteraction = Date.now();
        if (!parsed.unlockedWorlds) parsed.unlockedWorlds = ['NEBULA_PRIME'];

        if (!parsed.streak) {
          const legacyStreak = (parsed as any).loginStreak || 1;
          parsed.streak = {
            count: legacyStreak,
            multiplier: 1.0,
            lastLoginDate: (parsed as any).lastLoginDate || new Date().toISOString(),
            maxStreak: legacyStreak,
            pityActive: false
          };
        }

        setInventory(parsed);
        handleDailyCheck(parsed);
        handleNurtureCheck(parsed);
      } else {
        handleDailyCheck(inventory);
      }

      // Restore core managers (minus services)
      soundManager.init();
      achievementManager.init();
      questManager.init();
      codeRedemptionManager.init();
      streakManager.scheduleReminder();

      const removeQuestListener = questManager.addListener(() => {
        setQuestNotification(questManager.hasUnclaimedRewards());
      });
      setQuestNotification(questManager.hasUnclaimedRewards());

      const currentEvent = eventManager.getCurrentEvent();
      setActiveEvent(currentEvent);

      setIsDataReady(true);
      return () => {
        removeQuestListener();
      };
    };

    loadData();
  }, []);

  useEffect(() => {
    let newWorlds = [...inventory.unlockedWorlds];
    let dirty = false;

    if (stats.maxLevel >= 20 && !newWorlds.includes('NEON_CITY')) {
      newWorlds.push('NEON_CITY');
      dirty = true;
    }
    if (stats.maxLevel >= 40 && !newWorlds.includes('LAVA_JUNGLE')) {
      newWorlds.push('LAVA_JUNGLE');
      dirty = true;
    }

    if (dirty) {
      setInventory(prev => ({ ...prev, unlockedWorlds: newWorlds }));
    }
  }, [stats.maxLevel]);

  // Screen view tracking removed
  useEffect(() => {
    // Disabled
  }, [gameState]);


  useEffect(() => {
    achievementManager.track('skins_owned', inventory.unlockedSkins.length, 'SET');
    const commonCount = SKINS_DATA.filter(s => s.rarity === Rarity.COMMON && inventory.unlockedSkins.includes(s.id)).length;
    if (commonCount >= 15) achievementManager.track('skins_common', 15, 'SET');
    const hasMythic = SKINS_DATA.some(s => s.rarity === Rarity.MYTHIC && inventory.unlockedSkins.includes(s.id));
    if (hasMythic) achievementManager.track('skins_mythic', 1, 'SET');
    achievementManager.track('current_coins', inventory.coins, 'MAX');
    if (inventory.coins < 10) achievementManager.track('is_broke', 1);

    // Sync User Properties removed
  }, [inventory.unlockedSkins, inventory.coins, stats.maxLevel]);

  const handleNurtureCheck = (currentInv: Inventory) => {
    const result = nurtureManager.checkGrowth(currentInv.pet);
    if (result.hasReward) {
      setTimeout(() => {
        setNurtureReward(result);
      }, 2000);
    }
  };

  const claimNurtureReward = () => {
    if (!nurtureReward) return;
    setInventory(prev => {
      const newPet = { ...prev.pet };
      newPet.xp += nurtureReward.xp;
      newPet.lastInteraction = Date.now();
      if (newPet.stage === 0 && newPet.xp >= 30) { newPet.stage = 1; newPet.name = "Cosmic Sprout"; }
      if (newPet.stage === 1 && newPet.xp >= 100) { newPet.stage = 2; newPet.name = "Star Bloom"; }
      if (newPet.stage === 2 && newPet.xp >= 250) { newPet.stage = 3; newPet.name = "Nebula Guardian"; }

      const newPowerups = { ...prev.powerups };
      if (nurtureReward.powerup) {
        newPowerups[nurtureReward.powerup] = (newPowerups[nurtureReward.powerup] || 0) + 1;
      }
      return { ...prev, coins: prev.coins + nurtureReward.coins, pet: newPet, powerups: newPowerups };
    });
    soundManager.playWin();
    setNurtureReward(null);
  };

  const handleDailyCheck = (currentInv: Inventory) => {
    const { newState, status } = streakManager.checkStreak(currentInv.streak);
    if (status !== 'SAME_DAY') {
      setInventory(prev => ({ ...prev, streak: newState }));
      if (status === 'MISSED_PITY' || status === 'MISSED_RESET') {
        setStreakStatus(status);
        setShowStreakModal(true);
      }
      const dayIndex = ((newState.count - 1) % 7);
      let reward = DAILY_REWARDS_DATA[dayIndex];
      setTodaysReward(reward);
      setTimeout(() => setShowDailyReward(true), 1200);
    }
  };

  const claimDailyReward = () => {
    if (!todaysReward) return;
    soundManager.playWin();
    const multiplier = inventory.streak.multiplier;
    if (todaysReward.type === 'COIN') {
      let amount = parseInt(todaysReward.reward);
      amount = Math.floor(amount * multiplier);
      handleCoinUpdate(amount);
    } else if (todaysReward.type === 'POWERUP') {
      if (todaysReward.reward === 'Fireball') handleEarnPowerup('FIREBALL');
      if (todaysReward.reward === 'Rainbow Bubble') handleEarnPowerup('RAINBOW');
      if (todaysReward.reward.includes('Bolt')) { handleEarnPowerup('LIGHTNING'); handleEarnPowerup('BOMB'); }
    } else if (todaysReward.type === 'SKIN') {
      handleCoinUpdate(500 * multiplier);
    }
    if (todaysReward.type === 'COIN') {
      // tracked in handleCoinUpdate if we passed source, but simpler here:
      let amount = parseInt(todaysReward.reward);
      amount = Math.floor(amount * multiplier);
    }
    setInventory(prev => {
      let pet = { ...prev.pet };
      pet.xp += 10 + (prev.streak.count * 2);
      pet.lastFedDate = new Date().toDateString();
      pet.lastInteraction = Date.now();
      if (pet.stage === 0 && pet.xp >= 30) { pet.stage = 1; pet.name = "Cosmic Sprout"; }
      if (pet.stage === 1 && pet.xp >= 100) { pet.stage = 2; pet.name = "Star Bloom"; }
      if (pet.stage === 2 && pet.xp >= 250) { pet.stage = 3; pet.name = "Nebula Guardian"; }
      return { ...prev, pet };
    });
    setShowDailyReward(false);
  };

  const handleOpenChainReward = () => {
    const reward = questManager.claimChainReward();
    if (reward && reward.type === 'POWERUP_BUNDLE' && reward.powerups) {
      // Apply each randomized powerup reward to inventory
      reward.powerups.forEach(p => {
        for (let i = 0; i < p.count; i++) {
          handleEarnPowerup(p.type);
        }
      });

      // Store rewards for modal display
      setChainRewards(reward.powerups);
      setShowRewardModal(true);
    }
  };

  const handleClaimMilestone = (reward: MilestoneReward) => {
    setInventory(prev => {
      // Update Coins
      let newCoins = prev.coins + reward.coins;

      // Update Powerups
      const newPowerups = { ...prev.powerups };
      reward.powerups.forEach(p => {
        newPowerups[p.type] = (newPowerups[p.type] || 0) + p.count;
      });

      // Update Pet XP
      const newPet = { ...prev.pet };
      newPet.xp += reward.xp; // Using XP from reward for Pet
      // Simple Pet level logic
      if (newPet.stage < 3) {
        if (newPet.stage === 0 && newPet.xp >= 30) { newPet.stage = 1; newPet.name = "Cosmic Sprout"; }
        else if (newPet.stage === 1 && newPet.xp >= 100) { newPet.stage = 2; newPet.name = "Star Bloom"; }
        else if (newPet.stage === 2 && newPet.xp >= 250) { newPet.stage = 3; newPet.name = "Nebula Guardian"; }
      }

      return { ...prev, coins: newCoins, powerups: newPowerups, pet: newPet };
    });

    // Also advance the "max reached level" slightly to ensure the player progresses past the hub?
    // Actually, standard gameplay flow: clicking milestone -> claim -> then player clicks next level node.
    // But if the milestone node REPLACES a level, we should unlock the next one.
    setStats(prev => {
      if (reward.level === prev.maxLevel) {
        const newMax = prev.maxLevel + 1;
        // Auto-saved via useEffect
        return { ...prev, maxLevel: newMax };
      }
      return prev;
    });
  };

  // Auto-save inventory when it changes
  useEffect(() => {
    saveManager.saveInventory(inventory);
  }, [inventory]);

  // Auto-save stats when they change
  useEffect(() => {
    saveManager.saveStats(stats);
  }, [stats]);

  // Auto-save settings when they change
  useEffect(() => {
    saveManager.saveSettings({
      isSfxMuted,
      hapticsEnabled
    });
  }, [isSfxMuted, hapticsEnabled]);



  const toggleSfx = () => {
    const newState = !isSfxMuted;
    setIsSfxMuted(newState);
    soundManager.toggleSfx(newState);
  };



  const handleStartGame = (level?: number, world?: WorldType) => {
    soundManager.playClick();
    let currentLevel = stats.level;
    if (level) {
      if (level !== stats.level) setConsecutiveFailures(0);
      currentLevel = level;
      setStats(s => ({ ...s, level: level }));
    }
    const targetWorld = world || stats.selectedWorld;
    if (world) setStats(s => ({ ...s, selectedWorld: world }));

    // Save current inventory state for level restart (deep clone to avoid reference issues)
    setLevelStartInventory(JSON.parse(JSON.stringify(inventory)));

    // Clear any old saved state from memory for a different level
    // (World is already handled by the localStorage key)
    if (savedGameState && savedGameState.level !== currentLevel) {
      const oldStorageKey = `nebula-pop-saved-state-${savedGameState.level}-${stats.selectedWorld}`;
      localStorage.removeItem(oldStorageKey);
    }

    // Check if there's saved state for this level and world
    const storageKey = `nebula-pop-saved-state-${currentLevel}-${targetWorld}`;

    try {
      const savedStateStr = localStorage.getItem(storageKey);
      if (savedStateStr) {
        const savedSnapshot = JSON.parse(savedStateStr) as GameSnapshot;
        // Validate that the saved state matches the level being started
        if (savedSnapshot.level === currentLevel) {
          setSavedGameState(savedSnapshot);
        } else {
          // Different level - clear the saved state from localStorage
          localStorage.removeItem(storageKey);
          setSavedGameState(null);
        }
      } else {
        // No saved state for this level
        setSavedGameState(null);
      }
    } catch (error) {
      console.error('Failed to load saved game state:', error);
      setSavedGameState(null);
      localStorage.removeItem(storageKey);
    }


    const aiMultiplier = balancerAI.getDifficultyMultiplier(currentLevel);
    setAdjustedDifficulty(aiMultiplier);
    setGameState(GameState.PLAYING);
  };

  const handleOpenMap = () => {
    soundManager.playClick();
    setGameState(GameState.MAP);
  }



  const handleLevelSelect = (level: number, world: WorldType) => {


    // Skip ModRoulette and go directly to game with no modifiers
    handleStartGame(level, world);
  };

  const handlePause = () => {
    soundManager.playClick();
    setGameState(GameState.PAUSED);
  };

  const handleResume = () => {
    soundManager.playClick();
    setGameState(GameState.PLAYING);
  };

  const handleQuitLevel = () => {
    soundManager.playClick();
    // Don't clear saved state - allow continue after returning to level
    setGameState(GameState.MAP);
  };

  const handleRestartLevel = () => {
    soundManager.playClick();
    // Clear saved state from memory and localStorage when manually restarting
    const storageKey = `nebula-pop-saved-state-${stats.level}-${stats.selectedWorld}`;
    localStorage.removeItem(storageKey);
    setSavedGameState(null);

    // Restore inventory to state at level start (removes powerups earned during gameplay)
    if (levelStartInventory) {
      setInventory(levelStartInventory);
    }

    setGameState(GameState.MENU);
    setTimeout(() => handleStartGame(stats.level, stats.selectedWorld), 50);
  };

  const handleLevelComplete = () => {
    // Clear saved state from memory and localStorage when level is completed
    const storageKey = `nebula-pop-saved-state-${stats.level}-${stats.selectedWorld}`;
    localStorage.removeItem(storageKey);
    setSavedGameState(null);
    setConsecutiveFailures(0);
    setTimeout(() => {
      setGameState(GameState.LEVEL_COMPLETE);
      setStats(prev => {
        const nextLevel = prev.level + 1;
        const newMax = Math.max(prev.maxLevel, nextLevel);
        localStorage.setItem('nebula-pop-max-level', newMax.toString());

        return { ...prev, maxLevel: newMax };
      });

      const eventMult = activeEvent ? activeEvent.rewardBonusMultiplier : 1;
      const streakMult = inventory.streak.multiplier;
      const totalBonus = Math.min(150, Math.floor(28 * eventMult * streakMult));
      setInventory(prev => ({ ...prev, coins: prev.coins + totalBonus }));
    }, 1000);
  };

  const handleNextLevel = () => {
    soundManager.playClick();
    const nextLevel = stats.level + 1;
    // Go directly to next level with no modifiers
    handleStartGame(nextLevel, stats.selectedWorld);
  };

  const handleGameOver = () => {

    // Save game state before showing game over screen
    if (engineRef.current) {
      const snapshot = engineRef.current.saveGameState(stats.score);
      if (snapshot) {
        setSavedGameState(snapshot);
        // Persist to localStorage with level and world identifier
        const storageKey = `nebula-pop-saved-state-${stats.level}-${stats.selectedWorld}`;
        try {
          localStorage.setItem(storageKey, JSON.stringify(snapshot));
        } catch (error) {
          console.error('Failed to save game state to localStorage:', error);
        }
      }
    }

    setConsecutiveFailures(prev => prev + 1);
    setGameState(GameState.GAME_OVER);
    if (stats.score > stats.highScore) {
      setStats(s => ({ ...s, highScore: s.score }));
      // Auto-saved via useEffect
    }
  };

  const handleScoreUpdate = (points: number) => {
    setStats(prev => ({ ...prev, score: prev.score + points }));
  };

  const handleCoinUpdate = (amount: number) => {
    setInventory(prev => ({ ...prev, coins: prev.coins + amount }));
  };

  const handleEarnPowerup = (type: PowerupType) => {
    setInventory(prev => ({ ...prev, powerups: { ...prev.powerups, [type]: (prev.powerups[type] || 0) + 1 } }));
  };

  const handleUseHint = () => {
    if (inventory.hints > 0) {
      setInventory(prev => ({ ...prev, hints: prev.hints - 1 }));
      return true;
    }
    return false;
  };

  const handleRedeemCode = async (code: string) => {
    const result = codeRedemptionManager.redeem(code);
    if (result.success && result.reward) {
      const reward = result.reward;

      // Apply the reward based on type
      if (reward.type === 'COIN' && reward.value) {
        handleCoinUpdate(reward.value);
      } else if (reward.type === 'POWERUP' && reward.itemId) {
        handleEarnPowerup(reward.itemId);
      } else if (reward.type === 'HINT') {
        setInventory(prev => ({ ...prev, hints: prev.hints + (reward.value || 1) }));
      } else if (reward.type === 'POWERUP_BUNDLE' && reward.powerups) {
        reward.powerups.forEach(({ type, count }) => {
          setInventory(prev => ({
            ...prev,
            powerups: { ...prev.powerups, [type]: (prev.powerups[type] || 0) + count }
          }));
        });
      }

      // Show reward modal or notification
      setChainRewards(reward.powerups || [{ type: reward.itemId!, count: reward.value || 1 }]);
      setTimeout(() => setShowRewardModal(true), 100);
    }
    return result;
  };

  // Buy notification state with stacking logic
  const [buyNotifications, setBuyNotifications] = useState<BuyNotification[]>([]);
  const STACK_WINDOW_MS = 2500; // 2.5 seconds to stack purchases

  // buyItem function that detects IAP purchases (matching other game's architecture)
  const buyItem = (price: number | string, id: string, type?: string) => {
    // Handle special purchase types
    if (type === 'ad_reward' || type === 'crate_cost_only' || type === 'refund') {
      setInventory(prev => ({ ...prev, coins: prev.coins - (price as number) }));
      return;
    }

    // detector was here

    // Handle regular in-game purchases (powerups, etc.)
    if (typeof price === 'number') {
      // This is a regular coin purchase
      const powerupData = POWERUPS_DATA.find(p => p.id === id as PowerupType);
      if (powerupData) {
        handleBuy(price, id as PowerupType);
      } else {
        console.warn('Unknown purchase type:', id);
      }
    }
  };

  const handleBuy = (cost: number, item: PowerupType) => {
    if (inventory.coins >= cost) {
      setInventory(prev => ({
        ...prev,
        coins: prev.coins - cost,
        powerups: { ...prev.powerups, [item]: (prev.powerups[item] || 0) + 1 }
      }));

      // Add buy notification with stacking logic
      const now = Date.now();
      setBuyNotifications(prev => {
        // Check if there's a recent notification for the same item
        const recentIndex = prev.findIndex(n =>
          n.itemId === item && (now - n.timestamp) < STACK_WINDOW_MS
        );

        if (recentIndex >= 0) {
          // Update existing notification count
          const updated = [...prev];
          updated[recentIndex] = {
            ...updated[recentIndex],
            count: updated[recentIndex].count + 1,
            timestamp: now // Reset timestamp on update
          };
          return updated;
        } else {
          // Add new notification
          return [...prev, { itemId: item, count: 1, timestamp: now }];
        }
      });

      return true;
    }
    return false;
  };

  const handleBuyHint = (cost: number) => {
    if (inventory.coins >= cost) {
      setInventory(prev => ({
        ...prev,
        coins: prev.coins - cost,
        hints: prev.hints + 1
      }));
      soundManager.playPop(1.5);
      return true;
    }
    return false;
  };

  const handleNotificationComplete = (timestamp: number) => {
    setBuyNotifications(prev => prev.filter(n => n.timestamp !== timestamp));
  };

  const handleWheelSpin = (): boolean => {
    if (inventory.coins >= WHEEL_SPIN_COST) {
      setInventory(prev => ({ ...prev, coins: prev.coins - WHEEL_SPIN_COST }));
      return true;
    }
    return false;
  };

  const handleWheelSpinWithAd = async (): Promise<boolean> => {
    return false;
  };

  const handleWheelRespin = () => {
    // Trigger another spin automatically (free)
    setTimeout(() => {
      const wheelElement = document.querySelector('[data-wheel-spin]');
      if (wheelElement) {
        // Simulate clicking the spin button
        const spinButton = wheelElement.querySelector('button');
        if (spinButton && !spinButton.disabled) {
          spinButton.click();
        }
      }
    }, 1500); // Brief delay to show the respin message
  };

  const handleWheelReward = (reward: WheelReward) => {
    setTimeout(() => {
      if (reward.type === 'COIN') {
        handleCoinUpdate(reward.value);
      } else if (reward.type === 'POWERUP') {
        // Support multiple powerups (value > 1)
        for (let i = 0; i < reward.value; i++) {
          handleEarnPowerup(reward.itemId as PowerupType);
        }
      } else if (reward.type === 'HINT') {
        setInventory(prev => ({ ...prev, hints: prev.hints + reward.value }));
      } else if (reward.type === 'SKIN') {
        if (reward.itemId === 'RANDOM') {
          // Randomly select from all available skins
          const allSkinIds = SKINS_DATA.map(skin => skin.id);
          const randomSkin = allSkinIds[Math.floor(Math.random() * allSkinIds.length)];
          handleUnlockSkin(randomSkin);
        } else {
          handleUnlockSkin(reward.itemId as string);
        }
      } else if (reward.type === 'RESPIN') {
        // Handle multiple respins (Double Respin, etc.)
        for (let i = 0; i < reward.value; i++) {
          setTimeout(() => handleWheelRespin(), i * 500); // Stagger multiple respins
        }
      } else if (reward.type === 'NOTHING') {
        // Better luck next time - no reward
      }
    }, 1000); // Delay to allow reward modal to show first
  };

  const handleConsumePowerup = (type: PowerupType) => {
    setInventory(prev => ({ ...prev, powerups: { ...prev.powerups, [type]: Math.max(0, prev.powerups[type] - 1) } }));
  };

  const handleEquipSkin = (skinId: string) => {
    setInventory(prev => ({ ...prev, activeSkin: skinId }));
    soundManager.playClick();
  };

  const handleUnlockSkin = (skinId: string) => {
    setInventory(prev => ({ ...prev, unlockedSkins: [...prev.unlockedSkins, skinId] }));
  };

  const handleWatchAd = async () => {
    // Ad watching disabled
  };


  const isBossLevel = stats.level % BOSS_LEVEL_INTERVAL === 0;

  if (isLoading) {
    return <LoadingScreen isReady={isDataReady} onComplete={() => setIsLoading(false)} />;
  }

  return (
    <div
      className={`w-full h-screen bg-[#000022] text-white font-sans overflow-hidden flex flex-col items-center justify-center select-none ${!isMobileDevice() ? 'retro-scanlines' : ''}`}
      style={{
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)'
      }}
    >
      <AchievementToast />
      {showRewardModal && <RewardModal onClose={() => { setShowRewardModal(false); setChainRewards(null); }} rewardType="CHAIN" rewards={chainRewards || []} />}
      {showStreakModal && streakStatus && <StreakRecoveryModal status={streakStatus} streakData={inventory.streak} onClose={() => setShowStreakModal(false)} />}
      {nurtureReward && <SurpriseModal reward={nurtureReward} pet={inventory.pet} onClose={claimNurtureReward} />}

      {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && !hideAllUI && (
        <>
          <div className="absolute top-0 left-0 right-0 p-4 z-20 flex justify-between items-start pointer-events-none">
            <div className="flex flex-col gap-2 pointer-events-auto mt-12">
              <button onClick={handlePause} className="w-10 h-10 bg-black/20 border-2 border-white/10 flex items-center justify-center text-white hover:bg-black/40 active:translate-y-0.5 transition-all backdrop-blur-sm rounded-full">
                <RetroIcon name="pause" size={18} />
              </button>
            </div>

          </div>

        </>
      )}

      <div className="absolute top-4 right-4 z-50 flex flex-col gap-2" style={{ marginTop: 'env(safe-area-inset-top)' }}>
        {gameState === GameState.MENU && (
          <button onClick={() => setGameState(GameState.SETTINGS)} className="w-10 h-10 bg-[#444466] border-2 border-[#666688] flex items-center justify-center text-[#AAAAAA] hover:text-white hover:bg-[#555577] transition-all shadow-[2px_2px_0_#000000]">
            <RetroIcon name="settings" size={18} />
          </button>
        )}
      </div>

      <div className="w-full h-full max-w-md md:max-w-lg relative shadow-2xl bg-black/40 ring-1 ring-white/10 overflow-hidden">
        {(gameState === GameState.PLAYING || gameState === GameState.GAME_OVER || gameState === GameState.LEVEL_COMPLETE || gameState === GameState.PAUSED) && (
          <NebulaBubbleEngine
            ref={engineRef}
            key={`level-${stats.level}-${consecutiveFailures}-${stats.selectedWorld}`}
            gameState={gameState}
            level={stats.level}
            inventory={inventory}
            hapticsEnabled={hapticsEnabled}
            difficultyMultiplier={Math.max(0.7, adjustedDifficulty - (consecutiveFailures * 0.1))}
            onScoreUpdate={handleScoreUpdate}
            onCoinUpdate={handleCoinUpdate}
            onConsumePowerup={handleConsumePowerup}
            onGameOver={handleGameOver}
            onLevelComplete={handleLevelComplete}
            onShotsUpdate={setShotsRemaining}
            setInternalState={() => { }}
            onEarnPowerup={handleEarnPowerup}
            onUseHint={handleUseHint}
            activeEvent={activeEvent}
            hideAllUI={hideAllUI}
          />
        )}

        {/* Shots remaining UI at bottom near cannon */}
        {(gameState === GameState.PLAYING || gameState === GameState.PAUSED) && !hideAllUI && (
          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 z-20 flex flex-col items-center gap-1">
            <div id="game-shots-hud" className="retro-panel bg-[#000033] p-2 flex gap-1">
              {[...Array(shotsRemaining)].map((_, i) => (
                <div key={`rem-${i}`} className={`w-3 h-3 ${isBossLevel ? 'bg-[#FF4444]' : 'bg-[#00AA00]'} border border-white/30`} />
              ))}
              {[...Array(Math.max(0, (isBossLevel ? 3 : 6) - shotsRemaining))].map((_, i) => (
                <div key={`empty-${i}`} className="w-3 h-3 bg-[#222244] border border-[#333366]" />
              ))}
            </div>
          </div>
        )}

        {/* UI Toggle Button near cannon */}
        {gameState === GameState.PLAYING && (
          <button
            id="game-ui-toggle"
            onClick={() => setHideAllUI(!hideAllUI)}
            className="absolute bottom-8 right-4 w-10 h-10 bg-[#4444AA] border-2 border-[#6666CC] flex items-center justify-center text-white z-40 pointer-events-auto hover:bg-[#5555BB] active:translate-y-0.5 transition-all shadow-[2px_2px_0_#000000]"
            title={hideAllUI ? "Show UI" : "Hide UI"}
          >
            {hideAllUI ? <RetroIcon name="eye" size={18} /> : <RetroIcon name="eye-off" size={18} />}
          </button>
        )}
        {gameState === GameState.MAP && (
          <LevelMap
            currentLevel={stats.level}
            maxReachedLevel={stats.maxLevel}
            onSelectLevel={handleLevelSelect}
            onBack={() => setGameState(GameState.MENU)}
            currentWorld={stats.selectedWorld}
            unlockedWorlds={inventory.unlockedWorlds}
            onClaimMilestone={handleClaimMilestone}
          />
        )}

        {gameState === GameState.SHOP && <Shop inventory={inventory} onClose={() => setGameState(GameState.MENU)} onBuy={handleBuy} onBuyHint={handleBuyHint} onEquipSkin={handleEquipSkin} onUnlockSkin={handleUnlockSkin} onCoinUpdate={handleCoinUpdate} notifications={buyNotifications} onNotificationComplete={handleNotificationComplete} />}
        {gameState === GameState.QUESTS && <QuestBoard onClose={() => setGameState(GameState.MENU)} onCoinUpdate={handleCoinUpdate} onOpenChainReward={handleOpenChainReward} />}
        {/* Wheel Spin Component */}
        {gameState === GameState.WHEEL_SPIN && (
          <WheelSpin
            onClose={() => {
              soundManager.playClick();
              setGameState(GameState.MENU);
            }}
            onSpin={handleWheelSpin}
            onReward={handleWheelReward}
            onRespin={handleWheelRespin}
            canAffordSpin={inventory.coins >= WHEEL_SPIN_COST}
          />
        )}
        {gameState === GameState.ASCENDANCY && <AscendancyScreen onBack={() => setGameState(GameState.MENU)} />}
        {gameState === GameState.SETTINGS && (
          <Settings
            isSfxMuted={isSfxMuted}
            toggleSfx={toggleSfx}
            hapticsEnabled={hapticsEnabled}
            toggleHaptics={() => {
              const newState = !hapticsEnabled;
              setHapticsEnabled(newState);
              hapticsManager.setEnabled(newState);
            }}
            onClose={() => setGameState(GameState.MENU)}
            onFactoryReset={() => {
              saveManager.factoryReset();
              codeRedemptionManager.factoryReset();
              window.location.reload();
            }}
            onRedeemCode={handleRedeemCode}
          />
        )}
        {gameState === GameState.ACHIEVEMENTS && <AchievementScreen onClose={() => setGameState(GameState.MENU)} />}

        {gameState === GameState.MENU && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#000022] p-4 sm:p-8 animate-in fade-in duration-500">
            <div className="absolute inset-0 opacity-20" style={{ background: 'radial-gradient(circle at 50% 50%, #001144 0%, #000022 70%)' }}></div>
            <div className="absolute top-4 left-4 z-50" id="main-profile-btn">
              <FlameHUD streak={inventory.streak} />
            </div>

            <div className="relative mb-2 sm:mb-6 transform hover:scale-105 transition-transform duration-700 mt-12 sm:mt-16 flex flex-col items-center">
              <div className="absolute -inset-10 bg-[#4444AA]/20 rounded-lg blur-2xl"></div>
              <h1 className="relative text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_0_#000000] text-center leading-[0.9] retro-font" style={{ textShadow: '4px 4px 0 #4444AA, -2px -2px 0 #6666CC' }}>
                PIXEL STAR
              </h1>
              <div className="flex items-center gap-4">
                <h1 className="relative text-6xl font-black tracking-tight text-white drop-shadow-[0_4px_0_#000000] text-center leading-[0.9] retro-font" style={{ textShadow: '4px 4px 0 #4444AA, -2px -2px 0 #6666CC' }}>
                  POP
                </h1>
                <div className="flex flex-col items-center group cursor-help relative">
                  <div className="relative">
                    <div className={`absolute inset-0 rounded-full blur-xl animate-pulse ${inventory.pet.stage === 0 ? 'bg-blue-500/20' : inventory.pet.stage === 1 ? 'bg-green-500/30' : 'bg-purple-500/40'}`}></div>
                    <div className="w-16 h-16 bg-slate-800/50 backdrop-blur rounded-full border border-white/10 flex items-center justify-center text-3xl shadow-lg relative overflow-hidden transition-transform group-hover:scale-110">
                      <RetroIcon name="star" size={32} />
                    </div>
                  </div>
                  <div className="mt-2 text-center opacity-0 group-hover:opacity-100 transition-opacity absolute top-full left-1/2 -translate-x-1/2 bg-black/80 px-2 py-1 rounded pointer-events-none z-50">
                    <div className="text-xs font-bold text-white whitespace-nowrap">{inventory.pet.name}</div>
                  </div>
                </div>
              </div>
              <div className="mt-4 text-center text-[#FFFF00] font-bold tracking-[0.3em] text-xs retro-font retro-blink">PRESS START</div>
            </div>

            {activeEvent && (
              <div className="relative w-full max-w-xs mb-2 sm:mb-6 group cursor-pointer retro-panel bg-[#000033] border-4 border-[#4444AA] shadow-[4px_4px_0_#000000] p-1 transform hover:translate-y-1 hover:shadow-[2px_2px_0_#000000] transition-all">
                {/* Retro scanline overlay for this specific panel if desired, or just solid bg */}
                <div className="absolute inset-0 bg-[#000033] z-0"></div>

                {/* Content */}
                <div className="relative z-10 p-3 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    {/* Retro Boxy Icon */}
                    <div className="w-10 h-10 bg-[#000022] border-2 border-[#6666CC] flex items-center justify-center shadow-[2px_2px_0_#000000]">
                      <RetroIcon name={activeEvent.id === 'WINTER' ? 'sparkles' : 'star'} size={20} className="text-[#FFFF00]" />
                    </div>

                    <div className="flex-1 flex flex-col justify-center min-w-0">
                      <div className="text-[9px] font-bold uppercase tracking-widest text-[#00AAAA] flex items-center gap-1 retro-font mb-1">
                        <RetroIcon name="sparkles" size={8} shadow={false} /> LIVE EVENT
                      </div>
                      <div className="text-white retro-font text-xs uppercase tracking-wide leading-tight break-words">{activeEvent.name}</div>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="h-0.5 w-full bg-[#4444AA] my-1"></div>

                  <div className="flex items-center justify-between text-[10px] retro-font gap-2">
                    <div className="text-[#AAAAAA] uppercase leading-tight break-words">{activeEvent.description}</div>
                    <div className="text-[#FFFF00] bg-[#444400] px-1 border border-[#666600] shrink-0">+{Math.floor((activeEvent.rewardBonusMultiplier - 1) * 100)}%</div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:gap-4 w-full max-w-xs relative z-10 mb-4 sm:mb-12">
              <div id="main-coin-display" className="retro-panel bg-[#000033] p-3 flex justify-between items-center mb-1 sm:mb-2">
                <span className="text-[#AAAAAA] text-[10px] retro-font uppercase">Coins</span>
                <span className="text-[#FFFF00] retro-font text-sm flex items-center gap-2">
                  <CoinDisplay amount={0} size="sm" showLabel={false} />
                  {inventory.coins.toLocaleString()}
                </span>
              </div>
              <Button id="main-start-btn" onClick={() => handleStartGame(stats.maxLevel, stats.selectedWorld)} size="lg" icon={<RetroIcon name="play" size={28} />} className="shadow-blue-500/20">
                START
              </Button>
              <button id="main-ascendancy-btn" onClick={() => setGameState(GameState.ASCENDANCY)} className="w-full py-3 sm:py-4 rounded-full bg-gradient-to-r from-slate-800 to-slate-900 border border-white/10 flex items-center justify-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-xl group relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/hexellence.png')] opacity-10"></div>
                <RetroIcon name="star" size={24} className="group-hover:rotate-90 transition-transform duration-500" />
                <span className="font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-200 to-blue-200 tracking-widest text-sm sm:text-base">ASCENDANCY</span>
                <div className="absolute right-4 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              </button>
              <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
                <Button id="main-map-btn" variant="secondary" onClick={handleOpenMap} icon={<RetroIcon name="map" size={20} />}>MAP</Button>
                <Button id="main-shop-btn" variant="secondary" onClick={() => setGameState(GameState.SHOP)} icon={<RetroIcon name="shop" size={20} />}>SHOP</Button>
              </div>
              <div className="w-full">
                <Button id="main-achievements-btn" variant="secondary" onClick={() => setGameState(GameState.ACHIEVEMENTS)} icon={<RetroIcon name="trophy" size={24} />} className="w-full bg-slate-800/60 hover:bg-slate-700 text-sm text-center py-3 px-2 border-yellow-500/30 hover:border-yellow-500/60">AWARDS & MEDALS</Button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full">
                <Button id="main-quests-btn" variant="secondary" onClick={() => setGameState(GameState.QUESTS)} icon={<RetroIcon name="aim" size={20} />} className="bg-slate-800/40 hover:bg-slate-800 relative text-xs text-center py-2 px-1 text-[10px] sm:text-xs">MISSIONS{questNotification && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-ping"></span>}</Button>
                <Button id="main-wheel-btn" variant="secondary" onClick={() => setGameState(GameState.WHEEL_SPIN)} icon={<RetroIcon name="lightning" size={20} />} className="bg-slate-800/40 hover:bg-slate-800 text-xs text-center py-2 px-1">WHEEL</Button>
              </div>
            </div>
          </div>
        )}

        {showDailyReward && todaysReward && gameState === GameState.MENU && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#000022]/95 p-4 sm:p-8 animate-in zoom-in-95 duration-300">
            <div className="flex flex-col items-center text-center w-full max-w-sm">
              <div className="text-4xl mb-1 sm:mb-2"><RetroIcon name="calendar" size={48} /></div>
              <h2 className="text-xl sm:text-2xl text-[#00AAAA] mb-1 retro-font" style={{ textShadow: '3px 3px 0 #004444' }}>DAILY BONUS</h2>
              <p className="text-[#AAAAAA] mb-2 sm:mb-6 text-[10px] retro-font">KEEP YOUR STREAK!</p>
              <div className="grid grid-cols-4 gap-1 sm:gap-2 w-full mb-3 sm:mb-6">
                {DAILY_REWARDS_DATA.map((r, i) => {
                  const streakCount = inventory.streak.count;
                  const isPast = (i + 1) < streakCount;
                  const isToday = (i + 1) === (streakCount > 7 ? (streakCount - 1) % 7 + 1 : streakCount);
                  return (
                    <div key={r.day} className={`relative aspect-square flex flex-col items-center justify-center border-2 ${isToday ? 'bg-[#4444AA] border-[#6666CC] scale-110 z-10' : 'bg-[#222244] border-[#333366]'} ${isPast ? 'opacity-50' : ''}`}>
                      {isPast && <div className="absolute inset-0 flex items-center justify-center bg-black/40"><RetroIcon name="check" size={20} /></div>}
                      <div className="mb-0 sm:mb-1"><RetroIcon name={r.icon as any} size={20} /></div>
                      <div className="text-[8px] text-[#AAAAAA] retro-font">DAY {r.day}</div>
                    </div>
                  )
                })}
              </div>
              <div className="retro-panel bg-[#000033] p-3 sm:p-6 w-full flex flex-col items-center justify-center mb-3 sm:mb-6">
                <div className="mb-2 sm:mb-4 animate-bounce"><RetroIcon name={todaysReward.icon as any} size={48} /></div>
                <h3 className="text-sm sm:text-lg text-[#FFFF00] retro-font">{todaysReward.reward}</h3>
                <div className="mt-1 sm:mt-3 text-[#00FF00] text-[10px] sm:text-xs retro-font">x{inventory.streak.multiplier.toFixed(1)} STREAK BONUS</div>
              </div>
              <Button onClick={claimDailyReward} size="lg" className="w-full">CLAIM</Button>
            </div>
          </div>
        )}

        {gameState === GameState.PAUSED && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[#000022]/95 p-8 animate-in fade-in duration-200">
            <div className="retro-panel bg-[#000033] p-6 w-full max-w-sm relative">
              <div className="text-center mb-6">
                <h2 className="text-2xl text-[#FFFF00] retro-font" style={{ textShadow: '3px 3px 0 #666600' }}>PAUSED</h2>
                <div className="text-[#AAAAAA] text-sm mt-2 retro-font">LEVEL {stats.level}</div>
                <div className="text-[10px] text-[#00AAAA] uppercase tracking-widest retro-font mt-1">{WORLD_CONFIGS[stats.selectedWorld].name}</div>
              </div>
              <div className="flex flex-col gap-3">
                <Button onClick={handleResume} icon={<RetroIcon name="play" size={20} />}>RESUME</Button>
                <Button variant="secondary" onClick={handleRestartLevel} icon={<RetroIcon name="rotate" size={20} />}>RESTART</Button>
                <Button variant="danger" onClick={handleQuitLevel} icon={<RetroIcon name="logout" size={20} />}>QUIT</Button>
              </div>
            </div>
          </div>
        )}

        {gameState === GameState.LEVEL_COMPLETE && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#001122]/98 p-8 animate-in zoom-in-95 duration-500">
            <div className="relative z-10 flex flex-col items-center w-full max-w-xs">
              <div className="text-6xl mb-4 animate-bounce"><RetroIcon name="star" size={64} /></div>
              <h2 className="text-3xl text-[#00FF00] mb-2 retro-font" style={{ textShadow: '4px 4px 0 #006600' }}>STAGE CLEAR</h2>
              <div className="text-[#00AAAA] text-lg mb-6 retro-font">LEVEL {stats.level}</div>
              <div className="retro-panel bg-[#000033] p-4 w-full mb-6 flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <span className="text-[#AAAAAA] retro-font text-[10px]">SCORE</span>
                  <span className="text-xl text-[#FFFF00] retro-font">{stats.score.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center border-t-2 border-[#4444AA] pt-3">
                  <span className="text-[#AAAAAA] retro-font text-[10px]">BONUS</span>
                  <span className="text-lg text-[#FFFF00] retro-font flex items-center gap-1">+{Math.floor(100 * (activeEvent ? activeEvent.rewardBonusMultiplier : 1) * inventory.streak.multiplier)} <CoinDisplay amount={0} size="sm" showLabel={false} /></span>
                </div>
              </div>
              <div className="flex flex-col gap-3 w-full">
                <Button variant="primary" onClick={handleNextLevel} size="lg" icon={<RetroIcon name="play" size={24} />}>NEXT LEVEL</Button>
                <Button variant="secondary" onClick={handleOpenMap} icon={<RetroIcon name="map" size={20} />}>MAP</Button>
              </div>
            </div>
          </div>
        )}

        {gameState === GameState.GAME_OVER && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#000022]/98 p-8 animate-in zoom-in-95 duration-300">
            <h2 className="text-4xl text-[#FF4444] mb-2 retro-font" style={{ textShadow: '4px 4px 0 #660000' }}>GAME OVER</h2>
            <div className="text-[#AAAAAA] text-sm mb-6 uppercase tracking-widest retro-font">INSERT COIN</div>
            <div className="retro-panel bg-[#000033] p-6 w-full max-w-xs mb-6 flex flex-col gap-3">
              <div className="flex justify-between items-center border-b-2 border-[#4444AA] pb-3">
                <span className="text-[#AAAAAA] retro-font text-[10px]">SCORE</span>
                <span className="text-xl text-[#FFFF00] retro-font">{stats.score.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center border-b-2 border-[#4444AA] pb-3">
                <span className="text-[#AAAAAA] retro-font text-[10px]">HIGH SCORE</span>
                <span className={`text-lg retro-font ${stats.score >= stats.highScore ? 'text-[#FF4444] animate-pulse' : 'text-[#00AAAA]'}`}>
                  {Math.max(stats.score, stats.highScore).toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#AAAAAA] retro-font text-[10px]">LEVEL</span>
                <span className="text-lg text-[#00AAAA] retro-font">{stats.level}</span>
              </div>
            </div>
            {stats.score >= stats.highScore && stats.score > 0 && (
              <div className="text-[#FFFF00] text-sm mb-4 retro-font retro-blink">NEW HIGH SCORE!</div>
            )}
            <div className="flex flex-col gap-3 w-full max-w-xs">
              <Button variant="primary" onClick={handleWatchAd} icon={<RetroIcon name="lightning" size={20} />}>CONTINUE</Button>
              <div className="grid grid-cols-2 gap-3 w-full">
                <Button variant="secondary" size="sm" onClick={() => handleStartGame(stats.level, stats.selectedWorld)} icon={<RetroIcon name="rotate" size={16} />}>RETRY</Button>
                <Button variant="secondary" size="sm" onClick={handleOpenMap} icon={<RetroIcon name="map" size={16} />}>EXIT</Button>
              </div>
            </div>
          </div>
        )}

        {showMissionsInGame && (gameState === GameState.PLAYING || gameState === GameState.PAUSED) && (
          <QuestBoard
            onClose={() => {
              setShowMissionsInGame(false);
              if (wasPausedByMissions) {
                setGameState(GameState.PLAYING);
                setWasPausedByMissions(false);
              }
            }}
            onCoinUpdate={handleCoinUpdate}
            onOpenChainReward={handleOpenChainReward}
          />
        )}
      </div>

      {/* PWA / Mobile System UI */}
      {/* Exit Toast */}
      <div
        className={`fixed bottom-12 left-1/2 -translate-x-1/2 bg-slate-900/90 border border-slate-700 text-white px-6 py-3 rounded-full shadow-2xl z-[100] transition-all duration-300 pointer-events-none flex items-center gap-2 ${showExitToast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
      >
        <span className="text-xs font-bold uppercase tracking-widest text-slate-300">Press Back Again to Exit</span>
      </div>

      {/* TUTORIAL OVERLAYS */}
      {gameState === GameState.MENU && !hasSeenMainTutorial && (
        <TutorialOverlay
          steps={[
            {
              title: 'Welcome to Pixel Star Pop!',
              content: 'Get ready for a retro cosmic adventure! Let\'s take a quick tour of your base.',
              position: 'center'
            },
            {
              targetId: 'main-start-btn',
              title: 'Start Game',
              content: 'Tap here to launch into the nebula and pop bubbles! Clear levels to unlock new worlds.',
              position: 'top'
            },
            {
              targetId: 'main-ascendancy-btn',
              title: 'Ascendancy Tree',
              content: 'Spend Essence and Skill Points here to upgrade your abilities and physics stats.',
              position: 'top'
            },
            {
              targetId: 'main-map-btn',
              title: 'Galaxy Map',
              content: 'View your progress through the cosmos, replay levels, and collect rewards.',
              position: 'bottom'
            },
            {
              targetId: 'main-shop-btn',
              title: 'The Shop',
              content: 'Stock up on powerups, hints, and skins using your coins.',
              position: 'bottom'
            },
            {
              targetId: 'main-quests-btn',
              title: 'Missions',
              content: 'Complete daily quests to earn extra rewards and keep your streak alive.',
              position: 'top'
            },
            {
              targetId: 'main-wheel-btn',
              title: 'Lucky Wheel',
              content: 'Spin for a chance to win massive prizes every day!',
              position: 'top'
            },
            {
              targetId: 'main-profile-btn',
              title: 'Daily Streak',
              content: 'Check your streak progress here. Keep it up for massive rewards!',
              position: 'bottom'
            }
          ]}
          onComplete={completeMainTutorial}
          onSkip={skipAllTutorials}
        />
      )}

      {(gameState === GameState.PLAYING) && !hasSeenLevelTutorial && !isBossLevel && (
        <TutorialOverlay
          steps={[
            {
              title: 'How to Play',
              content: 'Your goal is to clear all bubbles before the ceiling drops!',
              position: 'center'
            },
            {
              targetId: 'game-area-center', // Placeholder, we will use center or specific HUD items
              title: 'Aim & Shoot',
              content: 'Drag your finger to aim the cannon. Release to shoot a bubble.',
              position: 'center'
            },
            {
              targetId: 'game-area-center',
              title: 'Match-3',
              content: 'Connect 3 or more bubbles of the same color to pop them.',
              position: 'center'
            },
            {
              targetId: 'game-shots-hud',
              title: 'Watch Your Ammo',
              content: 'You have limited shots before the ceiling drops closer. Be efficient!',
              position: 'center'
            },
            {
              targetId: 'game-ui-toggle',
              title: 'Toggle UI',
              content: 'Want a cleaner view? Tap here to hide the interface.',
              position: 'top'
            }
          ]}
          onComplete={completeLevelTutorial}
          onSkip={skipAllTutorials}
        />
      )}

    </div >
  );
};

export default App;
