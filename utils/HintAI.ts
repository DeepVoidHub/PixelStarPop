
import { Bubble, BubbleColor, BubbleType } from '../types';
import { GRID_COLS } from '../constants';

// Types specifically for AI processing
interface AICandidate {
    r: number;
    c: number;
    x: number;
    y: number;
    angle: number;
    score: number;
    clusterSize: number;
    dropCount: number;
    comboPotential: number;
    chainReactions: number;
    boardStateScore: number;
    riskScore: number;
    futureScore: number; // Multi-step lookahead score
}

export interface HintResult {
    angle: number;
    targetX: number;
    targetY: number;
    score: number;
    cluster: {r: number, c: number}[]; // Bubbles that will pop
    dropBubbles?: {r: number, c: number}[]; // Bubbles that will drop
    comboPotential?: number;
    predictedDrops?: number;
}

/**
 * Calculates the best possible shot for the current grid state.
 * Uses a combination of cluster analysis, drop simulation, and line-of-sight raycasting.
 */
export const calculateBestShot = (
    grid: Bubble[],
    currentShooterColor: BubbleColor,
    gridConfig: { radius: number, offsetX: number, offsetY: number },
    canvasSize: { width: number, height: number },
    ceilingOffset: number
): HintResult | null => {

    const radius = gridConfig.radius;
    const shooterX = canvasSize.width / 2;
    const shooterY = canvasSize.height - radius * 3;

    // Helper: Get pixel coords
    const getPixelCoords = (r: number, c: number) => {
        const y = r * (radius * Math.sqrt(3)) + gridConfig.offsetY + ceilingOffset;
        const x = c * (radius * 2) + (r % 2 === 0 ? 0 : radius) + gridConfig.offsetX;
        return { x, y };
    };

    // Helper: Get neighbors
    const getNeighbors = (r: number, c: number) => {
        const directions = r % 2 === 0 
            ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
            : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
        return directions.map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
    };

    // 1. Identify Targetable Neighbors
    // We only care about empty spots next to bubbles that MATCH our color (or Rainbows)
    // or empty spots that create a path to a better cluster (simplified to direct matches for speed)
    
    const possibleTargets: AICandidate[] = [];
    const visitedSpots = new Set<string>();

    grid.forEach(b => {
        // If bubble matches color or is rainbow/wild, its empty neighbors are candidates
        if (b.type === BubbleType.NORMAL && (b.color === currentShooterColor || b.color === BubbleColor.RAINBOW || currentShooterColor === BubbleColor.RAINBOW)) {
            const neighbors = getNeighbors(b.r, b.c);
            neighbors.forEach(n => {
                const key = `${n.r},${n.c}`;
                // Bounds check
                if (n.r < 0 || n.c < 0 || n.c >= (GRID_COLS - (n.r % 2))) return;
                
                // Must be empty
                if (grid.some(gb => gb.r === n.r && gb.c === n.c)) return;

                if (!visitedSpots.has(key)) {
                    visitedSpots.add(key);
                    const coords = getPixelCoords(n.r, n.c);
                    
                    // Calculate basic angle
                    const dx = coords.x - shooterX;
                    const dy = coords.y - shooterY;
                    const angle = Math.atan2(dy, dx);

                    possibleTargets.push({
                        r: n.r, c: n.c, x: coords.x, y: coords.y,
                        angle,
                        score: 0,
                        clusterSize: 0,
                        dropCount: 0,
                        comboPotential: 0,
                        chainReactions: 0,
                        boardStateScore: 0,
                        riskScore: 0,
                        futureScore: 0
                    });
                }
            });
        }
    });

    // 2. Evaluate Candidates
    const validCandidates: AICandidate[] = [];

    // Optimization: Sort by proximity to shooter to optimize raycast? 
    // Actually, iterate all. JS is fast enough for < 100 targets.
    
    for (const target of possibleTargets) {
        // A. Raycast Check (Line of Sight)
        // We step from shooter to target. If we hit any bubble, this shot is blocked.
        // We allow a small margin of error (bubble radius * 0.5) for "squeezing"
        const dist = Math.sqrt((target.x - shooterX) ** 2 + (target.y - shooterY) ** 2);
        const steps = Math.ceil(dist / (radius * 0.8)); // Step size < radius to catch collisions
        const dx = (target.x - shooterX) / steps;
        const dy = (target.y - shooterY) / steps;
        
        let blocked = false;
        let cx = shooterX;
        let cy = shooterY;

        // Collision radius check (projectile size)
        const checkRadSq = (radius * 1.5) ** 2; // Slightly smaller than 2*radius to allow threading

        for (let i = 1; i < steps; i++) {
            cx += dx;
            cy += dy;
            
            // Check against all bubbles
            // Optimization: Grid partition would be better, but loop is okay for < 100 bubbles
            for (const b of grid) {
                const dSq = (cx - b.x) ** 2 + (cy - b.y) ** 2;
                if (dSq < checkRadSq) {
                    blocked = true;
                    break;
                }
            }
            if (blocked) break;
        }

        if (blocked) continue;

        // B. Simulate Impact & Score
        // Temporarily add bubble to calculate cluster
        const tempBubble: Bubble = { 
            r: target.r, c: target.c, x: target.x, y: target.y, 
            color: currentShooterColor, active: true, type: BubbleType.NORMAL 
        };
        
        // Find Match Cluster
        const cluster = getCluster(tempBubble, grid.concat(tempBubble), currentShooterColor);
        
        if (cluster.length >= 3 || currentShooterColor === BubbleColor.RAINBOW) {
            // C. Simulate Drops (Graph Connectivity) - Enhanced
            const remainingGrid = grid.filter(b => !cluster.includes(b));
            const { dropCount, dropBubbles } = countDropsDetailed(remainingGrid, getNeighbors);

            target.clusterSize = cluster.length;
            target.dropCount = dropCount;
            
            // D. Calculate Combo Potential (bubbles of same color grouped together after drop)
            target.comboPotential = calculateComboPotential(remainingGrid, getNeighbors);
            
            // E. Calculate Chain Reactions (cascading pops from drops creating new clusters)
            target.chainReactions = estimateChainReactions(remainingGrid, cluster.length, getNeighbors);
            
            // F. Board State Score (how organized/chaotic the board is after this shot)
            target.boardStateScore = evaluateBoardState(remainingGrid);
            
            // G. Risk Assessment (shot difficulty based on angle and path complexity)
            const angleSteepness = Math.abs(Math.abs(target.angle) - Math.PI / 2);
            target.riskScore = angleSteepness < 0.3 ? 0 : (angleSteepness * 20); // Penalize steep shots
            
            // H. Multi-step Lookahead (simulate 1-2 moves ahead)
            target.futureScore = simulateFutureMoves(remainingGrid, currentShooterColor, gridConfig, canvasSize, ceilingOffset, getNeighbors, 2);
            
            // Enhanced Scoring Formula:
            // Base score from cluster and drops (existing)
            let score = (cluster.length * 15) + (dropCount * 60);
            
            // Bonus for combo potential (setups for future combos)
            score += target.comboPotential * 25;
            
            // Bonus for chain reactions (cascading effects)
            score += target.chainReactions * 40;
            
            // Bonus for improving board state (reducing chaos)
            score += target.boardStateScore * 10;
            
            // Penalty for risky shots
            score -= target.riskScore;
            
            // Bonus for future move potential (lookahead)
            score += target.futureScore * 0.5;
            
            // Preference for safer shots when scores are similar
            if (Math.abs(target.angle) < 0.2) score += 10;
            
            // Massive bonus for large clusters (7+ bubbles)
            if (cluster.length >= 7) score += 100;
            
            // Bonus for creating opportunities for drops
            if (dropCount >= 5) score += 50;
            
            target.score = score;
            
            // Store drop bubbles for visualization
            (target as any).dropBubbles = dropBubbles;

            validCandidates.push(target);
        }
    }

    if (validCandidates.length === 0) return null;

    // 3. Select Best
    validCandidates.sort((a, b) => b.score - a.score);
    const best = validCandidates[0];

    // Re-calculate cluster for the result object (since we didn't save the full array)
    const finalTempBubble: Bubble = { 
        r: best.r, c: best.c, x: best.x, y: best.y, 
        color: currentShooterColor, active: true, type: BubbleType.NORMAL 
    };
    const finalCluster = getCluster(finalTempBubble, grid.concat(finalTempBubble), currentShooterColor);
    
    // Get drop bubbles for this best candidate
    const remainingGrid = grid.filter(b => !finalCluster.some(cb => cb.r === b.r && cb.c === b.c));
    const { dropBubbles } = countDropsDetailed(remainingGrid, getNeighbors);

    return {
        angle: best.angle,
        targetX: best.x,
        targetY: best.y,
        score: best.score,
        cluster: finalCluster.map(b => ({ r: b.r, c: b.c })),
        dropBubbles: dropBubbles.map(b => ({ r: b.r, c: b.c })),
        comboPotential: best.comboPotential,
        predictedDrops: best.dropCount
    };
};

