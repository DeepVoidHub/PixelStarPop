
export enum GameState {
  MENU = 'MENU',
  MAP = 'MAP',
  MOD_SELECTION = 'MOD_SELECTION',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  SHOP = 'SHOP',
  SETTINGS = 'SETTINGS',
  ACHIEVEMENTS = 'ACHIEVEMENTS',

  QUESTS = 'QUESTS',
  ASCENDANCY = 'ASCENDANCY',
  WHEEL_SPIN = 'WHEEL_SPIN',
  LEADERBOARD = 'LEADERBOARD'
}

export enum BubbleColor {
  // Retro EGA/VGA-style palette (classic arcade colors)
  RED = '#CC0000',
  BLUE = '#0044CC',
  GREEN = '#00AA00',
  YELLOW = '#CCAA00',
  PURPLE = '#AA00AA',
  CYAN = '#00AAAA',
  // Legacy colors (for compatibility)
  MAGENTA = '#CC0066',
  // Special bubble types
  RAINBOW = 'RAINBOW',
  BOMB = 'BOMB',
  LIGHTNING = 'LIGHTNING',
  PUSH_BACK = 'PUSH_BACK',
  FIREBALL = 'FIREBALL',
  COLOR_MATCH = 'COLOR_MATCH'
}

export type PowerupType = 'RAINBOW' | 'BOMB' | 'AIM_ASSIST' | 'LIGHTNING' | 'PUSH_BACK' | 'FIREBALL' | 'COLOR_MATCH';

export enum Rarity {
  COMMON = 'COMMON',
  RARE = 'RARE',
  EPIC = 'EPIC',
  LEGENDARY = 'LEGENDARY',
  MYTHIC = 'MYTHIC',
  CURSED = 'CURSED'
}



export interface PremiumProduct {
  id: string;
  name: string;
  price: number; // USD price
  coins: number;
  powerups?: { type: PowerupType; amount: number }[];
  skinId?: string; // For premium skin products - the skin ID to unlock
  bonus?: string;
  badge?: 'BEST_VALUE' | 'POPULAR' | 'NEW' | 'EXCLUSIVE';
  tier: 'STARTER' | 'VALUE' | 'PREMIUM' | 'ULTIMATE' | 'SKIN';
  icon: string;
  description: string;
  gradient: [string, string]; // [from, to] colors
}

export enum BubbleType {
  NORMAL = 'NORMAL',
  ICE = 'ICE',
  STONE = 'STONE',
  IRON = 'IRON'
}

export enum SpecialMechanic {
  SPIKES = 'SPIKES',
  CHAIN_BOMBS = 'CHAIN_BOMBS',
  CHAIN_EXPLOSIONS = 'CHAIN_EXPLOSIONS',
  SIDE_CANNONS = 'SIDE_CANNONS',
  ORBITING_WHEEL = 'ORBITING_WHEEL',
  WIND_GUSTS = 'WIND_GUSTS',
  BLACK_HOLE = 'BLACK_HOLE',
  GRAVITY_WELLS = 'GRAVITY_WELLS',
  COLOR_ROTATORS = 'COLOR_ROTATORS',
  SHIELD_BUBBLES = 'SHIELD_BUBBLES',
  TELEPORTING_BUBBLES = 'TELEPORTING_BUBBLES',
  GROWING_BUBBLES = 'GROWING_BUBBLES'
}

export type BubbleShape = 'circle' | 'square' | 'triangle' | 'hexagon' | 'star';





export enum BossPhase {
  IDLE = 'IDLE',
  DEFENSIVE = 'DEFENSIVE',
  ENRAGED = 'ENRAGED',
  DEFEATED = 'DEFEATED'
}

export enum BossType {
  VOID_ORB = 'VOID_ORB',
  FIRE_CORE = 'FIRE_CORE',
  ICE_CRYSTAL = 'ICE_CRYSTAL',
  LIGHTNING_STORM = 'LIGHTNING_STORM',
  TOXIC_SLIME = 'TOXIC_SLIME',
  COSMIC_ENTITY = 'COSMIC_ENTITY'
}

