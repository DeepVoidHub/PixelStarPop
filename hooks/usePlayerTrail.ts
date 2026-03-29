
import { useState, useEffect, useMemo } from 'react';
import { getLevelPosition } from '../utils/MapGen';
import { Point } from '../types';

const TRAIL_LENGTH = 200; // Keep last 200 levels for performance
const STORAGE_KEY = 'nebula-pop-trail-v1';

export interface TrailPoint extends Point {
    level: number;
}

export const usePlayerTrail = (maxReachedLevel: number) => {
    const [trail, setTrail] = useState<TrailPoint[]>([]);
    const [exploredPercent, setExploredPercent] = useState(0);

    useEffect(() => {
        // Reconstruct trail deterministically based on max level
        // We calculate positions on the fly to ensure they match the procedural generation
        // even if the generator tweaks slightly in updates.
        
        const points: TrailPoint[] = [];
        const startLevel = Math.max(1, maxReachedLevel - TRAIL_LENGTH);
        
        for (let l = startLevel; l <= maxReachedLevel; l++) {
            const pos = getLevelPosition(l);
            points.push({ x: pos.x, y: pos.y, level: l });
        }

        setTrail(points);
        
        // Calculate Exploration (Arbitrary "Map End" is level 1000 for calculation sake)
        setExploredPercent(Math.min(100, Math.floor((maxReachedLevel / 1000) * 100)));

        // Persist simple state (just max level really needed, but following prompt)
        const simplified = points.map(p => ({ l: p.level, x: Math.round(p.x), y: Math.round(p.y) }));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(simplified));

    }, [maxReachedLevel]);

    return {
        trail,
        exploredPercent,
        head: trail.length > 0 ? trail[trail.length - 1] : { x: 0, y: 0, level: 1 }
    };
};