// --- Helper Functions ---

const getCluster = (start: Bubble, allBubbles: Bubble[], color: BubbleColor): Bubble[] => {
    const cluster: Bubble[] = [start];
    const visited = new Set<string>();
    visited.add(`${start.r},${start.c}`);
    const queue = [start];

    // Helpers inside to access scope
    const getNeighbors = (r: number, c: number) => {
        const directions = r % 2 === 0 
            ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
            : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
        return directions.map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
    };

    while (queue.length > 0) {
        const curr = queue.shift()!;
        const neighbors = getNeighbors(curr.r, curr.c);
        
        for (const n of neighbors) {
            const key = `${n.r},${n.c}`;
            if (!visited.has(key)) {
                const found = allBubbles.find(b => b.r === n.r && b.c === n.c);
                if (found && found.type === BubbleType.NORMAL) {
                    if (found.color === color || found.color === BubbleColor.RAINBOW || color === BubbleColor.RAINBOW) {
                        visited.add(key);
                        queue.push(found);
                        cluster.push(found);
                    }
                }
            }
        }
    }
    return cluster;
};

// Enhanced drop counting that also returns which bubbles will drop
const countDropsDetailed = (
    gridState: Bubble[], 
    getNeighbors: (r: number, c: number) => {r: number, c: number}[]
): { dropCount: number, dropBubbles: Bubble[] } => {
    if (gridState.length === 0) return { dropCount: 0, dropBubbles: [] };
    
    const roots = gridState.filter(b => b.r === 0);
    const visited = new Set<string>();
    const queue = [...roots];
    
    roots.forEach(b => visited.add(`${b.r},${b.c}`));

    while (queue.length > 0) {
        const curr = queue.shift()!;
        const neighbors = getNeighbors(curr.r, curr.c);
        
        for (const n of neighbors) {
            const found = gridState.find(b => b.r === n.r && b.c === n.c);
            if (found && !visited.has(`${n.r},${n.c}`)) {
                visited.add(`${n.r},${n.c}`);
                queue.push(found);
            }
        }
    }

    // Find all bubbles that will drop (not connected to ceiling)
    const dropBubbles = gridState.filter(b => !visited.has(`${b.r},${b.c}`));
    return { dropCount: dropBubbles.length, dropBubbles };
};