export interface Boss {
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  phase: BossPhase;
  type: BossType;
  vx: number;
  vy: number;
  attackCooldown: number;
  shieldActive: boolean;
  flashTime: number;
  wobbleAngle: number;
}

export interface RetroSkinConfig {
  id: string; // Internal ID for cache keys
  colors: [string, string?]; // Primary, Secondary (optional)
  pattern: 'solid' | 'gradient' | 'striped' | 'dots' | 'ring' | 'checkered' | 'waves' | 'cross' | 'target' | 'sparkles' | 'diagonal' | 'plasma' | 'grid' | 'cracked' | 'portal' | 'galaxy' | 'scales' | 'holotape' | 'glitch' | 'neon_pulse' | 'crt_static' | 'chroma_shift';
  overlay: 'shine' | 'matte' | 'glare' | 'none';
  border: boolean;
  pulse?: boolean; // Animation flag
}

export interface Skin {
  id: string;
  name: string;
  rarity: Rarity;
  description: string;
  style: 'classic' | 'neon' | 'metallic' | 'planet' | 'void' | 'glyph' | 'glass' | 'rune' | 'texture';
  primaryColor?: string;
  config?: RetroSkinConfig; // New template config
  cost: number;
  isPremium?: boolean; // Premium skin - purchasable with real money only
  premiumProductId?: string; // Corresponding product ID for IAP
}

export type WorldType = 'NEBULA_PRIME' | 'NEON_CITY' | 'LAVA_JUNGLE' | 'OCEAN_ABYSS' | 'CRYSTAL_CAVERNS' | 'VOID_NEXUS';
export type BiomeType = WorldType;

export interface PetState {
  stage: number;
  xp: number;
  name: string;
  lastFedDate: string;
  lastInteraction: number;
}

export interface StreakState {
  count: number;
  multiplier: number;
  lastLoginDate: string;
  maxStreak: number;
  pityActive: boolean;
}

export interface Inventory {
  coins: number;
  hints: number;
  powerups: {
    [key in PowerupType]: number;
  };
  unlockedSkins: string[];
  activeSkin: string;
  streak: StreakState;
  pet: PetState;
  unlockedWorlds: WorldType[];
}

export interface Point {
  x: number;
  y: number;
}

export interface Bubble {
  r: number;
  c: number;
  x: number;
  y: number;
  color: BubbleColor;
  active: boolean;
  vx?: number;
  vy?: number;
  rotation?: number;
  vr?: number;
  type?: BubbleType;
  heldItem?: PowerupType;
  shape?: BubbleShape;
  isBomb?: boolean;
  shieldHits?: number;
  maxShieldHits?: number;
  growthRate?: number;
  currentSize?: number;
  orbitAngle?: number;
  orbitRadius?: number;
  orbitSpeed?: number;
  popState?: 'idle' | 'popping';
  popStartTime?: number;
  popDelay?: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
  // Enhanced animation properties
  maxLife?: number;
  rotation?: number;
  rotationSpeed?: number;
  scale?: number;
  scaleSpeed?: number;
  alpha?: number;
  alphaDecay?: number;
  trail?: { x: number; y: number; alpha: number }[];
  type?: string;
  bounceCount?: number;
  glowIntensity?: number;
  waveOffset?: number;
  active?: boolean;
}

export interface DisappearingBubble {
  x: number;
  y: number;
  color: string;
  rotation?: number;
  type?: BubbleType;
  heldItem?: PowerupType;
  r?: number;
  c?: number;
  scale: number;
  alpha: number;
  life: number;
  maxLife: number;
  popType: 'normal' | 'chain' | 'powerup' | 'explosion';
  shape?: BubbleShape;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
  // Enhanced shockwave properties
  waveIndex?: number; // For multiple concentric waves
  thickness?: number;
  glowColor?: string;
  rippleCount?: number;
  distortion?: number;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
  scale: number;
  vy: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  level: number;
  maxLevel: number;
  shotsFired: number;
  selectedWorld: WorldType;
}

