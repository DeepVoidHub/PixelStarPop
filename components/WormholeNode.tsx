
import React from 'react';

// AAA Wormhole Renderer
// Features: Accretion Disk, Event Horizon, Particle Suction, Distortion Field

export const drawWormholeNode = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    unlocked: boolean
) => {
    const size = 55;
    
    ctx.save();
    ctx.translate(x, y);

    // 1. Distortion Field (Outer warp)
    if (unlocked) {
        const warpRadius = size * 1.8 + Math.sin(time * 2) * 5;
        ctx.beginPath();
        ctx.arc(0, 0, warpRadius, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    // 2. Accretion Disk (Swirling colors)
    if (unlocked) {
        ctx.save();
        // Wobble the disk slightly for 3D effect
        ctx.scale(1, 0.8 + Math.sin(time) * 0.1); 
        ctx.rotate(time * 1.5);
        
        const grad = ctx.createConicGradient(time, 0, 0);
        grad.addColorStop(0, 'rgba(147, 51, 234, 0)');   // Purple transparent
        grad.addColorStop(0.25, '#c084fc');             // Light Purple
        grad.addColorStop(0.5, 'rgba(59, 130, 246, 0.5)'); // Blue hint
        grad.addColorStop(0.75, '#a855f7');             // Purple
        grad.addColorStop(1, 'rgba(147, 51, 234, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, size + 10, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner brighter ring
        ctx.beginPath();
        ctx.arc(0, 0, size - 5, 0, Math.PI * 2);
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        
        ctx.restore();
    }

    // 3. Event Horizon (The Void)
    ctx.beginPath();
    ctx.arc(0, 0, size - 15, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.shadowBlur = unlocked ? 20 : 0;
    ctx.shadowColor = '#a855f7';
    ctx.fill();

    // 4. Spiral Arms (The Vortex)
    if (unlocked) {
        ctx.save();
        ctx.rotate(-time * 3); // Counter rotation to disk
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
            const angleOffset = (Math.PI * 2 / 3) * i;
            for (let r = 0; r < size - 15; r += 2) {
                const angle = angleOffset + (r * 0.1);
                const px = Math.cos(angle) * r;
                const py = Math.sin(angle) * r;
                if (r === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
        }
        ctx.strokeStyle = '#e9d5ff';
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6;
        ctx.stroke();
        ctx.restore();
    } else {
        // Locked Icon
        ctx.fillStyle = '#475569';
        ctx.font = '24px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🔒', 0, 2);
        
        // Crossed chains
        ctx.beginPath();
        ctx.moveTo(-15, -15); ctx.lineTo(15, 15);
        ctx.moveTo(15, -15); ctx.lineTo(-15, 15);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    // 5. Suction Particles (Implosion effect)
    if (unlocked) {
        const pCount = 4;
        for(let i = 0; i < pCount; i++) {
            // Calculate particle pos based on time offset
            const tOffset = (time * 2 + i * (Math.PI * 2 / pCount)) % (Math.PI * 2);
            const radius = (1 - (tOffset / (Math.PI * 2))) * (size * 1.5); // Shrinking radius
            const angle = tOffset + i;
            
            const px = Math.cos(angle) * radius;
            const py = Math.sin(angle) * radius;
            
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fillStyle = '#fff';
            ctx.fill();
        }
    }

    ctx.restore();
};

const WormholeNode: React.FC = () => null;
export default WormholeNode;
