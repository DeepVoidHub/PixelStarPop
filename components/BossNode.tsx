
import React from 'react';

// AAA Boss Renderer
// Features: Glitch Lightning, Pulsing Core, Rotating Spikes, Warning Aura

export const drawBossNode = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    isActive: boolean
) => {
    const size = 60;

    ctx.save();
    ctx.translate(x, y);

    // 1. Warning Pulse (Behind everything - Square)
    const pulse = (Math.sin(time * 3) + 1) / 2; // 0 to 1
    const warningRadius = size * 1.5 + (pulse * 20);

    ctx.fillStyle = `rgba(220, 38, 38, ${0.3 * (1 - pulse)})`;
    ctx.fillRect(-warningRadius, -warningRadius, warningRadius * 2, warningRadius * 2);

    // 2. Unstable Core (Glitch movement)
    const shakeX = (Math.random() - 0.5) * 2;
    const shakeY = (Math.random() - 0.5) * 2;
    ctx.translate(shakeX, shakeY);

    // Dark Matter Background (Square)
    ctx.fillStyle = '#0f0505'; // Almost black red
    ctx.fillRect(-size, -size, size * 2, size * 2);

    // 3. Rotating Containment Ring
    ctx.save();
    ctx.rotate(time * 0.5);
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 3;
    const spikeCount = 6;

    ctx.beginPath();
    for (let i = 0; i <= spikeCount * 2; i++) {
        const angle = (Math.PI * 2 / (spikeCount * 2)) * i;
        const r = i % 2 === 0 ? size : size + 10;
        ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.stroke();

    // Glow for ring
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ef4444';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 4. Skull Icon (Stylized)
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';

    // Cranium
    ctx.beginPath();
    ctx.arc(0, -5, 18, Math.PI, 0);
    ctx.lineTo(12, 10);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();

    // Eyes (Glowing)
    ctx.fillStyle = '#ef4444';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ef4444';

    const eyeFlicker = Math.random() > 0.9 ? 0.5 : 1;
    ctx.globalAlpha = eyeFlicker;

    ctx.beginPath();
    ctx.moveTo(-8, -5); ctx.lineTo(-4, 2); ctx.lineTo(-12, 2); ctx.fill(); // Left Eye
    ctx.beginPath();
    ctx.moveTo(8, -5); ctx.lineTo(12, 2); ctx.lineTo(4, 2); ctx.fill(); // Right Eye

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // 5. Glitch Lightning Arcs (Random appearances)
    if (Math.random() > 0.85) {
        const boltAngle = Math.random() * Math.PI * 2;
        const boltLen = size + 20 + Math.random() * 20;

        ctx.strokeStyle = '#fca5a5'; // Light red/white
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(boltAngle) * size, Math.sin(boltAngle) * size);

        // Midpoint jagged
        const midX = Math.cos(boltAngle) * (size + 10) + (Math.random() - 0.5) * 10;
        const midY = Math.sin(boltAngle) * (size + 10) + (Math.random() - 0.5) * 10;

        ctx.lineTo(midX, midY);
        ctx.lineTo(Math.cos(boltAngle) * boltLen, Math.sin(boltAngle) * boltLen);
        ctx.stroke();
    }

    // 6. Label
    if (isActive) {
        ctx.font = '900 12px "Outfit", sans-serif';
        ctx.fillStyle = '#ef4444';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'black';
        ctx.shadowBlur = 4;
        ctx.fillText("BOSS ZONE", 0, 35);
    }

    ctx.restore();
};

const BossNode: React.FC = () => null;
export default BossNode;
