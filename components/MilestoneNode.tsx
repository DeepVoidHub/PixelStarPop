
import React from 'react';

// AAA Milestone Renderer
// Features: Golden God Rays, Rotating Halos, Starburst Core

export const drawMilestoneNode = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number
) => {
    const size = 50;
    
    ctx.save();
    ctx.translate(x, y);

    // 1. God Rays (Rotating Background)
    ctx.save();
    ctx.rotate(time * 0.2);
    const rayCount = 12;
    ctx.fillStyle = 'rgba(234, 179, 8, 0.1)'; // Gold transparent
    for (let i = 0; i < rayCount; i++) {
        ctx.rotate((Math.PI * 2) / rayCount);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(10, size * 2);
        ctx.lineTo(-10, size * 2);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    // 2. Halo Rings
    ctx.beginPath();
    ctx.arc(0, 0, size + 5 + Math.sin(time) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = '#facc15'; // Yellow 400
    ctx.lineWidth = 1;
    ctx.setLineDash([15, 10]);
    ctx.lineDashOffset = -time * 20;
    ctx.stroke();
    ctx.setLineDash([]);

    // 3. Main Body (Hexagon Shield)
    const hexSize = size;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i;
        const px = Math.cos(angle) * hexSize;
        const py = Math.sin(angle) * hexSize;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
    
    const grad = ctx.createLinearGradient(-size, -size, size, size);
    grad.addColorStop(0, '#ca8a04'); // Dark Gold
    grad.addColorStop(0.5, '#fde047'); // Light Gold
    grad.addColorStop(1, '#ca8a04');
    ctx.fillStyle = grad;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#eab308';
    ctx.fill();
    
    // Border
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 4. Inner Starburst
    ctx.save();
    const scale = 0.8 + Math.sin(time * 3) * 0.1;
    ctx.scale(scale, scale);
    
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(6, -6); ctx.lineTo(25, 0);
    ctx.lineTo(6, 6); ctx.lineTo(0, 25);
    ctx.lineTo(-6, 6); ctx.lineTo(-25, 0);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.restore();

    // 5. Crown Icon
    ctx.translate(0, -5);
    ctx.fillStyle = '#713f12'; // Deep brown gold
    // Simple Crown path
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(-12, -8); ctx.lineTo(-6, -4); 
    ctx.lineTo(0, -12);
    ctx.lineTo(6, -4); ctx.lineTo(12, -8);
    ctx.lineTo(12, 0);
    ctx.fill();

    ctx.restore();
};

const MilestoneNode: React.FC = () => null;
export default MilestoneNode;
