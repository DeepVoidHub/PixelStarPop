
import { SkillNode, SkillBranch, NodeType, SkillEffect } from '../types';

const BRANCH_CONFIGS: Record<SkillBranch, { angle: number, color: string, name: string }> = {
    PRECISION: { angle: -90, color: '#3b82f6', name: 'Precision Weaver' },
    CHAOS: { angle: -18, color: '#ef4444', name: 'Chaos Cascade' },
    SOVEREIGN: { angle: 54, color: '#eab308', name: 'Bubble Sovereign' },
    COMBO: { angle: 126, color: '#a855f7', name: 'Combo Eclipse' },
    ESSENCE: { angle: 198, color: '#22c55e', name: 'Essence Vortex' },
    UTILITY: { angle: -162, color: '#10b981', name: 'Utility Nexus' },
    TIME: { angle: 270, color: '#06b6d4', name: 'Temporal Flow' }
};

export const generateSkillTree = (): SkillNode[] => {
    const nodes: SkillNode[] = [];
    const centerNode: SkillNode = {
        id: 'CORE',
        name: 'Ascension Core',
        description: 'The beginning of your journey.',
        branch: 'ESSENCE',
        type: 'KEYSTONE',
        x: 0,
        y: 0,
        cost: 0,
        reqPoints: 0,
        parentIds: [],
        effect: { stat: 'essenceGain', value: 0, op: 'ADD' }
    };
    nodes.push(centerNode);

    const branches: SkillBranch[] = ['PRECISION', 'CHAOS', 'SOVEREIGN', 'COMBO', 'ESSENCE', 'UTILITY', 'TIME'];

    branches.forEach(branch => {
        const config = BRANCH_CONFIGS[branch];
        const rad = (deg: number) => (deg * Math.PI) / 180;
        const baseAngle = config.angle;

        let prevLayerIds: string[] = ['CORE'];

        // Generate 10 layers per branch
        for (let layer = 1; layer <= 10; layer++) {
            const distance = layer * 150;
            
            // Determine nodes per layer: Layer 1 = 1, Layers 2-7 = 3-4, Layers 8-9 = 2-3, Layer 10 = 1 (keystone)
            let nodesInLayer: number;
            if (layer === 1) {
                nodesInLayer = 1;
            } else if (layer === 10) {
                nodesInLayer = 1; // Keystone only
            } else if (layer >= 2 && layer <= 7) {
                nodesInLayer = 3 + (layer % 2); // Alternates between 3 and 4
            } else {
                // Layers 8-9
                nodesInLayer = 2 + (layer % 2); // Alternates between 2 and 3
            }

            const layerIds: string[] = [];

            for (let i = 0; i < nodesInLayer; i++) {
                const spread = layer === 1 ? 0 : layer === 10 ? 0 : nodesInLayer === 1 ? 0 : 50;
                const offset = nodesInLayer > 1 ? (i / (nodesInLayer - 1)) * spread - (spread / 2) : 0;
                const angle = baseAngle + offset;
                
                const nx = Math.cos(rad(angle)) * distance;
                const ny = Math.sin(rad(angle)) * distance;

                // Determine node type: Layer 10 = keystone, even layers = major, odd = minor
                const isKeystone = layer === 10;
                const isMajor = !isKeystone && layer % 2 === 0;
                const type: NodeType = isKeystone ? 'KEYSTONE' : isMajor ? 'MAJOR' : 'MINOR';
                
                let id = `${branch}_L${layer}_N${i}`;
                let effect = getEffectForNode(branch, type, layer, i);
                let name = generateName(branch, type, layer, i);
                let desc = generateDesc(branch, effect, type, layer);

                // --- SPECIAL OVERRIDE FOR WORMHOLE NODE ---
                // Move to CHAOS branch Layer 10 (keystone)
                if (branch === 'CHAOS' && layer === 10 && i === 0) {
                    id = 'CHAOS_L10_N0_WORMHOLE'; // Specific ID to check in PortalHook
                    name = 'Void Walker';
                    desc = 'Unlocks Stable Wormholes on the map. Teleport instantly across the galaxy. Enhances chaos explosions.';
                    effect = { stat: 'volatileChance', value: 0.15, op: 'ADD' };
                }

                // --- UNIQUE KEYSTONES FOR EACH BRANCH ---
                if (layer === 10) {
                    const keystone = getUniqueKeystone(branch);
                    if (keystone) {
                        name = keystone.name;
                        desc = keystone.description;
                        if (keystone.effect) {
                            effect = keystone.effect;
                        }
                    }
                }

                // Calculate cost with exponential scaling
                const costMultiplier = type === 'KEYSTONE' ? 5 : type === 'MAJOR' ? 2 : 1;
                const baseCost = layer * 100;
                const exponentialMultiplier = 1 + (layer * 0.15);
                const cost = Math.floor(baseCost * costMultiplier * exponentialMultiplier);

                // Skill point requirements: Layers 1-5 = 0, Layers 6-7 = 1, Layers 8-9 = 2, Layer 10 = 3
                let reqPoints = 0;
                if (layer >= 6 && layer <= 7) reqPoints = 1;
                else if (layer >= 8 && layer <= 9) reqPoints = 2;
                else if (layer === 10) reqPoints = 3;

                const node: SkillNode = {
                    id,
                    name,
                    description: desc,
                    branch,
                    type,
                    x: Math.round(nx),
                    y: Math.round(ny),
                    cost,
                    reqPoints,
                    parentIds: [],
                    effect
                };

                // Connect to parent nodes from previous layer
                if (layer === 1) {
                    node.parentIds.push('CORE');
                } else {
                    // Connect to appropriate parent(s) from previous layer
                    const parentIndex = Math.floor((i / nodesInLayer) * prevLayerIds.length);
                    const parent = prevLayerIds[Math.min(parentIndex, prevLayerIds.length - 1)];
                    node.parentIds.push(parent);
                    
                    // Add extra parent connections for branching (higher chance in deeper layers)
                    if (layer > 3 && Math.random() > 0.7) {
                        const extraParent = prevLayerIds[Math.floor(Math.random() * prevLayerIds.length)];
                        if (extraParent !== parent) node.parentIds.push(extraParent);
                    }
                }

                nodes.push(node);
                layerIds.push(id);
            }
            prevLayerIds = layerIds;
        }
    });

    return nodes;
};