// Legacy function for backwards compatibility
const countDrops = (gridState: Bubble[]): number => {
    if (gridState.length === 0) return 0;
    
    const roots = gridState.filter(b => b.r === 0);
    const visited = new Set<string>();
    const queue = [...roots];
    
    roots.forEach(b => visited.add(`${b.r},${b.c}`));

    const getNeighbors = (r: number, c: number) => {
        const directions = r % 2 === 0 
            ? [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]]
            : [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]];
        return directions.map(([dr, dc]) => ({ r: r + dr, c: c + dc }));
    };

    while (queue.length > 0) {
        const curr = queue.shift()!;
        const neighbors = getNeighbors(curr.r, curr.c);
        
        for (const n of neighbors) {
            const found = gridState.find(b => b.r === n.r && b.c === n.c);
            if (found && !visited.has(`${n.r},${n.c}`)) {
                visited.add(`${n.r},${n.c}`);
                queue.push(found);
            }
        }
    }

    return gridState.length - visited.size;
};

// Calculate combo potential (bubbles of same color grouped together)
const calculateComboPotential = (
    gridState: Bubble[],
    getNeighbors: (r: number, c: number) => {r: number, c: number}[]
): number => {
    if (gridState.length === 0) return 0;
    
    const colorGroups = new Map<BubbleColor, Bubble[]>();
    gridState.forEach(b => {
        if (!colorGroups.has(b.color)) colorGroups.set(b.color, []);
        colorGroups.get(b.color)!.push(b);
    });
    
    let comboScore = 0;
    colorGroups.forEach((bubbles, color) => {
        // Check for clusters of 2 (potential for 3 with one shot)
        const visited = new Set<string>();
        bubbles.forEach(b => {
            if (visited.has(`${b.r},${b.c}`)) return;
            
            const cluster = getCluster(b, bubbles, color);
            cluster.forEach(cb => visited.add(`${cb.r},${cb.c}`));
            
            // Pairs are worth more (one shot away from combo)
            if (cluster.length === 2) comboScore += 5;
            // Already have 3+ (ready for combo)
            if (cluster.length >= 3) comboScore += 10;
        });
    });
    
    return comboScore;
};

