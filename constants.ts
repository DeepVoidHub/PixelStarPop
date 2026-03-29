
import { BubbleColor, PowerupType, Rarity, Skin, DailyReward, Achievement, PremiumProduct, BossType, WheelReward } from './types';

// ==========================================
// RETRO THEME CONFIGURATION
// Inspired by classic 1990s arcade games like Puzzle Bobble/Bust-a-Move
// ==========================================

// Retro color palette (EGA/VGA-style limited colors)
export const RETRO_PALETTE = {
  // Primary bubble colors (classic arcade palette)
  RED: '#CC0000',      // Classic red
  BLUE: '#0044CC',     // Classic blue  
  GREEN: '#00AA00',    // Classic green
  YELLOW: '#CCAA00',   // Classic yellow/gold
  PURPLE: '#AA00AA',   // Classic magenta
  CYAN: '#00AAAA',     // Classic cyan

  // UI colors
  BACKGROUND_DARK: '#000022',    // Deep space blue
  BACKGROUND_MID: '#001144',     // Medium blue
  TEXT_PRIMARY: '#FFFFFF',        // White text
  TEXT_SECONDARY: '#AAAAAA',      // Gray text  
  TEXT_HIGHLIGHT: '#FFFF00',      // Yellow highlight
  BORDER: '#4444AA',              // Blue border
  BORDER_LIGHT: '#6666CC',        // Light blue border

  // Effect colors
  EXPLOSION: '#FF8800',   // Orange explosion
  SPARKLE: '#FFFFFF',     // White sparkle
  SHADOW: '#000000',      // Black shadow
};

// CRT scanline filter settings
export const CRT_SETTINGS = {
  ENABLED: true,            // Toggle CRT effect
  LINE_OPACITY: 0.12,       // Scanline darkness (0-1)
  LINE_SPACING: 3,          // Pixels between lines
  CURVE_INTENSITY: 0.015,   // Barrel distortion (0 = flat, 0.05 = very curved)
  VIGNETTE_INTENSITY: 0.3,  // Corner darkening (0-1)
  CHROMATIC_ABERRATION: 0,  // RGB split (0 = off)
};

// Retro pixel font settings (use web-safe fallbacks)
export const RETRO_FONT = {
  PRIMARY: '"Press Start 2P", "Courier New", monospace',
  SECONDARY: '"VT323", "Lucida Console", monospace',
  SIZE_SMALL: '8px',
  SIZE_MEDIUM: '12px',
  SIZE_LARGE: '16px',
  SIZE_XLARGE: '24px',
  SIZE_TITLE: '32px',
};

// Retro visual rendering options
export const RETRO_RENDER = {
  // Bubble rendering
  BUBBLE_STYLE: 'pixel' as const,  // 'pixel' | 'classic' | 'modern'
  BUBBLE_HIGHLIGHT_DOTS: 1,        // Single strong pixel highlight
  BUBBLE_DITHER_SHADOW: false,     // Disable dither, we will use solid banding
  BUBBLE_OUTLINE: true,            // Draw black outline
  BUBBLE_OUTLINE_WIDTH: 3,         // Thicker outline for sprite look

  // Background rendering
  BACKGROUND_STYLE: 'starfield' as const,  // 'starfield' | 'pattern' | 'solid'
  STARFIELD_DENSITY: 50,           // Number of stars
  STARFIELD_TWINKLE: true,         // Stars blink on/off
  PATTERN_TYPE: 'dots' as const,   // 'dots' | 'grid' | 'diagonal'

  // Particle effects
  PARTICLE_STYLE: 'square' as const,  // 'square' | 'circle'
  PARTICLE_COUNT: 8,               // Particles per pop (8-bit feel)
  PARTICLE_SIMPLE_PHYSICS: true,   // Simple linear motion

  // Shooter/cannon
  SHOOTER_STYLE: 'cannon' as const,  // 'cannon' | 'dinosaur' | 'arrow'
  SHOOTER_PIXEL_ART: true,         // Use pixel art rendering

  // UI elements
  UI_PIXEL_BORDERS: true,          // Use pixel-art style borders
  UI_BORDER_WIDTH: 4,              // Border thickness
  UI_EMBOSS_EFFECT: true,          // 3D emboss on buttons

  // Animation
  ANIMATION_SNAP: true,            // Snap to pixel grid (no subpixel)
  ANIMATION_FRAME_LIMIT: 12,       // Max animation frames for sprites
};

// Retro game settings
export const RETRO_GAMEPLAY = {
  // Slower, more strategic pacing
  CEILING_DROP_SPEED: 0.8,         // Multiplier for ceiling drop (< 1 = slower)
  BUBBLE_RISE_DELAY: 200,          // Ms delay before new row rises

  // Classic arcade features
  SHOW_COMBO_TEXT: true,           // Show "COMBO x3!" text
  COMBO_FLASH_SCREEN: true,        // Screen flash on combos
  SCORE_POPUP_STYLE: 'arcade' as const,  // 'arcade' | 'minimal'

  // High score
  LOCAL_HIGH_SCORES: false,         // Track local high scores
  HIGH_SCORE_ENTRIES: 10,          // Number of high score entries
  INITIALS_LENGTH: 3,              // AAA-style initials

  // Endless mode
  ENDLESS_MODE_ENABLED: true,      // Show endless mode option
  ENDLESS_SPEED_INCREASE: 0.05,    // Speed increase per level
};

// Quality Level Type
export type QualityLevel = 'LOW' | 'MEDIUM' | 'HIGH';

// Quality Settings Interface
export interface QualitySettings {
  maxParticles: number;
  maxParallaxParticles: number;
  maxForegroundParticles: number;
  maxNebulaClouds: number;
  enableNebulaClouds: boolean;
  enableBiomeEffects: boolean;
  enableShockwaves: boolean;
  shockwaveWaves: number;
  enableTrailParticles: boolean;
  enableShadows: boolean;
  enableGradientParticles: boolean;
  targetFPS: number;
  frameSkip: number;  // Skip every N frames for expensive effects
}

// Quality Presets for Performance Optimization
export const QUALITY_PRESETS: Record<QualityLevel, QualitySettings> = {
  LOW: {
    maxParticles: 50, // Reduced from 200
    maxParallaxParticles: 0, // Disabled
    maxForegroundParticles: 0, // Disabled
    maxNebulaClouds: 0,
    enableNebulaClouds: false,
    enableBiomeEffects: false,
    enableShockwaves: false, // Disabled
    shockwaveWaves: 0,
    enableTrailParticles: false,
    enableShadows: false,
    enableGradientParticles: false,
    targetFPS: 30,
    frameSkip: 2
  },
  MEDIUM: {
    maxParticles: 150, // Reduced from 500
    maxParallaxParticles: 10,
    maxForegroundParticles: 15,
    maxNebulaClouds: 2,
    enableNebulaClouds: true,
    enableBiomeEffects: false,
    enableShockwaves: true,
    shockwaveWaves: 1, // Reduced waves
    enableTrailParticles: false, // Disabled
    enableShadows: false,
    enableGradientParticles: false, // Disabled
    targetFPS: 60,
    frameSkip: 0
  },
  HIGH: {
    maxParticles: 2000,
    maxParallaxParticles: 80,
    maxForegroundParticles: 120,
    maxNebulaClouds: 8,
    enableNebulaClouds: true,
    enableBiomeEffects: true,
    enableShockwaves: true,
    shockwaveWaves: 3,
    enableTrailParticles: true,
    enableShadows: true,
    enableGradientParticles: true,
    targetFPS: 60,
    frameSkip: 0
  }
};

// Helper to detect mobile devices
export const isMobileDevice = (): boolean => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
    window.innerWidth <= 768 ||
    ('ontouchstart' in window && window.innerHeight <= 1024);
};

// Get default quality level based on device
export const getDefaultQualityLevel = (): QualityLevel => {
  if (typeof window === 'undefined') return 'HIGH';

  // Check for low-end mobile devices
  const isMobile = isMobileDevice();
  const isLowEndDevice = isMobile && (
    navigator.hardwareConcurrency <= 4 ||
    window.innerWidth <= 480
  );

  if (isLowEndDevice) return 'LOW';
  if (isMobile) return 'MEDIUM';
  return 'HIGH';
};

