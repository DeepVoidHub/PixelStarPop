
import React from 'react';
import { MapQuest } from '../types';

export const drawQuestPin = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    quest: MapQuest,
    time: number
) => {
    const isCompleted = quest.isCompleted;
    const bounce = Math.sin(time * 3) * 10;
    const pinY = y - 40 + bounce;
    const color = isCompleted ? '#fbbf24' : '#f43f5e'; // Gold or Red
    const glowColor = isCompleted ? 'rgba(251, 191, 36, 0.6)' : 'rgba(244, 63, 94, 0.6)';

    ctx.save();
    ctx.translate(x, pinY);

    // Shadow on ground
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    const shadowScale = 1 - (bounce / 30);
    ctx.ellipse(0, 40 - bounce, 10 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Glow Effect
    ctx.shadowBlur = 20;
    ctx.shadowColor = glowColor;

    // Pin Shape (Teardrop)
    ctx.beginPath();
    ctx.moveTo(0, 0); // Bottom point
    ctx.bezierCurveTo(-15, -20, -20, -30, -20, -45); // Left curve
    ctx.arc(0, -45, 20, Math.PI, 0); // Top circle
    ctx.bezierCurveTo(20, -30, 15, -20, 0, 0); // Right curve
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Icon Inner Circle
    ctx.beginPath();
    ctx.arc(0, -45, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();

    // Icon Text
    ctx.fillStyle = color;
    ctx.font = 'bold 16px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    let icon = '!';
    if (quest.type === 'CLEAR_BOSS') icon = '☠️';
    else if (quest.type === 'REACH_LEVEL') icon = '🚩';
    else if (quest.type === 'EXPLORE_BIOME') icon = '🔭';
    if (isCompleted) icon = '✓';

    ctx.fillText(icon, 0, -44);

    // Label if not completed
    if (!isCompleted) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 10px "Outfit", sans-serif';
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.fillText(quest.description, 0, -80);
    }

    ctx.restore();
};

const QuestPin: React.FC = () => null;
export default QuestPin;
