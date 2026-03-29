
import React from 'react';

export const SecretRevealEffect: React.FC<{ active: boolean }> = ({ active }) => {
    if (!active) return null;

    return (
        <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden animate-in fade-in duration-200">
            {/* SVG Filter for Distortion */}
            <svg className="absolute w-0 h-0">
                <filter id="warp-filter">
                    <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" result="noise">
                        <animate attributeName="baseFrequency" values="0.05;0.02;0.05" dur="0.2s" repeatCount="indefinite" />
                    </feTurbulence>
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="50" />
                </filter>
            </svg>
            
            {/* Warped Backdrop Overlay */}
            <div 
                className="absolute inset-0 bg-purple-900/40 mix-blend-color-dodge"
                style={{ backdropFilter: 'url(#warp-filter) hue-rotate(90deg)' }}
            >
                {/* Glitch lines */}
                <div className="absolute inset-0 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,#000_3px)] opacity-20"></div>
                <div className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-cyan-500/20 animate-pulse"></div>
            </div>

            {/* Centered Text */}
            <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative">
                    <h1 className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-purple-400 drop-shadow-[0_0_20px_rgba(255,255,255,0.8)] animate-bounce tracking-tighter filter blur-[0.5px]">
                        REALITY BREACH
                    </h1>
                    <div className="text-center text-cyan-300 font-mono text-sm tracking-[0.5em] animate-pulse mt-4">
                        SECRET FOUND
                    </div>
                </div>
            </div>
        </div>
    );
};