export const COLORS = [
  BubbleColor.RED,
  BubbleColor.BLUE,
  BubbleColor.GREEN,
  BubbleColor.YELLOW,
  BubbleColor.PURPLE,
  BubbleColor.CYAN
];

export const GRID_COLS = 11;
export const GRID_ROWS_INIT = 5;
export const BUBBLE_RADIUS_BASE = 20;
export const SHOOT_SPEED = 24;
export const CEILING_DROP_INTERVAL = 6;
export const CEILING_DROP_INTERVAL_BOSS = 3; // Faster drops on boss levels
export const MATCH_MIN = 3;
export const BOSS_LEVEL_INTERVAL = 10; // Trigger every 10 levels for testing (normally 50)
export const AI_HINT_THRESHOLD = 3; // Reduced threshold for quicker help

// Enhanced Visuals & Physics
export const PARTICLE_COUNT = 12; // Increased for better effects
export const PARTICLE_SPEED = 4;
export const PARTICLE_LIFE = 45; // Longer life for smoother animations
export const GRAVITY = 0.5;
export const BOUNCE_DAMPING = 0.6;
export const FRICTION = 0.98;

// Advanced Particle Types
export const PARTICLE_TYPES = {
  SPARKLE: 'sparkle',     // Twinkling stars with rotation
  GLOW: 'glow',          // Soft glowing orbs
  TRAIL: 'trail',        // Long trailing particles
  BURST: 'burst',        // Fast outward burst
  RIPPLES: 'ripples',    // Water-like ripple effects
  ENERGY: 'energy',      // Electric energy particles
  CHAIN: 'chain',        // Chain reaction connectors
  EXPLOSION: 'explosion', // Large explosion effects
  HEART: 'heart'         // Heart-shaped particles for love events
} as const;

// Chain Animation Constants
export const CHAIN_ANIMATION_DELAY = 50; // ms between chain pops
export const CHAIN_PARTICLE_MULTIPLIER = 1.5; // Multiplier for chain effects
export const SHOCKWAVE_WAVES = 3; // Number of concentric shockwaves

// Boss Mechanics
export const BOSS_CONFIG = {
  BASE_HP: 100, // HP per level factor
  HIT_DAMAGE: 10,
  POWERUP_DAMAGE: 50,
  ATTACK_COOLDOWN_FRAMES: 300, // 5 seconds at 60fps
  RADIUS: 60,
};

// Boss Type Configurations
export const BOSS_TYPES_CONFIG: Record<BossType, {
  name: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    eye: string;
  };
  attackCooldownMultiplier: number;
  speedMultiplier: number;
  specialAttack?: string;
}> = {
  [BossType.VOID_ORB]: {
    name: 'Void Orb',
    colors: {
      primary: '#030712',
      secondary: '#1f2937',
      accent: '#4b5563',
      eye: '#fbbf24'
    },
    attackCooldownMultiplier: 1.0,
    speedMultiplier: 1.0,
    specialAttack: 'CEILING_DROP'
  },
  [BossType.FIRE_CORE]: {
    name: 'Fire Core',
    colors: {
      primary: '#7f1d1d',
      secondary: '#991b1b',
      accent: '#dc2626',
      eye: '#f97316'
    },
    attackCooldownMultiplier: 0.8,
    speedMultiplier: 1.2,
    specialAttack: 'FIRE_PARTICLES'
  },
  [BossType.ICE_CRYSTAL]: {
    name: 'Ice Crystal',
    colors: {
      primary: '#083344',
      secondary: '#0e7490',
      accent: '#06b6d4',
      eye: '#67e8f9'
    },
    attackCooldownMultiplier: 1.1,
    speedMultiplier: 0.8,
    specialAttack: 'FREEZE_BUBBLES'
  },
  [BossType.LIGHTNING_STORM]: {
    name: 'Lightning Storm',
    colors: {
      primary: '#422006',
      secondary: '#78350f',
      accent: '#eab308',
      eye: '#fef08a'
    },
    attackCooldownMultiplier: 0.6,
    speedMultiplier: 1.5,
    specialAttack: 'LIGHTNING_CHAIN'
  },
  [BossType.TOXIC_SLIME]: {
    name: 'Toxic Slime',
    colors: {
      primary: '#14532d',
      secondary: '#166534',
      accent: '#22c55e',
      eye: '#86efac'
    },
    attackCooldownMultiplier: 0.9,
    speedMultiplier: 1.0,
    specialAttack: 'POISON_BUBBLES'
  },
  [BossType.COSMIC_ENTITY]: {
    name: 'Cosmic Entity',
    colors: {
      primary: '#581c87',
      secondary: '#7c3aed',
      accent: '#a855f7',
      eye: '#c084fc'
    },
    attackCooldownMultiplier: 1.2,
    speedMultiplier: 0.9,
    specialAttack: 'RANDOM_PATTERN'
  }
};

// Scoring
export const SCORE_POP = 10;
export const SCORE_DROP = 50;
export const COIN_REWARD_DROP = 1;

// Shop Data
// Case constants removed


// Wheel Spin Configuration
export const WHEEL_SPIN_COST = 250; // Coins per spin

export const WHEEL_REWARDS: WheelReward[] = [
  // COMMON REWARDS (28% total) - Small coins and basic items
  { type: 'COIN', value: 100, icon: 'coin', label: '100 Coins', weight: 6, rarity: Rarity.COMMON },
  { type: 'COIN', value: 250, icon: 'coin', label: '250 Coins', weight: 5, rarity: Rarity.COMMON },
  { type: 'NOTHING', value: 0, icon: 'nothing', label: 'Better Luck', weight: 25, rarity: Rarity.COMMON },

  // RARE REWARDS (37% total) - Medium coins and common powerups
  { type: 'COIN', value: 500, icon: 'coin', label: '500 Coins', weight: 4, rarity: Rarity.RARE },
  { type: 'COIN', value: 750, icon: 'coin', label: '750 Coins', weight: 3, rarity: Rarity.RARE },
  { type: 'POWERUP', value: 1, itemId: 'AIM_ASSIST', icon: 'aim', label: 'Laser Sight', weight: 5, rarity: Rarity.RARE },
  { type: 'POWERUP', value: 1, itemId: 'COLOR_MATCH', icon: 'chameleon', label: 'Chameleon', weight: 5, rarity: Rarity.RARE },
  { type: 'POWERUP', value: 1, itemId: 'RAINBOW', icon: 'rainbow', label: 'Prisma Orb', weight: 4, rarity: Rarity.RARE },
  { type: 'POWERUP', value: 1, itemId: 'BOMB', icon: 'bomb', label: 'Void Bomb', weight: 4, rarity: Rarity.RARE },
  { type: 'HINT', value: 1, icon: 'hint', label: '1 Hint', weight: 6, rarity: Rarity.RARE },

  // EPIC REWARDS (20% total) - Large coins and rare powerups
  { type: 'COIN', value: 1000, icon: 'coin', label: '1000 Coins', weight: 2, rarity: Rarity.EPIC },
  { type: 'COIN', value: 1500, icon: 'coin', label: '1500 Coins', weight: 2, rarity: Rarity.EPIC },
  { type: 'POWERUP', value: 1, itemId: 'PUSH_BACK', icon: 'push', label: 'Grav-Lift', weight: 3, rarity: Rarity.EPIC },
  { type: 'POWERUP', value: 1, itemId: 'LIGHTNING', icon: 'lightning', label: 'Zeus Bolt', weight: 3, rarity: Rarity.EPIC },
  { type: 'POWERUP', value: 1, itemId: 'FIREBALL', icon: 'fireball', label: 'Inferno', weight: 3, rarity: Rarity.EPIC },
  { type: 'HINT', value: 2, icon: 'hint', label: '2 Hints', weight: 3, rarity: Rarity.EPIC },
  { type: 'RESPIN', value: 1, icon: 'rotate', label: 'Free Respin', weight: 2, rarity: Rarity.EPIC },

  // LEGENDARY REWARDS (10% total) - Huge rewards and special items
  { type: 'COIN', value: 2000, icon: 'coin', label: '2000 Coins', weight: 1, rarity: Rarity.LEGENDARY },
  { type: 'COIN', value: 3000, icon: 'coin', label: '3000 Coins', weight: 0.5, rarity: Rarity.LEGENDARY },
  { type: 'COIN', value: 5000, icon: 'coin', label: '5000 Coins', weight: 0.5, rarity: Rarity.LEGENDARY },
  { type: 'POWERUP', value: 2, itemId: 'RAINBOW', icon: 'rainbow', label: '2x Prisma Orb', weight: 2, rarity: Rarity.LEGENDARY },
  { type: 'POWERUP', value: 3, itemId: 'BOMB', icon: 'bomb', label: '3x Void Bomb', weight: 1, rarity: Rarity.LEGENDARY },
  { type: 'HINT', value: 5, icon: 'hint', label: '5 Hints', weight: 2, rarity: Rarity.LEGENDARY },
  { type: 'SKIN', value: 1, itemId: 'RANDOM', icon: 'random', label: 'Random Skin', weight: 1, rarity: Rarity.LEGENDARY },

  // MYTHIC REWARDS (5% total) - Ultra rare special rewards
  { type: 'POWERUP', value: 5, itemId: 'FIREBALL', icon: 'fireball', label: '5x Inferno', weight: 1, rarity: Rarity.MYTHIC },
  { type: 'HINT', value: 10, icon: 'hint', label: '10 Hints', weight: 1, rarity: Rarity.MYTHIC },
  { type: 'RESPIN', value: 2, icon: 'rotate', label: 'Double Respin', weight: 1, rarity: Rarity.MYTHIC },

  // CURSED REWARDS (0.02% total) - Ultra ultra rare special rewards
  { type: 'COIN', value: 1000000, icon: 'coin', label: '1,000,000 Coins', weight: 0.005, rarity: Rarity.CURSED },
  { type: 'POWERUP', value: 1000, itemId: 'FIREBALL', icon: 'fireball', label: '1000x Inferno', weight: 0.01, rarity: Rarity.CURSED }
];

