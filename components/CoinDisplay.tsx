import React, { useState, useEffect, useRef } from 'react';

interface CoinDisplayProps {
  amount: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

interface CanvasCoinProps {
  size: 'sm' | 'md' | 'lg';
}

// Canvas-based Retro Pixel Coin Renderer
const CanvasCoin: React.FC<CanvasCoinProps> = ({ size }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const startTimeRef = useRef<number>(Date.now());

  const sizeMap = {
    sm: 24,
    md: 32,
    lg: 48
  };

  const canvasSize = sizeMap[size];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    // Use pixel art scaling
    ctx.imageSmoothingEnabled = false;

    canvas.width = canvasSize;
    canvas.height = canvasSize;

    const centerX = canvasSize / 2;
    const centerY = canvasSize / 2;
    const pixelSize = Math.max(2, Math.floor(canvasSize / 8)); // Size of "pixel"

    const draw = () => {
      const time = (Date.now() - startTimeRef.current) / 1000;

      // Clear
      ctx.clearRect(0, 0, canvasSize, canvasSize);

      ctx.save();
      ctx.translate(centerX, centerY);

      // Simple bobbing
      const floatY = Math.sin(time * 3) * (pixelSize / 2);
      ctx.translate(0, floatY);

      // Draw Retro Coin (Octagon-ish)
      ctx.fillStyle = '#facc15'; // Yellow-400

      // Main body
      const halfSize = (canvasSize / 2) - 2;

      // Pixel Circle approximation
      const steps = [
        { w: 4, h: 10 },
        { w: 6, h: 8 },
        { w: 8, h: 6 },
        { w: 10, h: 4 }
      ];

      // Draw standard square body
      ctx.fillRect(-halfSize + pixelSize, -halfSize, (halfSize * 2) - (pixelSize * 2), halfSize * 2);
      ctx.fillRect(-halfSize, -halfSize + pixelSize, halfSize * 2, (halfSize * 2) - (pixelSize * 2));

      // Border
      ctx.strokeStyle = '#854d0e'; // Yellow-800
      ctx.lineWidth = pixelSize / 2;
      ctx.strokeRect(-halfSize + 2, -halfSize + 2, (halfSize * 2) - 4, (halfSize * 2) - 4);

      // Inner shine (C shape)
      ctx.fillStyle = '#fef08a'; // Yellow-200
      ctx.fillRect(-halfSize / 2, -halfSize / 2, pixelSize, pixelSize);
      ctx.fillRect(-halfSize / 2, -halfSize / 2, pixelSize * 2, pixelSize);

      // Dollar sign or "C" approximation
      ctx.fillStyle = '#b45309'; // Amber-700
      ctx.fillRect(-2, -2, 4, 4);

      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [canvasSize]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: `${canvasSize}px`,
        height: `${canvasSize}px`,
        display: 'block',
        imageRendering: 'pixelated'
      }}
    />
  );
};

const CoinDisplay: React.FC<CoinDisplayProps> = ({
  amount,
  size = 'md',
  showLabel = true,
  className = ''
}) => {
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);
  const coinRef = useRef<HTMLDivElement>(null);
  const shineRef = useRef<number>(0);

  useEffect(() => {
    const interval = setInterval(() => {
      shineRef.current = (shineRef.current + 0.02) % (Math.PI * 2);
    }, 16);
    return () => clearInterval(interval);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!coinRef.current) return;
    const rect = coinRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setMousePosition({ x, y });
  };

  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-12 h-12 text-lg'
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-xl'
  };

  const shineX = Math.sin(shineRef.current) * 100;
  const rotateX = mousePosition.y * 15;
  const rotateY = mousePosition.x * 15;

  return (
    <div
      className={`flex items-center gap-2 ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        ref={coinRef}
        onMouseMove={handleMouseMove}
        className={`
          relative ${sizeClasses[size]}
          transition-all duration-300
          ${isHovered ? 'scale-110' : 'scale-100'}
        `}
        style={{
          transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <CanvasCoin size={size} />
      </div>

      {showLabel && (
        <span
          className={`font-black text-yellow-400 font-mono tracking-wide ${textSizeClasses[size]}`}
          style={{
            textShadow: `
              0 0 10px rgba(234,179,8,0.6),
              0 0 20px rgba(234,179,8,0.4),
              0 2px 4px rgba(0,0,0,0.5)
            `,
            filter: 'brightness(1.1)',
          }}
        >
          {amount.toLocaleString()}
        </span>
      )}

      <style>{`
        @keyframes sparkle {
          0% {
            opacity: 1;
            transform: translate(-50%, -50%) translate(var(--x, 0), var(--y, 0)) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(-50%, -50%) translate(calc(var(--x, 0) * 1.5), calc(var(--y, 0) * 1.5)) scale(0);
          }
        }
      `}</style>
    </div>
  );
};

export default CoinDisplay;
