
import { useState, useRef, useCallback } from 'react';
import { MapChunk } from '../types';
import { generateChunk, CHUNK_CONFIG } from '../utils/MapGen';

export const useInfiniteMap = (maxReachedLevel: number) => {
    const [chunks, setChunks] = useState<MapChunk[]>([]);
    const chunkCache = useRef<Map<string, MapChunk>>(new Map());
    const visibleBounds = useRef<{minX: number, maxX: number, minY: number, maxY: number} | null>(null);

    // Update function called when viewport changes
    const updateViewport = useCallback((x: number, y: number, scale: number, width: number, height: number) => {
        // Calculate world bounds visible
        // Viewport: 0,0 to width,height
        // World: (0 - x) / scale, (0 - y) / scale
        
        // x and y are the translate offsets. 
        // A positive translateX means the world moves RIGHT, so we are looking at LEFT (negative x) world coords.
        
        const worldLeft = -x / scale;
        const worldTop = -y / scale;
        const worldRight = worldLeft + width / scale;
        const worldBottom = worldTop + height / scale;
        
        // Add buffer
        const buffer = CHUNK_CONFIG.PIXEL_SIZE;
        
        visibleBounds.current = {
            minX: Math.floor((worldLeft - buffer) / CHUNK_CONFIG.PIXEL_SIZE),
            maxX: Math.floor((worldRight + buffer) / CHUNK_CONFIG.PIXEL_SIZE),
            minY: Math.floor((worldTop - buffer) / CHUNK_CONFIG.PIXEL_SIZE),
            maxY: Math.floor((worldBottom + buffer) / CHUNK_CONFIG.PIXEL_SIZE)
        };

        refreshChunks();
    }, []);

    const refreshChunks = () => {
        if (!visibleBounds.current) return;
        const { minX, maxX, minY, maxY } = visibleBounds.current;
        const newChunks: MapChunk[] = [];
        
        for (let cy = minY; cy <= maxY; cy++) {
            for (let cx = minX; cx <= maxX; cx++) {
                const key = `${cx},${cy}`;
                let chunk = chunkCache.current.get(key);
                if (!chunk) {
                    chunk = generateChunk(cx, cy);
                    chunkCache.current.set(key, chunk);
                }
                newChunks.push(chunk);
            }
        }
        
        // Cleanup cache if too big
        if (chunkCache.current.size > 150) {
            for (const key of chunkCache.current.keys()) {
                const [kx, ky] = key.split(',').map(Number);
                if (kx < minX - 3 || kx > maxX + 3 || ky < minY - 3 || ky > maxY + 3) {
                    chunkCache.current.delete(key);
                }
            }
        }
        
        setChunks(newChunks);
    };

    return {
        chunks,
        updateViewport
    };
};