export const QUESTS_DATA = [
  { id: 'pop_100', desc: 'Pop 100 Bubbles', target: 100, reward: 50 },
  { id: 'use_bomb', desc: 'Use 5 Bombs', target: 5, reward: 100 },
  { id: 'level_10', desc: 'Reach Level 10', target: 10, reward: 200 },
  { id: 'combo_5', desc: 'Get a 5x Combo', target: 1, reward: 150 },
];

export const LIVES_CONFIG = {
  MAX_LIVES: 5,
  REGEN_MINUTES: 15,
};

export const REVIVE_COST = 200;

// Infinite Biome System
const BIOME_DEFINITIONS = [
  { name: "Deep Space", color: "#0f172a", stars: "#3b82f6", particle: "star" },
  { name: "Magma Nebula", color: "#450a0a", stars: "#ef4444", particle: "ember" },
  { name: "Bio Sector", color: "#064e3b", stars: "#22c55e", particle: "spore" },
  { name: "Ice Expanse", color: "#083344", stars: "#06b6d4", particle: "snow" },
  { name: "The Void", color: "#000000", stars: "#a855f7", particle: "void" },
];

export const BIOMES = BIOME_DEFINITIONS; // For legacy ref, usually unused with getter

export const getBiome = (level: number) => {
  // Cycle through biomes every 20 levels
  const index = Math.floor((level - 1) / 20) % BIOME_DEFINITIONS.length;
  return BIOME_DEFINITIONS[index];
};

export const OBSTACLE_CONFIG = {
  STONE_START_LEVEL: 10,
  IRON_START_LEVEL: 25,
  ICE_START_LEVEL: 40,
};

// Enhanced Daily Rewards
export const DAILY_REWARDS_DATA: DailyReward[] = [
  { day: 1, reward: '50 Coins', icon: 'coin', value: 1, type: 'COIN' },
  { day: 2, reward: 'Fireball', icon: 'fireball', value: 1, type: 'POWERUP' },
  { day: 3, reward: '100 Coins', icon: 'coin', value: 2, type: 'COIN' },
  { day: 4, reward: 'Rainbow Bubble', icon: 'rainbow', value: 2, type: 'POWERUP' },
  { day: 5, reward: '200 Coins', icon: 'coin', value: 3, type: 'COIN' },
  { day: 6, reward: 'Bolt & Bomb', icon: 'lightning', value: 3, type: 'POWERUP' },
  { day: 7, reward: '10,000 Coins', icon: 'coin', value: 10000, type: 'COIN' },
];


export const HINTS_DATA = {
  name: 'AI Hint',
  cost: 350,
  icon: 'brain',
  desc: 'AI-powered shot suggestion when you\'re stuck',
  color: '#06b6d4'
};

export const POWERUPS_DATA: { id: PowerupType; name: string; cost: number; icon: string; desc: string; color: string }[] = [
  { id: 'FIREBALL', name: 'Inferno', cost: 600, icon: 'fireball', desc: 'Explodes impact area (Earn via 7x Combo)', color: '#f97316' },
  { id: 'COLOR_MATCH', name: 'Chameleon', cost: 200, icon: 'chameleon', desc: 'Turns cluster to match your color', color: '#22c55e' },
  { id: 'RAINBOW', name: 'Prisma Orb', cost: 250, icon: 'rainbow', desc: 'Matches with any color', color: '#a855f7' },
  { id: 'BOMB', name: 'Void Bomb', cost: 400, icon: 'bomb', desc: 'Explodes a large area', color: '#ef4444' },
  { id: 'LIGHTNING', name: 'Zeus Bolt', cost: 1000, icon: 'lightning', desc: 'Clears a horizontal row', color: '#eab308' },
  { id: 'PUSH_BACK', name: 'Grav-Lift', cost: 300, icon: 'push', desc: 'Pushes ceiling back up', color: '#3b82f6' },
  { id: 'AIM_ASSIST', name: 'Laser Sight', cost: 150, icon: 'aim', desc: 'Extended aiming line', color: '#10b981' }
];