export type QuestType = 'POP_COLOR' | 'USE_POWERUP' | 'SCORE' | 'COMBO' | 'CLEAR_LEVEL' | 'PLAY_TIME' | 'PERFECT_AIM' | 'WIN_UNDER_SHOTS';

export interface QuestReward {
  type: 'COIN' | 'POWERUP' | 'HINT' | 'POWERUP_BUNDLE';
  value?: number;
  itemId?: PowerupType;
  powerups?: { type: PowerupType; count: number }[];
}

export interface Quest {
  id: string;
  templateId: string;
  title: string;
  description: string;
  type: QuestType;
  targetValue: number;
  currentValue: number;
  reward: QuestReward;
  rarity: Rarity;
  expiresAt: number;
  isClaimed: boolean;
  isNew: boolean;
  category: 'DAILY' | 'WEEKLY';
  meta?: any;
}

export interface QuestChain {
  currentProgress: number;
  targetProgress: number;
  totalCyclesCompleted: number;
  lastUpdated: number;
}

export interface DailyReward {
  day: number;
  reward: string;
  icon: string;
  value: number;
  type: 'COIN' | 'POWERUP' | 'SKIN' | 'HINT';
}

export interface WheelReward {
  type: 'COIN' | 'POWERUP' | 'HINT' | 'SKIN' | 'RESPIN' | 'NOTHING';
  value: number;
  itemId?: PowerupType | string;
  icon: string;
  label: string;
  weight: number;
  rarity: Rarity;
}

export interface LevelData {
  stars: number;
  score: number;
}

export type LevelTheme = 'Space' | 'Forest' | 'Underwater' | 'Volcano' | 'Void' | 'Neon' | 'Cyber' | 'Crystal';

export interface LevelConfig {
  rows: number;
  cols: number;
  bubbles: { r: number; c: number; color: BubbleColor; type: BubbleType; heldItem?: PowerupType; shape?: BubbleShape; isBomb?: boolean; shieldHits?: number; maxShieldHits?: number }[];
  theme: LevelTheme;
  availableColors: BubbleColor[];
  difficultyMultiplier: number;
  worldType?: WorldType;
  gridScale?: number;
  specialMechanic?: SpecialMechanic;
}

export interface EventTheme {
  backgroundGradient: [string, string];
  particleType: 'snow' | 'leaf' | 'ghost' | 'star' | 'heart' | 'drop' | 'ember' | 'void' | 'matrix' | 'neon_bit';
  primaryColor: string;
  accentColor: string;
}

export interface PhysicsModifiers {
  friction?: number;
  gravity?: number;
  bounceDamping?: number;
  windX?: number;
  ghostMode?: boolean;
  meteorChance?: number;
  aimLengthMulti?: number;
  explosionRadiusMulti?: number;
  popPower?: number;
}

export interface SeasonalEvent {
  id: string;
  name: string;
  description: string;
  type: 'HOLIDAY' | 'WEEKLY' | 'SPECIAL';
  theme: EventTheme;
  active: boolean;
  rewardBonusMultiplier: number;
  specialMechanic?: 'MELT_ON_POP' | 'GHOST_BUBBLES' | 'LOVE_BLAST';
  physics?: PhysicsModifiers;
  endsAt?: number;
}

export type AchievementCategory = 'PROGRESSION' | 'SKILL' | 'COLLECTION' | 'USAGE' | 'HIDDEN';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  targetValue: number;
  metricId: string;
  xpReward: number;
}

export interface AchievementProgress {
  unlocked: boolean;
  currentValue: number;
  unlockDate?: string;
}

