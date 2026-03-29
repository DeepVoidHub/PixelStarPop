import React from 'react';

export type RetroIconName =
    | 'coin' | 'bomb' | 'lightning' | 'fireball' | 'rainbow' | 'chameleon'
    | 'aim' | 'push' | 'hint' | 'settings' | 'play' | 'shop' | 'trophy'
    | 'star' | 'heart' | 'x' | 'check' | 'arrow-left' | 'map' | 'pause'
    | 'logout' | 'lock' | 'package' | 'palette' | 'crown' | 'sparkles'
    | 'brain' | 'alert' | 'eye' | 'eye-off' | 'trending' | 'gift' | 'calendar'
    | 'rotate' | 'volume-on' | 'volume-off' | 'nothing' | 'random' | 'warning' | 'hero'
    | 'monster' | 'planet' | 'galaxy' | 'shooting_star' | 'drop' | 'splash' | 'up_arrow' | 'lizard'
    | 'gun' | 'timer' | 'hourglass' | 'runner' | 'shirt' | 'tie' | 'dress' | 'hat' | 'diamond' | 'wave' | 'rain' | 'mountain' | 'shock' | 'skull' | 'pin'
    | 'shield' | 'gem' | 'money' | 'phone' | 'terminal' | 'document' | 'user' | 'infinity' | 'magnet'
    | 'clover' | 'tornado' | 'shuffle' | 'monitor' | 'pixel_face' | 'atom' | 'comet' | 'building'
    | 'chevron-up' | 'chevron-down' | 'wind' | 'clock' | 'arrow-up' | 'flame' | 'hexagon' | 'medal' | 'refresh' | 'dice' | 'trash' | 'activity' | 'target' | 'chart' | 'compass' | 'unlock' | 'sword' | 'rocket' | 'seed' | 'leaf' | 'flower' | 'dragon';

interface RetroIconProps {
    name: RetroIconName;
    size?: number;
    className?: string;
    color?: string;
    shadow?: boolean;
}

