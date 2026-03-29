
import React from 'react';

// AAA Current Level Renderer
// Features: Sonar Pulse, Tracking Brackets, Hero Glow

export const drawCurrentNode = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number
) => {
    const size = 25;

    ctx.save();
    ctx.translate(x, y);

    // 1. Sonar Ripples (Expanding squares)
    const rippleCount = 3;
    for (let i = 0; i < rippleCount; i++) {
        const offset = (time * 50 + i * 30) % 100; // 0 to 100 distance
        const opacity = 1 - (offset / 100);

        ctx.strokeStyle = `rgba(34, 211, 238, ${opacity})`; // Cyan
        ctx.lineWidth = 2;
        ctx.strokeRect(-(size + offset), -(size + offset), (size + offset) * 2, (size + offset) * 2);
    }

    // 2. Tracking Brackets (Rotating)
    ctx.save();
    ctx.rotate(time);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    const bracketSize = size + 10;

    // Top Left
    ctx.beginPath(); ctx.moveTo(-bracketSize + 5, -bracketSize); ctx.lineTo(-bracketSize, -bracketSize); ctx.lineTo(-bracketSize, -bracketSize + 5); ctx.stroke();
    // Top Right
    ctx.beginPath(); ctx.moveTo(bracketSize - 5, -bracketSize); ctx.lineTo(bracketSize, -bracketSize); ctx.lineTo(bracketSize, -bracketSize + 5); ctx.stroke();
    // Bottom Left
    ctx.beginPath(); ctx.moveTo(-bracketSize + 5, bracketSize); ctx.lineTo(-bracketSize, bracketSize); ctx.lineTo(-bracketSize, bracketSize - 5); ctx.stroke();
    // Bottom Right
    ctx.beginPath(); ctx.moveTo(bracketSize - 5, bracketSize); ctx.lineTo(bracketSize, bracketSize); ctx.lineTo(bracketSize, bracketSize - 5); ctx.stroke();
    ctx.restore();

    // 3. Hero Core (Glowing Box)
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#22d3ee';

    // Inner square
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(-size, -size, size * 2, size * 2);

    // Highlight
    ctx.fillStyle = '#fff';
    ctx.fillRect(-(size - 4), -(size - 4), (size - 4) * 2, (size - 4) * 2);

    ctx.shadowBlur = 0;

    // 4. "PLAY" Triangle
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(10, 0);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
};

const CurrentNode: React.FC = () => null;
export default CurrentNode;