// 50+ Skins with Rarity
export const SKINS_DATA: Skin[] = [
  // --- PREMIUM EXCLUSIVE SKINS (Real Money Only) ---
  {
    id: 'HOLOTAPE',
    name: 'Holotape',
    rarity: Rarity.LEGENDARY,
    style: 'neon',
    description: 'Iridescent VHS vibes. Holographic perfection.',
    config: { id: 'retro_holotape', colors: ['#FF00FF', '#00FFFF'], pattern: 'holotape', overlay: 'none', border: true, pulse: true },
    cost: 50000,
    isPremium: false,
    premiumProductId: undefined
  },
  {
    id: 'GLITCH_CORE',
    name: 'Glitch Core',
    rarity: Rarity.LEGENDARY,
    style: 'neon',
    description: 'R̸e̶a̷l̵i̷t̶y̴ ̸i̶s̶ ̵b̸r̸o̵k̸e̵n̶.',
    config: { id: 'retro_glitch', colors: ['#FF0040', '#00FF40'], pattern: 'glitch', overlay: 'none', border: false, pulse: true },
    cost: 50000,
    isPremium: false,
    premiumProductId: undefined
  },
  {
    id: 'NEON_PULSE',
    name: 'Neon Pulse',
    rarity: Rarity.LEGENDARY,
    style: 'neon',
    description: 'Electric arcade energy. Feel the buzz.',
    config: { id: 'retro_neonpulse', colors: ['#0000FF', '#FF00FF'], pattern: 'neon_pulse', overlay: 'none', border: true, pulse: true },
    cost: 50000,
    isPremium: false,
    premiumProductId: undefined
  },
  {
    id: 'CRT_STATIC',
    name: 'CRT Static',
    rarity: Rarity.LEGENDARY,
    style: 'texture',
    description: 'Channel not found. Please stand by.',
    config: { id: 'retro_crtstatic', colors: ['#222222', '#AAAAAA'], pattern: 'crt_static', overlay: 'none', border: true, pulse: true },
    cost: 50000,
    isPremium: false,
    premiumProductId: undefined
  },
  {
    id: 'CHROMA_SHIFT',
    name: 'Chroma Shift',
    rarity: Rarity.LEGENDARY,
    style: 'neon',
    description: 'Every color. Every moment. Pure spectrum.',
    config: { id: 'retro_chromashift', colors: ['#FF0000', '#00FF00'], pattern: 'chroma_shift', overlay: 'none', border: false, pulse: true },
    cost: 50000,
    isPremium: false,
    premiumProductId: undefined
  },

  // --- DEFAULT ---

  {
    id: 'NEBULA',
    name: 'Retro Standard',
    rarity: Rarity.COMMON,
    style: 'classic',
    description: 'The classic 8-bit experience.',
    config: {
      id: 'retro_std',
      colors: ['#FFFFFF', '#000000'], // Colors are overridden by bubble color usually, this is fallback
      pattern: 'solid',
      overlay: 'shine',
      border: true
    },
    cost: 2500
  },

  // --- BASIC PATTERNS ---
  {
    id: 'STRIPES',
    name: 'Retro Stripes',
    rarity: Rarity.COMMON,
    style: 'texture',
    description: 'Banded for her pleasure.',
    config: {
      id: 'retro_stripes',
      colors: ['#FFFFFF', '#000000'],
      pattern: 'striped',
      overlay: 'shine',
      border: true
    },
    cost: 2500
  },
  {
    id: 'DOTS',
    name: 'Polka Dots',
    rarity: Rarity.COMMON,
    style: 'texture',
    description: 'Spotty coverage.',
    config: {
      id: 'retro_dots',
      colors: ['#FFFFFF', '#000000'],
      pattern: 'dots',
      overlay: 'shine',
      border: true
    },
    cost: 2500
  },
  {
    id: 'RINGS',
    name: 'Saturn',
    rarity: Rarity.RARE,
    style: 'planet',
    description: 'Ringed beauty.',
    config: {
      id: 'retro_rings',
      colors: ['#FFFFFF', '#000000'],
      pattern: 'ring',
      overlay: 'matte',
      border: true
    },
    cost: 5000
  },

  // --- ADVANCED LOOKS ---

  {
    id: 'CHECKER',
    name: 'Chess Board',
    rarity: Rarity.RARE,
    style: 'texture',
    description: 'Your move.',
    config: {
      id: 'retro_check',
      colors: ['#FFFFFF', '#000000'],
      pattern: 'checkered',
      overlay: 'shine',
      border: true
    },
    cost: 5000
  },
  {
    id: 'MATTE',
    name: 'Flat Earth',
    rarity: Rarity.COMMON,
    style: 'classic',
    description: 'No shine, just color.',
    config: {
      id: 'retro_matte',
      colors: ['#FFFFFF', '#000000'],
      pattern: 'solid',
      overlay: 'matte',
      border: true
    },
    cost: 2500
  },
  // --- NEW ADDITIONS (10) ---
  {
    id: 'CANDY_CANE',
    name: 'Minty',
    rarity: Rarity.COMMON,
    style: 'texture',
    description: 'Fresh breath.',
    config: { id: 'retro_candy', colors: ['#FFFFFF', '#FF0000'], pattern: 'striped', overlay: 'glare', border: true },
    cost: 2500
  },
  {
    id: 'TOXIC',
    name: 'Hazard',
    rarity: Rarity.EPIC,
    style: 'neon',
    description: 'Radioactive warning.',
    config: { id: 'retro_toxic', colors: ['#000000', '#39FF14'], pattern: 'cracked', overlay: 'none', border: true, pulse: true },
    cost: 15000
  },
  {
    id: 'MIDNIGHT',
    name: 'Midnight',
    rarity: Rarity.RARE,
    style: 'void',
    description: 'Deepest blue.',
    config: { id: 'retro_midnight', colors: ['#191970', '#FFFFFF'], pattern: 'sparkles', overlay: 'matte', border: false },
    cost: 5000
  },
  {
    id: 'ENDER',
    name: 'Ender Pearl',
    rarity: Rarity.EPIC,
    style: 'void',
    description: 'Teleport away.',
    config: { id: 'retro_ender', colors: ['#006400', '#800080'], pattern: 'portal', overlay: 'shine', border: true, pulse: true },
    cost: 15000
  },
  {
    id: 'WATERMELON',
    name: 'Melon',
    rarity: Rarity.RARE,
    style: 'texture',
    description: 'Summer vibes.',
    config: { id: 'retro_melon', colors: ['#FF6347', '#228B22'], pattern: 'waves', overlay: 'glare', border: true },
    cost: 5000
  },
  {
    id: 'LAVA',
    name: 'Molten',
    rarity: Rarity.EPIC,
    style: 'planet',
    description: 'Hot stuff.',
    config: { id: 'retro_lava', colors: ['#8B0000', '#FF4500'], pattern: 'plasma', overlay: 'none', border: true, pulse: true },
    cost: 15000
  },
  // --- LEGENDARY SKINS (4) ---
  {
    id: 'DRAGON',
    name: 'Dragon Scale',
    rarity: Rarity.LEGENDARY,
    style: 'texture',
    description: 'Ancient fire.',
    config: { id: 'retro_dragon', colors: ['#8B0000', '#FFD700'], pattern: 'scales', overlay: 'shine', border: true, pulse: true },
    cost: 50000
  },
  {
    id: 'CYBER',
    name: 'Cyber Grid',
    rarity: Rarity.LEGENDARY,
    style: 'neon',
    description: 'The matrix.',
    config: { id: 'retro_cyber', colors: ['#000000', '#00FF00'], pattern: 'grid', overlay: 'none', border: true, pulse: true },
    cost: 50000
  },
  {
    id: 'VOID_WALKER',
    name: 'Void Walker',
    rarity: Rarity.LEGENDARY,
    style: 'void',
    description: 'Stare into the abyss.',
    config: { id: 'retro_void', colors: ['#000000', '#4B0082'], pattern: 'portal', overlay: 'matte', border: false, pulse: true },
    cost: 50000
  },
  {
    id: 'ROYAL',
    name: 'Royal Crest',
    rarity: Rarity.LEGENDARY,
    style: 'classic',
    description: 'Fit for a king.',
    config: { id: 'retro_royal', colors: ['#4B0082', '#FFD700'], pattern: 'cross', overlay: 'glare', border: true },
    cost: 50000
  },

  // --- MYTHIC SKIN (1) ---
  {
    id: 'CELESTIAL',
    name: 'Celestial',
    rarity: Rarity.MYTHIC,
    style: 'void',
    description: 'Born from the stars.',
    config: { id: 'retro_celestial', colors: ['#000000', '#FF00FF'], pattern: 'galaxy', overlay: 'none', border: false, pulse: true },
    cost: 250000
  }
];

export const RARITY_COLORS = {
  [Rarity.COMMON]: '#94a3b8',
  [Rarity.RARE]: '#3b82f6',
  [Rarity.EPIC]: '#a855f7',
  [Rarity.LEGENDARY]: '#eab308',
  [Rarity.MYTHIC]: '#ef4444',
  [Rarity.CURSED]: '#be123c'
};

// Product IDs array - using the original product IDs from the shop
export const PRODUCT_IDS: string[] = [];

export const PREMIUM_PRODUCTS: PremiumProduct[] = [];

