
import React, { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import { Bubble, BubbleColor, GameState, Particle, FloatingText, Point, Inventory, PowerupType, Skin, Shockwave, BubbleType, SeasonalEvent, Boss, BossPhase, BossType, SpecialMechanic, BubbleShape, GameSnapshot, DisappearingBubble } from '../types';
import { COLORS, GRID_COLS, SHOOT_SPEED, CEILING_DROP_INTERVAL, CEILING_DROP_INTERVAL_BOSS, MATCH_MIN, PARTICLE_COUNT, PARTICLE_SPEED, PARTICLE_LIFE, GRAVITY, FRICTION, BOUNCE_DAMPING, SCORE_POP, SCORE_DROP, COIN_REWARD_DROP, SKINS_DATA, BOSS_LEVEL_INTERVAL, OBSTACLE_CONFIG, AI_HINT_THRESHOLD, BOSS_CONFIG, BOSS_TYPES_CONFIG, PARTICLE_TYPES, CHAIN_ANIMATION_DELAY, CHAIN_PARTICLE_MULTIPLIER, SHOCKWAVE_WAVES, isMobileDevice, RETRO_PALETTE, RETRO_RENDER, CRT_SETTINGS } from '../constants';
import { useQuality } from '../hooks/useQuality';
import { drawRetroBubble, drawRetroParticle, drawRetroShooter, drawCRTOverlay, drawRetroStarfield, drawRetroText, drawRetroBorder, generateStarfield, lightenColor } from '../utils/RetroRenderer';
import { gradientCache } from '../utils/GradientCache';
import { soundManager } from '../utils/SoundManager';
import { hapticsManager } from '../utils/HapticsManager';
import { generateLevel } from '../utils/LevelGen';
import { calculateBestShot, HintResult } from '../utils/HintAI';
import { achievementManager } from '../utils/AchievementManager';
import { questManager } from '../utils/QuestManager';

import RetroIcon from './RetroIcon';
import { useSkillStore } from '../store/skillStore'; // Import Store

const availableShapes: BubbleShape[] = ['circle', 'square', 'triangle', 'hexagon', 'star'];

interface NebulaBubbleEngineProps {
  gameState: GameState;
  level: number;
  inventory: Inventory;
  hapticsEnabled: boolean;
  difficultyMultiplier: number;
  onScoreUpdate: (score: number) => void;
  onCoinUpdate: (coins: number) => void;
  onConsumePowerup: (type: PowerupType) => void;
  onGameOver: () => void;
  onLevelComplete: () => void;
  onShotsUpdate: (remaining: number) => void;
  setInternalState: (state: any) => void;
  onEarnPowerup?: (type: PowerupType) => void;
  onUseHint?: () => boolean;
  activeEvent: SeasonalEvent | null;

  hideAllUI: boolean;
}

export interface NebulaBubbleEngineHandle {
  saveGameState: (currentScore: number) => GameSnapshot | null;
  restoreGameState: (snapshot: GameSnapshot) => void;
}

const NebulaBubbleEngine = forwardRef<NebulaBubbleEngineHandle, NebulaBubbleEngineProps>(({
  gameState,
  level,
  inventory,
  hapticsEnabled,
  difficultyMultiplier,
  onScoreUpdate,
  onCoinUpdate,
  onConsumePowerup,
  onGameOver,
  onLevelComplete,
  onShotsUpdate,
  onEarnPowerup,
  onUseHint,
  activeEvent,

  hideAllUI
}, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);

  // Frame timing for consistent physics
  const lastFrameTime = useRef<number>(0);
  const deltaTime = useRef<number>(1 / 60); // Assume 60 FPS initially

  // Game State Refs
  const grid = useRef<Bubble[]>([]);
  // Object Pooling for Particles to prevent GC pauses
  class ParticlePool {
    private pool: Particle[] = [];
    private active: Particle[] = [];
    private readonly MAX_SIZE = 400;

    constructor() {
      // Pre-allocate
      for (let i = 0; i < this.MAX_SIZE; i++) {
        this.pool.push(this.createEmpty());
      }
    }

    private createEmpty(): Particle {
      return { x: 0, y: 0, vx: 0, vy: 0, life: 0, color: '#FFF', size: 0, type: 'square' };
    }

    spawn(x: number, y: number, color: string, options: Partial<Particle> = {}) {
      let p = this.pool.pop();
      if (!p) {
        // Soft limit: if pool empty, try to steal oldest active or just create new if critical
        if (this.active.length > 0 && this.active[0].life < 10) {
          p = this.active.shift()!; // Steal expiring one
        } else {
          p = this.createEmpty();
        }
      }

      p.x = x; p.y = y; p.color = color;
      p.vx = options.vx || (Math.random() - 0.5) * 4;
      p.vy = options.vy || (Math.random() - 0.5) * 4;
      p.life = options.life || 30;
      p.size = options.size || 3;
      p.type = options.type || 'square';
      p.active = true;

      this.active.push(p);
    }

    updateAndDraw(ctx: CanvasRenderingContext2D, gravity: number) {
      for (let i = this.active.length - 1; i >= 0; i--) {
        const p = this.active[i];
        p.life--;

        if (p.life <= 0) {
          // Return to pool
          this.pool.push(p);
          this.active[i] = this.active[this.active.length - 1]; // Fast remove (swap with last)
          this.active.pop();
          continue;
        }

        // Update
        p.x += p.vx;
        p.y += p.vy;
        p.vy += gravity * 0.1;

        // Draw (Inline optimized)
        if (p.type === 'square') { // Retro style default
          ctx.fillStyle = p.color;
          const size = Math.ceil(p.size * (p.life / 30)); // Fade out size
          if (size > 0) ctx.fillRect(Math.round(p.x), Math.round(p.y), size, size);
        } else {
          drawRetroParticle(ctx, p.x, p.y, p.size, p.color, p.life / 30);
        }
      }
    }

    clear() {
      while (this.active.length > 0) {
        this.pool.push(this.active.pop()!);
      }
    }

    get count() { return this.active.length; }
  }

  const particlePool = useRef<ParticlePool>(new ParticlePool());

  // Legacy refs kept for compatibility until full migration, but unused for main particles
  const particles = useRef<Particle[]>([]);
  const trailParticles = useRef<Particle[]>([]);
  const fallingBubbles = useRef<Bubble[]>([]);
  const meteorParticles = useRef<Particle[]>([]);
  const floatingTexts = useRef<FloatingText[]>([]);
  const shockwaves = useRef<Shockwave[]>([]);
  const bgParticles = useRef<{ x: number, y: number, s: number, vx: number, vy: number, alpha: number }[]>([]);
  const disappearingBubbles = useRef<DisappearingBubble[]>([]);

  // Retro theme state
  const retroStarfield = useRef<Array<{ x: number; y: number; size: number; brightness: number }>>([]);
  const retroTwinklePhase = useRef<number>(0);

  // Enhanced Background System - Parallax Layers
  interface NebulaCloud {
    x: number;
    y: number;
    radius: number;
    colors: string[];
    rotation: number;
    rotationSpeed: number;
    opacity: number;
    pulsePhase: number;
    pulseSpeed: number;
  }

  interface ParallaxParticle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    color: string;
    opacity: number;
    life: number;
    maxLife: number;
    type: string;
  }

  const parallaxLayers = useRef<{
    distant: NebulaCloud[];
    midground: ParallaxParticle[];
    foreground: ParallaxParticle[];
  }>({ distant: [], midground: [], foreground: [] });

  // SKILL TREE STATS INTEGRATION
  const skillStats = useSkillStore(s => s.stats);
  const addEssence = useSkillStore(s => s.addEssence);
  const addPops = useSkillStore(s => s.addPops);

  // QUALITY SETTINGS FOR PERFORMANCE
  const { quality, qualityLevel, isLowQuality, isReducedQuality } = useQuality();
  const frameCounter = useRef<number>(0);

  // Physics & Mechanics from Event + Modifiers + Skills
  const physics = useRef({
    gravity: GRAVITY,
    friction: FRICTION,
    bounceDamping: BOUNCE_DAMPING,
    windX: 0,
    ghostMode: false,
    meteorChance: 0
  });

  // Boss Ref
  const bossRef = useRef<Boss | null>(null);
  const [bossHp, setBossHp] = useState({ current: 0, max: 0 });

  const projectile = useRef<{ x: number, y: number, vx: number, vy: number, color: BubbleColor, shape?: BubbleShape, active: boolean, banked: boolean, bounceCount?: number } | null>(null);
  const nextBubbleColor = useRef<BubbleColor | null>(null);
  const currentBubbleColor = useRef<BubbleColor>(COLORS[0]);
  const currentBubbleShape = useRef<BubbleShape>('circle');
  const nextBubbleShape = useRef<BubbleShape>('circle');

  // Helper function to get shape based on color
  const getShapeForColor = (color: BubbleColor): BubbleShape => {
    const colorIndex = COLORS.indexOf(color);
    const availableShapes: BubbleShape[] = ['circle', 'square', 'triangle', 'hexagon', 'star'];
    return availableShapes[colorIndex % availableShapes.length];
  };

  // Cannon animation state
  const lastShotTime = useRef<number>(0);
  const cannonRecoil = useRef<number>(0);
  const chargingIntensity = useRef<number>(0);
  const cannonParticles = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    size: number;
    color: string;
    type: 'flash' | 'spark' | 'steam' | 'glow';
  }>>([]);
  const levelColors = useRef<BubbleColor[]>([]);

  const ceilingOffset = useRef<number>(0);
  const shotsUntilDrop = useRef<number>(CEILING_DROP_INTERVAL);
  const comboCounter = useRef<number>(0);
  const shakeIntensity = useRef<number>(0);
  const shotsMissed = useRef<number>(0);
  const totalShotsTaken = useRef<number>(0);
  const extraMissUsed = useRef<boolean>(false);
  const bubbleSpawnTimes = useRef<Map<string, number>>(new Map()); // Track spawn time for each bubble (key: "r,c")
  const colorShiftTimer = useRef<number>(0);
  const colorShuffleTimer = useRef<number>(0);
  const gameSpeedMultiplier = useRef<number>(1.0);
  const gameStartTime = useRef<number>(0);

  const canvasSize = useRef({ width: 0, height: 0 });
  const gridConfig = useRef({ radius: 20, offsetX: 0, offsetY: 0 });
  const themeConfig = useRef({ bg: '#0f172a', stars: '#3b82f6', particle: 'star' });

  // Control State
  const [isAiming, setIsAiming] = useState(false);
  const aimAngleRef = useRef<number>(-Math.PI / 2);
  const [isCanceled, setIsCanceled] = useState(false);
  const [showPowerups, setShowPowerups] = useState(false);

  // AI Contextual System
  const [showAiHint, setShowAiHint] = useState(false);
  const [activeHint, setActiveHint] = useState<HintResult | null>(null);
  const consecutiveMisses = useRef<number>(0);

  const sessionStartTime = useRef<number>(Date.now());
  const isRestoringState = useRef<boolean>(false);
  const initializedLevelRef = useRef<number>(-1); // Track which level we've initialized

  const activeSkin = SKINS_DATA.find(s => s.id === inventory.activeSkin) || SKINS_DATA[0];
  const isBossLevel = level % BOSS_LEVEL_INTERVAL === 0;

  // Mechanic Flags
  const isInfiniteAmmo = useRef(false);
  const isNoGuide = useRef(false);
  const isMirrorMode = useRef(false);
  const laserSightActive = useRef(false);

  // Special Mechanics
  const specialMechanic = useRef<SpecialMechanic | undefined>(undefined);
  const spikes = useRef<{ x: number, y: number, angle: number }[]>([]);
  const sideCannons = useRef<{ side: 'left' | 'right', lastShot: number }[]>([{ side: 'left', lastShot: 0 }, { side: 'right', lastShot: 0 }]);
  const orbitingCenter = useRef<{ x: number, y: number } | null>(null);
  const windGustTimer = useRef<number>(0);
  const blackHoleCenter = useRef<{ x: number, y: number } | null>(null);
  const gravityWells = useRef<{ x: number, y: number, strength: number }[]>([]);
  const colorRotatorTimer = useRef<number>(0);
  const teleportTimer = useRef<number>(0);

  // Helper function to determine special mechanic from level
  const getSpecialMechanic = (levelNum: number, isBoss: boolean, isWormhole: boolean, isMilestone: boolean): SpecialMechanic | undefined => {
    if (isBoss || isMilestone) return undefined;
    if (levelNum % 15 === 0) return undefined; // Was SHAPE_BUBBLES
    if (levelNum % 20 === 0) return SpecialMechanic.SPIKES;
    if (levelNum % 25 === 0) return SpecialMechanic.CHAIN_BOMBS;
    if (levelNum % 30 === 0) return SpecialMechanic.CHAIN_EXPLOSIONS;
    if (levelNum % 35 === 0) return SpecialMechanic.SIDE_CANNONS;
    if (levelNum % 40 === 0) return SpecialMechanic.ORBITING_WHEEL;
    if (levelNum % 45 === 0) return SpecialMechanic.WIND_GUSTS;
    if (levelNum % 50 === 0 && !isWormhole) return SpecialMechanic.BLACK_HOLE;
    if (levelNum % 55 === 0) return SpecialMechanic.GRAVITY_WELLS;
    if (levelNum % 60 === 0) return SpecialMechanic.COLOR_ROTATORS;
    if (levelNum % 65 === 0) return SpecialMechanic.SHIELD_BUBBLES;
    if (levelNum % 70 === 0) return SpecialMechanic.TELEPORTING_BUBBLES;
    if (levelNum % 75 === 0) return SpecialMechanic.GROWING_BUBBLES;
    return undefined;
  };

  // --- Helper Math ---
  const getHexCoords = (x: number, y: number) => {
    const r = gridConfig.current.radius;
    const gridY = Math.round((y - gridConfig.current.offsetY - ceilingOffset.current) / (r * Math.sqrt(3)));
    const offset = (gridY % 2 === 0) ? 0 : r;
    const gridX = Math.round((x - gridConfig.current.offsetX - offset) / (r * 2));
    return { r: gridY, c: gridX };
  };

  const getPixelCoords = (r: number, c: number) => {
    const rad = gridConfig.current.radius;
    const y = r * (rad * Math.sqrt(3)) + gridConfig.current.offsetY + ceilingOffset.current;
    const x = c * (rad * 2) + (r % 2 === 0 ? 0 : rad) + gridConfig.current.offsetX;
    return { x, y };
  };

  const distSq = (p1: Point, p2: Point) => (p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2;

  // Helper to conditionally apply shadow based on quality
  const applyShadow = (ctx: CanvasRenderingContext2D, blur: number, color: string) => {
    if (quality.enableShadows) {
      ctx.shadowBlur = blur;
      ctx.shadowColor = color;
    } else {
      ctx.shadowBlur = 0;
    }
  };

  const clearShadow = (ctx: CanvasRenderingContext2D) => {
    ctx.shadowBlur = 0;
  };

  const triggerHaptic = (style: 'light' | 'medium' | 'heavy') => {
    if (!hapticsEnabled) return;
    if (style === 'light') hapticsManager.light();
    else if (style === 'medium') hapticsManager.medium();
    else hapticsManager.heavy();
  };

  const triggerShake = (intensity: number) => {
    shakeIntensity.current = intensity;
  };

  const spawnShockwave = (x: number, y: number, color: string, maxRadius = 100, options: {
    waveCount?: number;
    chainLevel?: number;
  } = {}) => {
    // Skip shockwaves entirely if disabled
    if (!quality.enableShockwaves) return;

    // Use quality-adjusted wave count
    const { waveCount = quality.shockwaveWaves, chainLevel = 0 } = options;
    const effectiveWaveCount = Math.min(waveCount, quality.shockwaveWaves);

    for (let i = 0; i < effectiveWaveCount; i++) {
      const delay = i * 8; // Stagger waves
      const adjustedRadius = maxRadius * skillStats.explosionRadius * (1 + chainLevel * 0.3);

      shockwaves.current.push({
        x, y,
        radius: -delay * 2, // Start negative for delay effect
        maxRadius: adjustedRadius,
        life: 1,
        color,
        waveIndex: i,
        thickness: 3 + i * 1.5,
        glowColor: chainLevel > 0 ? '#60a5fa' : color,
        rippleCount: 2 + i,
        distortion: 0.1 + i * 0.05
      });
    }
  };

  // ... (Boss Logic: initBoss, updateBoss, damageBoss, drawBoss - UNCHANGED)
  // Re-inserting for brevity but assuming they exist as per original file content
  const initBoss = () => {
    try {
      // Slower scaling: HP = BASE_HP * (5 + level * 0.3) * difficultyMultiplier * 0.6 (40% reduction)
      // This gives: Level 1 = 318 HP, Level 20 = 660 HP, Level 50 = 1200 HP
      const calculatedHp = Math.floor(BOSS_CONFIG.BASE_HP * (5 + level * 0.3) * difficultyMultiplier * 0.6);

      // Randomly select a boss type
      const bossTypes = Object.values(BossType);
      const selectedType = bossTypes[Math.floor(Math.random() * bossTypes.length)] as BossType;
      const typeConfig = BOSS_TYPES_CONFIG[selectedType];

      if (!typeConfig) {
        console.error('Invalid boss type selected:', selectedType);
        return;
      }

      // Apply type-specific multipliers
      const baseSpeed = 2;
      const baseVy = 0.5;
      const baseAttackCooldown = BOSS_CONFIG.ATTACK_COOLDOWN_FRAMES;

      bossRef.current = {
        x: canvasSize.current.width / 2,
        y: gridConfig.current.radius * 4,
        radius: BOSS_CONFIG.RADIUS,
        hp: calculatedHp,
        maxHp: calculatedHp,
        phase: BossPhase.IDLE,
        type: selectedType,
        vx: baseSpeed * typeConfig.speedMultiplier,
        vy: baseVy * typeConfig.speedMultiplier,
        attackCooldown: baseAttackCooldown * typeConfig.attackCooldownMultiplier,
        shieldActive: false,
        flashTime: 0,
        wobbleAngle: 0
      };
      setBossHp({ current: calculatedHp, max: calculatedHp });
    } catch (error) {
      console.error('Error in initBoss:', error);
      bossRef.current = null;
    }
  };

  const updateBoss = () => {
    if (!bossRef.current || bossRef.current.phase === BossPhase.DEFEATED) return;
    const boss = bossRef.current;
    const width = canvasSize.current.width;

    // Time slow from Skills
    const timeDelta = (1 - skillStats.timeSlowFactor) * deltaTime.current * 60; // Normalized

    boss.x += boss.vx * timeDelta;
    boss.y = (gridConfig.current.radius * 4) + Math.sin(Date.now() * 0.002) * 20;

    if (boss.x < boss.radius + 20 || boss.x > width - boss.radius - 20) {
      boss.vx *= -1;
    }

    boss.wobbleAngle += 0.05 * deltaTime.current * 60; // Normalized
    boss.flashTime = Math.max(0, boss.flashTime - deltaTime.current * 60); // Normalized

    const hpPercent = boss.hp / boss.maxHp;

    if (hpPercent < 0.3 && boss.phase !== BossPhase.ENRAGED) {
      boss.phase = BossPhase.ENRAGED;
      boss.vx *= 2.5;
      spawnFloatingText(boss.x, boss.y, "ENRAGED!", "#ef4444", 2);
      spawnShockwave(boss.x, boss.y, "#ef4444", 400);
      soundManager.playGameOver();
    } else if (hpPercent < 0.6 && boss.phase === BossPhase.IDLE) {
      boss.phase = BossPhase.DEFENSIVE;
      boss.shieldActive = true;
      spawnFloatingText(boss.x, boss.y, "SHIELDS UP!", "#3b82f6", 1.5);
      for (let c = 0; c < GRID_COLS; c++) {
        if (c % 2 === 0) {
          const { x, y } = getPixelCoords(0, c);
          const newBubble: Bubble = { r: 0, c, x, y, color: BubbleColor.RED, type: BubbleType.IRON, active: true };
          setOrbitingProperties(newBubble);
          grid.current.push(newBubble);
        }
      }
    }

    boss.attackCooldown -= (1 * timeDelta);
    if (boss.attackCooldown <= 0) {
      const typeConfig = BOSS_TYPES_CONFIG[boss.type];
      const baseCooldown = BOSS_CONFIG.ATTACK_COOLDOWN_FRAMES * typeConfig.attackCooldownMultiplier;
      boss.attackCooldown = boss.phase === BossPhase.ENRAGED ? baseCooldown / 2 : baseCooldown;

      // Type-specific attack behaviors
      const attackName = typeConfig.name.toUpperCase() + " ATTACK";
      spawnFloatingText(boss.x, boss.y, attackName, typeConfig.colors.accent, 1.5);

      switch (boss.type) {
        case BossType.VOID_ORB:
          // Standard ceiling drop
          dropCeiling();
          break;
        case BossType.FIRE_CORE:
          // Faster ceiling drop + fire particles
          dropCeiling();
          for (let i = 0; i < 15; i++) {
            particles.current.push({
              x: boss.x + (Math.random() - 0.5) * 100,
              y: boss.y + (Math.random() - 0.5) * 100,
              vx: (Math.random() - 0.5) * 4,
              vy: (Math.random() - 0.5) * 4,
              life: 30,
              color: '#f97316',
              size: 4
            });
          }
          break;
        case BossType.ICE_CRYSTAL:
          // Freeze some bubbles
          dropCeiling();
          const bubblesToFreeze = grid.current.filter(b => b.active && Math.random() < 0.3);
          bubblesToFreeze.forEach(b => {
            if (b.type !== BubbleType.ICE) {
              b.type = BubbleType.ICE;
            }
          });
          break;
        case BossType.LIGHTNING_STORM:
          // Very fast ceiling drop + lightning effect
          dropCeiling();
          // Visual lightning effect
          for (let i = 0; i < 5; i++) {
            const angle = (Math.PI * 2 / 5) * i;
            shockwaves.current.push({
              x: boss.x + Math.cos(angle) * 50,
              y: boss.y + Math.sin(angle) * 50,
              radius: 0,
              maxRadius: 80,
              life: 0.5,
              color: '#fef08a'
            });
          }
          break;
        case BossType.TOXIC_SLIME:
          // Spawn poison bubbles
          dropCeiling();
          for (let c = 0; c < GRID_COLS; c += 2) {
            const { x, y } = getPixelCoords(0, c);
            if (!grid.current.some(b => b.r === 0 && b.c === c)) {
              const newBubble: Bubble = {
                r: 0, c, x, y,
                color: BubbleColor.GREEN,
                type: BubbleType.NORMAL,
                active: true,
                shape: undefined
              };
              setOrbitingProperties(newBubble);
              grid.current.push(newBubble);
            }
          }
          break;
        case BossType.COSMIC_ENTITY:
          // Random pattern - sometimes ceiling drop, sometimes spawn bubbles
          if (Math.random() < 0.5) {
            dropCeiling();
          } else {
            // Spawn random colored bubbles
            for (let c = 0; c < GRID_COLS; c += 3) {
              const { x, y } = getPixelCoords(0, c);
              if (!grid.current.some(b => b.r === 0 && b.c === c)) {
                const randomColor = levelColors.current[Math.floor(Math.random() * levelColors.current.length)];
                const newBubble: Bubble = {
                  r: 0, c, x, y,
                  color: randomColor,
                  type: BubbleType.NORMAL,
                  active: true,
                  shape: undefined
                };
                setOrbitingProperties(newBubble);
                grid.current.push(newBubble);
              }
            }
          }
          break;
      }

      triggerShake(10);
      soundManager.playShoot();
    }
  };

  const damageBoss = (amount: number, sourceX: number, sourceY: number) => {
    if (!bossRef.current || bossRef.current.phase === BossPhase.DEFEATED) return;
    const boss = bossRef.current;

    boss.hp -= amount;
    boss.flashTime = 10;
    setBossHp({ current: boss.hp, max: boss.maxHp });

    spawnFloatingText(boss.x, boss.y - 50, `-${amount}`, "#fff", 1.5);
    spawnShockwave(sourceX, sourceY, "#fff", 50);
    triggerHaptic('heavy');

    spawnParticles(sourceX, sourceY, '#ef4444', {
      count: 10,
      type: PARTICLE_TYPES.BURST,
      speedMultiplier: 0.8,
      sizeMultiplier: 0.7
    });

    if (boss.hp <= 0) {
      boss.phase = BossPhase.DEFEATED;
      boss.hp = 0;
      setBossHp({ current: 0, max: boss.maxHp });
      spawnShockwave(boss.x, boss.y, "#ffd700", 1000);
      soundManager.playWin();
      hapticsManager.heavy(); // Boss defeated haptic
      grid.current.forEach(b => {
        spawnParticles(b.x, b.y, b.color);
        onScoreUpdate(SCORE_POP);
      });
      grid.current = [];
      onLevelComplete();
    }
  };

  const drawBoss = (ctx: CanvasRenderingContext2D) => {
    if (!bossRef.current || bossRef.current.phase === BossPhase.DEFEATED) return;
    const boss = bossRef.current;
    const typeConfig = BOSS_TYPES_CONFIG[boss.type];

    ctx.save();
    ctx.translate(boss.x, boss.y);

    const scaleX = 1 + Math.sin(boss.wobbleAngle) * 0.05;
    const scaleY = 1 + Math.cos(boss.wobbleAngle) * 0.05;
    ctx.scale(scaleX, scaleY);

    // Type-specific visual effects
    if (boss.type === BossType.FIRE_CORE) {
      // Fire particle effect
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i + Date.now() * 0.003;
        const dist = boss.radius + 5 + Math.sin(Date.now() * 0.01 + i) * 3;
        ctx.fillStyle = i % 2 === 0 ? '#f97316' : '#dc2626';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (boss.type === BossType.ICE_CRYSTAL) {
      // Ice spikes
      ctx.strokeStyle = typeConfig.colors.accent;
      ctx.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 / 8) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * boss.radius, Math.sin(angle) * boss.radius);
        ctx.lineTo(Math.cos(angle) * (boss.radius + 8), Math.sin(angle) * (boss.radius + 8));
        ctx.stroke();
      }
    } else if (boss.type === BossType.LIGHTNING_STORM) {
      // Lightning arcs
      if (Math.random() > 0.7) {
        for (let i = 0; i < 3; i++) {
          const angle = Math.random() * Math.PI * 2;
          const len = boss.radius + 15 + Math.random() * 10;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * boss.radius, Math.sin(angle) * boss.radius);
          ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
          ctx.stroke();
        }
      }
    } else if (boss.type === BossType.TOXIC_SLIME) {
      // Slime drips
      ctx.fillStyle = typeConfig.colors.accent;
      for (let i = 0; i < 4; i++) {
        const angle = (Math.PI * 2 / 4) * i + Date.now() * 0.001;
        const dist = boss.radius - 5;
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist + 5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (boss.type === BossType.COSMIC_ENTITY) {
      // Cosmic rings
      ctx.strokeStyle = typeConfig.colors.accent;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, boss.radius - 10 + i * 5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    ctx.beginPath();
    ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(-20, -20, 10, 0, 0, boss.radius);

    if (boss.flashTime > 0) {
      ctx.fillStyle = '#ffffff';
    } else {
      grad.addColorStop(0, typeConfig.colors.accent);
      grad.addColorStop(0.5, typeConfig.colors.secondary);
      grad.addColorStop(1, typeConfig.colors.primary);
      ctx.fillStyle = grad;
    }
    ctx.fill();

    ctx.lineWidth = 4;
    const phaseStrokeColor = boss.phase === BossPhase.ENRAGED ? '#ef4444' :
      boss.phase === BossPhase.DEFENSIVE ? '#3b82f6' :
        typeConfig.colors.accent;
    ctx.strokeStyle = phaseStrokeColor;
    ctx.stroke();

    const eyeColor = boss.phase === BossPhase.ENRAGED ? '#ef4444' : typeConfig.colors.eye;
    ctx.fillStyle = eyeColor;

    ctx.beginPath();
    ctx.ellipse(-20, -10, 10, 15, boss.phase === BossPhase.ENRAGED ? -0.2 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(20, -10, 10, 15, boss.phase === BossPhase.ENRAGED ? 0.2 : 0, 0, Math.PI * 2);
    ctx.fill();

    if (boss.shieldActive && boss.phase !== BossPhase.ENRAGED) {
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius + 15, 0, Math.PI * 2);
      ctx.strokeStyle = typeConfig.colors.accent;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.lineDashOffset = -Date.now() * 0.05;
      ctx.stroke();
      const shieldAlpha = boss.type === BossType.ICE_CRYSTAL ? 0.3 : 0.2;
      // Parse hex color for rgba
      const hex = typeConfig.colors.accent.replace('#', '');
      const r = parseInt(hex.substr(0, 2), 16);
      const g = parseInt(hex.substr(2, 2), 16);
      const b = parseInt(hex.substr(4, 2), 16);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${shieldAlpha})`;
      ctx.fill();
    }

    ctx.restore();
  };

  // Draw animated nebula cloud with gradient effects
  const drawNebulaCloud = (ctx: CanvasRenderingContext2D, cloud: NebulaCloud) => {
    ctx.save();
    ctx.translate(cloud.x, cloud.y);
    ctx.rotate(cloud.rotation);
    ctx.globalAlpha = cloud.opacity * (0.8 + Math.sin(cloud.pulsePhase) * 0.2);

    // Create animated radial gradient
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, cloud.radius);
    const time = Date.now() * 0.001;

    // Animate gradient colors for flowing effect
    for (let i = 0; i < cloud.colors.length; i++) {
      const phase = (time * 0.5 + i / cloud.colors.length) % 1;
      const alpha = 0.1 + Math.sin(phase * Math.PI * 2) * 0.1;
      gradient.addColorStop(i / (cloud.colors.length - 1), cloud.colors[i] + Math.floor(alpha * 255).toString(16).padStart(2, '0'));
    }

    // Draw main cloud shape
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, cloud.radius, cloud.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Add inner glow effect
    const glowGradient = ctx.createRadialGradient(0, 0, cloud.radius * 0.3, 0, 0, cloud.radius);
    glowGradient.addColorStop(0, cloud.colors[1] + '40'); // Semi-transparent center
    glowGradient.addColorStop(1, 'transparent');

    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, cloud.radius, cloud.radius * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  };

  // Update nebula cloud animation
  const updateNebulaCloud = (cloud: NebulaCloud) => {
    cloud.rotation += cloud.rotationSpeed;
    cloud.pulsePhase += cloud.pulseSpeed;

    // Subtle movement
    cloud.x += Math.sin(Date.now() * 0.0005 + cloud.pulsePhase) * 0.1;
    cloud.y += Math.cos(Date.now() * 0.0003 + cloud.pulsePhase) * 0.05;

    // Wrap around screen edges
    const width = canvasSize.current.width;
    const height = canvasSize.current.height;

    if (cloud.x < -cloud.radius) cloud.x = width + cloud.radius;
    if (cloud.x > width + cloud.radius) cloud.x = -cloud.radius;
    if (cloud.y < -cloud.radius) cloud.y = height + cloud.radius;
    if (cloud.y > height + cloud.radius) cloud.y = -cloud.radius;
  };

  // Update parallax particles with biome-specific behaviors
  const updateParallaxParticles = (particles: ParallaxParticle[], layerSpeed: number) => {
    const width = canvasSize.current.width;
    const height = canvasSize.current.height;
    const currentTheme = themeConfig.current.particle;

    particles.forEach(particle => {
      // Update position with parallax speed
      particle.x += particle.vx * layerSpeed;
      particle.y += particle.vy * layerSpeed;

      // Update life and opacity
      particle.life--;
      particle.opacity = (particle.life / particle.maxLife) * 0.6;

      // Biome-specific behaviors
      if (currentTheme === 'ember') {
        // Ember particles rise and fade
        particle.vy -= 0.01;
        particle.opacity *= (0.8 + Math.sin(Date.now() * 0.003) * 0.2);
      } else if (currentTheme === 'drop') {
        // Bubble particles float upward with wobble
        particle.vy -= 0.005;
        particle.x += Math.sin(Date.now() * 0.001 + particle.x * 0.01) * 0.1;
      } else if (currentTheme === 'snow') {
        // Snow particles drift down with wind
        particle.vy += 0.02;
        particle.x += Math.sin(Date.now() * 0.0005) * 0.1;
      } else if (currentTheme === 'void') {
        // Void particles pulse and teleport
        particle.opacity *= (0.5 + Math.sin(Date.now() * 0.01 + particle.x * 0.01) * 0.5);
        if (Math.random() > 0.999) {
          particle.x = Math.random() * width;
          particle.y = Math.random() * height;
        }
      } else {
        // Default star particles twinkle
        particle.opacity *= (0.7 + Math.sin(Date.now() * 0.005 + particle.x * 0.01) * 0.3);
      }

      // Boundary wrapping
      if (particle.x < 0) particle.x = width;
      if (particle.x > width) particle.x = 0;
      if (particle.y < 0) particle.y = height;
      if (particle.y > height) particle.y = 0;

      // Respawn dead particles
      if (particle.life <= 0) {
        particle.x = Math.random() * width;
        particle.y = Math.random() * height;
        particle.life = particle.maxLife;
        particle.opacity = 0.3 + Math.random() * 0.4;
      }
    });
  };

  // Draw parallax particle - optimized for quality settings
  const drawParallaxParticle = (ctx: CanvasRenderingContext2D, particle: ParallaxParticle) => {
    ctx.save();
    ctx.globalAlpha = particle.opacity;

    if (particle.type === 'ember') {
      // Draw ember - use gradient only on HIGH quality
      if (quality.enableGradientParticles) {
        // Use cached gradient for better performance
        const grad = gradientCache.getRadialGradient(
          ctx, particle.x, particle.y, 0, particle.x, particle.y, particle.size * 2,
          [[0, particle.color + 'ff'], [1, particle.color + '00']]
        );
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size * 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Simple solid circle on LOW/MEDIUM quality
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (particle.type === 'bubble') {
      // Draw bubble with highlight (simplified on low quality)
      ctx.strokeStyle = particle.color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.stroke();

      // Add highlight only on HIGH quality
      if (quality.enableGradientParticles) {
        ctx.fillStyle = particle.color + '40';
        ctx.beginPath();
        ctx.arc(particle.x - particle.size * 0.3, particle.y - particle.size * 0.3, particle.size * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (particle.type === 'crystal') {
      // Draw crystal with rotation (skip rotation on LOW quality)
      ctx.translate(particle.x, particle.y);
      if (!isLowQuality) {
        ctx.rotate(Date.now() * 0.002);
      }
      ctx.fillStyle = particle.color;
      ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size);
    } else if (particle.type === 'void') {
      // Draw void particle - simplified on LOW quality
      ctx.fillStyle = particle.color;
      if (isLowQuality) {
        // Simple circle on low quality
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Full distortion effect on MEDIUM/HIGH
        ctx.beginPath();
        const sides = 6;
        for (let i = 0; i < sides; i++) {
          const angle = (i / sides) * Math.PI * 2;
          const distort = Math.sin(Date.now() * 0.01 + i) * 0.3;
          const x = particle.x + Math.cos(angle) * particle.size * (1 + distort);
          const y = particle.y + Math.sin(angle) * particle.size * (1 + distort);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      }
    } else {
      // Default particle (star)
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // Draw biome-specific special effects
  const drawBiomeEffects = (ctx: CanvasRenderingContext2D) => {
    // Skip biome effects on LOW/MEDIUM quality for performance
    if (!quality.enableBiomeEffects) return;

    const canvas = ctx.canvas;
    const currentTheme = themeConfig.current.particle;
    const time = Date.now() * 0.001;

    if (currentTheme === 'neon_bit') {
      // NEON CITY: Animated grid with glow pulses
      ctx.save();
      ctx.strokeStyle = '#a855f7';
      ctx.lineWidth = 2;
      const gridSize = 80;
      const pulse = Math.sin(time * 2) * 0.5 + 0.5;

      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.globalAlpha = 0.3 + pulse * 0.4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.globalAlpha = 0.3 + pulse * 0.4;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Holographic scan lines
      ctx.strokeStyle = '#00ffff';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.2;
      const scanY = (time * 50) % canvas.height;
      ctx.beginPath();
      ctx.moveTo(0, scanY);
      ctx.lineTo(canvas.width, scanY);
      ctx.stroke();

      ctx.restore();
    } else if (currentTheme === 'ember') {
      // LAVA JUNGLE: Heat distortion waves and lava glow
      ctx.save();

      // Radial lava glow from bottom - use cached gradient
      const lavaGrad = gradientCache.getRadialGradient(
        ctx,
        canvas.width / 2, canvas.height, 0,
        canvas.width / 2, canvas.height, canvas.height * 0.8,
        [[0, 'rgba(249, 115, 22, 0.3)'], [1, 'transparent']]
      );
      ctx.fillStyle = lavaGrad;
      ctx.fillRect(0, canvas.height * 0.6, canvas.width, canvas.height * 0.4);

      // Heat waves (distortion effect simulation)
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.2)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        for (let x = 0; x < canvas.width; x += 10) {
          const y = canvas.height * 0.7 + Math.sin((x * 0.01 + time + i) * 2) * 20 + i * 10;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      ctx.restore();
    } else if (currentTheme === 'drop') {
      // OCEAN ABYSS: Caustic light patterns and light rays
      ctx.save();

      // Light rays from top
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + time * 0.1;
        const startX = canvas.width / 2 + Math.cos(angle) * 50;
        const startY = 0;
        const endX = startX + Math.cos(angle) * canvas.height;
        const endY = canvas.height;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      }

      // Caustic patterns (animated blobs)
      ctx.fillStyle = 'rgba(34, 211, 238, 0.1)';
      for (let i = 0; i < 6; i++) {
        const x = (canvas.width / 6) * i + Math.sin(time + i) * 30;
        const y = canvas.height * 0.5 + Math.cos(time * 0.7 + i) * 50;
        const radius = 40 + Math.sin(time * 1.5 + i) * 20;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    } else if (currentTheme === 'snow') {
      // CRYSTAL CAVERNS: Rotating crystal formations and light refractions
      ctx.save();

      // Crystal formations
      for (let i = 0; i < 4; i++) {
        const x = (canvas.width / 5) * (i + 1);
        const y = canvas.height * 0.6;
        const size = 30 + Math.sin(time + i) * 10;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(time * 0.2 + i);

        // Draw crystal
        ctx.fillStyle = 'rgba(216, 180, 254, 0.3)';
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.6)';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, -size);
        ctx.lineTo(size * 0.6, 0);
        ctx.lineTo(0, size);
        ctx.lineTo(-size * 0.6, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Light refraction sparkles
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.8;
        for (let j = 0; j < 3; j++) {
          const sparkleX = Math.cos(time * 2 + j) * size * 0.5;
          const sparkleY = Math.sin(time * 2 + j) * size * 0.5;
          ctx.beginPath();
          ctx.arc(sparkleX, sparkleY, 2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Shimmer overlay - use cached gradient
      const shimmerGrad = gradientCache.getLinearGradient(
        ctx, 0, 0, canvas.width, canvas.height,
        [[0, 'rgba(216, 180, 254, 0)'], [0.5, 'rgba(216, 180, 254, 0.05)'], [1, 'rgba(216, 180, 254, 0)']]
      );
      ctx.fillStyle = shimmerGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.restore();
    }
  };

  // Draw complete parallax background system with performance optimizations
  const drawParallaxBackground = (ctx: CanvasRenderingContext2D) => {
    const canvas = ctx.canvas;

    // Ensure canvas has valid dimensions
    if (!canvas || canvas.width === 0 || canvas.height === 0) {
      console.warn('Canvas not ready for background rendering');
      return;
    }


    // Debug: Log theme config to ensure it's set
    if (!themeConfig.current.bg) {
      console.warn('Background theme not set, using fallback');
      themeConfig.current.bg = '#0f172a';
    }

    // ==========================================
    // RETRO MODE BACKGROUND
    // Simple solid color + pixel starfield for classic arcade look
    // ==========================================
    const bgStyle = RETRO_RENDER.BACKGROUND_STYLE as string;
    if (bgStyle !== 'disabled' || true) { // Always use retro for now
      // Solid retro background color based on theme
      const retroBgColors: Record<string, string> = {
        'Volcano': RETRO_PALETTE.BACKGROUND_DARK.replace('22', '11'),
        'Forest': '#001100',
        'Underwater': '#000033',
        'Void': '#000000',
        'default': RETRO_PALETTE.BACKGROUND_DARK
      };

      const retroBg = retroBgColors[themeConfig.current.bg] || RETRO_PALETTE.BACKGROUND_DARK;
      ctx.fillStyle = retroBg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Update twinkle phase
      retroTwinklePhase.current += 0.05;

      // Draw retro starfield
      if (bgStyle === 'starfield' && retroStarfield.current.length > 0) {
        drawRetroStarfield(ctx, canvas.width, canvas.height, retroStarfield.current, retroTwinklePhase.current);
      }

      // Draw simple retro pattern overlay (optional)
      if (bgStyle === 'pattern') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        for (let y = 0; y < canvas.height; y += 20) {
          for (let x = y % 40 === 0 ? 0 : 10; x < canvas.width; x += 20) {
            ctx.fillRect(x, y, 2, 2);
          }
        }
      }

      return; // Skip complex background rendering in retro mode
    }

    // ==========================================
    // ORIGINAL MODERN BACKGROUND (fallback)
    // ==========================================
    // 1. Base gradient background (same as before, but now as base layer)
    // Use gradient cache for better performance
    const bgColor1 = activeEvent ? activeEvent.theme.backgroundGradient[0] : '#020617';
    const bgColor2 = activeEvent ? activeEvent.theme.backgroundGradient[1] : (themeConfig.current.bg || '#0f172a');

    const grad = gradientCache.getLinearGradient(
      ctx, 0, 0, 0, canvas.height,
      [[0, bgColor1], [1, bgColor2]]
    );
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Distant layer (nebula clouds) - only on MEDIUM/HIGH quality
    if (quality.enableNebulaClouds && parallaxLayers.current.distant.length > 0) {
      parallaxLayers.current.distant.forEach(cloud => drawNebulaCloud(ctx, cloud));
    }

    // 3. Mid-ground layer (atmospheric particles) - limit based on quality
    if (parallaxLayers.current.midground.length > 0) {
      const midGroundLimit = Math.min(30, quality.maxParallaxParticles);
      parallaxLayers.current.midground.slice(0, midGroundLimit).forEach(particle => {
        if (particle.opacity > 0.05) { // Skip very faded particles
          drawParallaxParticle(ctx, particle);
        }
      });
    }

    // 4. Foreground layer (close particles) - limit based on quality
    if (parallaxLayers.current.foreground.length > 0) {
      const foregroundLimit = Math.min(50, quality.maxForegroundParticles);
      parallaxLayers.current.foreground.slice(0, foregroundLimit).forEach(particle => {
        if (particle.opacity > 0.05) {
          drawParallaxParticle(ctx, particle);
        }
      });
    }

    // 5. Biome-specific special effects (respects quality internally)
    drawBiomeEffects(ctx);

    // 6. Legacy bgParticles (for compatibility during transition) - limited
    const bgParticleLimit = 50;
    bgParticles.current.slice(0, bgParticleLimit).forEach(p => {
      ctx.beginPath();
      const pt = themeConfig.current.particle;
      if (pt === 'heart') {
        const size = p.s * 2;
        ctx.save(); ctx.translate(p.x, p.y);
        ctx.moveTo(0, 0); ctx.bezierCurveTo(-size / 2, -size / 2, -size, size / 3, 0, size);
        ctx.bezierCurveTo(size, size / 3, size / 2, -size / 2, 0, 0);
        ctx.fillStyle = activeEvent ? activeEvent.theme.accentColor : themeConfig.current.stars;
        ctx.fill(); ctx.restore();
      } else if (pt === 'ghost') {
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI, true);
        ctx.lineTo(p.x - p.s, p.y + p.s); ctx.lineTo(p.x + p.s, p.y + p.s);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; ctx.fill();
      } else {
        ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
        ctx.fillStyle = themeConfig.current.stars;
        ctx.globalAlpha = p.alpha * 0.5;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  };


  const initGame = () => {
    if (!canvasRef.current) return;

    // Reset State
    grid.current = [];
    particles.current = [];
    trailParticles.current = [];
    fallingBubbles.current = [];
    meteorParticles.current = [];
    floatingTexts.current = [];
    shockwaves.current = [];
    projectile.current = null;
    ceilingOffset.current = 0;

    let dropInterval = isBossLevel ? CEILING_DROP_INTERVAL_BOSS : CEILING_DROP_INTERVAL;
    shotsUntilDrop.current = dropInterval;

    comboCounter.current = 0;
    shakeIntensity.current = 0;
    consecutiveMisses.current = 0;
    shotsMissed.current = 0;
    totalShotsTaken.current = 0;
    extraMissUsed.current = false;
    bubbleSpawnTimes.current.clear();
    colorShiftTimer.current = 0;
    colorShuffleTimer.current = 0;
    gameSpeedMultiplier.current = 1.0;
    gameStartTime.current = Date.now();
    setShowAiHint(false);
    setActiveHint(null);
    aimAngleRef.current = -Math.PI / 2;
    bossRef.current = null;
    sessionStartTime.current = Date.now();
    gameStartTime.current = Date.now();
    laserSightActive.current = false;

    // Modifiers removed
    gameSpeedMultiplier.current = 1.0;

    // Apply Mechanics
    isInfiniteAmmo.current = false;
    isNoGuide.current = false;
    isMirrorMode.current = false;

    // Apply Active Event Physics + Modifiers
    let basePhysics = {
      friction: FRICTION,
      gravity: GRAVITY,
      bounceDamping: BOUNCE_DAMPING,
      windX: 0,
      ghostMode: false,
      meteorChance: 0
    };

    if (activeEvent && activeEvent.physics) {
      basePhysics = {
        friction: activeEvent.physics.friction ?? FRICTION,
        gravity: activeEvent.physics.gravity ?? GRAVITY,
        bounceDamping: activeEvent.physics.bounceDamping ?? BOUNCE_DAMPING,
        windX: activeEvent.physics.windX ?? 0,
        ghostMode: activeEvent.physics.ghostMode ?? false,
        meteorChance: activeEvent.physics.meteorChance ?? 0
      };
    }

    physics.current = { ...basePhysics, wind: 0 } as any;

    // Determine special mechanic
    const isWormhole = level % 50 === 0 && level % 100 !== 0;
    specialMechanic.current = getSpecialMechanic(level, isBossLevel, isWormhole, level % 100 === 0);

    // Gen Level
    const levelData = generateLevel(level, difficultyMultiplier, undefined, specialMechanic.current);

    // Apply Config from Level (like Grid Scale)
    if (containerRef.current) {
      const { width } = containerRef.current.getBoundingClientRect();
      const scale = levelData.gridScale || 1.0;
      const radius = Math.floor(width / (GRID_COLS * 2 + 1)) * scale;
      gridConfig.current = { radius, offsetX: radius, offsetY: radius };
    }

    if (activeEvent) {
      themeConfig.current = {
        bg: activeEvent.theme.backgroundGradient[1],
        stars: activeEvent.theme.accentColor,
        particle: activeEvent.theme.particleType
      };
    } else {
      if (levelData.theme === 'Volcano') themeConfig.current = { bg: '#450a0a', stars: '#ef4444', particle: 'ember' };
      else if (levelData.theme === 'Forest') themeConfig.current = { bg: '#064e3b', stars: '#22c55e', particle: 'spore' };
      else if (levelData.theme === 'Underwater') themeConfig.current = { bg: '#083344', stars: '#06b6d4', particle: 'snow' };
      else if (levelData.theme === 'Void') themeConfig.current = { bg: '#000000', stars: '#a855f7', particle: 'void' };
      else themeConfig.current = { bg: '#0f172a', stars: '#3b82f6', particle: 'star' };
    }

    levelColors.current = levelData.availableColors;

    if (isBossLevel) {
      try {
        initBoss();
        // Initialize boss level bubbles
        levelData.bubbles = levelData.bubbles.filter(b => b.r > 2);
      } catch (error) {
        console.error('Error initializing boss level:', error);
        // Continue without boss if initialization fails
      }
    }

    // Initialize mechanic-specific state
    spikes.current = [];
    sideCannons.current = [{ side: 'left', lastShot: 0 }, { side: 'right', lastShot: 0 }];
    orbitingCenter.current = null;
    windGustTimer.current = 0;
    blackHoleCenter.current = null;
    gravityWells.current = [];
    colorRotatorTimer.current = 0;
    teleportTimer.current = 0;

    if (specialMechanic.current === SpecialMechanic.SPIKES) {
      // Place spikes around the grid
      const centerX = canvasSize.current.width / 2;
      const centerY = 100;
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        spikes.current.push({
          x: centerX + Math.cos(angle) * 150,
          y: centerY + Math.sin(angle) * 150,
          angle: angle
        });
      }
    }

    if (specialMechanic.current === SpecialMechanic.ORBITING_WHEEL) {
      orbitingCenter.current = {
        x: canvasSize.current.width / 2,
        y: canvasSize.current.height / 2
      };
    }

    if (specialMechanic.current === SpecialMechanic.BLACK_HOLE) {
      blackHoleCenter.current = {
        x: canvasSize.current.width / 2,
        y: canvasSize.current.height / 2
      };
    }

    if (specialMechanic.current === SpecialMechanic.GRAVITY_WELLS) {
      // Place 3-4 gravity wells randomly
      for (let i = 0; i < 4; i++) {
        gravityWells.current.push({
          x: Math.random() * canvasSize.current.width,
          y: 100 + Math.random() * (canvasSize.current.height - 200),
          strength: 0.5 + Math.random() * 0.5
        });
      }
    }

    levelData.bubbles.forEach(b => {
      const { x, y } = getPixelCoords(b.r, b.c);
      const bubble: Bubble = {
        r: b.r,
        c: b.c,
        x, y,
        color: b.color,
        type: b.type,
        active: true,
        heldItem: b.heldItem,
        shape: b.shape,
        isBomb: b.isBomb,
        shieldHits: b.shieldHits,
        maxShieldHits: b.maxShieldHits,
        currentSize: gridConfig.current.radius,
        growthRate: specialMechanic.current === SpecialMechanic.GROWING_BUBBLES ? 0.02 : undefined
      };

      // Initialize orbiting bubbles
      if (specialMechanic.current === SpecialMechanic.ORBITING_WHEEL && orbitingCenter.current) {
        setOrbitingProperties(bubble);
      }

      grid.current.push(bubble);
    });

    // Initialize parallax background layers
    initParallaxLayers();

    // Legacy bgParticles (keeping for compatibility, will be phased out)
    bgParticles.current = [];
    for (let i = 0; i < 50; i++) {
      bgParticles.current.push({
        x: Math.random() * canvasSize.current.width,
        y: Math.random() * canvasSize.current.height,
        s: Math.random() * 2 + 1,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        alpha: Math.random()
      });
    }

    // Initialize retro starfield for pixel art background
    retroStarfield.current = generateStarfield(
      canvasSize.current.width,
      canvasSize.current.height,
      RETRO_RENDER.STARFIELD_DENSITY
    );

    pickNextColors(true);
    onShotsUpdate(isInfiniteAmmo.current ? 999 : dropInterval);
  };

  // Initialize parallax background layers based on current theme and quality settings
  const initParallaxLayers = () => {
    const width = canvasSize.current.width;
    const height = canvasSize.current.height;
    const currentTheme = themeConfig.current.particle || 'star'; // Fallback theme

    // Reset all layers
    parallaxLayers.current.distant = [];
    parallaxLayers.current.midground = [];
    parallaxLayers.current.foreground = [];

    // Initialize distant layer (nebula clouds) - skip on LOW quality
    if (quality.enableNebulaClouds) {
      const cloudCount = quality.maxNebulaClouds;
      for (let i = 0; i < cloudCount; i++) {
        parallaxLayers.current.distant.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.6, // Keep in upper portion
          radius: 100 + Math.random() * 200,
          colors: currentTheme === 'ember' ? ['#7f1d1d', '#f87171', '#fb923c', '#fca5a5'] :
            currentTheme === 'drop' ? ['#0c4a6e', '#22d3ee', '#38bdf8', '#7dd3fc'] :
              currentTheme === 'void' ? ['#1f1f23', '#a855f7', '#f87171', '#c084fc'] :
                ['#334155', '#60a5fa', '#a78bfa', '#93c5fd', '#c4b5fd'], // Enhanced default space
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.01,
          opacity: 0.15 + Math.random() * 0.3, // Increased opacity range
          pulsePhase: Math.random() * Math.PI * 2,
          pulseSpeed: 0.02 + Math.random() * 0.02
        });
      }
    }

    // Initialize midground layer (atmospheric particles) - use quality settings
    const midGroundCount = Math.min(quality.maxParallaxParticles, width * height / 20000); // Scale with screen size
    for (let i = 0; i < midGroundCount; i++) {
      const type = currentTheme === 'ember' ? 'ember' :
        currentTheme === 'drop' ? 'bubble' :
          currentTheme === 'void' ? 'void' :
            currentTheme === 'snow' ? 'crystal' :
              'star';

      parallaxLayers.current.midground.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.8, // Increased velocity for more dynamic movement
        vy: type === 'ember' ? -(Math.random() * 0.8 + 0.2) :
          type === 'bubble' ? -(Math.random() * 0.4 + 0.2) :
            (Math.random() - 0.5) * 0.6,
        size: 1 + Math.random() * 3,
        color: currentTheme === 'ember' ? ['#ef4444', '#f87171', '#fb923c'][Math.floor(Math.random() * 3)] :
          currentTheme === 'drop' ? ['#06b6d4', '#22d3ee', '#38bdf8'][Math.floor(Math.random() * 3)] :
            currentTheme === 'void' ? ['#7c3aed', '#a855f7', '#c084fc'][Math.floor(Math.random() * 3)] :
              currentTheme === 'snow' ? '#e0f2fe' :
                ['#ffffff', '#fbbf24', '#60a5fa', '#a78bfa', '#f472b6'][Math.floor(Math.random() * 5)], // More varied star colors
        opacity: 0.3 + Math.random() * 0.4,
        life: 200 + Math.random() * 400,
        maxLife: 200 + Math.random() * 400,
        type
      });
    }

    // Initialize foreground layer (enhanced bgParticles) - use quality settings
    const foregroundCount = Math.min(quality.maxForegroundParticles, width * height / 15000); // Scale with screen size
    for (let i = 0; i < foregroundCount; i++) {
      parallaxLayers.current.foreground.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 1.2, // Increased velocity for more dynamic movement
        vy: (Math.random() - 0.5) * 1.2,
        size: 0.5 + Math.random() * 2,
        color: ['#ffffff', '#fbbf24', '#60a5fa', '#a78bfa', '#f472b6', '#34d399'][Math.floor(Math.random() * 6)], // Varied particle colors
        opacity: 0.2 + Math.random() * 0.5,
        life: 300 + Math.random() * 500,
        maxLife: 300 + Math.random() * 500,
        type: 'particle'
      });
    }
  };

  const setOrbitingProperties = (bubble: Bubble) => {
    if (specialMechanic.current === SpecialMechanic.ORBITING_WHEEL && orbitingCenter.current) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 100 + Math.random() * 150;
      bubble.orbitAngle = angle;
      bubble.orbitRadius = radius;
      bubble.orbitSpeed = 0.02 + Math.random() * 0.03;
    }
  };

  const saveGameState = (currentScore: number): GameSnapshot | null => {
    try {
      const snapshot: GameSnapshot = {
        grid: grid.current.map(b => ({ ...b })),
        fallingBubbles: fallingBubbles.current.map(b => ({ ...b })),
        score: currentScore,
        shotsRemaining: shotsUntilDrop.current,
        comboCounter: comboCounter.current,
        ceilingOffset: ceilingOffset.current,
        shotsMissed: shotsMissed.current,
        totalShotsTaken: totalShotsTaken.current,
        consecutiveMisses: consecutiveMisses.current,
        currentBubbleColor: currentBubbleColor.current,
        nextBubbleColor: nextBubbleColor.current,
        currentBubbleShape: currentBubbleShape.current,
        nextBubbleShape: nextBubbleShape.current,
        levelColors: [...levelColors.current],
        boss: bossRef.current ? { ...bossRef.current } : null,
        projectile: projectile.current ? { ...projectile.current } : null,
        specialMechanic: specialMechanic.current,
        spikes: [...spikes.current],
        sideCannons: [...sideCannons.current],
        orbitingCenter: orbitingCenter.current ? { ...orbitingCenter.current } : null,
        windGustTimer: windGustTimer.current,
        blackHoleCenter: blackHoleCenter.current ? { ...blackHoleCenter.current } : null,
        gravityWells: [...gravityWells.current],
        colorRotatorTimer: colorRotatorTimer.current,
        teleportTimer: teleportTimer.current,
        physics: { ...physics.current },
        gridConfig: { ...gridConfig.current },
        level: level
      };
      return snapshot;
    } catch (error) {
      console.error('Failed to save game state:', error);
      return null;
    }
  };

  const restoreGameState = (snapshot: GameSnapshot) => {
    try {
      // Set flag to prevent initGame from running
      isRestoringState.current = true;

      // Restore grid
      grid.current = snapshot.grid.map(b => ({ ...b }));
      fallingBubbles.current = snapshot.fallingBubbles.map(b => ({ ...b }));

      // Restore game counters
      shotsUntilDrop.current = snapshot.shotsRemaining;
      comboCounter.current = snapshot.comboCounter;
      ceilingOffset.current = snapshot.ceilingOffset;
      shotsMissed.current = snapshot.shotsMissed;
      totalShotsTaken.current = snapshot.totalShotsTaken;
      consecutiveMisses.current = snapshot.consecutiveMisses;

      // Restore bubble colors
      currentBubbleColor.current = snapshot.currentBubbleColor;
      nextBubbleColor.current = snapshot.nextBubbleColor;
      currentBubbleShape.current = snapshot.currentBubbleShape || 'circle';
      nextBubbleShape.current = snapshot.nextBubbleShape || 'circle';
      levelColors.current = [...snapshot.levelColors];

      // Restore boss
      if (snapshot.boss) {
        bossRef.current = { ...snapshot.boss };
        setBossHp({ current: snapshot.boss.hp, max: snapshot.boss.maxHp });
      } else {
        bossRef.current = null;
        setBossHp({ current: 0, max: 0 });
      }

      // Restore projectile
      projectile.current = snapshot.projectile ? { ...snapshot.projectile } : null;

      // Restore special mechanics
      specialMechanic.current = snapshot.specialMechanic;
      spikes.current = [...snapshot.spikes];
      sideCannons.current = [...snapshot.sideCannons];
      orbitingCenter.current = snapshot.orbitingCenter ? { ...snapshot.orbitingCenter } : null;
      windGustTimer.current = snapshot.windGustTimer;
      blackHoleCenter.current = snapshot.blackHoleCenter ? { ...snapshot.blackHoleCenter } : null;
      gravityWells.current = [...snapshot.gravityWells];
      colorRotatorTimer.current = snapshot.colorRotatorTimer;
      teleportTimer.current = snapshot.teleportTimer;

      // Restore physics
      physics.current = { ...snapshot.physics };

      // Restore grid config
      gridConfig.current = { ...snapshot.gridConfig };

      // Note: Score restoration is handled in App.tsx since it manages the score state
      // The snapshot.score will be used there to set the absolute score

      // Update shots display
      onShotsUpdate(isInfiniteAmmo.current ? 999 : snapshot.shotsRemaining);

      // Clear visual effects
      particles.current = [];
      trailParticles.current = [];
      meteorParticles.current = [];
      floatingTexts.current = [];
      shockwaves.current = [];
      shakeIntensity.current = 0;
      setShowAiHint(false);
      setActiveHint(null);

      // Reset flag after a short delay to allow state to settle
      setTimeout(() => {
        isRestoringState.current = false;
      }, 100);
    } catch (error) {
      console.error('Failed to restore game state:', error);
      isRestoringState.current = false;
    }
  };

  // Expose save/restore functions via ref
  useImperativeHandle(ref, () => ({
    saveGameState,
    restoreGameState
  }), [level, onScoreUpdate, onShotsUpdate, isInfiniteAmmo]);

  const pickNextColors = (init: boolean = false) => {
    const existingColors = new Set(grid.current.filter(b => b.type === BubbleType.NORMAL).map(b => b.color));

    if (existingColors.size === 0 && !init && !bossRef.current) {
      if (grid.current.length > 0) {
        nextBubbleColor.current = levelColors.current[Math.floor(Math.random() * levelColors.current.length)];
        currentBubbleColor.current = levelColors.current[Math.floor(Math.random() * levelColors.current.length)];
        return;
      }
      nextBubbleColor.current = levelColors.current[Math.floor(Math.random() * levelColors.current.length)];
      return;
    }

    let available = levelColors.current.filter(c => existingColors.has(c));
    if (available.length === 0) available = levelColors.current;

    if (init) {
      currentBubbleColor.current = available[Math.floor(Math.random() * available.length)];
    } else {
      if (nextBubbleColor.current && !existingColors.has(nextBubbleColor.current)) {
        nextBubbleColor.current = available[Math.floor(Math.random() * available.length)];
      }
      currentBubbleColor.current = nextBubbleColor.current;
    }

    nextBubbleColor.current = available[Math.floor(Math.random() * available.length)];
  };

  const activatePowerup = (type: PowerupType) => {
    // ... (Same as original)
    if (inventory.powerups[type] > 0) {
      onConsumePowerup(type);
      soundManager.playSwap();

      questManager.track('USE_POWERUP', 1);
      if (type === 'BOMB') achievementManager.track('use_bomb');
      if (type === 'RAINBOW') achievementManager.track('use_rainbow');
      if (type === 'LIGHTNING') achievementManager.track('use_lightning');
      if (type === 'FIREBALL') achievementManager.track('use_fireball');

      if (type === 'PUSH_BACK') {
        // Remove top row bubbles before pushing ceiling up
        const topRowBubbles = grid.current.filter(b => b.r === 0);
        if (topRowBubbles.length > 0) {
          achievementManager.track('total_pops', topRowBubbles.length);
          addPops(topRowBubbles.length);

          topRowBubbles.forEach(b => {
            questManager.track('POP_COLOR', 1, { color: b.color });
            spawnParticles(b.x, b.y, b.color, {
              type: PARTICLE_TYPES.ENERGY,
              speedMultiplier: 1.5,
              sizeMultiplier: 1.3
            });
            if (b.heldItem) onEarnPowerup && onEarnPowerup(b.heldItem);

            // Trigger disappearance animation
            triggerBubbleDisappearance(b, 'powerup');

            // Remove from grid
            const idx = grid.current.indexOf(b);
            if (idx > -1) grid.current.splice(idx, 1);

            // Award score and coins for removed bubbles
            onScoreUpdate(SCORE_POP);
            onCoinUpdate(COIN_REWARD_DROP);
          });

          // Shift all remaining bubbles up by one row to maintain connectivity
          grid.current.forEach(b => {
            b.r = Math.max(0, b.r - 1);
          });

          soundManager.playPop(0.7);
          triggerShake(8);
          triggerHaptic('medium');

          // Delay ceiling adjustments until disappearance animation completes
          setTimeout(() => {
            // Row shifting already moved bubbles to top - just reset ceiling drop timer
            const baseInterval = isBossLevel ? CEILING_DROP_INTERVAL_BOSS : CEILING_DROP_INTERVAL;
            shotsUntilDrop.current = baseInterval;
            onShotsUpdate(baseInterval);
            spawnFloatingText(canvasSize.current.width / 2, 200, "CEILING UP!", "#3b82f6", 1.5);
            triggerShake(5);
            spawnShockwave(canvasSize.current.width / 2, 200, "#3b82f6");
          }, 500);
        } else {
          // No top row bubbles to remove, just push ceiling up
          const rowHeight = gridConfig.current.radius * Math.sqrt(3);
          ceilingOffset.current = Math.max(-100, ceilingOffset.current - rowHeight * 0.5);
          const baseInterval = isBossLevel ? CEILING_DROP_INTERVAL_BOSS : CEILING_DROP_INTERVAL;
          shotsUntilDrop.current = baseInterval;
          onShotsUpdate(baseInterval);
          spawnFloatingText(canvasSize.current.width / 2, 200, "CEILING UP!", "#3b82f6", 1.5);
          triggerShake(5);
          spawnShockwave(canvasSize.current.width / 2, 200, "#3b82f6");
        }
        return;
      }

      if (type === 'RAINBOW') {
        currentBubbleColor.current = BubbleColor.RAINBOW;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "RAINBOW!", "#a855f7", 1.2);
      } else if (type === 'BOMB') {
        currentBubbleColor.current = BubbleColor.BOMB;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "BOMB READY!", "#ef4444", 1.2);
      } else if (type === 'LIGHTNING') {
        currentBubbleColor.current = BubbleColor.LIGHTNING;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "ZEUS BOLT!", "#eab308", 1.2);
      } else if (type === 'FIREBALL') {
        currentBubbleColor.current = BubbleColor.FIREBALL;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "INFERNO!", "#f97316", 1.2);
      } else if (type === 'COLOR_MATCH') {
        currentBubbleColor.current = BubbleColor.COLOR_MATCH;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "CHAMELEON!", "#22c55e", 1.2);
      } else if (type === 'AIM_ASSIST') {
        // AIM_ASSIST extends the aim line - activate for the rest of the level
        laserSightActive.current = true;
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height - 100, "LASER SIGHT ACTIVE!", "#10b981", 1.2);
        // The actual effect is handled in the draw function via skillStats.aimLength
      }
    }
  };

  const activateHint = () => {
    // ... (Same as original)
    if (onUseHint && onUseHint()) {
      const result = calculateBestShot(
        grid.current,
        currentBubbleColor.current,
        gridConfig.current,
        canvasSize.current,
        ceilingOffset.current
      );

      if (result) {
        setActiveHint(result);
        soundManager.playWin();
        triggerHaptic('medium');
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height / 2, "OPTIMAL SHOT!", "#22d3ee", 1.5);
      } else {
        spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height / 2, "NO CLEAR SHOT", "#94a3b8", 1);
      }
    } else {
      soundManager.playClick();
      triggerShake(2);
    }
  };

  const shoot = () => {
    if (projectile.current) return;
    if (gameState !== GameState.PLAYING) return;
    if (aimAngleRef.current > 0) return;

    const startX = canvasSize.current.width / 2;
    const startY = canvasSize.current.height - gridConfig.current.radius * 3;

    const angle = aimAngleRef.current;

    // Track shot for cannon animations
    lastShotTime.current = Date.now();
    cannonRecoil.current = 1.0; // Start recoil animation
    chargingIntensity.current = 0; // Reset charging

    // Create muzzle flash particles
    const barrelLength = 60;
    const baseHeight = 35;
    const tipDistanceFromBase = baseHeight / 2 + barrelLength;
    const barrelTipX = startX + Math.cos(angle) * tipDistanceFromBase;
    const barrelTipY = startY + Math.sin(angle) * tipDistanceFromBase;

    // Muzzle flash particles
    for (let i = 0; i < 12; i++) {
      const angleOffset = (Math.random() - 0.5) * Math.PI * 0.4;
      const speed = 2 + Math.random() * 4;
      cannonParticles.current.push({
        x: barrelTipX,
        y: barrelTipY,
        vx: Math.cos(angle + angleOffset) * speed,
        vy: Math.sin(angle + angleOffset) * speed,
        life: 1.0,
        maxLife: 0.3 + Math.random() * 0.2,
        size: 2 + Math.random() * 4,
        color: `rgba(${200 + Math.random() * 55}, ${200 + Math.random() * 55}, 255, 1)`,
        type: 'flash'
      });
    }

    // Energy sparks
    for (let i = 0; i < 8; i++) {
      const angleOffset = (Math.random() - 0.5) * Math.PI * 0.6;
      const speed = 1 + Math.random() * 2;
      cannonParticles.current.push({
        x: barrelTipX,
        y: barrelTipY,
        vx: Math.cos(angle + angleOffset) * speed,
        vy: Math.sin(angle + angleOffset) * speed,
        life: 1.0,
        maxLife: 0.5 + Math.random() * 0.3,
        size: 1 + Math.random() * 2,
        color: `rgba(100, 200, 255, 1)`,
        type: 'spark'
      });
    }

    const speedMulti = skillStats.projectileSpeed;

    const vx = Math.cos(angle) * SHOOT_SPEED * speedMulti;
    const vy = Math.sin(angle) * SHOOT_SPEED * speedMulti;

    projectile.current = {
      x: startX,
      y: startY,
      vx,
      vy,
      color: currentBubbleColor.current,
      shape: undefined,
      active: true,
      banked: false,
      bounceCount: 0
    };



    setActiveHint(null);
    setShowAiHint(false);
    setIsAiming(false);
    totalShotsTaken.current++;

    soundManager.playShoot();
    triggerHaptic('light');
  };

  const getNeighbors = (r: number, c: number) => {
    // ... (Same as original)
    const directions = r % 2 === 0
      ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
      : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];

    return directions.map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
  };

  const findCluster = (startB: Bubble, matchColor: boolean, bubbles: Bubble[]) => {
    if (startB.type !== BubbleType.NORMAL && startB.color !== BubbleColor.RAINBOW) return [];

    const cluster: Bubble[] = [];
    const queue: Bubble[] = [startB];
    const visited = new Set<string>();
    visited.add(`${startB.r},${startB.c}`);
    cluster.push(startB);

    while (queue.length > 0) {
      const current = queue.shift()!;
      const neighbors = getNeighbors(current.r, current.c);

      for (const n of neighbors) {
        const neighborBubble = bubbles.find(b => b.r === n.r && b.c === n.c && b.active);
        if (neighborBubble && !visited.has(`${n.r},${n.c}`) && neighborBubble.type === BubbleType.NORMAL) {
          if (!matchColor || neighborBubble.color === current.color || current.color === BubbleColor.RAINBOW || neighborBubble.color === BubbleColor.RAINBOW) {
            visited.add(`${n.r},${n.c}`);
            queue.push(neighborBubble);
            cluster.push(neighborBubble);
          }
        }
      }
    }
    return cluster;
  };

  const executeExplosion = (center: { x: number, y: number }, radiusMulti: number, color: string) => {
    // SKILL MODIFIER: Explosion Radius
    const skillRadiusMulti = skillStats.explosionRadius;
    const radiusSq = (gridConfig.current.radius * radiusMulti * skillRadiusMulti) ** 2;
    const hitBubbles: Bubble[] = [];

    if (bossRef.current) {
      const dx = bossRef.current.x - center.x;
      const dy = bossRef.current.y - center.y;
      if (dx * dx + dy * dy < radiusSq + (bossRef.current.radius * 2) ** 2) {
        damageBoss(BOSS_CONFIG.POWERUP_DAMAGE, center.x, center.y);
      }
    }

    grid.current.forEach(b => {
      const dx = b.x - center.x;
      const dy = b.y - center.y;
      if (dx * dx + dy * dy < radiusSq) {
        hitBubbles.push(b);
      }
    });

    const count = hitBubbles.length;
    achievementManager.track('total_pops', count);
    addPops(count); // Update Skill Point Progress

    // Essence Gain Logic
    const essencePerPop = 1 * skillStats.essenceGain;
    if (count > 0) addEssence(Math.ceil(count * essencePerPop));

    hitBubbles.forEach(b => {
      questManager.track('POP_COLOR', 1, { color: b.color });
      spawnParticles(b.x, b.y, b.color, {
        type: PARTICLE_TYPES.SPARKLE,
        speedMultiplier: 0.8,
        sizeMultiplier: 1.2
      });
      if (b.heldItem) onEarnPowerup && onEarnPowerup(b.heldItem);
      const idx = grid.current.indexOf(b);
      if (idx > -1) grid.current.splice(idx, 1);
    });

    spawnShockwave(center.x, center.y, color, 200 * skillRadiusMulti);
    soundManager.playPop(0.5);
    triggerShake(15);
    triggerHaptic('heavy');
    checkFloating();

    // Check for level completion after explosion
    if (!bossRef.current && grid.current.length === 0) {
      soundManager.playWin();
      onLevelComplete();
      if (shotsMissed.current === 0) achievementManager.track('perfect_levels', 1);
      achievementManager.track('max_level', level, 'MAX');
      questManager.track('CLEAR_LEVEL', 1);
      questManager.track('WIN_UNDER_SHOTS', totalShotsTaken.current);

      const sessionMins = Math.floor((Date.now() - sessionStartTime.current) / 60000);
      achievementManager.track('session_minutes', sessionMins, 'MAX');

      for (let i = 0; i < 50; i++) {
        spawnParticles(canvasSize.current.width / 2, canvasSize.current.height / 3, COLORS[i % COLORS.length]);
      }
    }

    projectile.current = null;
    pickNextColors();
  };

  const executeColorMatch = (hitBubble: Bubble) => {
    const cluster = findCluster(hitBubble, true, grid.current);
    const targetColor = BubbleColor.RAINBOW;

    cluster.forEach(b => {
      // Trigger disappearance for old color
      // triggerBubbleDisappearance(b, 'powerup'); // REMOVED: Redundant, causes glitch because main loop also pops these


      b.color = targetColor;
      spawnParticles(b.x, b.y, "#ffffff", {
        type: PARTICLE_TYPES.GLOW,
        speedMultiplier: 0.5,
        sizeMultiplier: 1.5
      });
    });
    return BubbleColor.RAINBOW;
  };

  const executeLightning = (hitBubble: Bubble) => {
    const row = hitBubble.r;
    const targets = grid.current.filter(b => b.r === row);

    if (bossRef.current && row < 3) {
      damageBoss(BOSS_CONFIG.POWERUP_DAMAGE, bossRef.current.x, bossRef.current.y);
    }

    achievementManager.track('total_pops', targets.length);
    addPops(targets.length);

    targets.forEach(b => {
      questManager.track('POP_COLOR', 1, { color: b.color });
      spawnParticles(b.x, b.y, b.color, {
        type: PARTICLE_TYPES.ENERGY,
        speedMultiplier: 1.5,
        sizeMultiplier: 1.3
      });
      if (b.heldItem) onEarnPowerup && onEarnPowerup(b.heldItem);

      // Trigger disappearance animation for lightning powerup
      triggerBubbleDisappearance(b, 'powerup');

      const idx = grid.current.indexOf(b);
      if (idx > -1) grid.current.splice(idx, 1);
    });

    spawnShockwave(hitBubble.x, hitBubble.y, "#eab308", 300, { waveCount: 4 });
    soundManager.playPop(0.5);
    triggerShake(10);
    triggerHaptic('heavy');
    checkFloating();

    // Check for level completion after lightning strike
    if (!bossRef.current && grid.current.length === 0) {
      soundManager.playWin();
      onLevelComplete();
      if (shotsMissed.current === 0) achievementManager.track('perfect_levels', 1);
      achievementManager.track('max_level', level, 'MAX');
      questManager.track('CLEAR_LEVEL', 1);
      questManager.track('WIN_UNDER_SHOTS', totalShotsTaken.current);

      const sessionMins = Math.floor((Date.now() - sessionStartTime.current) / 60000);
      achievementManager.track('session_minutes', sessionMins, 'MAX');

      for (let i = 0; i < 50; i++) {
        spawnParticles(canvasSize.current.width / 2, canvasSize.current.height / 3, COLORS[i % COLORS.length]);
      }
      return;
    }

    projectile.current = null;
    pickNextColors();
  };

  const checkFloating = () => {
    if (bossRef.current && bossRef.current.phase === BossPhase.DEFEATED) {
      grid.current.forEach(b => {
        fallingBubbles.current.push({
          ...b,
          vx: (Math.random() - 0.5) * 10,
          vy: -5 - Math.random() * 5,
          vr: (Math.random() - 0.5) * 0.5,
          rotation: 0
        });
      });
      grid.current = [];
      return;
    }

    const roots = grid.current.filter(b => b.r === 0);
    const visited = new Set<string>();
    const queue = [...roots];

    roots.forEach(b => visited.add(`${b.r},${b.c}`));

    while (queue.length > 0) {
      const current = queue.shift()!;
      const neighbors = getNeighbors(current.r, current.c);

      for (const n of neighbors) {
        const neighbor = grid.current.find(b => b.r === n.r && b.c === n.c && b.active);
        if (neighbor && !visited.has(`${n.r},${n.c}`)) {
          visited.add(`${n.r},${n.c}`);
          queue.push(neighbor);
        }
      }
    }

    const floating: Bubble[] = [];
    const attached: Bubble[] = [];

    for (const b of grid.current) {
      if (visited.has(`${b.r},${b.c}`)) {
        attached.push(b);
      } else {
        floating.push(b);
      }
    }

    grid.current = attached;

    if (floating.length > 0) {
      soundManager.playPop(1);
      spawnFloatingText(canvasSize.current.width / 2, 200, `DROP x${floating.length}!`, "#fbbf24", 1.5);
      triggerShake(5);
      triggerHaptic('medium');

      achievementManager.track('total_dropped', floating.length);
      achievementManager.track('max_drop', floating.length, 'MAX');
      addPops(floating.length); // Skill Points

      // Essence Gain on Drop
      const essenceEarned = Math.ceil(floating.length * 2 * skillStats.essenceGain);
      addEssence(essenceEarned);

      if (floating.length >= 10 && onEarnPowerup) {
        onEarnPowerup('BOMB');
        spawnFloatingText(canvasSize.current.width / 2, 250, "BOMB EARNED!", "#ef4444", 2);
        hapticsManager.medium(); // Powerup earned haptic
      }
    }

    floating.forEach(b => {
      questManager.track('POP_COLOR', 1, { color: b.color });
      if (b.heldItem && onEarnPowerup) onEarnPowerup(b.heldItem);
      fallingBubbles.current.push({
        ...b,
        vx: (Math.random() - 0.5) * 10,
        vy: -5 - Math.random() * 5,
        vr: (Math.random() - 0.5) * 0.5,
        rotation: 0
      });
      onScoreUpdate(SCORE_DROP);
      onCoinUpdate(COIN_REWARD_DROP);
    });
  };

  // Chain reaction animation system
  const chainPopEffects = useRef<{ bubbles: Bubble[], startTime: number, delay: number }[]>([]);

  // Bubble disappearance animation system
  const triggerBubbleDisappearance = (bubble: Bubble, popType: 'normal' | 'chain' | 'powerup' | 'explosion' = 'normal') => {
    const isMobile = isMobileDevice();
    const animationDuration = isMobile ? (popType === 'powerup' ? 15 : 8) : (popType === 'powerup' ? 30 : 15); // Shorter animations on mobile

    const disappearingBubble: DisappearingBubble = {
      x: bubble.x,
      y: bubble.y,
      color: bubble.color,
      rotation: bubble.rotation,
      type: bubble.type,
      heldItem: bubble.heldItem,
      r: bubble.r,
      c: bubble.c,
      scale: 1,
      alpha: 1,
      life: animationDuration,
      maxLife: animationDuration,
      popType,
      shape: bubble.shape
    };

    disappearingBubbles.current.push(disappearingBubble);
  };

  const triggerChainPop = (bubbles: Bubble[], centerX: number, centerY: number) => {
    if (bubbles.length < 2) return;

    // Store only the necessary data (positions and colors) instead of full bubble references
    const isMobile = isMobileDevice();
    const animationDelay = isMobile ? Math.floor(CHAIN_ANIMATION_DELAY * 0.6) : CHAIN_ANIMATION_DELAY; // Faster chain animations on mobile

    const chainData = {
      bubbles: bubbles.map(b => ({
        x: b.x,
        y: b.y,
        color: b.color
      })),
      startTime: Date.now(),
      delay: animationDelay
    };

    chainPopEffects.current.push(chainData);

    // Create connecting energy lines - spawn particles immediately instead of using setTimeout
    bubbles.forEach((bubble, index) => {
      if (index < bubbles.length - 1) {
        const nextBubble = bubbles[index + 1];
        const midX = (bubble.x + nextBubble.x) / 2;
        const midY = (bubble.y + nextBubble.y) / 2;

        // Energy particles along the chain - spawn immediately (reduced on mobile)
        const chainParticleCount = isMobileDevice() ? 1 : 3;
        for (let i = 0; i < chainParticleCount; i++) {
          spawnParticles(midX + (Math.random() - 0.5) * 20, midY + (Math.random() - 0.5) * 20, '#60a5fa', {
            type: PARTICLE_TYPES.ENERGY,
            speedMultiplier: 0.3,
            sizeMultiplier: 0.8
          });
        }
      }
    });
  };

  // Enhanced particle system with multiple types and better animations
  const spawnParticles = (x: number, y: number, color: string, options: {
    count?: number;
    type?: string;
    speedMultiplier?: number;
    sizeMultiplier?: number;
    chainLevel?: number;
    burst?: boolean;
  } = {}) => {
    const {
      count = PARTICLE_COUNT,
      type: typeParam = PARTICLE_TYPES.SPARKLE,
      speedMultiplier = 1,
      sizeMultiplier = 1,
      chainLevel = 0,
      burst = false
    } = options;

    // Mobile optimization: reduce particle count and life for better performance
    const isMobile = isMobileDevice();
    const mobileCount = isMobile ? Math.floor(count * 0.4) : count; // 60% reduction on mobile
    let adjustedCount = Math.max(1, mobileCount);

    let finalColor = color;

    // SANITIZE COLOR: Ensure we never pass invalid color strings to canvas
    if (finalColor === BubbleColor.RAINBOW || finalColor === 'RAINBOW') finalColor = '#a855f7'; // Purple/Rainbow
    else if (finalColor === BubbleColor.BOMB || finalColor === 'BOMB') finalColor = '#ef4444'; // Red
    else if (finalColor === BubbleColor.LIGHTNING || finalColor === 'LIGHTNING') finalColor = '#eab308'; // Yellow
    else if (finalColor === BubbleColor.FIREBALL || finalColor === 'FIREBALL') finalColor = '#f97316'; // Orange
    else if (finalColor === BubbleColor.COLOR_MATCH || finalColor === 'COLOR_MATCH') finalColor = '#22c55e'; // Green
    else if (finalColor === 'AIM_ASSIST') finalColor = '#10b981'; // Emerald
    else if (finalColor === BubbleColor.PUSH_BACK || finalColor === 'PUSH_BACK') finalColor = '#3b82f6'; // Blue
    else if (!finalColor.startsWith('#') && !finalColor.startsWith('rgb') && !finalColor.startsWith('hsl')) {
      // Fallback for any other invalid strings
      finalColor = '#ffffff';
    }

    let type = typeParam;

    // Special event handling
    if (activeEvent?.specialMechanic === 'MELT_ON_POP') {
      finalColor = Math.random() > 0.5 ? '#bae6fd' : '#ffffff';
      type = PARTICLE_TYPES.GLOW;
    }

    // Chain reaction multiplier (reduced for mobile)
    if (chainLevel > 0) {
      const chainMultiplier = isMobile ? Math.min(CHAIN_PARTICLE_MULTIPLIER * 0.7, 1.0) : CHAIN_PARTICLE_MULTIPLIER;
      adjustedCount = Math.floor(adjustedCount * (1 + chainLevel * chainMultiplier));
    }

    // Particle culling for performance - use quality settings for max particles
    const maxParticles = Math.min(quality.maxParticles, isLowQuality ? 50 : 150);
    const currentParticleCount = particles.current.length;

    if (currentParticleCount > maxParticles) {
      // Skip spawning if too many particles are already active
      return;
    }

    const finalAdjustedCount = currentParticleCount + adjustedCount > maxParticles ?
      Math.max(1, maxParticles - currentParticleCount) : adjustedCount;

    for (let i = 0; i < finalAdjustedCount; i++) {
      const angle = burst ? (i / finalAdjustedCount) * Math.PI * 2 : Math.random() * Math.PI * 2;
      const speed = (Math.random() * PARTICLE_SPEED + 2) * speedMultiplier;
      const baseLife = isMobile ? Math.floor(PARTICLE_LIFE * 0.4) + Math.random() * 5 : PARTICLE_LIFE + Math.random() * 15; // 60% shorter life on mobile

      const particle: Particle = {
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: baseLife,
        maxLife: baseLife,
        color: finalColor,
        size: (Math.random() * 5 + 3) * sizeMultiplier,
        type,
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 0.2,
        scale: 1,
        scaleSpeed: Math.random() * 0.02,
        alpha: 1,
        alphaDecay: 0.02 + Math.random() * 0.01,
        glowIntensity: Math.random() * 0.5 + 0.5,
        bounceCount: 0
      };

      // Type-specific properties
      switch (type) {
        case PARTICLE_TYPES.SPARKLE:
          particle.rotationSpeed = (Math.random() - 0.5) * 0.4;
          particle.glowIntensity = 0.8;
          break;
        case PARTICLE_TYPES.GLOW:
          particle.vx *= 0.5;
          particle.vy *= 0.5;
          particle.glowIntensity = 1.0;
          particle.alphaDecay = 0.01;
          break;
        case PARTICLE_TYPES.TRAIL:
          particle.life *= 1.5;
          particle.size *= 0.7;
          particle.alphaDecay = 0.005;
          break;
        case PARTICLE_TYPES.BURST:
          particle.vx *= 2;
          particle.vy *= 2;
          particle.life *= 0.7;
          particle.glowIntensity = 1.2;
          break;
        case PARTICLE_TYPES.ENERGY:
          particle.rotationSpeed = (Math.random() - 0.5) * 0.6;
          particle.glowIntensity = 1.5;
          particle.color = chainLevel > 0 ? '#60a5fa' : finalColor;
          break;
        case PARTICLE_TYPES.EXPLOSION:
          particle.size *= 2;
          particle.vx *= 1.5;
          particle.vy *= 1.5;
          particle.glowIntensity = 2.0;
          break;
      }

      particles.current.push(particle);
    }
  };

  const spawnFloatingText = (x: number, y: number, text: string, color: string, scale: number = 1) => {
    floatingTexts.current.push({
      id: Math.random(),
      x, y, text, color, scale,
      life: 60,
      vy: -2
    });
  };

  const handleSnap = (collidedBubble?: Bubble | null) => {
    if (!projectile.current) return;
    const p = projectile.current;

    if (bossRef.current && bossRef.current.phase !== BossPhase.DEFEATED) {
      const d = Math.sqrt((p.x - bossRef.current.x) ** 2 + (p.y - bossRef.current.y) ** 2);
      if (d < bossRef.current.radius + gridConfig.current.radius) {
        const damage = (p.color === BubbleColor.BOMB || p.color === BubbleColor.FIREBALL) ? BOSS_CONFIG.POWERUP_DAMAGE : BOSS_CONFIG.HIT_DAMAGE;
        damageBoss(damage, p.x, p.y);
        spawnParticles(p.x, p.y, p.color, {
          type: PARTICLE_TYPES.EXPLOSION,
          speedMultiplier: 1.2,
          sizeMultiplier: 2.0
        });
        projectile.current = null;
        return;
      }
    }

    if (p.color === BubbleColor.FIREBALL) {
      executeExplosion({ x: p.x, y: p.y }, 5, "#f97316");
      return;
    }

    let targetR = 0;
    let targetC = 0;

    if (collidedBubble) {
      const neighbors = getNeighbors(collidedBubble.r, collidedBubble.c);
      let bestDist = Infinity;
      let bestNeighbor = null;

      for (const n of neighbors) {
        if (n.r < 0) continue;
        if (n.c < 0 || n.c >= (GRID_COLS - (n.r % 2))) continue;

        const isOccupied = grid.current.some(b => b.r === n.r && b.c === n.c);
        if (isOccupied) continue;

        const coords = getPixelCoords(n.r, n.c);
        const d = (coords.x - p.x) ** 2 + (coords.y - p.y) ** 2;

        if (d < bestDist) {
          bestDist = d;
          bestNeighbor = n;
        }
      }

      if (bestNeighbor) {
        targetR = bestNeighbor.r;
        targetC = bestNeighbor.c;
      } else {
        const hex = getHexCoords(p.x, p.y);
        targetR = Math.max(0, hex.r);
        targetC = hex.c;
      }

    } else {
      // Wall hit: find nearest available position near projectile impact
      const initialHex = getHexCoords(p.x, p.y);
      let foundPosition = false;
      let bestR = initialHex.r;
      let bestC = initialHex.c;
      let minDistance = Infinity;

      // Search in spiral pattern: start from initial position, expand outward
      const maxSearchRadius = 5; // Limit search to avoid performance issues

      for (let radius = 0; radius <= maxSearchRadius; radius++) {
        if (foundPosition) break;

        // Check positions in expanding square around initial hex
        for (let dr = -radius; dr <= radius; dr++) {
          if (foundPosition) break;

          for (let dc = -radius; dc <= radius; dc++) {
            // Skip inner positions (already checked in previous iterations)
            if (Math.abs(dr) < radius && Math.abs(dc) < radius) continue;

            const testR = initialHex.r + dr;
            const testC = initialHex.c + dc;

            // Check bounds
            if (testR < 0) continue;
            const maxCols = GRID_COLS - (testR % 2);
            if (testC < 0 || testC >= maxCols) continue;

            // Check if position is occupied
            const isOccupied = grid.current.some(b => b.r === testR && b.c === testC);
            if (!isOccupied) {
              // Calculate distance from projectile position to this grid position
              const { x: gridX, y: gridY } = getPixelCoords(testR, testC);
              const distance = Math.sqrt((gridX - p.x) ** 2 + (gridY - p.y) ** 2);


              if (distance < minDistance) {
                minDistance = distance;
                bestR = testR;
                bestC = testC;
                foundPosition = true;
              }
            }
          }
        }
      }

      if (foundPosition) {
        targetR = bestR;
        targetC = bestC;
      } else {
        // No available position found, remove projectile
        projectile.current = null;
        return;
      }
    }

    const { x, y } = getPixelCoords(targetR, targetC);

    if (p.color === BubbleColor.BOMB) {
      executeExplosion({ x, y }, 6, "#ef4444");
      return;
    }

    if (p.color === BubbleColor.LIGHTNING) {
      const dummyBubble: Bubble = { r: targetR, c: targetC, x, y, color: BubbleColor.LIGHTNING, active: true };
      executeLightning(dummyBubble);
      return;
    }

    let finalColor = p.color;

    if (p.color === BubbleColor.COLOR_MATCH && collidedBubble) {
      executeColorMatch(collidedBubble);
      finalColor = BubbleColor.RAINBOW;
    } else if (p.color === BubbleColor.COLOR_MATCH && !collidedBubble) {
      finalColor = BubbleColor.RAINBOW;
    }

    const newBubble: Bubble = {
      r: targetR, c: targetC, x, y,
      color: finalColor,
      active: true,
      type: BubbleType.NORMAL,
      currentSize: gridConfig.current.radius,
      shape: undefined
    };

    // Set orbiting properties if applicable
    setOrbitingProperties(newBubble);



    grid.current.push(newBubble);
    projectile.current = null;

    const cluster = findCluster(newBubble, true, grid.current);

    if (cluster.length >= MATCH_MIN || finalColor === BubbleColor.RAINBOW) {
      comboCounter.current++;
      // SKILL MODIFIER: Combo Multiplier
      const comboBonus = comboCounter.current > 1 ? comboCounter.current * 100 * skillStats.comboMultiplier : 0;

      consecutiveMisses.current = 0;
      setShowAiHint(false);

      achievementManager.track('best_combo', comboCounter.current, 'MAX');
      achievementManager.track('total_pops', cluster.length);
      addPops(cluster.length);
      questManager.track('COMBO', 1);

      // Essence Gain from Pops
      const essenceEarned = Math.ceil(cluster.length * skillStats.essenceGain);
      addEssence(essenceEarned);

      if (comboCounter.current >= 3) {
        questManager.track('PERFECT_AIM', 1);
      }

      soundManager.playPop(Math.min(2, comboCounter.current * 0.2));
      triggerHaptic('light');

      if (comboCounter.current > 1) {
        spawnFloatingText(x, y - 40, `COMBO x${comboCounter.current}!`, "#e879f9", 1.2);
        triggerShake(2 * comboCounter.current);

        if (comboCounter.current === 7 && onEarnPowerup) {
          onEarnPowerup('FIREBALL');
          spawnFloatingText(x, y - 80, `INFERNO UNLOCKED!`, "#f97316", 1.5);
          soundManager.playWin();
          hapticsManager.medium(); // Combo milestone haptic
        } else if (comboCounter.current === 5 && onEarnPowerup) {
          onEarnPowerup('RAINBOW');
          spawnFloatingText(x, y - 80, `EARNED RAINBOW!`, "#22c55e", 1.5);
          hapticsManager.medium(); // Combo milestone haptic
        }
      }

      // Enhanced shockwave and particles for chain reactions
      const chainLevel = comboCounter.current;
      spawnShockwave(x, y, "white", 150, { chainLevel });

      // CHAIN_BOMBS: Check for bomb bubbles in cluster
      const bombBubbles: Bubble[] = [];
      if (specialMechanic.current === SpecialMechanic.CHAIN_BOMBS) {
        cluster.forEach(b => {
          if (b.isBomb) {
            bombBubbles.push(b);
          }
        });
      }

      // Trigger chain reaction visual effects BEFORE removing bubbles
      // This ensures the chain effect has the correct bubble data
      if (cluster.length >= 4) {
        triggerChainPop(cluster, x, y);
      }

      const quantumLinkedBubbles: Bubble[] = [];

      cluster.forEach((b, index) => {
        // Enhanced particles with chain effects
        const particleOptions = {
          type: chainLevel > 1 ? PARTICLE_TYPES.ENERGY : PARTICLE_TYPES.SPARKLE,
          chainLevel: Math.min(chainLevel, 3),
          speedMultiplier: 0.8 + Math.random() * 0.4,
          sizeMultiplier: 1 + chainLevel * 0.2
        };

        spawnParticles(b.x, b.y, b.color === BubbleColor.RAINBOW ? '#fff' : b.color, particleOptions);

        questManager.track('POP_COLOR', 1, { color: b.color });

        if (b.heldItem && onEarnPowerup) onEarnPowerup(b.heldItem);

        // Trigger bubble disappearance animation instead of immediate removal
        const popType = chainLevel > 1 ? 'chain' :
          (b.color === BubbleColor.BOMB || b.color === BubbleColor.LIGHTNING || b.color === BubbleColor.FIREBALL) ? 'powerup' : 'normal';
        triggerBubbleDisappearance(b, popType);

        // Remove from grid immediately (disappearance animation handles visual)
        const idx = grid.current.indexOf(b);
        if (idx > -1) grid.current.splice(idx, 1);
      });

      // Pop quantum-linked bubbles


      // Update score for quantum-linked bubbles


      // CHAIN_EXPLOSIONS: Trigger explosions when chains pop
      if (specialMechanic.current === SpecialMechanic.CHAIN_EXPLOSIONS && cluster.length >= 5) {
        executeExplosion({ x, y }, cluster.length / 2, "#f97316");
      }

      // MELT_ON_POP: Melt adjacent bubbles when popping
      if (activeEvent?.specialMechanic === 'MELT_ON_POP') {
        const meltedBubbles: Bubble[] = [];
        const processedPositions = new Set<string>();

        // Get all neighbors of popped bubbles
        cluster.forEach(poppedBubble => {
          const neighbors = getNeighbors(poppedBubble.r, poppedBubble.c);
          neighbors.forEach(neighbor => {
            const key = `${neighbor.r},${neighbor.c}`;
            if (processedPositions.has(key)) return;

            // Find the bubble at this position
            const neighborBubble = grid.current.find(b =>
              b.r === neighbor.r && b.c === neighbor.c &&
              !cluster.includes(b) // Don't melt bubbles that are already being popped
            );

            if (neighborBubble) {
              processedPositions.add(key);
              meltedBubbles.push(neighborBubble);
            }
          });
        });

        // Apply melting effect to adjacent bubbles
        meltedBubbles.forEach(meltedBubble => {
          // Add melting animation (reduce size over time)
          if (!meltedBubble.currentSize) meltedBubble.currentSize = 1;
          meltedBubble.growthRate = -0.05; // Shrink over time

          // Schedule removal after melting animation
          setTimeout(() => {
            const idx = grid.current.indexOf(meltedBubble);
            if (idx > -1) {
              // Spawn melt particles
              spawnParticles(meltedBubble.x, meltedBubble.y, meltedBubble.color, {
                type: PARTICLE_TYPES.SPARKLE,
                count: 8,
                speedMultiplier: 0.5,
                sizeMultiplier: 0.8
              });
              grid.current.splice(idx, 1);
            }
          }, 500); // Remove after 500ms melting animation
        });
      }

      // LOVE_BLAST: Spawn hearts and bonus effects when popping
      if (activeEvent?.specialMechanic === 'LOVE_BLAST') {
        // Spawn heart particles for each popped bubble
        cluster.forEach(poppedBubble => {
          spawnParticles(poppedBubble.x, poppedBubble.y, '#ff69b4', {
            type: PARTICLE_TYPES.HEART,
            count: 3 + Math.floor(Math.random() * 3), // 3-5 hearts per bubble
            speedMultiplier: 0.8,
            sizeMultiplier: 1.2
          });
        });

        // Bonus coin multiplier for love blast
        const loveBonus = cluster.length * 5; // 5 extra coins per bubble
        onCoinUpdate(loveBonus);
        spawnFloatingText(x, y - 60, `💖 +${loveBonus}`, "#ff69b4", 1.5);
      }



      // CHAIN_BOMBS: Explode bomb bubbles
      bombBubbles.forEach(bomb => {
        executeExplosion({ x: bomb.x, y: bomb.y }, 4, "#ef4444");
      });

      // Boss damage from popping bubbles
      if (bossRef.current && bossRef.current.phase !== BossPhase.DEFEATED) {
        const damage = cluster.length * BOSS_CONFIG.HIT_DAMAGE;
        damageBoss(damage, x, y);
      }

      let score = (cluster.length * 10) + comboBonus;

      onScoreUpdate(score);
      questManager.track('SCORE', score);
      spawnFloatingText(x, y, `+${score}`, "#fff");

      checkFloating();
    } else {
      // COMBO WINDOW Logic: If user has skills, maybe combo doesn't reset instantly?
      // (Simplified for now: resets on miss)
      comboCounter.current = 0;
      shotsMissed.current++;
      soundManager.playClick();



      if (!isInfiniteAmmo.current) {
        shotsUntilDrop.current--;
      }

      consecutiveMisses.current++;
      // Auto-suggest hint after 3-4 misses (using threshold)
      if (consecutiveMisses.current >= AI_HINT_THRESHOLD) {
        setShowAiHint(true);
        // Auto-trigger hint if player has hints available
        if (inventory.hints > 0 && !activeHint) {
          setTimeout(() => {
            if (onUseHint && onUseHint()) {
              const result = calculateBestShot(
                grid.current,
                currentBubbleColor.current,
                gridConfig.current,
                canvasSize.current,
                ceilingOffset.current
              );

              if (result) {
                setActiveHint(result);
                soundManager.playWin();
                triggerHaptic('medium');
                spawnFloatingText(canvasSize.current.width / 2, canvasSize.current.height / 2, "HINT ACTIVATED!", "#22d3ee", 1.5);
              }
            }
          }, 500); // Small delay to let player see the suggestion
        }
      }



      onShotsUpdate(shotsUntilDrop.current);
      if (shotsUntilDrop.current <= 0) {
        dropCeiling();

        let dropInterval = isBossLevel ? CEILING_DROP_INTERVAL_BOSS : CEILING_DROP_INTERVAL;


        shotsUntilDrop.current = dropInterval;
        onShotsUpdate(dropInterval);
        triggerShake(5);
      }
    }

    // Check Win/Loss ... (Fixed to check all bubble types, not just NORMAL)
    if (!bossRef.current && grid.current.length === 0) {
      soundManager.playWin();
      hapticsManager.success(); // Level complete success haptic
      onLevelComplete();
      if (shotsMissed.current === 0) achievementManager.track('perfect_levels', 1);
      achievementManager.track('max_level', level, 'MAX');
      questManager.track('CLEAR_LEVEL', 1);
      questManager.track('WIN_UNDER_SHOTS', totalShotsTaken.current);

      const sessionMins = Math.floor((Date.now() - sessionStartTime.current) / 60000);
      achievementManager.track('session_minutes', sessionMins, 'MAX');

      for (let i = 0; i < 50; i++) {
        spawnParticles(canvasSize.current.width / 2, canvasSize.current.height / 3, COLORS[i % COLORS.length]);
      }
      return;
    }

    const limitY = canvasSize.current.height - gridConfig.current.radius * 4;
    const isGameOver = grid.current.some(b => b.y > limitY);
    if (isGameOver) {
      soundManager.playGameOver();
      triggerHaptic('heavy');
      onGameOver();
    } else {
      const dangerY = limitY - 100;
      const isClose = grid.current.some(b => b.y > dangerY);
      if (isClose) {
        achievementManager.track('close_calls', 1);
      }
      pickNextColors();
    }
  };

  // ... dropCeiling (Unchanged) ...
  const dropCeiling = () => {
    grid.current.forEach(b => b.r += 1);

    const limitY = canvasSize.current.height - gridConfig.current.radius * 4;
    grid.current.forEach(b => {
      const { y } = getPixelCoords(b.r, b.c);
      b.y = y;
    });

    if (grid.current.some(b => b.y > limitY)) {
      soundManager.playGameOver();
      onGameOver();
      return;
    }

    const existingColors = Array.from(new Set(grid.current.filter(b => b.type === BubbleType.NORMAL).map(b => b.color)));
    const colorsToUse = existingColors.length > 0 ? existingColors : levelColors.current.slice(0, 3);

    for (let c = 0; c < GRID_COLS; c++) {
      const color = colorsToUse[Math.floor(Math.random() * colorsToUse.length)];
      const { x, y } = getPixelCoords(0, c);
      const newBubble: Bubble = {
        r: 0, c, x, y, color, active: true, type: BubbleType.NORMAL,
        shape: undefined
      };

      // Set orbiting properties if applicable
      setOrbitingProperties(newBubble);

      grid.current.push(newBubble);
    }
    spawnFloatingText(canvasSize.current.width / 2, 100, "DANGER!", "#ef4444", 1.5);
    hapticsManager.warning(); // Ceiling drop warning haptic
  };

  // ... Update Loop ...
  const update = () => {
    if (gameState !== GameState.PLAYING && gameState !== GameState.LEVEL_COMPLETE) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    const height = canvas.height;
    const rad = gridConfig.current.radius;



    const speedMulti = gameSpeedMultiplier.current;









    if (bossRef.current) updateBoss();

    if (shakeIntensity.current > 0) {
      shakeIntensity.current *= 0.9;
      if (shakeIntensity.current < 0.5) shakeIntensity.current = 0;
    }

    // Update parallax background layers
    parallaxLayers.current.distant.forEach(updateNebulaCloud);
    updateParallaxParticles(parallaxLayers.current.midground, 0.2);
    updateParallaxParticles(parallaxLayers.current.foreground, 0.5);

    // Update legacy bgParticles for compatibility
    bgParticles.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;
    });

    if (physics.current.meteorChance > 0 && Math.random() < physics.current.meteorChance) {
      const x = Math.random() * width;
      meteorParticles.current.push({
        x, y: -20,
        vx: (Math.random() - 0.5) * 4,
        vy: Math.random() * 5 + 5,
        life: 100,
        color: '#ef4444',
        size: Math.random() * 10 + 5
      });
    }

    // ... Meteor Processing (Unchanged) ...
    for (let i = meteorParticles.current.length - 1; i >= 0; i--) {
      const m = meteorParticles.current[i];
      m.x += m.vx;
      m.y += m.vy;

      let hit = false;
      for (const b of grid.current) {
        const dx = b.x - m.x;
        const dy = b.y - m.y;
        if (dx * dx + dy * dy < (rad + m.size) ** 2) {
          spawnParticles(b.x, b.y, b.color);
          const idx = grid.current.indexOf(b);
          if (idx > -1) grid.current.splice(idx, 1);
          hit = true;
          break;
        }
      }

      if (m.y > height || hit) {
        if (hit) spawnShockwave(m.x, m.y, '#ef4444', 50);
        meteorParticles.current.splice(i, 1);
      }
    }

    // ... BG Particles (Unchanged) ...
    bgParticles.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;

      if (themeConfig.current.particle === 'snow') {
        p.y += 1;
        p.x += Math.sin(p.y * 0.05) * 0.5;
      } else if (themeConfig.current.particle === 'ember' || themeConfig.current.particle === 'ghost') {
        p.y -= 1;
        p.x += Math.sin(p.y * 0.1) * 0.5;
      } else if (themeConfig.current.particle === 'drop') {
        p.y += 2;
      }

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;
    });

    if (projectile.current) {
      const p = projectile.current;

      if (physics.current.windX !== 0) {
        p.vx += physics.current.windX * speedMulti;
      }





      p.x += p.vx * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
      p.y += p.vy * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS

      // Only spawn trail particles if quality allows
      if (quality.enableTrailParticles) {
        trailParticles.current.push({
          x: p.x, y: p.y,
          vx: (Math.random() - 0.5) * 2,
          vy: (Math.random() - 0.5) * 2,
          life: 10,
          color: p.color,
          size: 3
        });
      }

      const isWrap = false;
      const isStickyWalls = false;
      const isMultiBounce = false;
      const maxBounces = isMultiBounce ? 20 : 20;

      if (isWrap) {
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
      } else {
        if (p.x < rad || p.x > width - rad) {
          if (isStickyWalls) {
            // Sticky walls: projectile sticks to wall
            handleSnap(null);
            return;
          } else {
            // Normal bounce or multi-bounce
            const bounceCount = (p.bounceCount || 0) + 1;
            if (bounceCount > maxBounces) {
              // Max bounces reached, stick to wall
              handleSnap(null);
              return;
            } else {
              p.bounceCount = bounceCount;
              p.vx *= -1;
              p.x = Math.max(rad, Math.min(width - rad, p.x));
              p.banked = true;
              triggerHaptic('light'); // Wall bounce feedback
            }
          }
        }
      }

      let hitBubble: Bubble | null = null;
      // SKILL MODIFIER: Hitbox Radius
      const collisionRad = (rad * 2 - 6) * skillStats.hitboxRadius;
      let minCollDist = collisionRad ** 2;

      if (p.color === BubbleColor.FIREBALL) {
        minCollDist = (rad * 1.5) ** 2;
      }

      if (bossRef.current && bossRef.current.phase !== BossPhase.DEFEATED) {
        const d = (p.x - bossRef.current.x) ** 2 + (p.y - bossRef.current.y) ** 2;
        if (d < (bossRef.current.radius + rad) ** 2) {
          handleSnap(null);
        }
      }

      for (const b of grid.current) {
        const d2 = distSq(p, b);
        if (d2 < minCollDist) {
          hitBubble = b;
          break;
        }
      }

      if (hitBubble) {
        // SHIELD_BUBBLES: Require multiple hits
        if (specialMechanic.current === SpecialMechanic.SHIELD_BUBBLES && hitBubble.shieldHits !== undefined && hitBubble.maxShieldHits !== undefined) {
          hitBubble.shieldHits = (hitBubble.shieldHits || 0) + 1;
          if (hitBubble.shieldHits < hitBubble.maxShieldHits) {
            spawnParticles(p.x, p.y, '#3b82f6');
            projectile.current = null;
            pickNextColors();
            return;
          }
        }
        handleSnap(hitBubble);
      } else if (p.y < rad + ceilingOffset.current) {
        handleSnap(null);
      }
    }

    // ... Falling Bubbles (Unchanged) ...
    for (let i = fallingBubbles.current.length - 1; i >= 0; i--) {
      const b = fallingBubbles.current[i];
      if (b.vx !== undefined && b.vy !== undefined) {
        b.vy += physics.current.gravity * speedMulti * deltaTime.current * 60; // Gravity normalized
        b.x += b.vx * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
        b.y += b.vy * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS

        // Air resistance (drag) - always apply to ensure they eventually stop
        b.vx *= Math.pow(0.995, deltaTime.current * 60);

        b.rotation = (b.rotation || 0) + (b.vr || 0) * speedMulti * deltaTime.current * 60; // Rotation normalized

        if (b.x < rad || b.x > width - rad) {
          b.vx *= -1;
          b.x = Math.max(rad, Math.min(width - rad, b.x));
        }

        if (b.y > height - rad) {
          b.y = height - rad;
          b.vy *= -physics.current.bounceDamping;
          b.vx *= physics.current.friction;
          b.vr! *= physics.current.friction;

          if (Math.abs(b.vy) < 1 && Math.abs(b.vx) < 0.1) {
            spawnFloatingText(b.x, b.y, "🪙", "#ffd700", 0.8);
            fallingBubbles.current.splice(i, 1);
          }
        }
      }
    }

    // Enhanced particle updates with advanced animations
    for (let i = particles.current.length - 1; i >= 0; i--) {
      const p = particles.current[i];

      // Position updates
      p.x += p.vx * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
      p.y += p.vy * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS

      // Gravity and physics
      if (p.type !== PARTICLE_TYPES.GLOW && p.type !== PARTICLE_TYPES.SPARKLE) {
        p.vy += 0.1 * speedMulti * deltaTime.current * 60; // Gravity normalized
      }

      // Friction
      p.vx *= Math.pow(0.98, deltaTime.current * 60); // Friction normalized
      p.vy *= Math.pow(0.98, deltaTime.current * 60); // Friction normalized

      // Enhanced animations
      p.life--;

      // Rotation
      if (p.rotation !== undefined && p.rotationSpeed !== undefined) {
        p.rotation = (p.rotation || 0) + (p.rotationSpeed || 0);
      }

      // Scaling
      if (p.scale !== undefined && p.scaleSpeed !== undefined) {
        p.scale = (p.scale || 1) + (p.scaleSpeed || 0);
      }

      // Alpha decay
      if (p.alpha !== undefined && p.alphaDecay !== undefined) {
        p.alpha = Math.max(0, (p.alpha || 1) - (p.alphaDecay || 0.02));
      }

      // Size changes based on type
      switch (p.type) {
        case PARTICLE_TYPES.SPARKLE:
          p.size *= 0.97;
          break;
        case PARTICLE_TYPES.GLOW:
          p.size *= 0.995;
          break;
        case PARTICLE_TYPES.BURST:
          p.size *= 0.92;
          break;
        case PARTICLE_TYPES.EXPLOSION:
          p.size *= 0.95;
          break;
        default:
          p.size *= 0.96;
      }

      // Trail effects
      if (p.type === PARTICLE_TYPES.TRAIL && p.trail) {
        p.trail.push({ x: p.x, y: p.y, alpha: p.alpha || 1 });
        if (p.trail.length > 10) p.trail.shift();
      }

      // Bounce effects
      if (p.bounceCount !== undefined && p.bounceCount < 2) {
        const canvasHeight = canvasSize.current.height;
        if (p.y > canvasHeight - 50 && p.vy > 0) {
          p.vy *= -0.6;
          p.bounceCount = (p.bounceCount || 0) + 1;
        }
      }

      // Remove dead particles
      if (p.life <= 0 || (p.alpha !== undefined && p.alpha <= 0)) {
        particles.current.splice(i, 1);
      }
    }

    for (let i = trailParticles.current.length - 1; i >= 0; i--) {
      const p = trailParticles.current[i];
      p.x += p.vx * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
      p.y += p.vy * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
      p.life -= deltaTime.current * 60; // Life normalized
      p.size *= Math.pow(0.9, deltaTime.current * 60); // Size decay normalized
      if (p.life <= 0) trailParticles.current.splice(i, 1);
    }

    for (let i = floatingTexts.current.length - 1; i >= 0; i--) {
      const ft = floatingTexts.current[i];
      ft.y += ft.vy * speedMulti * deltaTime.current * 60; // Normalize to 60 FPS
      ft.life -= deltaTime.current * 60; // Life normalized
      ft.scale *= Math.pow(0.99, deltaTime.current * 60); // Scale decay normalized
      if (ft.life <= 0) floatingTexts.current.splice(i, 1);
    }

    // Enhanced shockwave updates with multiple waves and effects
    for (let i = shockwaves.current.length - 1; i >= 0; i--) {
      const sw = shockwaves.current[i];

      // Handle wave delay for concentric effects
      if (sw.radius < 0) {
        sw.radius += 2 * deltaTime.current * 60; // Delayed start normalized
        continue;
      }

      // Dynamic expansion speed based on wave index
      const baseSpeed = 5 + (sw.waveIndex || 0) * 2;
      const progress = sw.radius / sw.maxRadius;
      const speedMultiplier = 1 - progress * 0.3; // Slow down as it expands
      sw.radius += baseSpeed * speedMultiplier * deltaTime.current * 60; // Normalized

      // Enhanced life decay with wave staggering
      const baseDecay = 0.05;
      const waveDelay = (sw.waveIndex || 0) * 0.01;
      sw.life -= (baseDecay + waveDelay) * deltaTime.current * 60; // Normalized

      // Remove completed shockwaves
      if (sw.life <= 0 || sw.radius >= sw.maxRadius) {
        shockwaves.current.splice(i, 1);
      }
    }

    // Process chain reaction effects
    for (let i = chainPopEffects.current.length - 1; i >= 0; i--) {
      const chain = chainPopEffects.current[i];
      const elapsed = Date.now() - chain.startTime;

      // Trigger individual bubble pops with delay
      chain.bubbles.forEach((bubble, bubbleIndex) => {
        const popTime = bubbleIndex * chain.delay;
        if (elapsed >= popTime && elapsed < popTime + chain.delay) {
          // Create burst effect for each bubble in chain
          spawnParticles(bubble.x, bubble.y, bubble.color, {
            type: PARTICLE_TYPES.BURST,
            chainLevel: Math.floor(chain.bubbles.length / 3),
            burst: true
          });

          // Screen shake for dramatic chain reactions
          if (chain.bubbles.length >= 5) {
            triggerShake(3);
          }
        }
      });

      // Remove completed chain effects
      if (elapsed >= chain.bubbles.length * chain.delay + 500) {
        chainPopEffects.current.splice(i, 1);
      }
    }

    // Update disappearing bubbles
    for (let i = disappearingBubbles.current.length - 1; i >= 0; i--) {
      const bubble = disappearingBubbles.current[i];
      bubble.life--;

      // Animate scale and alpha based on pop type
      const progress = 1 - (bubble.life / bubble.maxLife);

      switch (bubble.popType) {
        case 'chain':
          // Fast shrink with rotation
          bubble.scale = Math.max(0.1, 1 - progress * 2);
          bubble.alpha = Math.max(0, 1 - progress * 1.5);
          bubble.rotation = (bubble.rotation || 0) + 0.3;
          break;
        case 'powerup':
          // Glow and expand before shrinking
          if (progress < 0.3) {
            bubble.scale = 1 + progress * 2;
            bubble.alpha = 1;
          } else {
            bubble.scale = Math.max(0.1, 2.6 - progress * 3);
            bubble.alpha = Math.max(0, 1 - (progress - 0.3) * 2);
          }
          break;
        case 'explosion':
          // Burst outward then fade
          bubble.scale = 1 + progress * 3;
          bubble.alpha = Math.max(0, 1 - progress * 2);
          bubble.rotation = (bubble.rotation || 0) + 0.5;
          break;
        default: // 'normal'
          // Gentle shrink and fade
          bubble.scale = Math.max(0.1, 1 - progress);
          bubble.alpha = Math.max(0, 1 - progress * 1.2);
      }

      // Remove completed animations
      if (bubble.life <= 0) {
        disappearingBubbles.current.splice(i, 1);
      }
    }

    // Special Mechanics Updates
    const now = Date.now();

    // SPIKES: Check projectile collision with spikes
    if (specialMechanic.current === SpecialMechanic.SPIKES && projectile.current) {
      const p = projectile.current;
      for (const spike of spikes.current) {
        const dx = p.x - spike.x;
        const dy = p.y - spike.y;
        if (dx * dx + dy * dy < (rad * 2) ** 2) {
          // Flip color
          const colors = levelColors.current;
          const currentIdx = colors.indexOf(p.color);
          if (currentIdx >= 0) {
            p.color = colors[(currentIdx + 1) % colors.length];
          }
          spawnParticles(spike.x, spike.y, '#ff6b81');
        }
      }
    }

    // SIDE_CANNONS: Auto-shoot every 5 seconds
    if (specialMechanic.current === SpecialMechanic.SIDE_CANNONS) {
      for (const cannon of sideCannons.current) {
        if (now - cannon.lastShot > 5000) {
          cannon.lastShot = now;
          const targetBubble = grid.current[Math.floor(Math.random() * grid.current.length)];
          if (targetBubble) {
            const angle = Math.atan2(targetBubble.y - (cannon.side === 'left' ? 0 : width), targetBubble.x - (cannon.side === 'left' ? 0 : width));
            const vx = Math.cos(angle) * SHOOT_SPEED;
            const vy = Math.sin(angle) * SHOOT_SPEED;
            const color = levelColors.current[Math.floor(Math.random() * levelColors.current.length)];
            const autoProjectile = {
              x: cannon.side === 'left' ? rad : width - rad,
              y: height - rad * 3,
              vx, vy, color,
              active: true,
              banked: false
            };
            // Simulate auto-shot (simplified - could add to a separate auto-projectiles array)
            setTimeout(() => {
              if (grid.current.includes(targetBubble)) {
                executeExplosion({ x: targetBubble.x, y: targetBubble.y }, 3, color);
              }
            }, 1000);
          }
        }
      }
    }

    // ORBITING_WHEEL: Update bubble positions
    if (specialMechanic.current === SpecialMechanic.ORBITING_WHEEL && orbitingCenter.current) {
      grid.current.forEach(b => {
        if (b.orbitAngle !== undefined && b.orbitRadius !== undefined && b.orbitSpeed !== undefined) {
          b.orbitAngle += b.orbitSpeed;
          const center = orbitingCenter.current!;
          b.x = center.x + Math.cos(b.orbitAngle) * b.orbitRadius;
          b.y = center.y + Math.sin(b.orbitAngle) * b.orbitRadius;
        }
      });
    }

    // WIND_GUSTS: Apply random horizontal forces
    if (specialMechanic.current === SpecialMechanic.WIND_GUSTS) {
      windGustTimer.current += deltaTime.current * 1000; // Convert to milliseconds
      if (windGustTimer.current > 3000) {
        windGustTimer.current = 0;
        const gustForce = (Math.random() - 0.5) * 2;
        grid.current.forEach(b => {
          if (b.vx === undefined) b.vx = 0;
          b.vx += gustForce;
        });
      }
      // Apply wind to bubbles
      grid.current.forEach(b => {
        if (b.vx !== undefined) {
          b.x += b.vx * 0.1;
          b.vx *= 0.95; // Damping
        }
      });
    }

    // BLACK_HOLE: Pull bubbles toward center
    if (specialMechanic.current === SpecialMechanic.BLACK_HOLE && blackHoleCenter.current) {
      const center = blackHoleCenter.current;
      const pullStrength = 0.3;
      const destructionRadius = 25; // Destroy bubbles within 25px of center

      // Pull bubbles toward center and destroy those that reach the center
      for (let i = grid.current.length - 1; i >= 0; i--) {
        const b = grid.current[i];
        const dx = center.x - b.x;
        const dy = center.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0 && dist < 300) {
          const force = pullStrength / (dist / 100);
          if (b.vx === undefined) b.vx = 0;
          if (b.vy === undefined) b.vy = 0;
          b.vx += (dx / dist) * force;
          b.vy += (dy / dist) * force;
          b.x += b.vx * 0.1;
          b.y += b.vy * 0.1;
          b.vx *= 0.95;
          b.vy *= 0.95;

          // Destroy bubbles that reach the destruction radius
          if (dist <= destructionRadius) {
            grid.current.splice(i, 1);
            spawnParticles(b.x, b.y, b.color);
            executeExplosion({ x: b.x, y: b.y }, 2, b.color);
          }
        }
      }
    }

    // GRAVITY_WELLS: Apply gravitational pull
    if (specialMechanic.current === SpecialMechanic.GRAVITY_WELLS) {
      grid.current.forEach(b => {
        gravityWells.current.forEach(well => {
          const dx = well.x - b.x;
          const dy = well.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0 && dist < 200) {
            const force = well.strength / (dist / 50);
            if (b.vx === undefined) b.vx = 0;
            if (b.vy === undefined) b.vy = 0;
            b.vx += (dx / dist) * force * 0.1;
            b.vy += (dy / dist) * force * 0.1;
          }
        });
        if (b.vx !== undefined) {
          b.x += b.vx * 0.1;
          b.y += (b.vy || 0) * 0.1;
          b.vx *= 0.98;
          if (b.vy !== undefined) b.vy *= 0.98;
        }
      });
    }

    // COLOR_ROTATORS: Cycle colors over time
    if (specialMechanic.current === SpecialMechanic.COLOR_ROTATORS) {
      colorRotatorTimer.current += deltaTime.current * 1000; // Convert to milliseconds
      if (colorRotatorTimer.current > 2000) {
        colorRotatorTimer.current = 0;
        grid.current.forEach(b => {
          if (b.type === BubbleType.NORMAL) {
            const colors = levelColors.current;
            const currentIdx = colors.indexOf(b.color);
            if (currentIdx >= 0) {
              b.color = colors[(currentIdx + 1) % colors.length];
            }
          }
        });
      }
    }

    // TELEPORTING_BUBBLES: Randomly reposition
    if (specialMechanic.current === SpecialMechanic.TELEPORTING_BUBBLES) {
      teleportTimer.current += deltaTime.current * 1000; // Convert to milliseconds
      if (teleportTimer.current > 4000) {
        teleportTimer.current = 0;
        const bubbleToTeleport = grid.current[Math.floor(Math.random() * grid.current.length)];
        if (bubbleToTeleport) {
          const newR = Math.floor(Math.random() * 10);
          const newC = Math.floor(Math.random() * (GRID_COLS - (newR % 2)));
          const { x, y } = getPixelCoords(newR, newC);
          if (!grid.current.some(b => b.r === newR && b.c === newC)) {
            bubbleToTeleport.r = newR;
            bubbleToTeleport.c = newC;
            bubbleToTeleport.x = x;
            bubbleToTeleport.y = y;
            spawnParticles(bubbleToTeleport.x, bubbleToTeleport.y, '#a855f7');
          }
        }
      }
    }

    // GROWING_BUBBLES: Increase size over time
    if (specialMechanic.current === SpecialMechanic.GROWING_BUBBLES) {
      grid.current.forEach(b => {
        if (b.growthRate && b.currentSize) {
          b.currentSize += b.growthRate;
          if (b.currentSize > rad * 1.5) {
            // Pop when too large
            spawnParticles(b.x, b.y, b.color);
            const idx = grid.current.indexOf(b);
            if (idx > -1) grid.current.splice(idx, 1);
          }
        }
      });
    }
  };

  // Draw glossy black bubble shooter cannon with 3D-style rendering
  const drawGlossyCannon = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angle: number
  ) => {
    const time = Date.now() * 0.001;
    const glowPulse = 0.8 + Math.sin(time * 2) * 0.2;

    // Update animation states
    const now = Date.now();
    const timeSinceShot = (now - lastShotTime.current) / 1000;

    // Update recoil (decay over 0.2 seconds)
    if (cannonRecoil.current > 0) {
      cannonRecoil.current = Math.max(0, cannonRecoil.current - 0.05);
    }

    // Update charging intensity when aiming
    if (isAiming && !projectile.current) {
      chargingIntensity.current = Math.min(1.0, chargingIntensity.current + 0.03);
    } else {
      chargingIntensity.current = Math.max(0, chargingIntensity.current - 0.05);
    }

    // Smooth rotation interpolation (for future use)
    const smoothAngle = angle; // Can add interpolation here if needed

    // Update and draw particles
    cannonParticles.current = cannonParticles.current.filter(p => {
      p.life -= 0.016; // ~60fps
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95; // Friction
      p.vy *= 0.95;
      return p.life > 0;
    });

    // Add idle steam particles occasionally
    if (Math.random() < 0.02 && !projectile.current) {
      const barrelLength = 60;
      const baseHeight = 35;
      const tipDistanceFromBase = baseHeight / 2 + barrelLength;
      const barrelTipX = x + Math.cos(angle) * tipDistanceFromBase;
      const barrelTipY = y + Math.sin(angle) * tipDistanceFromBase;
      cannonParticles.current.push({
        x: barrelTipX + (Math.random() - 0.5) * 10,
        y: barrelTipY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.5 - Math.random() * 0.5,
        life: 1.0,
        maxLife: 1.0 + Math.random() * 1.0,
        size: 1 + Math.random() * 2,
        color: `rgba(150, 150, 150, ${0.3 + Math.random() * 0.3})`,
        type: 'steam'
      });
    }

    ctx.save();
    ctx.translate(x, y);

    // Cannon dimensions
    const baseWidth = 50;
    const baseHeight = 35;
    const barrelLength = 60;
    const barrelStartWidth = 25;
    const barrelEndWidth = 20;

    // Helper function for rounded rectangle
    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // 1. Enhanced multi-layered shadow beneath cannon with directional lighting
    ctx.save();
    ctx.translate(0, baseHeight / 2 + 5);
    // Main shadow
    const shadowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseWidth * 1.5);
    shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
    shadowGrad.addColorStop(0.5, 'rgba(0, 0, 0, 0.2)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, baseWidth * 1.5, baseWidth * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Secondary shadow layer for depth
    const shadowGrad2 = ctx.createRadialGradient(-baseWidth * 0.3, 0, 0, -baseWidth * 0.3, 0, baseWidth * 0.8);
    shadowGrad2.addColorStop(0, 'rgba(0, 0, 0, 0.2)');
    shadowGrad2.addColorStop(1, 'transparent');
    ctx.fillStyle = shadowGrad2;
    ctx.beginPath();
    ctx.ellipse(0, 0, baseWidth * 1.2, baseWidth * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Mounting hardware/brackets between base and barrel
    ctx.save();
    ctx.translate(0, -baseHeight / 2);
    const bracketWidth = 8;
    const bracketHeight = 6;
    // Left bracket
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(-baseWidth * 0.3 - bracketWidth / 2, -bracketHeight / 2, bracketWidth, bracketHeight);
    // Right bracket
    ctx.fillRect(baseWidth * 0.3 - bracketWidth / 2, -bracketHeight / 2, bracketWidth, bracketHeight);
    // Bracket highlights
    ctx.fillStyle = 'rgba(150, 150, 150, 0.4)';
    ctx.fillRect(-baseWidth * 0.3 - bracketWidth / 2, -bracketHeight / 2, bracketWidth, 1);
    ctx.fillRect(baseWidth * 0.3 - bracketWidth / 2, -bracketHeight / 2, bracketWidth, 1);
    ctx.restore();

    // 4. Enhanced Cannon Barrel with segmented sections and cooling fins
    ctx.save();
    ctx.translate(0, -baseHeight / 2);
    // Apply recoil offset
    const recoilOffset = -cannonRecoil.current * 3;
    ctx.translate(recoilOffset * Math.cos(angle), recoilOffset * Math.sin(angle));
    ctx.rotate(smoothAngle);

    // Barrel main body with enhanced metallic gradient
    const barrelGrad = ctx.createLinearGradient(0, 0, barrelLength, 0);
    barrelGrad.addColorStop(0, '#0f0f0f');
    barrelGrad.addColorStop(0.15, '#1a1a1a');
    barrelGrad.addColorStop(0.3, '#2a2a2a'); // Metallic highlight
    barrelGrad.addColorStop(0.5, '#0a0a0a');
    barrelGrad.addColorStop(0.7, '#1a1a1a');
    barrelGrad.addColorStop(0.85, '#2a2a2a');
    barrelGrad.addColorStop(1, '#0f0f0f');

    // Draw tapered barrel
    ctx.beginPath();
    ctx.moveTo(0, -barrelStartWidth / 2);
    ctx.lineTo(barrelLength, -barrelEndWidth / 2);
    ctx.lineTo(barrelLength, barrelEndWidth / 2);
    ctx.lineTo(0, barrelStartWidth / 2);
    ctx.arc(0, 0, barrelStartWidth / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath();
    ctx.fillStyle = barrelGrad;
    ctx.fill();

    // Segmented barrel sections
    const segmentCount = 4;
    ctx.strokeStyle = 'rgba(40, 40, 40, 0.8)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < segmentCount; i++) {
      const segX = (barrelLength / segmentCount) * i;
      const segWidth = barrelStartWidth - (barrelStartWidth - barrelEndWidth) * (segX / barrelLength);
      ctx.beginPath();
      ctx.moveTo(segX, -segWidth / 2);
      ctx.lineTo(segX, segWidth / 2);
      ctx.stroke();
    }

    // Cooling fins on barrel
    const finCount = 6;
    ctx.strokeStyle = 'rgba(80, 80, 80, 0.6)';
    ctx.lineWidth = 1;
    for (let i = 0; i < finCount; i++) {
      const finX = (barrelLength / (finCount + 1)) * (i + 1);
      const finWidth = barrelStartWidth - (barrelStartWidth - barrelEndWidth) * (finX / barrelLength);
      const finExtend = 2;
      ctx.beginPath();
      ctx.moveTo(finX, -finWidth / 2);
      ctx.lineTo(finX, -finWidth / 2 - finExtend);
      ctx.moveTo(finX, finWidth / 2);
      ctx.lineTo(finX, finWidth / 2 + finExtend);
      ctx.stroke();
    }

    // Energy conduits with animated glow
    const conduitCount = 2;
    for (let i = 0; i < conduitCount; i++) {
      const conduitY = (i === 0 ? -1 : 1) * (barrelStartWidth * 0.3);
      const conduitPulse = 0.7 + Math.sin(time * 3 + i * Math.PI) * 0.3;

      // Conduit line
      ctx.strokeStyle = `rgba(100, 200, 255, ${0.4 + conduitPulse * 0.4})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(barrelLength * 0.2, conduitY);
      ctx.lineTo(barrelLength * 0.9, conduitY);
      ctx.stroke();

      // Glow particles from conduits
      if (Math.random() < 0.1) {
        const particleX = barrelLength * 0.2 + Math.random() * barrelLength * 0.7;
        cannonParticles.current.push({
          x: x + Math.cos(angle) * (baseHeight / 2 + particleX) - Math.sin(angle) * conduitY,
          y: y + Math.sin(angle) * (baseHeight / 2 + particleX) + Math.cos(angle) * conduitY,
          vx: 0,
          vy: 0,
          life: 1.0,
          maxLife: 0.5 + Math.random() * 0.5,
          size: 1 + Math.random() * 1.5,
          color: `rgba(100, 200, 255, ${0.6 + Math.random() * 0.4})`,
          type: 'glow'
        });
      }
    }

    // Enhanced cylindrical 3D depth with side shading
    const sideShadeGrad = ctx.createLinearGradient(0, -barrelStartWidth / 2, 0, barrelStartWidth / 2);
    sideShadeGrad.addColorStop(0, 'rgba(0, 0, 0, 0.3)');
    sideShadeGrad.addColorStop(0.5, 'transparent');
    sideShadeGrad.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
    ctx.fillStyle = sideShadeGrad;
    ctx.beginPath();
    ctx.moveTo(0, -barrelStartWidth / 2);
    ctx.lineTo(barrelLength, -barrelEndWidth / 2);
    ctx.lineTo(barrelLength, barrelEndWidth / 2);
    ctx.lineTo(0, barrelStartWidth / 2);
    ctx.arc(0, 0, barrelStartWidth / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath();
    ctx.fill();

    // Enhanced angle-reactive specular highlights
    const barrelHighlightAngle = Math.PI / 4;
    const barrelHighlightGrad = ctx.createLinearGradient(
      Math.cos(barrelHighlightAngle) * barrelLength * 0.3,
      Math.sin(barrelHighlightAngle) * barrelStartWidth * 0.3,
      Math.cos(barrelHighlightAngle) * barrelLength * 0.7,
      Math.sin(barrelHighlightAngle) * barrelEndWidth * 0.3
    );
    barrelHighlightGrad.addColorStop(0, 'transparent');
    barrelHighlightGrad.addColorStop(0.3, 'rgba(255, 255, 255, 0.6)');
    barrelHighlightGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.8)');
    barrelHighlightGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0.6)');
    barrelHighlightGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = barrelHighlightGrad;
    ctx.beginPath();
    ctx.moveTo(0, -barrelStartWidth / 2);
    ctx.lineTo(barrelLength, -barrelEndWidth / 2);
    ctx.lineTo(barrelLength, barrelEndWidth / 2);
    ctx.lineTo(0, barrelStartWidth / 2);
    ctx.arc(0, 0, barrelStartWidth / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath();
    ctx.fill();

    // Metallic rim lighting on barrel edges
    ctx.strokeStyle = 'rgba(150, 180, 220, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -barrelStartWidth / 2);
    ctx.lineTo(barrelLength, -barrelEndWidth / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, barrelStartWidth / 2);
    ctx.lineTo(barrelLength, barrelEndWidth / 2);
    ctx.stroke();

    // Charging effect when aiming
    if (chargingIntensity.current > 0) {
      const chargeGlow = chargingIntensity.current;
      const chargeGrad = ctx.createLinearGradient(0, 0, barrelLength, 0);
      chargeGrad.addColorStop(0, `rgba(100, 200, 255, ${chargeGlow * 0.3})`);
      chargeGrad.addColorStop(0.5, `rgba(150, 220, 255, ${chargeGlow * 0.5})`);
      chargeGrad.addColorStop(1, `rgba(200, 240, 255, ${chargeGlow * 0.7})`);
      ctx.fillStyle = chargeGrad;
      ctx.beginPath();
      ctx.moveTo(0, -barrelStartWidth / 2);
      ctx.lineTo(barrelLength, -barrelEndWidth / 2);
      ctx.lineTo(barrelLength, barrelEndWidth / 2);
      ctx.lineTo(0, barrelStartWidth / 2);
      ctx.arc(0, 0, barrelStartWidth / 2, Math.PI / 2, -Math.PI / 2, false);
      ctx.closePath();
      ctx.fill();

      // Energy buildup at base
      const energyPulse = 0.5 + Math.sin(time * 8) * 0.5;
      const energyGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, barrelStartWidth);
      energyGrad.addColorStop(0, `rgba(100, 200, 255, ${chargeGlow * energyPulse * 0.6})`);
      energyGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = energyGrad;
      ctx.beginPath();
      ctx.arc(0, 0, barrelStartWidth, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barrel tip opening (inner dark area)
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(barrelLength, 0, barrelEndWidth / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    // Muzzle flash on shot
    if (timeSinceShot < 0.15) {
      const flashIntensity = 1 - (timeSinceShot / 0.15);
      const flashSize = barrelEndWidth * (1.5 + flashIntensity * 2);

      // Outer flash
      const flashGrad = ctx.createRadialGradient(barrelLength, 0, 0, barrelLength, 0, flashSize);
      flashGrad.addColorStop(0, `rgba(255, 255, 255, ${flashIntensity * 0.9})`);
      flashGrad.addColorStop(0.3, `rgba(200, 240, 255, ${flashIntensity * 0.7})`);
      flashGrad.addColorStop(0.6, `rgba(100, 200, 255, ${flashIntensity * 0.4})`);
      flashGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = flashGrad;
      ctx.beginPath();
      ctx.arc(barrelLength, 0, flashSize, 0, Math.PI * 2);
      ctx.fill();

      // Inner bright core
      const coreGrad = ctx.createRadialGradient(barrelLength, 0, 0, barrelLength, 0, barrelEndWidth);
      coreGrad.addColorStop(0, `rgba(255, 255, 255, ${flashIntensity})`);
      coreGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(barrelLength, 0, barrelEndWidth, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Enhanced Barrel Tip Glow - Animated pulsing effect
    ctx.save();
    ctx.translate(barrelLength, 0);

    // Outer glow halo
    const outerGlowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, barrelEndWidth * 1.8 * glowPulse);
    outerGlowGrad.addColorStop(0, 'rgba(100, 200, 255, 0.4)');
    outerGlowGrad.addColorStop(0.4, 'rgba(100, 200, 255, 0.2)');
    outerGlowGrad.addColorStop(0.7, 'rgba(100, 200, 255, 0.1)');
    outerGlowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = outerGlowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, barrelEndWidth * 1.8 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    // Middle glow layer
    const midGlowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, barrelEndWidth * 1.4 * glowPulse);
    midGlowGrad.addColorStop(0, 'rgba(150, 220, 255, 0.5)');
    midGlowGrad.addColorStop(0.5, 'rgba(100, 200, 255, 0.3)');
    midGlowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = midGlowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, barrelEndWidth * 1.4 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    // Inner bright core
    const innerGlowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, barrelEndWidth * 1.0 * glowPulse);
    innerGlowGrad.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    innerGlowGrad.addColorStop(0.3, 'rgba(200, 240, 255, 0.6)');
    innerGlowGrad.addColorStop(0.6, 'rgba(150, 220, 255, 0.3)');
    innerGlowGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = innerGlowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, barrelEndWidth * 1.0 * glowPulse, 0, Math.PI * 2);
    ctx.fill();

    // Bright rim around opening
    ctx.strokeStyle = 'rgba(255, 255, 255, 1.0)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, barrelEndWidth / 2 - 1, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore(); // End barrel tip glow

    ctx.restore(); // End barrel rotation
    // 2. Enhanced Cannon Base with mechanical details
    ctx.save();

    // Base main body with enhanced metallic gradient
    const baseGrad = ctx.createLinearGradient(-baseWidth / 2, -baseHeight / 2, baseWidth / 2, baseHeight / 2);
    baseGrad.addColorStop(0, '#0a0a0a');
    baseGrad.addColorStop(0.2, '#1a1a1a');
    baseGrad.addColorStop(0.4, '#2a2a2a'); // Metallic highlight
    baseGrad.addColorStop(0.5, '#0f0f0f');
    baseGrad.addColorStop(0.6, '#1a1a1a');
    baseGrad.addColorStop(0.8, '#2a2a2a');
    baseGrad.addColorStop(1, '#0a0a0a');

    ctx.fillStyle = baseGrad;
    drawRoundedRect(-baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight, 8);
    ctx.fill();

    // Panel lines on base
    ctx.strokeStyle = 'rgba(60, 60, 60, 0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-baseWidth * 0.3, -baseHeight / 2);
    ctx.lineTo(-baseWidth * 0.3, baseHeight / 2);
    ctx.moveTo(baseWidth * 0.3, -baseHeight / 2);
    ctx.lineTo(baseWidth * 0.3, baseHeight / 2);
    ctx.stroke();

    // Access panels with subtle indentation
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    drawRoundedRect(-baseWidth * 0.35, -baseHeight * 0.3, baseWidth * 0.2, baseHeight * 0.4, 4);
    ctx.fill();
    drawRoundedRect(baseWidth * 0.15, -baseHeight * 0.3, baseWidth * 0.2, baseHeight * 0.4, 4);
    ctx.fill();

    // Rivets/bolts on base
    const rivetPositions = [
      [-baseWidth * 0.4, -baseHeight * 0.4],
      [-baseWidth * 0.4, baseHeight * 0.4],
      [baseWidth * 0.4, -baseHeight * 0.4],
      [baseWidth * 0.4, baseHeight * 0.4],
      [-baseWidth * 0.2, -baseHeight * 0.45],
      [baseWidth * 0.2, -baseHeight * 0.45]
    ];
    rivetPositions.forEach(([rx, ry]) => {
      // Rivet shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2);
      ctx.fill();
      // Rivet body
      const rivetGrad = ctx.createRadialGradient(rx, ry, 0, rx, ry, 2.5);
      rivetGrad.addColorStop(0, '#4a4a4a');
      rivetGrad.addColorStop(0.6, '#2a2a2a');
      rivetGrad.addColorStop(1, '#1a1a1a');
      ctx.fillStyle = rivetGrad;
      ctx.beginPath();
      ctx.arc(rx, ry, 2, 0, Math.PI * 2);
      ctx.fill();
      // Rivet highlight
      ctx.fillStyle = 'rgba(150, 150, 150, 0.6)';
      ctx.beginPath();
      ctx.arc(rx - 0.5, ry - 0.5, 0.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // Enhanced specular highlight (angle-reactive)
    const lightAngle = Math.PI / 4; // Light from top-left
    const highlightX = -baseWidth * 0.3 + Math.cos(lightAngle) * baseWidth * 0.2;
    const highlightY = -baseHeight * 0.3 + Math.sin(lightAngle) * baseHeight * 0.2;
    const baseHighlightGrad = ctx.createRadialGradient(highlightX, highlightY, 0, highlightX, highlightY, baseWidth * 0.7);
    baseHighlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    baseHighlightGrad.addColorStop(0.3, 'rgba(200, 200, 200, 0.4)');
    baseHighlightGrad.addColorStop(0.6, 'rgba(150, 150, 150, 0.2)');
    baseHighlightGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = baseHighlightGrad;
    drawRoundedRect(-baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight, 8);
    ctx.fill();

    // Metallic chrome accents
    const chromeGrad = ctx.createLinearGradient(-baseWidth / 2, -baseHeight / 2, baseWidth / 2, -baseHeight / 2);
    chromeGrad.addColorStop(0, 'rgba(200, 220, 255, 0.1)');
    chromeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
    chromeGrad.addColorStop(1, 'rgba(200, 220, 255, 0.1)');
    ctx.fillStyle = chromeGrad;
    ctx.fillRect(-baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight * 0.3);

    // Rim lighting with metallic edge glow
    ctx.strokeStyle = 'rgba(150, 180, 220, 0.6)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(-baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight, 8);
    ctx.stroke();

    // Enhanced ambient occlusion in crevices
    const aoGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseWidth * 0.8);
    aoGrad.addColorStop(0, 'transparent');
    aoGrad.addColorStop(0.6, 'transparent');
    aoGrad.addColorStop(0.8, 'rgba(0, 0, 0, 0.3)');
    aoGrad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
    ctx.fillStyle = aoGrad;
    drawRoundedRect(-baseWidth / 2, -baseHeight / 2, baseWidth, baseHeight, 8);
    ctx.fill();

    // Corner shadows for depth
    const cornerShadow = ctx.createRadialGradient(-baseWidth / 2, -baseHeight / 2, 0, -baseWidth / 2, -baseHeight / 2, 8);
    cornerShadow.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
    cornerShadow.addColorStop(1, 'transparent');
    ctx.fillStyle = cornerShadow;
    ctx.beginPath();
    ctx.arc(-baseWidth / 2, -baseHeight / 2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();


    // 6. Draw particles
    ctx.save();

    // Legacy support for non-pooled particles
    /* 
    cannonParticles.current.forEach(p => { ... });
    */

    // Use Object Pool for main particles
    particlePool.current.updateAndDraw(ctx, physics.current.gravity);
    ctx.restore();

    // Draw cannon particles (kept separate for now as they use different logic)
    ctx.save();
    cannonParticles.current.forEach(p => {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;

      if (p.type === 'flash') {
        ctx.fillStyle = p.color.replace('1)', `${alpha})`);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'spark') {
        ctx.strokeStyle = p.color.replace('1)', `${alpha})`);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
        ctx.stroke();
      } else if (p.type === 'steam') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'glow') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        // Glow halo
        ctx.globalAlpha = alpha * 0.3;
        const glowGrad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2);
        glowGrad.addColorStop(0, p.color);
        glowGrad.addColorStop(1, 'transparent');
        ctx.fillStyle = glowGrad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.restore(); // End main transform
  };

  // ... Draw and Event Handling (Use existing but ensure update is called) ...
  const draw = () => {
    // ... (Original Draw Logic - Copy entire block from previous file content)
    // For XML output conciseness, I am abbreviating this block as it is identical 
    // to the original except for the context binding which is already done.
    // Assuming the user copies the full draw logic.

    // RE-INJECTING DRAW LOGIC FOR SAFETY:
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Ensure retro pixelation
    ctx.imageSmoothingEnabled = false;

    // Ensure we always render, even when chain effects are active
    try {

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw enhanced parallax background system BEFORE transformations
      drawParallaxBackground(ctx);










      meteorParticles.current.forEach(m => {
        ctx.save(); ctx.translate(m.x, m.y); ctx.fillStyle = m.color;
        ctx.beginPath(); ctx.arc(0, 0, m.size, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-m.vx * 3, -m.vy * 3);
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)'; ctx.lineWidth = m.size; ctx.stroke(); ctx.restore();
      });

      if (shakeIntensity.current > 0) {
        const dx = (Math.random() - 0.5) * shakeIntensity.current;
        const dy = (Math.random() - 0.5) * shakeIntensity.current;
        ctx.translate(dx, dy);
      }

      drawBoss(ctx);

      const drawBubble = (b: { x: number, y: number, color: string, rotation?: number, type?: BubbleType, heldItem?: PowerupType, r?: number, c?: number, shape?: BubbleShape, shieldHits?: number, maxShieldHits?: number, currentSize?: number, isBomb?: boolean }, scale = 1, alpha = 1, ghost = false) => {
        const r = gridConfig.current.radius * scale;
        if (r <= 0) return;

        // Apply global transparency for ghost mode or modifiers
        let finalAlpha = ghost ? 0.4 : alpha;

        // MODIFIER: Ghost Mode / Ghost Bubbles
        if ((physics.current.ghostMode || activeEvent?.specialMechanic === 'GHOST_BUBBLES') && !ghost) {
          finalAlpha = 0.6 + Math.sin(Date.now() * 0.005 + b.x * 0.01) * 0.3;
        }



        ctx.save();
        ctx.globalAlpha = finalAlpha;

        // MODIFIER: Inverted Effect (handled by passing modified color to drawRetroBubble if needed, 
        // but for now we'll rely on the context or just standard colors as retro renderer expects hex)
        // If we really need inversion, we might need a utility, but let's stick to standard retro colors for consistency.



        // Retro rendering

        // Call the Retro Renderer
        drawRetroBubble(ctx, b.x, b.y, r, b.color, {
          type: b.type,
          heldItem: b.heldItem,
          highlight: !ghost && !isLowQuality,
          skinId: activeSkin.id,
          time: (Date.now() - gameStartTime.current) / 1000
        });

        // Shield Overlay
        if (specialMechanic.current === SpecialMechanic.SHIELD_BUBBLES && (b as Bubble).shieldHits !== undefined) {
          const shieldHits = (b as Bubble).shieldHits || 0;
          const maxShieldHits = (b as Bubble).maxShieldHits || 0;
          if (shieldHits < maxShieldHits) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, r + 3, 0, Math.PI * 2);
            ctx.strokeStyle = '#3b82f6';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }


        const bubbleSize = (b as Bubble).currentSize || r;
        const shouldInvert = false;

        // Enhanced cluster highlight
        if (activeHint && activeHint.cluster.some(cb => cb.r === b.r && cb.c === b.c) && !ghost && !isLowQuality) {
          const time = Date.now() * 0.005;
          const pulse = 1 + Math.sin(time) * 0.25;
          const glowIntensity = 0.7 + Math.sin(time * 2) * 0.3;

          // Outer glow
          ctx.strokeStyle = '#22d3ee';
          ctx.lineWidth = 6;
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 25 * pulse * glowIntensity;
          ctx.beginPath();
          ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Inner highlight ring
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2);
          ctx.stroke();

          // Center dot
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        }

        // Drop preview highlight (bubbles that will fall)
        if (activeHint && activeHint.dropBubbles && activeHint.dropBubbles.some(cb => cb.r === b.r && cb.c === b.c) && !ghost && !isLowQuality) {
          const time = Date.now() * 0.008;
          const alpha = 0.4 + Math.sin(time) * 0.3;
          ctx.strokeStyle = `rgba(255, 165, 0, ${alpha})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([5, 5]);
          ctx.shadowColor = 'rgba(255, 165, 0, 0.5)';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.shadowBlur = 0;
        }

        ctx.restore();
      };


      if (!projectile.current && gameState === GameState.PLAYING && isAiming && !isCanceled && !isNoGuide.current) {
        ctx.save();
        const startX = canvasSize.current.width / 2;
        const startY = canvasSize.current.height - gridConfig.current.radius * 3;
        const correctedAngle = getCorrectedAngle(aimAngleRef.current);
        // SKILL MODIFIER: Aim Length
        let aimLengthMulti = skillStats.aimLength;
        // LASER SIGHT: Apply 90% reduction by default, full length when active
        if (laserSightActive.current) {
          aimLengthMulti *= 1.0; // Full length when laser sight is active
        } else {
          aimLengthMulti *= 0.1; // 90% reduction when laser sight is not active (very short line)
        }

        const { rx, ry, collisionPoints } = simulateTrajectory(correctedAngle, aimLengthMulti);

        // Clamp final coordinates to ensure they're within bounds
        const clampedRx = Math.max(0, Math.min(canvasSize.current.width, rx));
        const clampedRy = Math.max(0, Math.min(canvasSize.current.height, ry));


        // Draw line segments between collision points with clipping
        ctx.strokeStyle = currentBubbleColor.current === BubbleColor.RAINBOW ? '#fff' : currentBubbleColor.current;
        if (currentBubbleColor.current === BubbleColor.BOMB) ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 10]);
        ctx.globalAlpha = 0.5;

        // Build path points: start -> collision1 -> collision2 -> ... -> end
        const pathPoints = [{ x: startX, y: startY }, ...collisionPoints, { x: clampedRx, y: clampedRy }];

        // Draw each segment with clipping
        for (let i = 0; i < pathPoints.length - 1; i++) {
          const p1 = pathPoints[i];
          const p2 = pathPoints[i + 1];

          const clipped = clipLineToGameBounds(p1.x, p1.y, p2.x, p2.y);

          if (clipped.visible) {
            ctx.beginPath();
            ctx.moveTo(clipped.x1, clipped.y1);
            ctx.lineTo(clipped.x2, clipped.y2);
            ctx.stroke();
          }
        }

        // Draw preview bubble at final position if valid (only when laser sight is active)
        // Use the same nearest-valid-cell logic as projectile collision
        const trajectoryEnd = { x: rx, y: ry };
        const initialHex = getHexCoords(trajectoryEnd.x, trajectoryEnd.y);
        let foundPosition = false;
        let bestR = initialHex.r;
        let bestC = initialHex.c;
        let minDistance = Infinity;


        // Search in spiral pattern: start from initial position, expand outward
        const maxSearchRadius = 5; // Limit search to avoid performance issues

        for (let radius = 0; radius <= maxSearchRadius; radius++) {
          if (foundPosition) break;

          // Check positions in expanding square around initial hex
          for (let dr = -radius; dr <= radius; dr++) {
            if (foundPosition) break;

            for (let dc = -radius; dc <= radius; dc++) {
              // Skip inner positions (already checked in previous iterations)
              if (Math.abs(dr) < radius && Math.abs(dc) < radius) continue;

              const testR = initialHex.r + dr;
              const testC = initialHex.c + dc;

              // Check bounds
              if (testR < 0) continue;
              const maxCols = GRID_COLS - (testR % 2);
              if (testC < 0 || testC >= maxCols) continue;

              // Check if position is occupied
              const isOccupied = grid.current.some(b => b.r === testR && b.c === testC);
              if (!isOccupied) {
                // Calculate distance from trajectory end to this grid position
                const { x: gridX, y: gridY } = getPixelCoords(testR, testC);

                // Only consider positions that are at or below the trajectory end Y
                // This prevents the end bubble from appearing to "float above" the grid
                if (gridY <= trajectoryEnd.y) {
                  const distance = Math.sqrt((gridX - trajectoryEnd.x) ** 2 + (gridY - trajectoryEnd.y) ** 2);


                  if (distance < minDistance) {
                    minDistance = distance;
                    bestR = testR;
                    bestC = testC;
                    foundPosition = true;
                  }
                }
              }
            }
          }
        }

        if (foundPosition && laserSightActive.current) {
          const snapped = getPixelCoords(bestR, bestC);
          drawBubble({ x: snapped.x, y: snapped.y, color: currentBubbleColor.current }, 1, 1, true);
        }
        ctx.restore();
      }

      // Enhanced shockwave rendering with multiple waves and glow effects
      shockwaves.current.forEach(sw => {
        if (sw.radius <= 0) return; // Skip delayed waves

        try {
          ctx.save();

          const progress = sw.radius / sw.maxRadius;
          const alpha = sw.life * (1 - progress * 0.5);
          ctx.globalAlpha = alpha;

          // Multiple concentric rings for complex waves
          const ringCount = sw.rippleCount || 1;
          for (let ring = 0; ring < ringCount; ring++) {
            const ringRadius = sw.radius - ring * 15;
            if (ringRadius <= 0) continue;

            const ringAlpha = alpha * (1 - ring * 0.3);
            ctx.globalAlpha = ringAlpha;

            // Outer glow ring
            const innerRadius = Math.max(0, ringRadius - 10);
            const glowGradient = ctx.createRadialGradient(sw.x, sw.y, innerRadius, sw.x, sw.y, ringRadius + 10);
            glowGradient.addColorStop(0, 'transparent');

            // Convert color to rgba format for proper alpha handling
            const glowColor = sw.glowColor || sw.color;
            let glowColorWithAlpha;
            if (glowColor.startsWith('#')) {
              // Convert hex to rgba
              let hex = glowColor.slice(1);
              if (hex.length === 3) {
                hex = hex.split('').map(char => char + char).join('');
              }
              const r = parseInt(hex.slice(0, 2), 16);
              const g = parseInt(hex.slice(2, 4), 16);
              const b = parseInt(hex.slice(4, 6), 16);
              glowColorWithAlpha = `rgba(${r}, ${g}, ${b}, 0.25)`;
            } else {
              // Assume it's already a color that can have alpha appended
              glowColorWithAlpha = glowColor + '40';
            }
            glowGradient.addColorStop(0.7, glowColorWithAlpha);
            glowGradient.addColorStop(1, 'transparent');

            ctx.strokeStyle = glowGradient;
            ctx.lineWidth = (sw.thickness || 4) * 3;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, ringRadius, 0, Math.PI * 2);
            ctx.stroke();

            // Main shockwave ring
            ctx.strokeStyle = sw.color;
            ctx.lineWidth = (sw.thickness || 4) * sw.life;
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, ringRadius, 0, Math.PI * 2);
            ctx.stroke();

            // Inner distortion effect for energy waves
            if (sw.distortion && sw.distortion > 0) {
              // Convert color to rgba format for proper alpha handling
              let strokeColorWithAlpha;
              if (sw.color.startsWith('#')) {
                const hex = sw.color.slice(1);
                const r = parseInt(hex.slice(0, 2), 16);
                const g = parseInt(hex.slice(2, 4), 16);
                const b = parseInt(hex.slice(4, 6), 16);
                strokeColorWithAlpha = `rgba(${r}, ${g}, ${b}, 0.4)`;
              } else {
                strokeColorWithAlpha = sw.color + '60';
              }
              ctx.strokeStyle = strokeColorWithAlpha;
              ctx.lineWidth = 1;
              ctx.beginPath();

              const segments = 16;
              for (let i = 0; i <= segments; i++) {
                const angle = (i / segments) * Math.PI * 2;
                const distortion = Math.sin(angle * 4 + sw.radius * 0.1) * sw.distortion * sw.radius;
                const distortedRadius = ringRadius + distortion;

                const x = sw.x + Math.cos(angle) * distortedRadius;
                const y = sw.y + Math.sin(angle) * distortedRadius;

                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              }
              ctx.stroke();
            }
          }

          ctx.restore();
        } catch (error) {
          console.error('Shockwave rendering error:', error);
          // Ensure context is restored even if there's an error
          try {
            ctx.restore();
          } catch (restoreError) {
            console.error('Failed to restore context after shockwave error:', restoreError);
          }
        }
      });

      // Render special mechanics
      if (specialMechanic.current === SpecialMechanic.SPIKES) {
        spikes.current.forEach(spike => {
          ctx.save();
          ctx.translate(spike.x, spike.y);
          ctx.rotate(spike.angle);
          ctx.fillStyle = '#ff6b81';
          ctx.beginPath();
          ctx.moveTo(0, -15);
          ctx.lineTo(-10, 15);
          ctx.lineTo(10, 15);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        });
      }

      if (specialMechanic.current === SpecialMechanic.SIDE_CANNONS) {
        sideCannons.current.forEach(cannon => {
          ctx.save();
          const x = cannon.side === 'left' ? 20 : canvasSize.current.width - 20;
          const y = canvasSize.current.height - 60;
          ctx.translate(x, y);
          ctx.fillStyle = '#475569';
          ctx.fillRect(-15, -10, 30, 20);
          ctx.fillStyle = '#1e293b';
          ctx.beginPath();
          ctx.arc(cannon.side === 'left' ? 15 : -15, 0, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }

      if (specialMechanic.current === SpecialMechanic.ORBITING_WHEEL && orbitingCenter.current) {
        const center = orbitingCenter.current;
        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 20, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.3)';
        ctx.fill();
        ctx.restore();
      }

      if (specialMechanic.current === SpecialMechanic.BLACK_HOLE && blackHoleCenter.current) {
        const center = blackHoleCenter.current;
        ctx.save();
        ctx.translate(center.x, center.y);
        const time = Date.now() * 0.001;
        const pulse = 0.8 + Math.sin(time * 2) * 0.2;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 40 * pulse);
        grad.addColorStop(0, '#000000');
        grad.addColorStop(0.7, '#1a1a2e');
        grad.addColorStop(1, 'rgba(26, 26, 46, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 40 * pulse, 0, Math.PI * 2);
        ctx.fill();
        // Accretion disk
        for (let i = 0; i < 3; i++) {
          const ringR = 45 + i * 10;
          ctx.strokeStyle = `rgba(168, 85, 247, ${0.6 - i * 0.2})`;
          ctx.lineWidth = 2 - i * 0.5;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (specialMechanic.current === SpecialMechanic.GRAVITY_WELLS) {
        gravityWells.current.forEach(well => {
          ctx.save();
          ctx.translate(well.x, well.y);
          const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 30);
          grad.addColorStop(0, 'rgba(59, 130, 246, 0.8)');
          grad.addColorStop(1, 'rgba(59, 130, 246, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(0, 0, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#3b82f6';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        });
      }

      fallingBubbles.current.forEach(b => drawBubble(b));
      trailParticles.current.forEach(p => { ctx.globalAlpha = p.life / 10; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); });
      if (projectile.current) drawBubble(projectile.current);
      // Enhanced particle rendering with multiple types and effects
      particles.current.forEach(p => {
        ctx.save();

        // Calculate alpha (use enhanced alpha if available)
        const alpha = p.alpha !== undefined ? p.alpha : (p.maxLife ? p.life / p.maxLife : p.life / PARTICLE_LIFE);
        ctx.globalAlpha = alpha;

        // Apply scaling
        const scale = p.scale || 1;
        ctx.scale(scale, scale);

        // Apply rotation
        if (p.rotation) {
          ctx.rotate(p.rotation);
        }

        // Position adjustment for scale/rotation
        const drawX = p.x / scale;
        const drawY = p.y / scale;

        // Type-specific rendering
        switch (p.type) {
          case PARTICLE_TYPES.SPARKLE:
            // Twinkling star effect
            ctx.save();
            ctx.translate(drawX, drawY);
            if (p.rotation) ctx.rotate(p.rotation);

            // Outer glow
            const glowGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 2);
            let glowColor = p.color;
            if (glowColor.startsWith('#') && glowColor.length === 4) {
              glowColor = '#' + glowColor[1] + glowColor[1] + glowColor[2] + glowColor[2] + glowColor[3] + glowColor[3];
            }
            glowGradient.addColorStop(0, glowColor + '80');
            glowGradient.addColorStop(1, glowColor + '00');
            ctx.fillStyle = glowGradient;
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 2, 0, Math.PI * 2);
            ctx.fill();

            // Core sparkle
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            ctx.fill();

            // Star points
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 1;
            for (let i = 0; i < 4; i++) {
              const angle = (i * Math.PI) / 2;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(angle) * p.size * 1.5, Math.sin(angle) * p.size * 1.5);
              ctx.stroke();
            }
            ctx.restore();
            break;

          case PARTICLE_TYPES.GLOW:
            // Soft glowing orb
            ctx.save();
            const glowGrad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.size * 3);
            glowGrad.addColorStop(0, p.color);
            glowGrad.addColorStop(0.7, p.color + '80');
            glowGrad.addColorStop(1, p.color + '00');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            break;

          case PARTICLE_TYPES.BURST:
            // Fast burst effect
            ctx.save();
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
            ctx.fill();

            // Add glow ring
            ctx.strokeStyle = p.color + '60';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * 1.5, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
            break;

          case PARTICLE_TYPES.ENERGY:
            // Electric energy particle
            ctx.save();
            ctx.translate(drawX, drawY);
            if (p.rotation) ctx.rotate(p.rotation);

            // Electric bolt shape
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-p.size, 0);
            ctx.lineTo(0, -p.size * 0.5);
            ctx.lineTo(p.size * 0.5, 0);
            ctx.lineTo(p.size, p.size * 0.5);
            ctx.stroke();

            // Energy core
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            break;

          case PARTICLE_TYPES.EXPLOSION:
            // Large explosion effect
            ctx.save();
            const explosionGrad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, p.size * 2);
            explosionGrad.addColorStop(0, p.color);
            explosionGrad.addColorStop(0.5, p.color + 'c0');
            explosionGrad.addColorStop(1, p.color + '00');
            ctx.fillStyle = explosionGrad;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * 2, 0, Math.PI * 2);
            ctx.fill();

            // Inner core
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            break;

          case PARTICLE_TYPES.TRAIL:
            // Trail particle with fading effect
            ctx.save();
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
            ctx.fill();

            // Draw trail if available
            if (p.trail) {
              ctx.strokeStyle = p.color + '40';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(drawX, drawY);
              for (let i = 0; i < p.trail.length; i++) {
                const trailPoint = p.trail[i];
                ctx.lineTo(trailPoint.x / scale, trailPoint.y / scale);
                ctx.globalAlpha = trailPoint.alpha * 0.5;
              }
              ctx.stroke();
            }
            ctx.restore();
            break;

          case PARTICLE_TYPES.HEART:
            // Heart-shaped particle
            ctx.save();
            ctx.translate(drawX, drawY);
            if (p.rotation) ctx.rotate(p.rotation);

            ctx.fillStyle = p.color;
            ctx.beginPath();

            // Draw heart shape using Bezier curves
            const heartSize = p.size;
            ctx.moveTo(0, heartSize * 0.3);
            ctx.bezierCurveTo(-heartSize, -heartSize * 0.3, -heartSize * 1.5, heartSize * 0.5, 0, heartSize * 1.2);
            ctx.bezierCurveTo(heartSize * 1.5, heartSize * 0.5, heartSize, -heartSize * 0.3, 0, heartSize * 0.3);

            ctx.fill();
            ctx.restore();
            break;

          default:
            // Standard particle
            ctx.save();
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        ctx.restore();
      });

      // Render grid bubbles
      grid.current.forEach(b => {
        // Skip position overwrite for orbiting bubbles and black hole affected bubbles
        const shouldSkipPositionUpdate = b.orbitAngle !== undefined ||
          (specialMechanic.current === SpecialMechanic.BLACK_HOLE && blackHoleCenter.current &&
            Math.sqrt((blackHoleCenter.current.x - b.x) ** 2 + (blackHoleCenter.current.y - b.y) ** 2) < 300);

        if (!shouldSkipPositionUpdate) {
          const target = getPixelCoords(b.r, b.c);
          b.x = target.x; b.y = target.y;
        }
        const isGhostEvent = activeEvent?.specialMechanic === 'GHOST_BUBBLES';
        drawBubble(b, 1, 1, isGhostEvent);
      });

      // Enhanced hint visualization with particle trail and info overlay
      if (activeHint && !projectile.current && gameState === GameState.PLAYING) {
        ctx.save();
        const startX = canvasSize.current.width / 2;
        const startY = canvasSize.current.height - gridConfig.current.radius * 3;
        const dist = Math.sqrt((activeHint.targetX - startX) ** 2 + (activeHint.targetY - startY) ** 2);
        const t = (Date.now() % 2000) / 2000;

        // Draw thicker base line with glow
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 15;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(activeHint.targetX, activeHint.targetY);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Animated gradient line
        const grad = ctx.createLinearGradient(startX, startY, activeHint.targetX, activeHint.targetY);
        grad.addColorStop(0, "rgba(34, 211, 238, 0)");
        grad.addColorStop(Math.max(0, t - 0.15), "rgba(34, 211, 238, 0.3)");
        grad.addColorStop(t, "rgba(34, 211, 238, 1)");
        grad.addColorStop(Math.min(1, t + 0.15), "rgba(34, 211, 238, 0.3)");
        grad.addColorStop(1, "rgba(34, 211, 238, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 8;
        ctx.setLineDash([20, 10]);
        ctx.lineDashOffset = -t * 60;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(activeHint.targetX, activeHint.targetY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Particle trail effect
        const particleCount = Math.min(20, Math.floor(dist / 15));
        for (let i = 0; i < particleCount; i++) {
          const progress = (t + i / particleCount) % 1;
          const px = startX + (activeHint.targetX - startX) * progress;
          const py = startY + (activeHint.targetY - startY) * progress;
          const particleAlpha = Math.sin(progress * Math.PI) * 0.8;
          ctx.fillStyle = `rgba(103, 232, 249, ${particleAlpha})`;
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(px, py, 3 + Math.sin(t * Math.PI * 4 + i) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;

        // Target indicator with pulsing circle
        const targetPulse = 1 + Math.sin(Date.now() * 0.01) * 0.15;
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#22d3ee';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(activeHint.targetX, activeHint.targetY, gridConfig.current.radius * 0.8 * targetPulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.beginPath();
        ctx.arc(activeHint.targetX, activeHint.targetY, gridConfig.current.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Enhanced info overlay
        ctx.font = "bold 18px Outfit";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        // Position for text (no background box)
        const infoY = activeHint.targetY - 50;

        // Score text
        ctx.fillStyle = "#22d3ee";
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 3;
        ctx.fillText(`SCORE: ${activeHint.score}`, activeHint.targetX, infoY);

        // Additional info if available
        if (activeHint.predictedDrops !== undefined && activeHint.predictedDrops > 0) {
          ctx.font = "bold 14px Outfit";
          ctx.fillStyle = "#f59e0b";
          ctx.fillText(`${activeHint.predictedDrops} Drops`, activeHint.targetX, infoY + 18);
        }

        if (activeHint.comboPotential !== undefined && activeHint.comboPotential > 0) {
          ctx.font = "bold 12px Outfit";
          ctx.fillStyle = "#10b981";
          ctx.fillText(`Combo Setup`, activeHint.targetX, infoY + 35);
        }

        ctx.shadowBlur = 0;
        ctx.restore();
      }

      // Render disappearing bubbles with animation
      disappearingBubbles.current.forEach(bubble => {
        drawBubble({
          x: bubble.x,
          y: bubble.y,
          color: bubble.color,
          rotation: bubble.rotation,
          type: bubble.type,
          heldItem: bubble.heldItem,
          r: bubble.r,
          c: bubble.c,
          shape: bubble.shape
        }, bubble.scale, bubble.alpha);
      });

      floatingTexts.current.forEach(ft => {
        ctx.save(); ctx.translate(ft.x, ft.y); ctx.scale(ft.scale, ft.scale);
        ctx.font = "900 24px Outfit"; ctx.fillStyle = ft.color; ctx.strokeStyle = "black"; ctx.lineWidth = 3; ctx.textAlign = "center";
        ctx.strokeText(ft.text, 0, 0); ctx.fillText(ft.text, 0, 0); ctx.restore();
      });
      ctx.restore();

      const startX = canvasSize.current.width / 2;
      const startY = canvasSize.current.height - gridConfig.current.radius * 3;

      if (gameState === GameState.PLAYING) {
        ctx.save();
        if (isAiming && isCanceled && !projectile.current) {
          ctx.fillStyle = "rgba(255, 69, 58, 0.4)"; ctx.beginPath(); ctx.arc(startX, startY, 100, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "white"; ctx.font = "bold 16px Outfit"; ctx.textAlign = "center"; ctx.fillText("RELEASE TO CANCEL", startX, startY + 60);
        }
        ctx.restore();

        // Draw glossy black cannon (always visible during gameplay)
        const aimAngle = aimAngleRef.current || -Math.PI / 2;
        drawGlossyCannon(ctx, startX, startY, aimAngle);

        // Calculate barrel tip position for bubble placement
        // In drawGlossyCannon: barrel is translated to base top, then rotated by angle
        // Barrel extends from x=0 (base end) to x=barrelLength (tip end) in local coordinates
        // After rotation, tip is at distance barrelLength from base top in direction of angle
        const barrelLength = 60;
        const baseHeight = 35;
        const tipDistanceFromBase = baseHeight / 2 + barrelLength;
        // Tip position: distance from base center in direction of angle
        const barrelTipX = startX + Math.cos(aimAngle) * tipDistanceFromBase;
        const barrelTipY = startY + Math.sin(aimAngle) * tipDistanceFromBase;

        // Draw bubble at barrel tip (only when not shooting)
        if (!projectile.current) {
          drawBubble({
            x: barrelTipX,
            y: barrelTipY,
            color: currentBubbleColor.current
          });
        }

        // Draw next bubble preview (always visible)
        if (!['RAINBOW', 'BOMB', 'LIGHTNING', 'PUSH_BACK', 'FIREBALL', 'COLOR_MATCH'].includes(currentBubbleColor.current)) {
          const nextX = startX + gridConfig.current.radius * 4;
          const nextY = startY + 10;
          drawBubble({
            x: nextX,
            y: nextY,
            color: nextBubbleColor.current
          }, 0.6, 0.8);
        }
      }



      // ==========================================
      // RETRO CRT SCANLINE OVERLAY (always on top)
      // ==========================================
      if (CRT_SETTINGS.ENABLED && !isMobileDevice()) {
        drawCRTOverlay(ctx, canvasSize.current.width, canvasSize.current.height);
      }

    } catch (error) {
      console.error('Draw function error:', error);
    }
  };

  const getCorrectedAngle = (angle: number) => angle; // Placeholder for future calibration

  // Clip a line segment to game bounds (walls and ceiling)
  const clipLineToGameBounds = (x1: number, y1: number, x2: number, y2: number) => {
    const canvasWidth = canvasSize.current.width;
    const canvasHeight = canvasSize.current.height;
    const r = gridConfig.current.radius;
    const ceilingY = r + ceilingOffset.current;

    // Game boundaries: walls at x = r and x = width - r, ceiling at ceilingY
    const leftBound = r;
    const rightBound = canvasWidth - r;
    const topBound = ceilingY; // Ceiling
    const bottomBound = canvasHeight; // Bottom of canvas

    // Check if both points are within game bounds
    const p1InBounds = x1 >= leftBound && x1 <= rightBound && y1 >= topBound && y1 <= bottomBound;
    const p2InBounds = x2 >= leftBound && x2 <= rightBound && y2 >= topBound && y2 <= bottomBound;

    if (p1InBounds && p2InBounds) {
      return { x1, y1, x2, y2, visible: true };
    }

    if (!p1InBounds && !p2InBounds) {
      return { x1, y1, x2, y2, visible: false };
    }

    // Clip to game boundaries
    let clippedX1 = x1;
    let clippedY1 = y1;
    let clippedX2 = x2;
    let clippedY2 = y2;

    // Clip against left wall (x = leftBound)
    if (x1 < leftBound && x2 >= leftBound) {
      const t = (leftBound - x1) / (x2 - x1);
      clippedX1 = leftBound;
      clippedY1 = y1 + t * (y2 - y1);
    } else if (x2 < leftBound && x1 >= leftBound) {
      const t = (leftBound - x1) / (x2 - x1);
      clippedX2 = leftBound;
      clippedY2 = y1 + t * (y2 - y1);
    }

    // Clip against right wall (x = rightBound)
    if (x1 > rightBound && x2 <= rightBound) {
      const t = (rightBound - x1) / (x2 - x1);
      clippedX1 = rightBound;
      clippedY1 = y1 + t * (y2 - y1);
    } else if (x2 > rightBound && x1 <= rightBound) {
      const t = (rightBound - x1) / (x2 - x1);
      clippedX2 = rightBound;
      clippedY2 = y1 + t * (y2 - y1);
    }

    // Clip against ceiling (y = topBound)
    if (y1 < topBound && y2 >= topBound) {
      const t = (topBound - y1) / (y2 - y1);
      const intersectX = x1 + t * (x2 - x1);
      if (intersectX >= leftBound && intersectX <= rightBound) {
        clippedY1 = topBound;
        clippedX1 = intersectX;
      }
    } else if (y2 < topBound && y1 >= topBound) {
      const t = (topBound - y1) / (y2 - y1);
      const intersectX = x1 + t * (x2 - x1);
      if (intersectX >= leftBound && intersectX <= rightBound) {
        clippedY2 = topBound;
        clippedX2 = intersectX;
      }
    }

    // Clip against bottom (y = bottomBound) - though trajectory should stop before this
    if (y1 > bottomBound && y2 <= bottomBound) {
      const t = (bottomBound - y1) / (y2 - y1);
      const intersectX = x1 + t * (x2 - x1);
      if (intersectX >= leftBound && intersectX <= rightBound) {
        clippedY1 = bottomBound;
        clippedX1 = intersectX;
      }
    } else if (y2 > bottomBound && y1 <= bottomBound) {
      const t = (bottomBound - y1) / (y2 - y1);
      const intersectX = x1 + t * (x2 - x1);
      if (intersectX >= leftBound && intersectX <= rightBound) {
        clippedY2 = bottomBound;
        clippedX2 = intersectX;
      }
    }

    return {
      x1: clippedX1,
      y1: clippedY1,
      x2: clippedX2,
      y2: clippedY2,
      visible: true
    };
  };

  // Modified Trajectory for Aim Length Skill
  // Must match projectile physics exactly: same speed, same bounce behavior
  // Returns both endpoint and collision points for accurate line drawing
  const simulateTrajectory = (angle: number, lengthMulti: number = 1.0) => {
    const startX = canvasSize.current.width / 2;
    const startY = canvasSize.current.height - gridConfig.current.radius * 3;
    const r = gridConfig.current.radius;

    // Match exact projectile speed calculation
    const speedMulti = skillStats.projectileSpeed;
    let vx = Math.cos(angle) * SHOOT_SPEED * speedMulti;
    let vy = Math.sin(angle) * SHOOT_SPEED * speedMulti;

    let x = startX;
    let y = startY;
    const collisionPoints: { x: number, y: number }[] = []; // Track wall collision points (before bounce)

    const width = canvasSize.current.width;
    const maxFrames = Math.floor(60 * lengthMulti); // Simulate up to 60 frames scaled by skill

    // SKILL MODIFIER: Hitbox Radius (same as projectile)
    const collisionRad = (r * 2 - 6) * skillStats.hitboxRadius;

    for (let i = 0; i < maxFrames; i++) {
      const beforeX = x;
      const beforeY = y;

      // Move exactly like projectile: x += vx, y += vy
      x += vx;
      y += vy;

      // Check for bubble collision (same logic as projectile)
      let hitBubble: Bubble | null = null;
      for (const b of grid.current) {
        const dx = x - b.x;
        const dy = y - b.y;
        const distSq = dx * dx + dy * dy;
        if (distSq < collisionRad * collisionRad) {
          hitBubble = b;
          break;
        }
      }

      // If we hit a bubble, stop simulation
      if (hitBubble) {
        // Interpolate exact collision point with bubble
        const dx = x - beforeX;
        const dy = y - beforeY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          const ratio = (collisionRad - Math.sqrt((beforeX - hitBubble.x) ** 2 + (beforeY - hitBubble.y) ** 2)) / dist;
          x = beforeX + dx * ratio;
          y = beforeY + dy * ratio;
        }
        break;
      }

      // Check ceiling collision (same as projectile)
      if (y < r + ceilingOffset.current) {
        // Interpolate exact ceiling hit
        const ceilingY = r + ceilingOffset.current;
        if (beforeY > ceilingY && y <= ceilingY) {
          const ratio = (ceilingY - beforeY) / (y - beforeY);
          x = beforeX + (x - beforeX) * ratio;
          y = ceilingY;
        }
        break;
      }

      // Bounce exactly like projectile: move first, then check and clamp
      if (x < r || x > width - r) {
        // Record collision point before bounce (interpolate exact wall hit)
        const wallX = x < r ? r : width - r;
        const ratio = (wallX - beforeX) / (x - beforeX);
        const collisionX = beforeX + (x - beforeX) * ratio;
        const collisionY = beforeY + (y - beforeY) * ratio;
        collisionPoints.push({ x: collisionX, y: collisionY });

        vx *= -1;
        x = Math.max(r, Math.min(width - r, x));
      }
    }

    return { rx: x, ry: y, collisionPoints };
  };

  const getEventPos = (e: React.PointerEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const updateAim = (e: React.PointerEvent) => {
    const { x, y } = getEventPos(e);
    const startX = canvasSize.current.width / 2;
    const startY = canvasSize.current.height - gridConfig.current.radius * 3;

    const dx = x - startX;
    const dy = y - startY;

    if (dy > 0 && Math.abs(dy) > Math.abs(dx) * 0.5) {
      setIsCanceled(true);
      return;
    }

    setIsCanceled(false);
    let angle = Math.atan2(dy, dx);
    if (angle > 0) angle = angle > Math.PI / 2 ? -Math.PI : 0;
    angle = Math.max(-Math.PI + 0.1, Math.min(-0.1, angle));
    if (isMirrorMode.current) {
      const diff = angle - (-Math.PI / 2);
      angle = (-Math.PI / 2) - diff;
      angle = Math.max(-Math.PI + 0.1, Math.min(-0.1, angle));
    }

    aimAngleRef.current = angle;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (gameState !== GameState.PLAYING) return;
    if ((e.target as HTMLElement).tagName === 'BUTTON') return;
    if (!e.isPrimary) return;
    setIsAiming(true); setIsCanceled(false); updateAim(e);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (gameState !== GameState.PLAYING || !isAiming) return;
    updateAim(e);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isAiming) return;
    setIsAiming(false);
    if (isCanceled) return;
    aimAngleRef.current = getCorrectedAngle(aimAngleRef.current);
    shoot();
  };


  const loop = (time: number) => {
    try {
      // Calculate delta time for consistent physics at any frame rate
      if (lastFrameTime.current > 0) {
        deltaTime.current = Math.min((time - lastFrameTime.current) * 0.001, 1 / 30); // Cap at 30 FPS minimum
      }
      lastFrameTime.current = time;

      update();
      draw();
    } catch (error) {
      console.error('Animation loop error:', error);
    }
    requestRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        canvasSize.current = { width, height };
        const scale = 1.0;
        const radius = Math.floor(width / (GRID_COLS * 2 + 1)) * scale;
        gridConfig.current = { radius, offsetX: radius, offsetY: radius };
        if (gameState === GameState.MENU) initGame();
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    requestRef.current = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, level, inventory.activeSkin, isAiming, activeHint, activeEvent]);

  useEffect(() => {
    if (gameState === GameState.PLAYING && !isRestoringState.current && initializedLevelRef.current !== level) {
      // Initialize game only when starting a new level
      // Don't reinitialize when resuming from PAUSED state
      initializedLevelRef.current = level;
      initGame();
    }
  }, [level, gameState]);

  const powerupsList: PowerupType[] = ['RAINBOW', 'BOMB', 'LIGHTNING', 'PUSH_BACK', 'FIREBALL', 'COLOR_MATCH', 'AIM_ASSIST'];

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-slate-900 select-none touch-none">
      <canvas
        ref={canvasRef}
        className="block touch-none cursor-crosshair w-full h-full"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setIsAiming(false)}
      />

      {/* Active Modifiers HUD */}


      {/* ... Rest of HUD ... */}
      {/* Same as original HUD blocks, keeping standard layout */}
      {gameState === GameState.PLAYING && isBossLevel && bossHp.max > 0 && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-20 flex flex-col items-center">
          <div className="w-full bg-slate-900/80 backdrop-blur border border-red-500/50 rounded-full h-8 relative overflow-hidden shadow-2xl">
            <div className="h-full bg-gradient-to-r from-red-600 via-red-500 to-orange-500 transition-all duration-300 relative" style={{ width: `${(bossHp.current / bossHp.max) * 100}%` }}>
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')] opacity-30"></div>
              <div className="absolute top-0 right-0 bottom-0 w-1 bg-white/50 blur-[2px]"></div>
            </div>
            <div className="absolute inset-0 flex items-center justify-center gap-2">
              <RetroIcon name="skull" size={16} color="#ffffff" shadow={false} />
              <span className="text-xs font-black text-white drop-shadow-md tracking-widest">BOSS HP</span>
            </div>
          </div>
        </div>
      )}


      {gameState === GameState.PLAYING && activeEvent && (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 pointer-events-none opacity-80 z-10 flex flex-col items-center">
          <div className="text-[10px] font-bold tracking-widest text-white/50 bg-black/30 px-3 py-1 rounded-full uppercase mb-1">
            {activeEvent.name}
          </div>
          <div className="flex gap-1">
            {activeEvent.physics?.meteorChance ? <RetroIcon name="comet" size={16} /> : null}
            {activeEvent.physics?.windX ? <RetroIcon name="wind" size={16} /> : null}
          </div>
        </div>
      )}



      {gameState === GameState.PLAYING && !hideAllUI && (
        <>
          {/* Powerup Toggle Button */}
          <button
            onClick={() => setShowPowerups(!showPowerups)}
            className="absolute left-4 bottom-8 w-14 h-14 bg-slate-800/90 backdrop-blur border border-white/20 rounded-full flex items-center justify-center text-white z-40 pointer-events-auto hover:bg-slate-700/90 active:scale-95 transition-all shadow-lg"
            title={showPowerups ? "Hide Powerups" : "Show Powerups"}
          >
            {showPowerups ? <RetroIcon name="chevron-down" size={22} /> : <RetroIcon name="chevron-up" size={22} />}
          </button>

          {/* Collapsible Powerup Panel */}
          {showPowerups && (
            <div className="absolute left-4 bottom-16 flex flex-col gap-2 pointer-events-auto z-30 animate-in slide-in-from-bottom-2 duration-200">
              {/* AI Hint Button */}
              {inventory.hints > 0 && (
                <button
                  onClick={activateHint}
                  className={`flex flex-col items-center bg-slate-800/90 backdrop-blur border border-white/20 rounded-full p-2 active:scale-95 transition-transform min-w-[50px] shadow-lg hover:bg-slate-700/90 relative ${showAiHint ? 'animate-[pulse_1.5s_ease-in-out_infinite]' : ''}`}
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center shadow-lg border border-white/20 relative"
                    style={{
                      backgroundColor: '#06b6d4'
                    }}
                  >
                    {showAiHint && (
                      <div className="absolute inset-0 bg-cyan-400/30 rounded-full animate-pulse"></div>
                    )}
                    <RetroIcon name="brain" size={20} color="#67e8f9" />
                  </div>
                  <span className="text-[10px] font-bold text-white mt-1">{inventory.hints}</span>
                  {showAiHint && (
                    <div className="absolute -top-1 -right-1 bg-yellow-400 text-slate-900 text-[8px] font-black w-4 h-4 flex items-center justify-center rounded-full border-2 border-slate-900 animate-bounce">
                      !
                    </div>
                  )}
                </button>
              )}
              {powerupsList.map(p => inventory.powerups[p] > 0 && (
                <button
                  key={p}
                  onClick={() => activatePowerup(p)}
                  className="flex flex-col items-center bg-slate-800/90 backdrop-blur border border-white/20 rounded-full p-2 active:scale-95 transition-transform min-w-[50px] shadow-lg hover:bg-slate-700/90"
                >
                  <div className="text-2xl flex items-center justify-center">
                    {p === 'RAINBOW' && <RetroIcon name="rainbow" size={24} />}
                    {p === 'BOMB' && <RetroIcon name="bomb" size={24} />}
                    {p === 'LIGHTNING' && <RetroIcon name="lightning" size={24} />}
                    {p === 'PUSH_BACK' && <RetroIcon name="up_arrow" size={24} />}
                    {p === 'FIREBALL' && <RetroIcon name="fireball" size={24} />}
                    {p === 'COLOR_MATCH' && <RetroIcon name="lizard" size={24} />}
                    {p === 'AIM_ASSIST' && <RetroIcon name="aim" size={24} />}
                  </div>
                  <span className="text-[10px] font-bold text-white mt-1">{inventory.powerups[p]}</span>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
});

NebulaBubbleEngine.displayName = 'NebulaBubbleEngine';

export default NebulaBubbleEngine;