// Estimate chain reactions from cascading drops
const estimateChainReactions = (
    gridState: Bubble[],
    initialClusterSize: number,
    getNeighbors: (r: number, c: number) => {r: number, c: number}[]
): number => {
    // Simple heuristic: larger initial clusters are more likely to cause chains
    // Also check for color concentrations that might create new clusters
    let chainScore = 0;
    
    if (initialClusterSize >= 5) chainScore += 2;
    if (initialClusterSize >= 7) chainScore += 3;
    
    // Check for color clusters that might pop from drops
    const colorCounts = new Map<BubbleColor, number>();
    gridState.forEach(b => {
        colorCounts.set(b.color, (colorCounts.get(b.color) || 0) + 1);
    });
    
    colorCounts.forEach((count) => {
        if (count >= 5) chainScore += 1;
    });
    
    return chainScore;
};

// Evaluate board state (lower chaos = better)
const evaluateBoardState = (gridState: Bubble[]): number => {
    if (gridState.length === 0) return 100; // Perfect state (empty)
    
    // Count bubbles in different rows (more spread = worse)
    const rowCounts = new Map<number, number>();
    let maxRow = 0;
    gridState.forEach(b => {
        rowCounts.set(b.r, (rowCounts.get(b.r) || 0) + 1);
        maxRow = Math.max(maxRow, b.r);
    });
    
    // Lower rows should have more bubbles (pyramid shape is ideal)
    let score = 50;
    for (let r = 0; r <= maxRow; r++) {
        const count = rowCounts.get(r) || 0;
        const expectedCount = Math.max(0, GRID_COLS - (r % 2) - Math.floor(r / 3));
        if (count <= expectedCount) score += 5;
        else score -= 2;
    }
    
    return Math.max(0, Math.min(100, score));
};

// Multi-step lookahead simulation
const simulateFutureMoves = (
    gridState: Bubble[],
    currentColor: BubbleColor,
    gridConfig: { radius: number, offsetX: number, offsetY: number },
    canvasSize: { width: number, height: number },
    ceilingOffset: number,
    getNeighbors: (r: number, c: number) => {r: number, c: number}[],
    depth: number
): number => {
    if (depth <= 0 || gridState.length === 0) return 0;
    
    // Find best potential shot in this state (simplified)
    let bestScore = 0;
    const possibleTargets: {r: number, c: number, color: BubbleColor}[] = [];
    
    // Collect all possible targets (empty spots next to matching colors)
    gridState.forEach(b => {
        const neighbors = getNeighbors(b.r, b.c);
        neighbors.forEach(n => {
            if (n.r < 0 || n.c < 0 || n.c >= (GRID_COLS - (n.r % 2))) return;
            if (gridState.some(gb => gb.r === n.r && gb.c === n.c)) return; // Must be empty
            
            // Check if we have a bubble of matching color
            if (b.color === currentColor || b.color === BubbleColor.RAINBOW || currentColor === BubbleColor.RAINBOW) {
                possibleTargets.push({ r: n.r, c: n.c, color: currentColor });
            }
        });
    });
    
    // Simulate best move
    possibleTargets.slice(0, 5).forEach(target => { // Limit to top 5 for performance
        const tempBubble: Bubble = {
            r: target.r, c: target.c, x: 0, y: 0,
            color: target.color, active: true, type: BubbleType.NORMAL
        };
        const cluster = getCluster(tempBubble, gridState.concat(tempBubble), target.color);
        
        if (cluster.length >= 3) {
            const remaining = gridState.filter(b => !cluster.includes(b));
            const { dropCount } = countDropsDetailed(remaining, getNeighbors);
            const score = (cluster.length * 10) + (dropCount * 50);
            
            // Recursive lookahead (with reduced depth)
            const futureScore = simulateFutureMoves(remaining, currentColor, gridConfig, canvasSize, ceilingOffset, getNeighbors, depth - 1);
            bestScore = Math.max(bestScore, score + futureScore * 0.3);
        }
    });
    
    return bestScore;
};