// --- ACHIEVEMENTS DATA (100+) ---
export const ACHIEVEMENTS_DATA: Achievement[] = [
  // PROGRESSION - LEVEL MILESTONES (18)
  { id: 'LVL_5', name: 'Novice Explorer', description: 'Reach Level 5', icon: 'play', category: 'PROGRESSION', targetValue: 5, metricId: 'max_level', xpReward: 500 },
  { id: 'LVL_10', name: 'Star Voyager', description: 'Reach Level 10', icon: 'star', category: 'PROGRESSION', targetValue: 10, metricId: 'max_level', xpReward: 1000 },
  { id: 'LVL_15', name: 'Space Cadet', description: 'Reach Level 15', icon: 'star', category: 'PROGRESSION', targetValue: 15, metricId: 'max_level', xpReward: 1500 },
  { id: 'LVL_20', name: 'Cosmic Cadet', description: 'Reach Level 20', icon: 'star', category: 'PROGRESSION', targetValue: 20, metricId: 'max_level', xpReward: 2000 },
  { id: 'LVL_25', name: 'Galaxy Ranger', description: 'Reach Level 25', icon: 'star', category: 'PROGRESSION', targetValue: 25, metricId: 'max_level', xpReward: 2500 },
  { id: 'LVL_30', name: 'Stellar Scout', description: 'Reach Level 30', icon: 'eye', category: 'PROGRESSION', targetValue: 30, metricId: 'max_level', xpReward: 3000 },
  { id: 'WORLD_NEON', name: 'Bright Lights', description: 'Unlock Neon City', icon: 'sparkles', category: 'PROGRESSION', targetValue: 1, metricId: 'world_unlocked_NEON_CITY', xpReward: 3000 },
  { id: 'WORLD_LAVA', name: 'Hot Stuff', description: 'Unlock Lava Jungle', icon: 'fireball', category: 'PROGRESSION', targetValue: 1, metricId: 'world_unlocked_LAVA_JUNGLE', xpReward: 5000 },
  { id: 'QUEST_50', name: 'Contract Hunter', description: 'Complete 50 Quests', icon: 'package', category: 'PROGRESSION', targetValue: 50, metricId: 'quests_completed', xpReward: 7500 },
  { id: 'DAILY_30', name: 'Daily Habit', description: 'Collect 30 Daily Rewards', icon: 'calendar', category: 'PROGRESSION', targetValue: 30, metricId: 'daily_rewards_collected', xpReward: 10000 },
  { id: 'LVL_40', name: 'Nebula Navigator', description: 'Reach Level 40', icon: 'map', category: 'PROGRESSION', targetValue: 40, metricId: 'max_level', xpReward: 4000 },
  { id: 'LVL_50', name: 'Cosmic Veteran', description: 'Reach Level 50', icon: 'trophy', category: 'PROGRESSION', targetValue: 50, metricId: 'max_level', xpReward: 5000 },
  { id: 'LVL_60', name: 'Star Commander', description: 'Reach Level 60', icon: 'star', category: 'PROGRESSION', targetValue: 60, metricId: 'max_level', xpReward: 6000 },
  { id: 'LVL_75', name: 'Galaxy General', description: 'Reach Level 75', icon: 'trophy', category: 'PROGRESSION', targetValue: 75, metricId: 'max_level', xpReward: 7500 },
  { id: 'LVL_100', name: 'Nebula Legend', description: 'Reach Level 100', icon: 'crown', category: 'PROGRESSION', targetValue: 100, metricId: 'max_level', xpReward: 10000 },
  { id: 'LVL_125', name: 'Cosmic Champion', description: 'Reach Level 125', icon: 'trophy', category: 'PROGRESSION', targetValue: 125, metricId: 'max_level', xpReward: 12500 },
  { id: 'LVL_150', name: 'Stellar Sovereign', description: 'Reach Level 150', icon: 'crown', category: 'PROGRESSION', targetValue: 150, metricId: 'max_level', xpReward: 15000 },
  { id: 'LVL_200', name: 'Galaxy Guardian', description: 'Reach Level 200', icon: 'star', category: 'PROGRESSION', targetValue: 200, metricId: 'max_level', xpReward: 20000 },
  { id: 'LVL_250', name: 'Cosmic Conqueror', description: 'Reach Level 250', icon: 'star', category: 'PROGRESSION', targetValue: 250, metricId: 'max_level', xpReward: 25000 },
  { id: 'LVL_300', name: 'Nebula Nemesis', description: 'Reach Level 300', icon: 'star', category: 'PROGRESSION', targetValue: 300, metricId: 'max_level', xpReward: 30000 },
  { id: 'LVL_400', name: 'Stellar Sage', description: 'Reach Level 400', icon: 'brain', category: 'PROGRESSION', targetValue: 400, metricId: 'max_level', xpReward: 40000 },
  { id: 'LVL_500', name: 'Cosmic Deity', description: 'Reach Level 500', icon: 'sparkles', category: 'PROGRESSION', targetValue: 500, metricId: 'max_level', xpReward: 50000 },

  // SKILL - COMBO (11)
  { id: 'COMBO_3', name: 'Triple Threat', description: 'Get a 3x Combo', icon: 'aim', category: 'SKILL', targetValue: 3, metricId: 'best_combo', xpReward: 300 },
  { id: 'COMBO_5', name: 'High Five', description: 'Get a 5x Combo', icon: 'star', category: 'SKILL', targetValue: 5, metricId: 'best_combo', xpReward: 500 },
  { id: 'COMBO_7', name: 'Lucky Seven', description: 'Get a 7x Combo', icon: 'star', category: 'SKILL', targetValue: 7, metricId: 'best_combo', xpReward: 700 },
  { id: 'COMBO_10', name: 'Chain Reaction', description: 'Get a 10x Combo', icon: 'lightning', category: 'SKILL', targetValue: 10, metricId: 'best_combo', xpReward: 1000 },
  { id: 'COMBO_12', name: 'Dozen Delight', description: 'Get a 12x Combo', icon: 'star', category: 'SKILL', targetValue: 12, metricId: 'best_combo', xpReward: 1500 },
  { id: 'COMBO_15', name: 'Fifteen Fury', description: 'Get a 15x Combo', icon: 'lightning', category: 'SKILL', targetValue: 15, metricId: 'best_combo', xpReward: 2000 },
  { id: 'COMBO_20', name: 'Unstoppable', description: 'Get a 20x Combo', icon: 'fireball', category: 'SKILL', targetValue: 20, metricId: 'best_combo', xpReward: 3000 },
  { id: 'COMBO_25', name: 'Quarter Century', description: 'Get a 25x Combo', icon: 'bomb', category: 'SKILL', targetValue: 25, metricId: 'best_combo', xpReward: 4000 },
  { id: 'COMBO_30', name: 'Triple Threat Master', description: 'Get a 30x Combo', icon: 'star', category: 'SKILL', targetValue: 30, metricId: 'best_combo', xpReward: 5000 },
  { id: 'COMBO_40', name: 'Forty Fury', description: 'Get a 40x Combo', icon: 'sparkles', category: 'SKILL', targetValue: 40, metricId: 'best_combo', xpReward: 7500 },
  { id: 'COMBO_50', name: 'Combo God', description: 'Get a 50x Combo', icon: 'crown', category: 'SKILL', targetValue: 50, metricId: 'best_combo', xpReward: 10000 },

  // SKILL - PERFECT LEVELS (5)
  { id: 'PERFECT_1', name: 'Sharpshooter', description: 'Clear a level without missing a shot', icon: 'aim', category: 'SKILL', targetValue: 1, metricId: 'perfect_levels', xpReward: 2000 },
  { id: 'PERFECT_5', name: 'Perfect Five', description: 'Clear 5 levels without missing', icon: 'star', category: 'SKILL', targetValue: 5, metricId: 'perfect_levels', xpReward: 5000 },
  { id: 'PERFECT_10', name: 'Perfect Ten', description: 'Clear 10 levels without missing', icon: 'star', category: 'SKILL', targetValue: 10, metricId: 'perfect_levels', xpReward: 10000 },
  { id: 'PERFECT_25', name: 'Perfect Master', description: 'Clear 25 levels without missing', icon: 'trophy', category: 'SKILL', targetValue: 25, metricId: 'perfect_levels', xpReward: 25000 },
  { id: 'PERFECT_50', name: 'Zen Master', description: 'Clear 50 levels without missing', icon: 'star', category: 'SKILL', targetValue: 50, metricId: 'perfect_levels', xpReward: 50000 },

  // SKILL - DROPS (5)
  { id: 'DROP_SKILL_30', name: 'Cascade', description: 'Drop 30 bubbles in one shot', icon: 'wave', category: 'SKILL', targetValue: 30, metricId: 'max_drop', xpReward: 1500 },
  { id: 'DROP_SKILL_50', name: 'Let It Rain', description: 'Drop 50 bubbles in one shot', icon: 'rain', category: 'SKILL', targetValue: 50, metricId: 'max_drop', xpReward: 2000 },
  { id: 'DROP_SKILL_75', name: 'Downpour', description: 'Drop 75 bubbles in one shot', icon: 'rain', category: 'SKILL', targetValue: 75, metricId: 'max_drop', xpReward: 3000 },
  { id: 'DROP_SKILL_100', name: 'Deluge', description: 'Drop 100 bubbles in one shot', icon: 'wave', category: 'SKILL', targetValue: 100, metricId: 'max_drop', xpReward: 5000 },
  { id: 'DROP_SKILL_150', name: 'Avalanche', description: 'Drop 150 bubbles in one shot', icon: 'mountain', category: 'SKILL', targetValue: 150, metricId: 'max_drop', xpReward: 10000 },

  // SKILL - CLOSE CALLS (3)
  { id: 'CLOSE_CALL_1', name: 'Brink of Death', description: 'Clear a level with bubbles touching the danger line', icon: 'warning', category: 'SKILL', targetValue: 1, metricId: 'close_calls', xpReward: 1000 },
  { id: 'CLOSE_CALL_5', name: 'Living Dangerously', description: 'Clear 5 levels with close calls', icon: 'shock', category: 'SKILL', targetValue: 5, metricId: 'close_calls', xpReward: 3000 },
  { id: 'CLOSE_CALL_10', name: 'Death Defier', description: 'Clear 10 levels with close calls', icon: 'skull', category: 'SKILL', targetValue: 10, metricId: 'close_calls', xpReward: 5000 },

  // USAGE - POPS (12)
  { id: 'POP_100', name: 'Bubble Popper', description: 'Pop 100 bubbles total', icon: 'balloon', category: 'USAGE', targetValue: 100, metricId: 'total_pops', xpReward: 200 },
  { id: 'POP_500', name: 'Bubble Burster', description: 'Pop 500 bubbles total', icon: 'bomb', category: 'USAGE', targetValue: 500, metricId: 'total_pops', xpReward: 800 },
  { id: 'POP_1000', name: 'Bubble Master', description: 'Pop 1,000 bubbles total', icon: 'pin', category: 'USAGE', targetValue: 1000, metricId: 'total_pops', xpReward: 1500 },
  { id: 'POP_2500', name: 'Bubble Expert', description: 'Pop 2,500 bubbles total', icon: 'target', category: 'USAGE', targetValue: 2500, metricId: 'total_pops', xpReward: 3000 },
  { id: 'POP_5000', name: 'Bubble Champion', description: 'Pop 5,000 bubbles total', icon: 'trophy', category: 'USAGE', targetValue: 5000, metricId: 'total_pops', xpReward: 5000 },
  { id: 'POP_10000', name: 'Bubble Legend', description: 'Pop 10,000 bubbles total', icon: 'bomb', category: 'USAGE', targetValue: 10000, metricId: 'total_pops', xpReward: 10000 },
  { id: 'POP_25000', name: 'Bubble Hero', description: 'Pop 25,000 bubbles total', icon: 'hero', category: 'USAGE', targetValue: 25000, metricId: 'total_pops', xpReward: 20000 },
  { id: 'POP_50000', name: 'Bubble Titan', description: 'Pop 50,000 bubbles total', icon: 'monster', category: 'USAGE', targetValue: 50000, metricId: 'total_pops', xpReward: 35000 },
  { id: 'POP_100000', name: 'Bubble God', description: 'Pop 100,000 bubbles total', icon: 'planet', category: 'USAGE', targetValue: 100000, metricId: 'total_pops', xpReward: 50000 },
  { id: 'POP_250000', name: 'Bubble Deity', description: 'Pop 250,000 bubbles total', icon: 'galaxy', category: 'USAGE', targetValue: 250000, metricId: 'total_pops', xpReward: 75000 },
  { id: 'POP_500000', name: 'Bubble Overlord', description: 'Pop 500,000 bubbles total', icon: 'crown', category: 'USAGE', targetValue: 500000, metricId: 'total_pops', xpReward: 100000 },
  { id: 'POP_1000000', name: 'Bubble Universe', description: 'Pop 1,000,000 bubbles total', icon: 'shooting_star', category: 'USAGE', targetValue: 1000000, metricId: 'total_pops', xpReward: 200000 },

  // USAGE - DROPS (7)
  { id: 'DROP_TOTAL_100', name: 'Dropper', description: 'Drop 100 bubbles total', icon: 'drop', category: 'USAGE', targetValue: 100, metricId: 'total_dropped', xpReward: 500 },
  { id: 'DROP_TOTAL_500', name: 'Rainmaker', description: 'Drop 500 bubbles total', icon: 'rain', category: 'USAGE', targetValue: 500, metricId: 'total_dropped', xpReward: 1500 },
  { id: 'DROP_TOTAL_1000', name: 'Avalanche', description: 'Drop 1,000 bubbles total', icon: 'mountain', category: 'USAGE', targetValue: 1000, metricId: 'total_dropped', xpReward: 2500 },
  { id: 'DROP_TOTAL_5000', name: 'Cascade Master', description: 'Drop 5,000 bubbles total', icon: 'wave', category: 'USAGE', targetValue: 5000, metricId: 'total_dropped', xpReward: 5000 },
  { id: 'DROP_TOTAL_10000', name: 'Deluge Master', description: 'Drop 10,000 bubbles total', icon: 'splash', category: 'USAGE', targetValue: 10000, metricId: 'total_dropped', xpReward: 10000 },
  { id: 'DROP_TOTAL_25000', name: 'Flood Master', description: 'Drop 25,000 bubbles total', icon: 'wave', category: 'USAGE', targetValue: 25000, metricId: 'total_dropped', xpReward: 20000 },
  { id: 'DROP_TOTAL_50000', name: 'Tsunami Master', description: 'Drop 50,000 bubbles total', icon: 'wave', category: 'USAGE', targetValue: 50000, metricId: 'total_dropped', xpReward: 35000 },

  // USAGE - POWERUPS - BOMB (4)
  { id: 'SHOP_10', name: 'Big Spender', description: 'Buy 10 items from the Shop', icon: 'shop', category: 'USAGE', targetValue: 10, metricId: 'shop_purchases', xpReward: 1500 },
  { id: 'SHOP_50', name: 'VIP Customer', description: 'Buy 50 items from the Shop', icon: 'shop', category: 'USAGE', targetValue: 50, metricId: 'shop_purchases', xpReward: 5000 },
  { id: 'USE_BOMB_50', name: 'Demolition Specialist', description: 'Use 50 Bombs', icon: 'bomb', category: 'USAGE', targetValue: 50, metricId: 'powerup_bomb_used', xpReward: 2500 },
  { id: 'USE_BOMB_100', name: 'Bomb Expert', description: 'Use 100 Bombs', icon: 'bomb', category: 'USAGE', targetValue: 100, metricId: 'use_bomb', xpReward: 2000 },
  { id: 'USE_BOMB_250', name: 'Bomb Master', description: 'Use 250 Bombs', icon: 'bomb', category: 'USAGE', targetValue: 250, metricId: 'use_bomb', xpReward: 5000 },
  { id: 'USE_BOMB_500', name: 'Bomb God', description: 'Use 500 Bombs', icon: 'bomb', category: 'USAGE', targetValue: 500, metricId: 'use_bomb', xpReward: 10000 },

  // USAGE - POWERUPS - RAINBOW (4)
  { id: 'USE_RAINBOW_50', name: 'Color Theorist', description: 'Use 50 Rainbow Bubbles', icon: 'rainbow', category: 'USAGE', targetValue: 50, metricId: 'powerup_rainbow_used', xpReward: 2500 },
  { id: 'USE_RAINBOW_100', name: 'Rainbow Expert', description: 'Use 100 Rainbow Bubbles', icon: 'rainbow', category: 'USAGE', targetValue: 100, metricId: 'use_rainbow', xpReward: 2000 },
  { id: 'USE_RAINBOW_250', name: 'Rainbow Master', description: 'Use 250 Rainbow Bubbles', icon: 'rainbow', category: 'USAGE', targetValue: 250, metricId: 'use_rainbow', xpReward: 5000 },
  { id: 'USE_RAINBOW_500', name: 'Rainbow God', description: 'Use 500 Rainbow Bubbles', icon: 'rainbow', category: 'USAGE', targetValue: 500, metricId: 'use_rainbow', xpReward: 10000 },

  // USAGE - POWERUPS - LIGHTNING (4)
  { id: 'USE_BOLT_50', name: 'Zeus', description: 'Use 50 Lightning Bolts', icon: 'lightning', category: 'USAGE', targetValue: 50, metricId: 'use_lightning', xpReward: 1000 },
  { id: 'USE_BOLT_100', name: 'Thunder Expert', description: 'Use 100 Lightning Bolts', icon: 'lightning', category: 'USAGE', targetValue: 100, metricId: 'use_lightning', xpReward: 2000 },
  { id: 'USE_BOLT_250', name: 'Thunder Master', description: 'Use 250 Lightning Bolts', icon: 'lightning', category: 'USAGE', targetValue: 250, metricId: 'use_lightning', xpReward: 5000 },
  { id: 'USE_BOLT_500', name: 'Thunder God', description: 'Use 500 Lightning Bolts', icon: 'lightning', category: 'USAGE', targetValue: 500, metricId: 'use_lightning', xpReward: 10000 },

  // USAGE - POWERUPS - FIREBALL (4)
  { id: 'USE_FIRE_50', name: 'Pyromaniac', description: 'Use 50 Fireballs', icon: 'fireball', category: 'USAGE', targetValue: 50, metricId: 'powerup_fireball_used', xpReward: 2500 },
  { id: 'USE_FIRE_100', name: 'Fire Expert', description: 'Use 100 Fireballs', icon: 'fireball', category: 'USAGE', targetValue: 100, metricId: 'use_fireball', xpReward: 2000 },
  { id: 'USE_FIRE_250', name: 'Fire Master', description: 'Use 250 Fireballs', icon: 'fireball', category: 'USAGE', targetValue: 250, metricId: 'use_fireball', xpReward: 5000 },
  { id: 'USE_FIRE_500', name: 'Fire God', description: 'Use 500 Fireballs', icon: 'fireball', category: 'USAGE', targetValue: 500, metricId: 'use_fireball', xpReward: 10000 },

  // USAGE - POWERUPS - OTHER (8)
  { id: 'USE_PUSH_50', name: 'Grav-Lift User', description: 'Use 50 Grav-Lifts', icon: 'up_arrow', category: 'USAGE', targetValue: 50, metricId: 'use_push', xpReward: 1000 },
  { id: 'USE_PUSH_100', name: 'Grav-Lift Expert', description: 'Use 100 Grav-Lifts', icon: 'up_arrow', category: 'USAGE', targetValue: 100, metricId: 'use_push', xpReward: 2000 },
  { id: 'USE_AIM_50', name: 'Laser Sight User', description: 'Use 50 Laser Sights', icon: 'target', category: 'USAGE', targetValue: 50, metricId: 'use_aim', xpReward: 1000 },
  { id: 'USE_AIM_100', name: 'Laser Sight Expert', description: 'Use 100 Laser Sights', icon: 'target', category: 'USAGE', targetValue: 100, metricId: 'use_aim', xpReward: 2000 },
  { id: 'USE_COLOR_50', name: 'Chameleon User', description: 'Use 50 Chameleons', icon: 'lizard', category: 'USAGE', targetValue: 50, metricId: 'use_color_match', xpReward: 1000 },
  { id: 'USE_COLOR_100', name: 'Chameleon Expert', description: 'Use 100 Chameleons', icon: 'lizard', category: 'USAGE', targetValue: 100, metricId: 'use_color_match', xpReward: 2000 },
  { id: 'USE_POWERUP_TOTAL_100', name: 'Powerup Collector', description: 'Use 100 Powerups total', icon: 'gift', category: 'USAGE', targetValue: 100, metricId: 'use_powerup_total', xpReward: 2000 },
  { id: 'USE_POWERUP_TOTAL_500', name: 'Powerup Master', description: 'Use 500 Powerups total', icon: 'gift', category: 'USAGE', targetValue: 500, metricId: 'use_powerup_total', xpReward: 10000 },
  { id: 'USE_HINT_100', name: 'Strategic Mind', description: 'Use 100 Hints', icon: 'brain', category: 'USAGE', targetValue: 100, metricId: 'hints_used', xpReward: 5000 },

  // USAGE - SCORE (5)
  { id: 'SCORE_10K', name: 'Score Starter', description: 'Score 10,000 points in one game', icon: 'star', category: 'USAGE', targetValue: 10000, metricId: 'best_score', xpReward: 1000 },
  { id: 'SCORE_25K', name: 'Score Expert', description: 'Score 25,000 points in one game', icon: 'star', category: 'USAGE', targetValue: 25000, metricId: 'best_score', xpReward: 2500 },
  { id: 'SCORE_50K', name: 'Score Master', description: 'Score 50,000 points in one game', icon: 'sparkles', category: 'USAGE', targetValue: 50000, metricId: 'best_score', xpReward: 5000 },
  { id: 'SCORE_100K', name: 'Score Legend', description: 'Score 100,000 points in one game', icon: 'crown', category: 'USAGE', targetValue: 100000, metricId: 'best_score', xpReward: 10000 },
  { id: 'SCORE_250K', name: 'Score God', description: 'Score 250,000 points in one game', icon: 'galaxy', category: 'USAGE', targetValue: 250000, metricId: 'best_score', xpReward: 25000 },

  // USAGE - SHOTS FIRED (5)
  { id: 'SHOTS_1000', name: 'Trigger Happy', description: 'Fire 1,000 shots', icon: 'gun', category: 'USAGE', targetValue: 1000, metricId: 'shots_fired', xpReward: 500 },
  { id: 'SHOTS_5000', name: 'Rapid Fire', description: 'Fire 5,000 shots', icon: 'gun', category: 'USAGE', targetValue: 5000, metricId: 'shots_fired', xpReward: 2000 },
  { id: 'SHOTS_10000', name: 'Gun Master', description: 'Fire 10,000 shots', icon: 'gun', category: 'USAGE', targetValue: 10000, metricId: 'shots_fired', xpReward: 5000 },
  { id: 'SHOTS_25000', name: 'Gun Legend', description: 'Fire 25,000 shots', icon: 'gun', category: 'USAGE', targetValue: 25000, metricId: 'shots_fired', xpReward: 10000 },
  { id: 'SHOTS_50000', name: 'Gun God', description: 'Fire 50,000 shots', icon: 'gun', category: 'USAGE', targetValue: 50000, metricId: 'shots_fired', xpReward: 20000 },

  // USAGE - SESSION TIME (4)
  { id: 'TIME_15', name: 'Quick Session', description: 'Play for 15 minutes in one session', icon: 'timer', category: 'USAGE', targetValue: 15, metricId: 'session_minutes', xpReward: 500 },
  { id: 'TIME_30', name: 'Addict', description: 'Play for 30 minutes in one session', icon: 'hourglass', category: 'USAGE', targetValue: 30, metricId: 'session_minutes', xpReward: 1000 },
  { id: 'TIME_60', name: 'Marathon', description: 'Play for 60 minutes in one session', icon: 'runner', category: 'USAGE', targetValue: 60, metricId: 'session_minutes', xpReward: 2000 },
  { id: 'TIME_120', name: 'Ultra Marathon', description: 'Play for 120 minutes in one session', icon: 'runner', category: 'USAGE', targetValue: 120, metricId: 'session_minutes', xpReward: 5000 },

  // COLLECTION - SKINS (10)
  { id: 'SKIN_5', name: 'Fashionista', description: 'Unlock 5 Skins', icon: 'shirt', category: 'COLLECTION', targetValue: 5, metricId: 'skins_owned', xpReward: 500 },
  { id: 'COLLECT_10', name: 'Skin Collector', description: 'Unlock 10 Skins', icon: 'palette', category: 'COLLECTION', targetValue: 10, metricId: 'skins_owned', xpReward: 2000 },
  { id: 'COLLECT_25', name: 'Skin Enthusiast', description: 'Unlock 25 Skins', icon: 'palette', category: 'COLLECTION', targetValue: 25, metricId: 'skins_owned', xpReward: 5000 },
  { id: 'COLLECT_50', name: 'Skin Hoarder', description: 'Unlock 50 Skins', icon: 'crown', category: 'COLLECTION', targetValue: 50, metricId: 'skins_owned', xpReward: 10000 },
  { id: 'SKIN_10', name: 'Style Master', description: 'Unlock 10 Skins', icon: 'tie', category: 'COLLECTION', targetValue: 10, metricId: 'skins_owned', xpReward: 1000 },
  { id: 'SKIN_15', name: 'Wardrobe', description: 'Unlock 15 Skins', icon: 'dress', category: 'COLLECTION', targetValue: 15, metricId: 'skins_owned', xpReward: 1500 },
  { id: 'SKIN_20', name: 'Wardrobe Malfunction', description: 'Unlock 20 Skins', icon: 'hat', category: 'COLLECTION', targetValue: 20, metricId: 'skins_owned', xpReward: 2000 },
  { id: 'SKIN_25', name: 'Fashion Icon', description: 'Unlock 25 Skins', icon: 'crown', category: 'COLLECTION', targetValue: 25, metricId: 'skins_owned', xpReward: 3000 },
  { id: 'SKIN_30', name: 'Style Legend', description: 'Unlock 30 Skins', icon: 'sparkles', category: 'COLLECTION', targetValue: 30, metricId: 'skins_owned', xpReward: 4000 },
  { id: 'SKIN_35', name: 'Fashion God', description: 'Unlock 35 Skins', icon: 'star', category: 'COLLECTION', targetValue: 35, metricId: 'skins_owned', xpReward: 5000 },
  { id: 'SKIN_40', name: 'Ultimate Style', description: 'Unlock 40 Skins', icon: 'diamond', category: 'COLLECTION', targetValue: 40, metricId: 'skins_owned', xpReward: 6000 },
  { id: 'SKIN_45', name: 'Complete Collection', description: 'Unlock 45 Skins', icon: 'palette', category: 'COLLECTION', targetValue: 45, metricId: 'skins_owned', xpReward: 7500 },
  { id: 'SKIN_50', name: 'Master Collector', description: 'Unlock 50 Skins', icon: 'trophy', category: 'COLLECTION', targetValue: 50, metricId: 'skins_owned', xpReward: 10000 },

  // COLLECTION - RARITY SPECIFIC (5)
  { id: 'SKIN_ALL_RARE', name: 'Rare Collector', description: 'Unlock all Rare Skins', icon: 'gem', category: 'COLLECTION', targetValue: 15, metricId: 'skins_rare', xpReward: 5000 },
  { id: 'SKIN_ALL_EPIC', name: 'Epic Collector', description: 'Unlock all Epic Skins', icon: 'gem', category: 'COLLECTION', targetValue: 12, metricId: 'skins_epic', xpReward: 7500 },
  { id: 'SKIN_ALL_LEGENDARY', name: 'Legendary Collector', description: 'Unlock all Legendary Skins', icon: 'star', category: 'COLLECTION', targetValue: 8, metricId: 'skins_legendary', xpReward: 10000 },
  { id: 'SKIN_MYTHIC', name: 'The Chosen One', description: 'Unlock a Mythic Skin', icon: 'gem', category: 'COLLECTION', targetValue: 1, metricId: 'skins_mythic', xpReward: 5000 },

  // COLLECTION - WORLDS (3)
  { id: 'WORLD_2', name: 'World Explorer', description: 'Unlock 2 Worlds', icon: 'planet', category: 'COLLECTION', targetValue: 2, metricId: 'worlds_unlocked', xpReward: 2000 },
  { id: 'WORLD_3', name: 'Multi-World Traveler', description: 'Unlock 3 Worlds', icon: 'planet', category: 'COLLECTION', targetValue: 3, metricId: 'worlds_unlocked', xpReward: 4000 },
  { id: 'WORLD_ALL', name: 'Universal Explorer', description: 'Unlock all Worlds', icon: 'galaxy', category: 'COLLECTION', targetValue: 4, metricId: 'worlds_unlocked', xpReward: 10000 },

  // HIDDEN ACHIEVEMENTS (10)
  { id: 'POOR', name: 'Broke', description: 'Have less than 10 Coins', icon: 'money', category: 'HIDDEN', targetValue: 1, metricId: 'is_broke', xpReward: 500 },
  { id: 'RICH', name: 'Tycoon', description: 'Hold 10,000 Coins at once', icon: 'coin', category: 'HIDDEN', targetValue: 10000, metricId: 'current_coins', xpReward: 2000 },
  { id: 'RICHER', name: 'Millionaire', description: 'Hold 100,000 Coins at once', icon: 'money', category: 'HIDDEN', targetValue: 100000, metricId: 'current_coins', xpReward: 10000 },
  { id: 'FIRST_PLAY', name: 'First Steps', description: 'Play your first game', icon: 'user', category: 'HIDDEN', targetValue: 1, metricId: 'games_played', xpReward: 100 },
  { id: 'PLAY_100', name: 'Veteran', description: 'Play 100 games', icon: 'play', category: 'HIDDEN', targetValue: 100, metricId: 'games_played', xpReward: 5000 },
  { id: 'PLAY_500', name: 'Dedicated', description: 'Play 500 games', icon: 'play', category: 'HIDDEN', targetValue: 500, metricId: 'games_played', xpReward: 15000 },
  { id: 'BOSS_KILL_1', name: 'Boss Slayer', description: 'Defeat your first Boss', icon: 'monster', category: 'HIDDEN', targetValue: 1, metricId: 'bosses_defeated', xpReward: 5000 },
  { id: 'BOSS_KILL_10', name: 'Boss Hunter', description: 'Defeat 10 Bosses', icon: 'sword', category: 'HIDDEN', targetValue: 10, metricId: 'bosses_defeated', xpReward: 20000 },
  { id: 'STREAK_7', name: 'Week Warrior', description: 'Maintain a 7-day streak', icon: 'flame', category: 'HIDDEN', targetValue: 7, metricId: 'max_streak', xpReward: 5000 },
  { id: 'STREAK_30', name: 'Month Master', description: 'Maintain a 30-day streak', icon: 'flame', category: 'HIDDEN', targetValue: 30, metricId: 'max_streak', xpReward: 25000 },
];

