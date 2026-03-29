
import { useEffect, useRef } from 'react';
import { ParticleEngine } from '../utils/ParticleEngine';
import { WorldType } from '../types';

export const useBiomeParticles = () => {
    const engine = useRef<ParticleEngine>(new ParticleEngine());

    useEffect(() => {
        // Cleanup if needed
        return () => {
            // Engine doesn't have listeners, so safe
        };
    }, []);

    const update = (biome: WorldType, width: number, height: number) => {
        engine.current.setDimensions(width, height);
        engine.current.setBiome(biome);
        engine.current.update();
    };

    const draw = (ctx: CanvasRenderingContext2D) => {
        engine.current.draw(ctx);
    };

    return {
        updateParticles: update,
        drawParticles: draw
    };
};