export type SkillBranch = 'PRECISION' | 'CHAOS' | 'SOVEREIGN' | 'COMBO' | 'ESSENCE' | 'UTILITY' | 'TIME';
export type NodeType = 'MINOR' | 'MAJOR' | 'KEYSTONE';

export interface SkillEffect {
  stat: keyof SkillStats;
  value: number;
  op: 'ADD' | 'MULT';
}

export interface SkillNode {
  id: string;
  name: string;
  description: string;
  branch: SkillBranch;
  type: NodeType;
  x: number;
  y: number;
  cost: number;
  reqPoints: number;
  parentIds: string[];
  effect: SkillEffect;
}

export interface SkillStats {
  aimLength: number;
  projectileSpeed: number;
  bounceCount: number;
  hitboxRadius: number;
  powerupSpawnRate: number;
  explosionRadius: number;
  volatileChance: number;
  timeSlowFactor: number;
  swapperChance: number;
  comboWindow: number;
  comboMultiplier: number;
  essenceGain: number;
  skillPointDropChance: number;
}

// --- INFINITE MAP TYPES ---

export type EventNodeType = 'DOUBLE_COINS' | 'LOOT_CRATE' | 'HARDCORE' | 'SPEED_RUN' | 'MYSTERY';

export interface MapEvent {
  id: string;
  type: EventNodeType;
  description: string;
  color: string;
  icon: string;
}

export interface MapNode {
  level: number;
  x: number;
  y: number;
  biome: WorldType;
  isBoss: boolean;
  hasChest: boolean;
  isWormhole: boolean;
  isMilestone: boolean;
  isSecret: boolean; // New flag for Hidden Warped Zones
  event?: MapEvent;
  specialMechanic?: SpecialMechanic;
  unlocked: boolean;
  stars: number;
}

export interface MapChunk {
  id: string;
  x: number;
  y: number;
  worldX: number;
  worldY: number;
  size: number;
  tiles: WorldType[][];
  nodes: MapNode[];
}

export type MapQuestType = 'REACH_LEVEL' | 'CLEAR_BOSS' | 'EXPLORE_BIOME';

export interface MapQuest {
  id: string;
  type: MapQuestType;
  targetLevel: number;
  description: string;
  isCompleted: boolean;
  reward: number;
  x: number;
  y: number;
}

export interface GameSnapshot {
  // Grid state
  grid: Bubble[];
  fallingBubbles: Bubble[];

  // Game state
  score: number;
  shotsRemaining: number;
  comboCounter: number;
  ceilingOffset: number;
  shotsMissed: number;
  totalShotsTaken: number;
  consecutiveMisses: number;

  // Bubble colors
  currentBubbleColor: BubbleColor;
  nextBubbleColor: BubbleColor;
  levelColors: BubbleColor[];

  // Bubble shapes (for shape levels)
  currentBubbleShape: BubbleShape;
  nextBubbleShape: BubbleShape;

  // Boss state (if applicable)
  boss: Boss | null;

  // Projectile state
  projectile: { x: number, y: number, vx: number, vy: number, color: BubbleColor, shape?: BubbleShape, active: boolean, banked: boolean } | null;

  // Special mechanics
  specialMechanic?: SpecialMechanic;
  spikes: { x: number, y: number, angle: number }[];
  sideCannons: { side: 'left' | 'right', lastShot: number }[];
  orbitingCenter: { x: number, y: number } | null;
  windGustTimer: number;
  blackHoleCenter: { x: number, y: number } | null;
  gravityWells: { x: number, y: number, strength: number }[];
  colorRotatorTimer: number;
  teleportTimer: number;

  // Physics
  physics: {
    gravity: number;
    friction: number;
    bounceDamping: number;
    windX: number;
    ghostMode: boolean;
    meteorChance: number;
  };

  // Config
  gridConfig: { radius: number, offsetX: number, offsetY: number };

  // Level info (for validation)
  level: number;
}

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  score: number;
  level: number;
  avatar?: string;
  isCurrentUser?: boolean;
}