// --- RANK SYSTEM ---
export interface Rank {
  id: string;
  name: string;
  icon: string;
  xpThreshold: number; // Percentage (0-1) of max XP, or -1 for special ranks
  description: string;
  color: string;
}

export const RANKS: Rank[] = [
  {
    id: 'ROOKIE',
    name: 'Rookie',
    icon: 'nothing',
    xpThreshold: 0,
    description: 'Starting your journey',
    color: '#94a3b8' // Slate
  },
  {
    id: 'APPRENTICE',
    name: 'Apprentice',
    icon: 'star',
    xpThreshold: 0.10, // 10%
    description: 'Learning the ropes',
    color: '#60a5fa' // Blue
  },
  {
    id: 'ADEPT',
    name: 'Adept',
    icon: 'star',
    xpThreshold: 0.25, // 25%
    description: 'Getting the hang of it',
    color: '#34d399' // Emerald
  },
  {
    id: 'EXPERT',
    name: 'Expert',
    icon: 'sparkles',
    xpThreshold: 0.50, // 50%
    description: 'Mastering your craft',
    color: '#fbbf24' // Amber
  },
  {
    id: 'MASTER',
    name: 'Master',
    icon: 'crown',
    xpThreshold: 0.75, // 75%
    description: 'Among the elite',
    color: '#f472b6' // Pink
  },
  {
    id: 'GRAND_MASTER',
    name: 'Grand Master',
    icon: 'trophy',
    xpThreshold: -1, // Special: requires all achievements
    description: 'Unlocked all achievements',
    color: '#fbbf24' // Gold gradient
  }
];

// --- MODIFIER DATA (35 Items) ---


// Play Games Services Event IDs
// Replace these with your actual Event IDs from Google Play Console
export const PGS_EVENT_IDS = {
  LEVEL_COMPLETED: '',
  COINS_EARNED: '',
  WHEEL_SPIN: ''
};

// Play Games Services Achievement IDs
// Replace these with your actual Achievement IDs from Google Play Console
export const PGS_ACHIEVEMENT_IDS: Record<string, string> = {};