const RetroIcon: React.FC<RetroIconProps> = ({
    name,
    size = 24,
    className = '',
    color = 'currentColor',
    shadow = true
}) => {
    const pixelSize = size / 16; // Using 16x16 grid as base

    const renderPixels = (pixels: { x: number, y: number, w?: number, h?: number, c?: string }[]) => {
        return pixels.map((p, i) => (
            <rect
                key={i}
                x={p.x * pixelSize}
                y={p.y * pixelSize}
                width={(p.w || 1) * pixelSize}
                height={(p.h || 1) * pixelSize}
                fill={p.c || color}
                style={{ shapeRendering: 'crispEdges' }}
            />
        ));
    };

    const getIconContent = () => {
        switch (name) {
            case 'coin':
                return renderPixels([
                    { x: 5, y: 2, w: 6, h: 1, c: '#EAB308' }, { x: 3, y: 3, w: 10, h: 1, c: '#EAB308' },
                    { x: 2, y: 4, w: 12, h: 8, c: '#FACC15' }, { x: 3, y: 12, w: 10, h: 1, c: '#CA8A04' },
                    { x: 5, y: 13, w: 6, h: 1, c: '#CA8A04' },
                    { x: 6, y: 5, w: 4, h: 6, c: '#EAB308' }, // Inner circle
                ]);
            case 'bomb':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 10, c: '#1F2937' }, { x: 4, y: 5, w: 8, h: 8, c: '#1F2937' },
                    { x: 7, y: 2, w: 2, h: 2, c: '#4B5563' }, // Fuse base
                    { x: 9, y: 1, w: 1, h: 1, c: '#F59E0B' }, // Spark
                    { x: 6, y: 6, w: 2, h: 2, c: '#4B5563' }, // Highlight
                ]);
            case 'lightning':
                return renderPixels([
                    { x: 8, y: 2, w: 4, h: 1, c: '#FACC15' }, { x: 7, y: 3, w: 4, h: 1, c: '#FACC15' },
                    { x: 6, y: 4, w: 4, h: 1, c: '#FACC15' }, { x: 5, y: 5, w: 8, h: 1, c: '#FACC15' },
                    { x: 8, y: 6, w: 4, h: 1, c: '#FACC15' }, { x: 7, y: 7, w: 4, h: 1, c: '#FACC15' },
                    { x: 6, y: 8, w: 4, h: 1, c: '#FACC15' }, { x: 5, y: 9, w: 4, h: 1, c: '#FACC15' },
                    { x: 3, y: 10, w: 2, h: 1, c: '#FACC15' },
                ]);
            case 'fireball':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 2, c: '#F97316' }, { x: 6, y: 4, w: 4, h: 2, c: '#F97316' },
                    { x: 5, y: 6, w: 6, h: 4, c: '#EA580C' }, { x: 4, y: 10, w: 8, h: 4, c: '#DC2626' },
                    { x: 7, y: 7, w: 2, h: 4, c: '#FDBA74' }, // Core
                ]);
            case 'rainbow':
                return renderPixels([
                    { x: 3, y: 9, w: 10, h: 1, c: '#EF4444' }, { x: 4, y: 8, w: 8, h: 1, c: '#F59E0B' },
                    { x: 5, y: 7, w: 6, h: 1, c: '#10B981' }, { x: 6, y: 6, w: 4, h: 1, c: '#3B82F6' },
                    { x: 7, y: 5, w: 2, h: 1, c: '#8B5CF6' },
                ]);
            case 'chameleon':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 4, c: '#22C55E' }, { x: 12, y: 5, w: 2, h: 2, c: '#22C55E' },
                    { x: 5, y: 10, w: 2, h: 2, c: '#166534' }, { x: 9, y: 10, w: 2, h: 2, c: '#166534' },
                    { x: 13, y: 6, w: 1, h: 1, c: '#000' }, // Eye
                ]);
            case 'aim':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 4, c: color }, { x: 7, y: 10, w: 2, h: 4, c: color },
                    { x: 2, y: 7, w: 4, h: 2, c: color }, { x: 10, y: 7, w: 4, h: 2, c: color },
                    { x: 7, y: 7, w: 2, h: 2, c: '#EF4444' },
                ]);
            case 'push':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 2, c: color }, { x: 6, y: 4, w: 4, h: 2, c: color },
                    { x: 5, y: 6, w: 6, h: 2, c: color }, { x: 7, y: 8, w: 2, h: 6, c: color },
                ]);
            case 'warning':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 2, c: '#EAB308' }, { x: 6, y: 4, w: 4, h: 8, c: '#EAB308' },
                    { x: 7, y: 13, w: 2, h: 2, c: '#EAB308' },
                ]);
            case 'eye':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 4, c: color }, { x: 7, y: 7, w: 2, h: 2, c: '#000' },
                ]);
            case 'eye-off':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 4, c: color }, { x: 3, y: 4, w: 1, h: 8, c: '#EF4444' },
                ]);
            case 'trending':
                return renderPixels([
                    { x: 3, y: 11, w: 3, h: 1, c: color }, { x: 6, y: 8, w: 3, h: 1, c: color },
                    { x: 9, y: 5, w: 3, h: 1, c: color }, { x: 12, y: 4, w: 2, h: 2, c: color },
                ]);
            case 'rotate':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 1, c: color }, { x: 11, y: 5, w: 1, h: 6, c: color },
                    { x: 5, y: 11, w: 6, h: 1, c: color }, { x: 4, y: 5, w: 1, h: 3, c: color },
                    { x: 3, y: 7, w: 3, h: 1, c: color }, // Arrow head
                ]);
            case 'volume-on':
                return renderPixels([
                    { x: 3, y: 6, w: 3, h: 4, c: color }, { x: 6, y: 4, w: 3, h: 8, c: color },
                    { x: 10, y: 6, w: 1, h: 4, c: color }, { x: 12, y: 4, w: 1, h: 8, c: color },
                ]);
            case 'volume-off':
                return renderPixels([
                    { x: 3, y: 6, w: 3, h: 4, c: color }, { x: 6, y: 4, w: 3, h: 8, c: color },
                    { x: 10, y: 4, w: 1, h: 8, c: '#EF4444' },
                ]);
            case 'up_arrow':
                return renderPixels([
                    { x: 7, y: 3, w: 2, h: 8, c: color }, { x: 5, y: 5, w: 6, h: 2, c: color },
                ]);
            case 'calendar':
                return renderPixels([
                    { x: 4, y: 4, w: 8, h: 8, c: '#F8FAFC' }, { x: 4, y: 3, w: 1, h: 2, c: '#EF4444' },
                    { x: 11, y: 3, w: 1, h: 2, c: '#EF4444' }, { x: 4, y: 6, w: 8, h: 1, c: '#EF4444' },
                ]);
            case 'gift':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 7, c: '#EF4444' }, { x: 4, y: 5, w: 8, h: 2, c: '#DC2626' },
                    { x: 7, y: 5, w: 2, h: 8, c: '#FACC15' }, { x: 6, y: 3, w: 4, h: 2, c: '#FACC15' },
                ]);
            case 'skull':
                return renderPixels([
                    { x: 5, y: 3, w: 6, h: 8, c: '#F1F5F9' }, { x: 6, y: 11, w: 4, h: 2, c: '#F1F5F9' },
                    { x: 6, y: 5, w: 1, h: 1, c: '#000' }, { x: 9, y: 5, w: 1, h: 1, c: '#000' },
                ]);
            case 'diamond':
                return renderPixels([
                    { x: 7, y: 3, w: 2, h: 2, c: '#3B82F6' }, { x: 5, y: 5, w: 6, h: 3, c: '#3B82F6' },
                    { x: 4, y: 8, w: 8, h: 2, c: '#2563EB' }, { x: 6, y: 10, w: 4, h: 2, c: '#1E40AF' },
                    { x: 7, y: 12, w: 2, h: 1, c: '#1E3A8A' },
                ]);
            case 'gun':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 3, c: '#64748B' }, { x: 4, y: 9, w: 2, h: 4, c: '#475569' },
                ]);
            case 'timer':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 8, c: color }, { x: 7, y: 3, w: 2, h: 1, c: color },
                    { x: 7, y: 6, w: 1, h: 2, c: '#EF4444' },
                ]);
            case 'hourglass':
                return renderPixels([
                    { x: 4, y: 3, w: 8, h: 2, c: color }, { x: 5, y: 5, w: 6, h: 2, c: '#FACC15' },
                    { x: 7, y: 7, w: 2, h: 2, c: '#FACC15' }, { x: 5, y: 9, w: 6, h: 2, c: '#FACC15' },
                    { x: 4, y: 11, w: 8, h: 2, c: color },
                ]);
            case 'runner':
                return renderPixels([
                    { x: 7, y: 3, w: 2, h: 2, c: color }, { x: 6, y: 5, w: 3, h: 4, c: color },
                    { x: 5, y: 9, w: 2, h: 3, c: color }, { x: 8, y: 9, w: 3, h: 2, c: color },
                ]);
            case 'shirt':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 8, c: '#3B82F6' }, { x: 3, y: 4, w: 2, h: 6, c: '#3B82F6' },
                    { x: 11, y: 4, w: 2, h: 6, c: '#3B82F6' },
                ]);
            case 'planet':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 6, c: '#10B981' }, { x: 3, y: 6, w: 10, h: 2, c: '#FACC15' },
                ]);
            case 'galaxy':
                return renderPixels([
                    { x: 4, y: 5, w: 3, h: 1, c: '#8B5CF6' }, { x: 7, y: 7, w: 2, h: 2, c: '#FACC15' },
                    { x: 9, y: 9, w: 3, h: 1, c: '#3B82F6' },
                ]);
            case 'sparkles':
                return renderPixels([
                    { x: 5, y: 3, w: 1, h: 1, c: '#FACC15' }, { x: 10, y: 2, w: 2, h: 2, c: '#FACC15' },
                    { x: 3, y: 9, w: 2, h: 2, c: '#FACC15' }, { x: 11, y: 11, w: 1, h: 1, c: '#FACC15' },
                ]);
            case 'alert':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 12, c: '#EF4444' }, { x: 7, y: 12, w: 2, h: 2, c: '#EF4444' },
                    { x: 6, y: 3, w: 4, h: 8, c: '#EF4444' },
                ]);
            case 'brain':
                return renderPixels([
                    { x: 5, y: 4, w: 6, h: 6, c: '#FDA4AF' }, { x: 7, y: 10, w: 2, h: 2, c: '#FDA4AF' },
                    { x: 4, y: 6, w: 2, h: 3, c: '#FDA4AF' }, { x: 11, y: 6, w: 2, h: 3, c: '#FDA4AF' },
                ]);
            case 'hint':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 8, c: '#FACC15' }, { x: 5, y: 3, w: 6, h: 5, c: '#FACC15' },
                    { x: 6, y: 10, w: 4, h: 2, c: '#94A3B8' }, { x: 7, y: 12, w: 2, h: 2, c: '#FACC15' },
                ]);
            case 'settings':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 12, c: color }, { x: 2, y: 6, w: 12, h: 4, c: color },
                    { x: 4, y: 4, w: 8, h: 8, c: color },
                    { x: 7, y: 7, w: 2, h: 2, c: '#0F172A' }, // Hole
                ]);
            case 'play':
                return renderPixels([
                    { x: 4, y: 3, w: 2, h: 10, c: color }, { x: 6, y: 4, w: 2, h: 8, c: color },
                    { x: 8, y: 5, w: 2, h: 6, c: color }, { x: 10, y: 6, w: 2, h: 4, c: color },
                    { x: 12, y: 7, w: 2, h: 2, c: color },
                ]);
            case 'shop':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 8, c: '#8B5CF6' }, { x: 5, y: 3, w: 6, h: 3, c: '#6D28D9' },
                    { x: 6, y: 4, w: 4, h: 2, c: '#0F172A' }, // Handle hole
                ]);
            case 'trophy':
                return renderPixels([
                    { x: 4, y: 3, w: 8, h: 6, c: '#FACC15' }, { x: 3, y: 3, w: 1, h: 4, c: '#FACC15' },
                    { x: 12, y: 3, w: 1, h: 4, c: '#FACC15' }, { x: 7, y: 9, w: 2, h: 3, c: '#EAB308' },
                    { x: 5, y: 12, w: 6, h: 2, c: '#CA8A04' },
                ]);
            case 'star':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 2, c: '#FACC15' }, { x: 6, y: 4, w: 4, h: 2, c: '#FACC15' },
                    { x: 2, y: 6, w: 12, h: 2, c: '#FACC15' }, { x: 4, y: 8, w: 8, h: 2, c: '#FACC15' },
                    { x: 5, y: 10, w: 2, h: 4, c: '#FACC15' }, { x: 9, y: 10, w: 2, h: 4, c: '#FACC15' },
                ]);
            case 'heart':
                return renderPixels([
                    { x: 4, y: 3, w: 3, h: 2, c: '#EF4444' }, { x: 9, y: 3, w: 3, h: 2, c: '#EF4444' },
                    { x: 3, y: 5, w: 10, h: 4, c: '#EF4444' }, { x: 4, y: 9, w: 8, h: 2, c: '#EF4444' },
                    { x: 5, y: 11, w: 6, h: 2, c: '#EF4444' }, { x: 7, y: 13, w: 2, h: 1, c: '#EF4444' },
                    { x: 5, y: 5, w: 2, h: 2, c: '#FCA5A5' }, // Highlight
                ]);
            case 'x':
                return renderPixels([
                    { x: 4, y: 4, w: 2, h: 2, c: color }, { x: 6, y: 6, w: 4, h: 4, c: color },
                    { x: 10, y: 4, w: 2, h: 2, c: color }, { x: 10, y: 10, w: 2, h: 2, c: color },
                    { x: 4, y: 10, w: 2, h: 2, c: color },
                ]);
            case 'check':
                return renderPixels([
                    { x: 12, y: 4, w: 2, h: 2, c: color }, { x: 10, y: 6, w: 2, h: 2, c: color },
                    { x: 8, y: 8, w: 2, h: 2, c: color }, { x: 6, y: 10, w: 2, h: 2, c: color },
                    { x: 4, y: 8, w: 2, h: 2, c: color }, { x: 2, y: 6, w: 2, h: 2, c: color },
                ]);
            case 'arrow-left':
                return renderPixels([
                    { x: 7, y: 3, w: 2, h: 2, c: color }, { x: 5, y: 5, w: 2, h: 2, c: color },
                    { x: 3, y: 7, w: 2, h: 2, c: color }, { x: 5, y: 9, w: 2, h: 2, c: color },
                    { x: 7, y: 11, w: 2, h: 2, c: color }, { x: 5, y: 7, w: 8, h: 2, c: color },
                ]);
            case 'map':
                return renderPixels([
                    { x: 4, y: 3, w: 8, h: 10, c: '#10B981' }, { x: 6, y: 3, w: 1, h: 10, c: '#064E3B' },
                    { x: 9, y: 3, w: 1, h: 10, c: '#064E3B' }, { x: 4, y: 3, w: 8, h: 1, c: '#064E3B' },
                    { x: 4, y: 12, w: 8, h: 1, c: '#064E3B' },
                ]);
            case 'pause':
                return renderPixels([
                    { x: 5, y: 4, w: 2, h: 8, c: color }, { x: 9, y: 4, w: 2, h: 8, c: color },
                ]);
            case 'logout':
                return renderPixels([
                    { x: 4, y: 3, w: 5, h: 2, c: color }, { x: 4, y: 11, w: 5, h: 2, c: color },
                    { x: 3, y: 3, w: 2, h: 10, c: color }, { x: 8, y: 6, w: 4, h: 4, c: color },
                    { x: 12, y: 7, w: 2, h: 2, c: color },
                ]);
            case 'lock':
                return renderPixels([
                    { x: 6, y: 3, w: 4, h: 4, c: '#94A3B8' }, { x: 4, y: 7, w: 8, h: 6, c: '#FACC15' },
                    { x: 7, y: 9, w: 2, h: 2, c: '#0F172A' },
                ]);
            case 'palette':
                return renderPixels([
                    { x: 5, y: 3, w: 6, h: 1, c: '#F8FAFC' }, { x: 3, y: 4, w: 10, h: 8, c: '#F8FAFC' },
                    { x: 4, y: 5, w: 2, h: 2, c: '#EF4444' }, { x: 7, y: 5, w: 2, h: 2, c: '#3B82F6' },
                    { x: 10, y: 5, w: 2, h: 2, c: '#10B981' }, { x: 5, y: 9, w: 2, h: 2, c: '#FACC15' },
                ]);
            case 'crown':
                return renderPixels([
                    { x: 3, y: 4, w: 2, h: 2, c: '#FACC15' }, { x: 7, y: 3, w: 2, h: 2, c: '#FACC15' },
                    { x: 11, y: 4, w: 2, h: 2, c: '#FACC15' }, { x: 3, y: 6, w: 10, h: 6, c: '#FACC15' },
                    { x: 3, y: 12, w: 10, h: 1, c: '#CA8A04' },
                ]);
            case 'nothing':
                return renderPixels([
                    { x: 4, y: 5, w: 8, h: 6, c: '#64748B' }, { x: 5, y: 6, w: 1, h: 1, c: '#000' },
                    { x: 10, y: 6, w: 1, h: 1, c: '#000' }, { x: 6, y: 9, w: 4, h: 1, c: '#000' },
                ]);
            case 'random':
                return renderPixels([
                    { x: 5, y: 3, w: 6, h: 1, c: color }, { x: 4, y: 4, w: 8, h: 1, c: color },
                    { x: 9, y: 5, w: 3, h: 2, c: color }, { x: 7, y: 7, w: 3, h: 2, c: color },
                    { x: 7, y: 10, w: 2, h: 1, c: color }, { x: 7, y: 12, w: 2, h: 2, c: color },
                ]);
            case 'shield':
                return renderPixels([
                    { x: 4, y: 3, w: 8, h: 6, c: '#3B82F6' }, { x: 4, y: 9, w: 8, h: 2, c: '#3B82F6' },
                    { x: 5, y: 11, w: 6, h: 2, c: '#3B82F6' }, { x: 7, y: 13, w: 2, h: 1, c: '#3B82F6' },
                ]);
            case 'gem':
                return renderPixels([
                    { x: 6, y: 3, w: 4, h: 2, c: '#A855F7' }, { x: 4, y: 5, w: 8, h: 4, c: '#A855F7' },
                    { x: 6, y: 9, w: 4, h: 4, c: '#A855F7' }, { x: 7, y: 13, w: 2, h: 1, c: '#A855F7' },
                ]);
            case 'money':
                return renderPixels([
                    { x: 4, y: 5, w: 8, h: 6, c: '#22AA22' }, { x: 7, y: 7, w: 2, h: 2, c: '#FFFF00' },
                ]);
            case 'phone':
                return renderPixels([
                    { x: 5, y: 2, w: 6, h: 12, c: '#333' }, { x: 6, y: 3, w: 4, h: 9, c: '#66FFFF' },
                    { x: 7, y: 12, w: 2, h: 1, c: '#FFF' },
                ]);
            case 'terminal':
                return renderPixels([
                    { x: 2, y: 4, w: 12, h: 8, c: '#111' }, { x: 4, y: 6, w: 2, h: 1, c: '#0F0' },
                    { x: 5, y: 7, w: 2, h: 1, c: '#0F0' }, { x: 4, y: 8, w: 2, h: 1, c: '#0F0' },
                    { x: 8, y: 9, w: 3, h: 1, c: '#0F0' },
                ]);
            case 'document':
                return renderPixels([
                    { x: 4, y: 2, w: 8, h: 12, c: '#EEE' }, { x: 6, y: 5, w: 4, h: 1, c: '#999' },
                    { x: 6, y: 7, w: 4, h: 1, c: '#999' }, { x: 6, y: 9, w: 4, h: 1, c: '#999' },
                ]);
            case 'user':
                return renderPixels([
                    { x: 6, y: 3, w: 4, h: 4, c: '#FFCC99' }, { x: 4, y: 7, w: 8, h: 6, c: '#3B82F6' },
                ]);
            case 'infinity':
                return renderPixels([
                    { x: 4, y: 6, w: 2, h: 2, c: color }, { x: 10, y: 6, w: 2, h: 2, c: color },
                    { x: 6, y: 5, w: 2, h: 1, c: color }, { x: 6, y: 8, w: 2, h: 1, c: color },
                    { x: 8, y: 5, w: 2, h: 1, c: color }, { x: 8, y: 8, w: 2, h: 1, c: color },
                ]);
            case 'magnet':
                return renderPixels([
                    { x: 4, y: 4, w: 2, h: 8, c: '#EF4444' }, { x: 10, y: 4, w: 2, h: 8, c: '#3B82F6' },
                    { x: 6, y: 10, w: 4, h: 2, c: '#94A3B8' },
                ]);
            case 'clover':
                return renderPixels([
                    { x: 7, y: 4, w: 2, h: 2, c: '#22C55E' }, { x: 4, y: 7, w: 2, h: 2, c: '#22C55E' },
                    { x: 10, y: 7, w: 2, h: 2, c: '#22C55E' }, { x: 7, y: 10, w: 2, h: 2, c: '#22C55E' },
                    { x: 8, y: 12, w: 1, h: 2, c: '#166534' },
                ]);
            case 'tornado':
                return renderPixels([
                    { x: 3, y: 4, w: 10, h: 1, c: '#94A3B8' }, { x: 4, y: 6, w: 8, h: 1, c: '#94A3B8' },
                    { x: 5, y: 8, w: 6, h: 1, c: '#94A3B8' }, { x: 7, y: 10, w: 2, h: 2, c: '#94A3B8' },
                ]);
            case 'shuffle':
                return renderPixels([
                    { x: 3, y: 4, w: 3, h: 1, c: color }, { x: 6, y: 5, w: 4, h: 4, c: color },
                    { x: 10, y: 9, w: 3, h: 1, c: color },
                    { x: 3, y: 10, w: 3, h: 1, c: color }, { x: 10, y: 4, w: 3, h: 1, c: color },
                ]);
            case 'monitor':
                return renderPixels([
                    { x: 3, y: 3, w: 10, h: 8, c: '#334155' }, { x: 4, y: 4, w: 8, h: 6, c: '#0F0' },
                    { x: 7, y: 11, w: 2, h: 2, c: '#334155' }, { x: 5, y: 13, w: 6, h: 1, c: '#334155' },
                ]);
            case 'pixel_face':
                return renderPixels([
                    { x: 6, y: 6, w: 1, h: 1, c: color }, { x: 9, y: 6, w: 1, h: 1, c: color },
                    { x: 5, y: 9, w: 6, h: 1, c: color },
                ]);
            case 'atom':
                return renderPixels([
                    { x: 7, y: 7, w: 2, h: 2, c: '#EF4444' }, { x: 4, y: 4, w: 8, h: 8, c: '#3B82F6' },
                ]);
            case 'comet':
                return renderPixels([
                    { x: 10, y: 4, w: 3, h: 3, c: '#FFF' }, { x: 4, y: 7, w: 6, h: 4, c: '#3B82F6' },
                ]);
            case 'building':
                return renderPixels([
                    { x: 4, y: 4, w: 8, h: 10, c: '#334155' }, { x: 5, y: 6, w: 2, h: 2, c: '#FFFF00' },
                    { x: 9, y: 6, w: 2, h: 2, c: '#FFFF00' }, { x: 5, y: 10, w: 2, h: 2, c: '#FFFF00' },
                ]);
            case 'chevron-up':
                return renderPixels([
                    { x: 7, y: 5, w: 2, h: 2, c: color }, { x: 5, y: 7, w: 2, h: 2, c: color },
                    { x: 9, y: 7, w: 2, h: 2, c: color }, { x: 3, y: 9, w: 2, h: 2, c: color },
                    { x: 11, y: 9, w: 2, h: 2, c: color },
                ]);
            case 'chevron-down':
                return renderPixels([
                    { x: 7, y: 11, w: 2, h: 2, c: color }, { x: 5, y: 9, w: 2, h: 2, c: color },
                    { x: 9, y: 9, w: 2, h: 2, c: color }, { x: 3, y: 7, w: 2, h: 2, c: color },
                    { x: 11, y: 7, w: 2, h: 2, c: color },
                ]);
            case 'wind':
                return renderPixels([
                    { x: 3, y: 4, w: 6, h: 1, c: color }, { x: 9, y: 5, w: 1, h: 1, c: color },
                    { x: 7, y: 7, w: 5, h: 1, c: color }, { x: 2, y: 10, w: 8, h: 1, c: color },
                ]);
            case 'lizard':
                return renderPixels([
                    { x: 4, y: 6, w: 8, h: 4, c: '#22C55E' }, { x: 12, y: 5, w: 2, h: 2, c: '#22C55E' },
                    { x: 5, y: 10, w: 2, h: 2, c: '#166534' }, { x: 9, y: 10, w: 2, h: 2, c: '#166534' },
                    { x: 13, y: 6, w: 1, h: 1, c: '#000' },
                ]);
            case 'clock':
                return renderPixels([
                    { x: 5, y: 3, w: 6, h: 1, c: color }, { x: 3, y: 5, w: 1, h: 6, c: color },
                    { x: 12, y: 5, w: 1, h: 6, c: color }, { x: 5, y: 12, w: 6, h: 1, c: color },
                    { x: 7, y: 4, w: 1, h: 4, c: color }, { x: 8, y: 7, w: 3, h: 1, c: color }, // Hands
                ]);
            case 'arrow-up':
                return renderPixels([
                    { x: 7, y: 3, w: 2, h: 10, c: color }, { x: 5, y: 5, w: 6, h: 2, c: color },
                ]);
            case 'shooting_star':
                return renderPixels([
                    { x: 10, y: 4, w: 3, h: 3, c: '#FFF' }, { x: 2, y: 10, w: 8, h: 1, c: '#3B82F6' },
                ]);
            case 'flame':
                return renderPixels([
                    { x: 7, y: 2, w: 2, h: 2, c: '#EF4444' }, { x: 5, y: 4, w: 6, h: 4, c: '#F97316' },
                    { x: 4, y: 8, w: 8, h: 6, c: '#FACC15' }, { x: 7, y: 9, w: 2, h: 3, c: '#FFF' },
                ]);
            case 'hexagon':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 1, c: color }, { x: 4, y: 3, w: 2, h: 1, c: color },
                    { x: 10, y: 3, w: 2, h: 1, c: color }, { x: 3, y: 4, w: 1, h: 8, c: color },
                    { x: 12, y: 4, w: 1, h: 8, c: color }, { x: 4, y: 12, w: 2, h: 1, c: color },
                    { x: 10, y: 12, w: 2, h: 1, c: color }, { x: 6, y: 13, w: 4, h: 1, c: color },
                ]);
            case 'medal':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 4, c: color }, { x: 5, y: 6, w: 6, h: 6, c: color },
                    { x: 7, y: 7, w: 2, h: 4, c: '#0002' }, // Ribbon
                ]);
            case 'refresh':
                return renderPixels([
                    { x: 6, y: 3, w: 6, h: 1, c: color }, { x: 11, y: 4, w: 1, h: 3, c: color },
                    { x: 13, y: 6, w: 1, h: 1, c: color }, { x: 3, y: 9, w: 1, h: 3, c: color },
                    { x: 4, y: 12, w: 6, h: 1, c: color }, { x: 12, y: 5, w: 2, h: 2, c: color }, // Arrow tips
                    { x: 2, y: 9, w: 2, h: 2, c: color },
                ]);
            case 'dice':
                return renderPixels([
                    { x: 3, y: 3, w: 10, h: 10, c: color }, { x: 5, y: 5, w: 2, h: 2, c: '#000' },
                    { x: 9, y: 9, w: 2, h: 2, c: '#000' },
                ]);
            case 'trash':
                return renderPixels([
                    { x: 4, y: 4, w: 8, h: 9, c: color }, { x: 3, y: 3, w: 10, h: 1, c: color },
                    { x: 6, y: 2, w: 4, h: 1, c: color },
                ]);
            case 'activity':
                return renderPixels([
                    { x: 2, y: 8, w: 3, h: 1, c: color }, { x: 5, y: 4, w: 1, h: 8, c: color },
                    { x: 6, y: 4, w: 2, h: 1, c: color }, { x: 8, y: 6, w: 1, h: 8, c: color },
                    { x: 9, y: 12, w: 5, h: 1, c: color },
                ]);
            case 'target':
                return renderPixels([
                    { x: 4, y: 4, w: 8, h: 8, c: color }, { x: 6, y: 6, w: 4, h: 4, c: '#000' },
                    { x: 7, y: 7, w: 2, h: 2, c: '#EF4444' },
                ]);
            case 'chart':
                return renderPixels([
                    { x: 3, y: 11, w: 2, h: 2, c: color }, { x: 7, y: 6, w: 2, h: 7, c: color },
                    { x: 11, y: 3, w: 2, h: 10, c: color }, { x: 2, y: 13, w: 12, h: 1, c: color },
                ]);
            case 'compass':
                return renderPixels([
                    { x: 5, y: 3, w: 6, h: 1, c: color }, { x: 3, y: 5, w: 1, h: 6, c: color },
                    { x: 12, y: 5, w: 1, h: 6, c: color }, { x: 5, y: 12, w: 6, h: 1, c: color },
                    { x: 7, y: 4, w: 2, h: 4, c: '#EF4444' }, { x: 7, y: 8, w: 2, h: 4, c: '#94A3B8' },
                ]);
            case 'unlock':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 4, c: '#94A3B8' }, { x: 4, y: 7, w: 8, h: 6, c: '#FACC15' },
                    { x: 10, y: 3, w: 1, h: 4, c: '#94A3B8' }, // Open shackle
                ]);
            case 'sword':
                return renderPixels([
                    { x: 4, y: 10, w: 2, h: 2, c: '#78350F' }, { x: 5, y: 11, w: 3, h: 1, c: '#78350F' },
                    { x: 6, y: 3, w: 7, h: 7, c: color }, { x: 11, y: 2, w: 2, h: 2, c: color },
                ]);
            case 'rocket':
                return renderPixels([
                    { x: 6, y: 2, w: 4, h: 8, c: color }, { x: 5, y: 8, w: 6, h: 4, c: color },
                    { x: 7, y: 12, w: 2, h: 2, c: '#F97316' }, // Flame
                ]);
            case 'seed':
                return renderPixels([
                    { x: 7, y: 10, w: 2, h: 2, c: '#78350F' }, { x: 8, y: 9, w: 1, h: 2, c: '#22C55E' },
                ]);
            case 'leaf':
                return renderPixels([
                    { x: 6, y: 4, w: 4, h: 8, c: '#22C55E' }, { x: 5, y: 6, w: 6, h: 4, c: '#22C55E' },
                    { x: 4, y: 8, w: 8, h: 1, c: '#166534' },
                ]);
            case 'flower':
                return renderPixels([
                    { x: 7, y: 7, w: 2, h: 2, c: '#FACC15' }, { x: 6, y: 4, w: 4, h: 2, c: '#F472B6' },
                    { x: 4, y: 6, w: 2, h: 4, c: '#F472B6' }, { x: 10, y: 6, w: 2, h: 4, c: '#F472B6' },
                    { x: 6, y: 10, w: 4, h: 2, c: '#F472B6' },
                ]);
            case 'dragon':
                return renderPixels([
                    { x: 4, y: 4, w: 8, h: 8, c: '#22C55E' }, { x: 3, y: 5, w: 2, h: 2, c: '#22C55E' },
                    { x: 11, y: 5, w: 2, h: 2, c: '#22C55E' }, { x: 6, y: 6, w: 1, h: 1, c: '#000' },
                    { x: 9, y: 6, w: 1, h: 1, c: '#000' }, { x: 6, y: 10, w: 4, h: 1, c: '#EF4444' },
                ]);
            default:
                return renderPixels([{ x: 4, y: 4, w: 8, h: 8, c: '#f0f' }]); // Missing pink box
        }
    };

    return (
        <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className={`${className} ${shadow ? 'drop-shadow-[1px_1px_0_rgba(0,0,0,0.5)]' : ''}`}
            xmlns="http://www.w3.org/2000/svg"
        >
            {getIconContent()}
        </svg>
    );
};

export default RetroIcon;