const getEffectForNode = (branch: SkillBranch, type: NodeType, layer: number, nodeIndex: number): SkillEffect => {
    // Standardized power scaling: Minor = 5%, Major = 15%, Keystone = 50%
    const basePower = type === 'KEYSTONE' ? 0.50 : type === 'MAJOR' ? 0.15 : 0.05;
    const layerBonus = 1 + (layer * 0.08); // Increased layer scaling to match cost progression
    const power = basePower * layerBonus;
    
    switch (branch) {
        case 'PRECISION':
            // Alternate between aimLength, projectileSpeed, and bounceCount
            if (layer % 3 === 0) {
                return { stat: 'bounceCount', value: Math.floor(power * 8), op: 'ADD' };
            } else if (layer % 2 === 0) {
                return { stat: 'aimLength', value: power, op: 'MULT' };
            }
            return { stat: 'projectileSpeed', value: power, op: 'MULT' };
            
        case 'CHAOS':
            // Alternate between explosionRadius, powerupSpawnRate, and swapperChance
            if (layer % 3 === 0 && nodeIndex % 2 === 0) {
                return { stat: 'swapperChance', value: power * 0.4, op: 'ADD' };
            } else if (layer % 2 === 0) {
                return { stat: 'explosionRadius', value: power * 0.15, op: 'MULT' };
            }
            return { stat: 'powerupSpawnRate', value: power, op: 'MULT' };
            
        case 'SOVEREIGN':
            // Focus on hitboxRadius, powerupSpawnRate, and explosionRadius
            if (layer % 3 === 0) {
                return { stat: 'powerupSpawnRate', value: power, op: 'MULT' };
            } else if (layer % 2 === 0) {
                return { stat: 'explosionRadius', value: power * 0.15, op: 'MULT' };
            }
            return { stat: 'hitboxRadius', value: power, op: 'MULT' };
            
        case 'COMBO':
            // Combo multiplier, combo window, and projectile speed
            if (layer % 3 === 0) {
                return { stat: 'projectileSpeed', value: power, op: 'MULT' };
            } else if (layer % 2 === 0) {
                return { stat: 'comboWindow', value: power, op: 'MULT' };
            }
            return { stat: 'comboMultiplier', value: power * 5, op: 'ADD' };
            
        case 'ESSENCE':
            // Essence gain, skill point drops, and powerup spawn rate
            if (layer % 3 === 0) {
                return { stat: 'skillPointDropChance', value: power * 0.4, op: 'ADD' };
            } else if (layer % 2 === 0) {
                return { stat: 'powerupSpawnRate', value: power, op: 'MULT' };
            }
            return { stat: 'essenceGain', value: power, op: 'MULT' };
            
        case 'UTILITY':
            // Quality of life: comboWindow, swapperChance, bounceCount
            if (layer % 3 === 0) {
                return { stat: 'comboWindow', value: power, op: 'MULT' };
            } else if (layer % 2 === 0) {
                return { stat: 'swapperChance', value: power * 0.4, op: 'ADD' };
            }
            return { stat: 'bounceCount', value: Math.floor(power * 8), op: 'ADD' };
            
        case 'TIME':
            // Time manipulation: timeSlowFactor, skillPointDropChance, powerupSpawnRate
            if (layer % 3 === 0) {
                return { stat: 'skillPointDropChance', value: power * 0.4, op: 'ADD' };
            } else if (layer % 2 === 0) {
                return { stat: 'timeSlowFactor', value: power * 0.3, op: 'ADD' };
            }
            return { stat: 'powerupSpawnRate', value: power, op: 'MULT' };
            
        default:
            return { stat: 'essenceGain', value: 0, op: 'ADD' };
    }
};

