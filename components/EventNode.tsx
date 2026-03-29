
import React from 'react';
import { MapEvent } from '../types';

// Renderer for Daily Events

export const drawEventNode = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    event: MapEvent,
    time: number
) => {
    const size = 35;

    ctx.save();
    ctx.translate(x, y);

    // Gold Glow Aura (Square)
    const pulse = Math.abs(Math.sin(time * 2)) * 10;
    ctx.shadowBlur = 15 + pulse;
    ctx.shadowColor = event.color;

    // Spinning Outer Ring (Diamond)
    ctx.rotate(time * 0.5);
    const ringSize = size + 5;
    ctx.strokeStyle = event.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -ringSize);
    ctx.lineTo(ringSize, 0);
    ctx.lineTo(0, ringSize);
    ctx.lineTo(-ringSize, 0);
    ctx.closePath();
    ctx.stroke();

    // Reset rotation
    ctx.rotate(-time * 0.5);

    // Main Square Background
    ctx.fillStyle = '#1e293b'; // Slate 800
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-size, -size, size * 2, size * 2);

    // Icon
    ctx.font = '24px "Press Start 2P"'; // Retro font if loaded, fallback
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.fillText(event.icon, 0, 2);

    // Floating Badge
    const floatY = Math.sin(time * 3) * 5;
    ctx.translate(0, -size - 10 + floatY);

    // Arrow
    ctx.fillStyle = event.color;
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.fill();

    // Badge Box
    ctx.fillStyle = event.color;
    ctx.fillRect(-40, -20, 80, 20); // Sharp corners

    ctx.fillStyle = '#000';
    ctx.font = '10px "Press Start 2P", monospace'; // Retro font
    ctx.fillText("EVENT", 0, -8); // Adjusted Y for pixel font baseline

    ctx.restore();
};

const EventNode: React.FC = () => {
    return null;
};
export default EventNode;
