import React, { useState, useEffect } from 'react';
import { RETRO_PALETTE, RETRO_FONT, COLORS } from '../constants';
import RetroIcon from './RetroIcon';

interface LoadingScreenProps {
    onComplete: () => void;
    isReady: boolean;
    minDuration?: number;
}

const BOOT_LOGS = [
    'INITIALIZING SYSTEM...',
    'CALIBRATING LASERS...',
    'GENERATING STARS...',
    'LOADING PIXELS...',
    'CONNECTING TO COSMOS...',
    'READY PLAYER ONE.',
];

const LoadingScreen: React.FC<LoadingScreenProps> = ({ onComplete, isReady, minDuration = 3500 }) => {
    const [progress, setProgress] = useState(0);
    const [logs, setLogs] = useState<string[]>([]);
    const [bubbles, setBubbles] = useState<{ id: number; x: number; y: number; color: string; size: number; speed: number }[]>([]);

    // Initialize floating bubbles
    useEffect(() => {
        const newBubbles = Array.from({ length: 15 }).map((_, i) => ({
            id: i,
            x: Math.random() * 100,
            y: 100 + Math.random() * 20, // Start below screen
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            size: 10 + Math.random() * 20,
            speed: 1 + Math.random() * 2,
        }));
        setBubbles(newBubbles);
    }, []);

    // Animate floating bubbles
    useEffect(() => {
        const interval = setInterval(() => {
            setBubbles(prev => prev.map(b => ({
                ...b,
                y: b.y - b.speed,
                // Reset if goes off top
                ...(b.y < -10 ? {
                    y: 110,
                    x: Math.random() * 100
                } : {})
            })));
        }, 50);
        return () => clearInterval(interval);
    }, []);

    // Progress logic
    useEffect(() => {
        const steps = 60;
        const intervalTime = minDuration / steps;

        const timer = setInterval(() => {
            setProgress(prev => {
                if (prev >= 90 && !isReady) return 90;
                if (prev >= 100) {
                    clearInterval(timer);
                    setTimeout(onComplete, 800);
                    return 100;
                }
                return Math.min(prev + (Math.random() * 3), 100);
            });
        }, intervalTime);

        // Logs
        let logIndex = 0;
        const logInterval = setInterval(() => {
            if (logIndex < BOOT_LOGS.length) {
                setLogs(current => {
                    const newLogs = [...current, BOOT_LOGS[logIndex]];
                    if (newLogs.length > 4) newLogs.shift(); // Keep only last 4
                    return newLogs;
                });
                logIndex++;
            }
        }, minDuration / BOOT_LOGS.length);

        return () => {
            clearInterval(timer);
            clearInterval(logInterval);
        };
    }, [isReady, minDuration, onComplete]);

    return (
        <div
            className="retro-scanlines no-scrollbar"
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                backgroundColor: RETRO_PALETTE.BACKGROUND_DARK,
                color: RETRO_PALETTE.TEXT_PRIMARY,
                zIndex: 9999,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: RETRO_FONT.PRIMARY,
                padding: '20px',
                paddingBottom: 'env(safe-area-inset-bottom)',
                overflow: 'hidden'
            }}
        >
            {/* Background Floating Bubbles */}
            {bubbles.map(b => (
                <div
                    key={b.id}
                    style={{
                        position: 'absolute',
                        left: `${b.x}%`,
                        top: `${b.y}%`,
                        width: `${b.size}px`,
                        height: `${b.size}px`,
                        backgroundColor: b.color,
                        borderRadius: '50%',
                        opacity: 0.3,
                        boxShadow: `inset -2px -2px 0 rgba(0,0,0,0.3), inset 2px 2px 0 rgba(255,255,255,0.3)`,
                        pointerEvents: 'none'
                    }}
                />
            ))}

            {/* Main Title Area */}
            <div className="relative z-10 text-center mb-8 mt-24 transform scale-110">
                <div style={{
                    fontSize: '48px',
                    lineHeight: '1.2',
                    color: RETRO_PALETTE.YELLOW,
                    textShadow: '4px 4px 0 #000, 6px 6px 0 #4444AA'
                }} className="retro-pulse">
                    PIXEL
                </div>
                <div className="flex items-center justify-center gap-1 sm:gap-4">
                    <RetroIcon name="star" size={48} className="text-[#FFFF00] animate-spin-slow" />
                    <div style={{
                        fontSize: '64px',
                        fontWeight: '900',
                        color: '#FFFFFF',
                        textShadow: '4px 4px 0 #4444AA, 6px 6px 0 #6666CC, 0 0 20px rgba(255,255,255,0.5)'
                    }}>
                        STAR
                    </div>
                    <RetroIcon name="star" size={48} className="text-[#FFFF00] animate-spin-slow" />
                </div>
                <div style={{
                    fontSize: '48px',
                    lineHeight: '1.2',
                    color: RETRO_PALETTE.CYAN,
                    textShadow: '4px 4px 0 #000, 6px 6px 0 #004444'
                }} className="retro-pulse">
                    POP
                </div>
            </div>

            {/* Flashing Insert Coin - Now below title */}
            <div className="mb-auto text-[#FFFF00] text-sm retro-blink z-10">
                INSERT COIN TO START
            </div>



            {/* Boot Logs - Centered */}
            <div
                className="retro-font-alt z-10 mb-auto"
                style={{
                    width: '100%',
                    maxWidth: '400px',
                    height: '80px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '14px',
                    color: RETRO_PALETTE.TEXT_SECONDARY,
                    textShadow: '1px 1px 0 #000'
                }}
            >
                {logs.map((log, i) => (
                    <div key={i} className="opacity-80">
                        {log}
                    </div>
                ))}
            </div>

            {/* Loading Progress - Bubble Style - Now at bottom */}
            <div className="relative z-10 w-full max-w-sm mb-16 mt-auto">
                <div className="flex justify-between items-end mb-2 px-2">
                    <span className="text-xs text-[#AAAAAA] animate-pulse">LOADING ASSETS...</span>
                    <span className="text-xs text-[#FFFF00]">{Math.floor(progress)}%</span>
                </div>

                {/* Retro Progress Bar Container */}
                <div
                    style={{
                        height: '24px',
                        border: `4px solid ${RETRO_PALETTE.BORDER}`,
                        backgroundColor: '#000011',
                        padding: '2px',
                        position: 'relative',
                        boxShadow: '4px 4px 0 #000000'
                    }}
                >
                    {/* Filled Bar with Stripe Pattern */}
                    <div
                        style={{
                            width: `${progress}%`,
                            height: '100%',
                            backgroundColor: RETRO_PALETTE.GREEN,
                            backgroundImage: 'linear-gradient(45deg, rgba(255,255,255,0.2) 25%, transparent 25%, transparent 50%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0.2) 75%, transparent 75%, transparent)',
                            backgroundSize: '20px 20px',
                            transition: 'width 0.1s linear'
                        }}
                    />
                </div>
            </div>

            <div className="text-[#4444AA] text-[10px] z-10 pb-4">
                v1.2.0 • LUMIVOID GAMES
            </div>
        </div>
    );
};

export default LoadingScreen;