const getUniqueKeystone = (branch: SkillBranch): { name: string; description: string; effect?: SkillEffect } | null => {
    switch (branch) {
        case 'PRECISION':
            return {
                name: 'Perfect Shot',
                description: 'Auto-aim assist triggers on difficult shots. Massive boost to aim length and projectile speed.',
                effect: { stat: 'aimLength', value: 1.0, op: 'MULT' }
            };
        case 'CHAOS':
            // Handled by special override for wormhole
            return null;
        case 'SOVEREIGN':
            return {
                name: 'Absolute Dominion',
                description: 'Massive hitbox boost and enhanced powerup generation. Your bubble has supreme control.',
                effect: { stat: 'hitboxRadius', value: 1.0, op: 'MULT' }
            };
        case 'COMBO':
            return {
                name: 'Infinite Chain',
                description: 'Combos never expire, stacking bonus grows infinitely. Extended combo window.',
                effect: { stat: 'comboMultiplier', value: 6.0, op: 'ADD' }
            };
        case 'ESSENCE':
            return {
                name: 'Essence Vortex',
                description: 'Passive essence generation and double essence drops. Enhanced skill point drops.',
                effect: { stat: 'essenceGain', value: 1.0, op: 'MULT' }
            };
        case 'UTILITY':
            return {
                name: 'Master Assistant',
                description: 'Auto-hints and enhanced trajectory prediction. Maximum bounce and swapper capabilities.',
                effect: { stat: 'comboWindow', value: 1.5, op: 'MULT' }
            };
        case 'TIME':
            return {
                name: 'Chronos Control',
                description: 'Slow time on demand and extended powerup durations. Enhanced temporal manipulation.',
                effect: { stat: 'timeSlowFactor', value: 0.5, op: 'ADD' }
            };
        default:
            return null;
    }
};

const generateName = (branch: SkillBranch, type: NodeType, layer: number, nodeIndex: number): string => {
    if (type === 'KEYSTONE') {
        // Keystones handled by getUniqueKeystone
        return `${branch} ASCENDANCY`;
    }
    
    const prefixes: Record<SkillBranch, string[]> = {
        PRECISION: ['Focus', 'Sight', 'Sniper', 'Vector', 'Laser', 'Oculus', 'Scope', 'Target', 'Precision', 'Bullseye'],
        CHAOS: ['Blast', 'Havoc', 'Entropy', 'Rift', 'Nova', 'Flux', 'Anarchy', 'Storm', 'Turmoil', 'Void'],
        SOVEREIGN: ['Rule', 'Crown', 'Decree', 'Orbit', 'Throne', 'Domain', 'Reign', 'Empire', 'Command', 'Supremacy'],
        COMBO: ['Flow', 'Chain', 'Rhythm', 'Surge', 'Pulse', 'Tempo', 'Cascade', 'Streak', 'Momentum', 'Sync'],
        ESSENCE: ['Greed', 'Siphon', 'Hoard', 'Vault', 'Midas', 'Wealth', 'Harvest', 'Collect', 'Treasure', 'Reserve'],
        UTILITY: ['Guide', 'Help', 'Ease', 'Aid', 'Support', 'Assist', 'Helper', 'Boost', 'Enhance', 'Aid'],
        TIME: ['Moment', 'Temporal', 'Clock', 'Duration', 'Interval', 'Period', 'Epoch', 'Cycle', 'Flow', 'Chrono']
    };
    
    const suffixes = ['Spark', 'Node', 'Core', 'Nexus', 'Apex', 'Star', 'Beacon', 'Shard', 'Fragment', 'Gem'];
    
    const prefixIndex = (layer + nodeIndex) % prefixes[branch].length;
    const suffixIndex = layer % suffixes.length;
    
    return `${prefixes[branch][prefixIndex]} ${suffixes[suffixIndex]}`;
};

const generateDesc = (branch: SkillBranch, effect: SkillEffect, type: NodeType, layer: number): string => {
    // Custom descriptions for keystones
    if (type === 'KEYSTONE') {
        const keystone = getUniqueKeystone(branch);
        if (keystone) {
            return keystone.description;
        }
    }
    
    // Enhanced descriptions for better clarity
    const val = Math.round(effect.value * 100);
    let statName = effect.stat;
    
    // Convert stat names to readable format
    const statNames: Record<string, string> = {
        'aimLength': 'Aim Length',
        'projectileSpeed': 'Projectile Speed',
        'bounceCount': 'Bounce Count',
        'hitboxRadius': 'Hitbox Size',
        'powerupSpawnRate': 'Powerup Spawn Rate',
        'explosionRadius': 'Explosion Radius',
        'volatileChance': 'Volatile Chance',
        'timeSlowFactor': 'Time Slow',
        'swapperChance': 'Color Swapper Chance',
        'comboWindow': 'Combo Window Duration',
        'comboMultiplier': 'Combo Multiplier',
        'essenceGain': 'Essence Gain',
        'skillPointDropChance': 'Skill Point Drop Chance'
    };
    
    const readableName = statNames[effect.stat] || effect.stat;
    
    if (effect.op === 'ADD') {
        return `Increases ${readableName} by ${val >= 100 ? val : `+${val}`}${val < 1 ? '%' : ''}`;
    } else {
        return `Increases ${readableName} by ${val}%`;
    }
};

export const SKILL_TREE_NODES = generateSkillTree();
