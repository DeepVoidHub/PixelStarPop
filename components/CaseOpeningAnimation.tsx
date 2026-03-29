import React, { useEffect, useRef, useState } from 'react';
import { CaseType, Rarity } from '../types';
import { RARITY_COLORS } from '../constants';
import { soundManager } from '../utils/SoundManager';

interface CaseOpeningAnimationProps {
  caseType: CaseType;
  onComplete: () => void;
}

// Particle types
const PARTICLE_TYPE_COIN = 0;
const PARTICLE_TYPE_CRYSTAL = 1;
const PARTICLE_TYPE_BUBBLE = 2;
const PARTICLE_TYPE_DEBRIS = 3;
const PARTICLE_TYPE_SPARK = 4;

// Particle data structure: x, y, vx, vy, rotation, angularVel, life, maxLife, size, type, color, trailX, trailY
const PARTICLE_FIELDS = 13;
const MAX_PARTICLES = 800;

// Animation phases
const PHASE_APPEAR = 0;      // 0.0-0.3s
const PHASE_OPENING = 1;     // 0.3-0.8s
const PHASE_EXPLOSION = 2;   // 0.8-1.5s
const PHASE_CASCADE = 3;     // 1.5-2.2s
const PHASE_REVEAL = 4;      // 2.2-2.5s

const ANIMATION_DURATION = 2500; // 2.5 seconds

// Performance detection
const detectDevicePerformance = (): 'high' | 'medium' | 'low' => {
  // Check for mobile devices
  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

  // Check hardware concurrency (CPU cores)
  const cores = navigator.hardwareConcurrency || 2;

  // Check device memory (if available)
  const memory = (navigator as any).deviceMemory || 4;

  if (isMobile && (cores < 4 || memory < 4)) {
    return 'low';
  } else if (isMobile || cores < 6) {
    return 'medium';
  }
  return 'high';
};

const getParticleCounts = (performance: 'high' | 'medium' | 'low') => {
  switch (performance) {
    case 'low':
      return { coins: 60, crystals: 35, bubbles: 50, debris: 125, sparks: 40 };
    case 'medium':
      return { coins: 90, crystals: 50, bubbles: 75, debris: 180, sparks: 60 };
    case 'high':
    default:
      return { coins: 120, crystals: 70, bubbles: 100, debris: 250, sparks: 80 };
  }
};

const CaseOpeningAnimation: React.FC<CaseOpeningAnimationProps> = ({ caseType, onComplete }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const startTimeRef = useRef<number>(0);
  const particlesRef = useRef<Float32Array>(new Float32Array(MAX_PARTICLES * PARTICLE_FIELDS));
  const particleCountRef = useRef<number>(0);
  const chestLidAngleRef = useRef<number>(0);
  const chestScaleRef = useRef<number>(0);
  const phaseRef = useRef<number>(PHASE_APPEAR);
  const devicePerformanceRef = useRef<'high' | 'medium' | 'low'>(detectDevicePerformance());
  const lastFrameTimeRef = useRef<number>(0);
  const targetFPS = devicePerformanceRef.current === 'low' ? 30 : 60;
  const frameInterval = 1000 / targetFPS;

  // Get case color based on type
  const getCaseColor = (): string => {
    switch (caseType) {
      case CaseType.COMMON: return RARITY_COLORS[Rarity.COMMON];
      case CaseType.RARE: return RARITY_COLORS[Rarity.RARE];
      case CaseType.EPIC: return RARITY_COLORS[Rarity.EPIC];
      case CaseType.MYTHIC: return RARITY_COLORS[Rarity.MYTHIC];
      default: return RARITY_COLORS[Rarity.COMMON];
    }
  };

  const caseColor = getCaseColor();

  // Initialize particles
  const spawnParticle = (type: number, x: number, y: number, burst: boolean = false) => {
    if (particleCountRef.current >= MAX_PARTICLES) return;

    const idx = particleCountRef.current * PARTICLE_FIELDS;
    const angle = Math.random() * Math.PI * 2;
    const speed = burst ? (5 + Math.random() * 10) : (0.5 + Math.random() * 2);

    particlesRef.current[idx] = x; // x
    particlesRef.current[idx + 1] = y; // y
    particlesRef.current[idx + 2] = Math.cos(angle) * speed; // vx
    particlesRef.current[idx + 3] = Math.sin(angle) * speed - (burst ? 2 : 0); // vy
    particlesRef.current[idx + 4] = Math.random() * Math.PI * 2; // rotation
    particlesRef.current[idx + 5] = (Math.random() - 0.5) * 0.3; // angularVel
    particlesRef.current[idx + 6] = 0; // life
    particlesRef.current[idx + 7] = burst ? (60 + Math.random() * 120) : (200 + Math.random() * 200); // maxLife
    particlesRef.current[idx + 8] = type === PARTICLE_TYPE_COIN ? (8 + Math.random() * 4) :
      type === PARTICLE_TYPE_CRYSTAL ? (6 + Math.random() * 4) :
        type === PARTICLE_TYPE_BUBBLE ? (10 + Math.random() * 6) :
          type === PARTICLE_TYPE_DEBRIS ? (3 + Math.random() * 3) :
            (2 + Math.random() * 2); // size
    particlesRef.current[idx + 9] = type; // type
    particlesRef.current[idx + 10] = Math.random(); // color variant (0-1)
    particlesRef.current[idx + 11] = x; // trailX
    particlesRef.current[idx + 12] = y; // trailY

    particleCountRef.current++;
  };

  // Spawn explosion particles
  const spawnExplosion = (centerX: number, centerY: number) => {
    const counts = getParticleCounts(devicePerformanceRef.current);

    // Gold coins
    for (let i = 0; i < counts.coins; i++) {
      spawnParticle(PARTICLE_TYPE_COIN, centerX, centerY, true);
    }
    // Crystal shards
    for (let i = 0; i < counts.crystals; i++) {
      spawnParticle(PARTICLE_TYPE_CRYSTAL, centerX, centerY, true);
    }
    // Iridescent bubbles
    for (let i = 0; i < counts.bubbles; i++) {
      spawnParticle(PARTICLE_TYPE_BUBBLE, centerX, centerY, true);
    }
    // Debris
    for (let i = 0; i < counts.debris; i++) {
      spawnParticle(PARTICLE_TYPE_DEBRIS, centerX, centerY, true);
    }
    // Sparks
    for (let i = 0; i < counts.sparks; i++) {
      spawnParticle(PARTICLE_TYPE_SPARK, centerX, centerY, true);
    }
  };

  // Draw pixel-art chest
  const drawChest = (ctx: CanvasRenderingContext2D, centerX: number, centerY: number, scale: number, lidAngle: number) => {
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = false;

    const size = 100;
    const halfSize = size / 2;

    // Pixel step size for "chunky" look
    const p = 4;

    // Base body (Dark)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-halfSize, -halfSize * 0.6, size, size * 0.6);

    // Main body color
    ctx.fillStyle = caseColor;
    ctx.fillRect(-halfSize + p, -halfSize * 0.6 + p, size - p * 2, size * 0.6 - p * 2);

    // Lid (Calculated pivot)
    ctx.save();
    ctx.translate(0, -halfSize * 0.6);
    ctx.rotate(lidAngle);

    // Lid Top
    ctx.fillStyle = caseColor; // Main
    ctx.fillRect(-halfSize, -halfSize * 0.4, size, halfSize * 0.4);

    // Lid Rim/Border (Dark)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = p;
    ctx.strokeRect(-halfSize, -halfSize * 0.4, size, halfSize * 0.4);

    // Gold Lock
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-p * 2, halfSize * 0.2, p * 4, p * 4);

    ctx.restore();

    // Body details - Corners
    ctx.fillStyle = '#0f172a';
    const cornerSize = p * 3;
    ctx.fillRect(-halfSize, -halfSize * 0.6, cornerSize, size * 0.6); // Left
    ctx.fillRect(halfSize - cornerSize, -halfSize * 0.6, cornerSize, size * 0.6); // Right

    // Lock on body
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(-p * 2, -halfSize * 0.6 + p, p * 4, p * 4);

    ctx.restore();
  };

  // Draw pixel particle
  const drawParticle = (ctx: CanvasRenderingContext2D, idx: number, width: number, height: number, time: number) => {
    const x = particlesRef.current[idx];
    const y = particlesRef.current[idx + 1];
    const vx = particlesRef.current[idx + 2];
    const vy = particlesRef.current[idx + 3];
    const rotation = particlesRef.current[idx + 4]; // Unused for pixels mostly, unless we rotate square
    const life = particlesRef.current[idx + 6];
    const maxLife = particlesRef.current[idx + 7];
    const size = particlesRef.current[idx + 8];
    const type = particlesRef.current[idx + 9];
    const colorVariant = particlesRef.current[idx + 10];

    const alpha = 1 - (life / maxLife);
    if (alpha <= 0) return;

    ctx.save();
    ctx.translate(x, y);
    // ctx.rotate(rotation); // No rotation for pure pixel look, or maybe 90 deg steps?

    ctx.globalAlpha = alpha;

    // Everything is a square!
    let color = '#fff';
    switch (type) {
      case PARTICLE_TYPE_COIN:
        color = '#fbbf24'; // Gold
        break;
      case PARTICLE_TYPE_CRYSTAL:
        color = `hsl(${200 + colorVariant * 40}, 80%, 60%)`; // Blue/Cyan
        break;
      case PARTICLE_TYPE_BUBBLE:
        color = `hsl(${colorVariant * 360}, 70%, 70%)`;
        break;
      case PARTICLE_TYPE_DEBRIS:
        color = '#475569'; // Grey
        break;
      case PARTICLE_TYPE_SPARK:
        color = '#fef08a'; // Yellow
        break;
    }

    ctx.fillStyle = color;
    // Quantize size
    const pSize = Math.max(4, Math.floor(size));
    ctx.fillRect(-pSize / 2, -pSize / 2, pSize, pSize);

    // "Shine" pixel
    if (type !== PARTICLE_TYPE_DEBRIS && size > 6) {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(-pSize / 4, -pSize / 4, pSize / 2, pSize / 2);
    }

    ctx.restore();
  };

  // No God Rays - Retro "Speed Lines" instead
  const drawGodRays = (ctx: CanvasRenderingContext2D, centerX: number, centerY: number, intensity: number, width: number, height: number) => {
    if (intensity <= 0) return;

    ctx.save();
    ctx.globalAlpha = intensity * 0.5;
    ctx.strokeStyle = caseColor;
    ctx.lineWidth = 4;

    const numLines = 12;
    const angleStep = (Math.PI * 2) / numLines;
    const offset = Date.now() / 100;

    for (let i = 0; i < numLines; i++) {
      const angle = i * angleStep + (i % 2 === 0 ? offset : -offset);
      ctx.beginPath();
      ctx.moveTo(centerX + Math.cos(angle) * 50, centerY + Math.sin(angle) * 50);
      ctx.lineTo(centerX + Math.cos(angle) * width, centerY + Math.sin(angle) * width);
      ctx.stroke();
    }
    ctx.restore();
  };

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas size
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
      canvas.style.width = rect.width + 'px';
      canvas.style.height = rect.height + 'px';
    };

    // Initial resize
    const initialResize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        resizeCanvas();
      } else {
        // Canvas not ready yet, try again next frame
        requestAnimationFrame(initialResize);
      }
    };
    initialResize();

    window.addEventListener('resize', resizeCanvas);

    startTimeRef.current = performance.now();
    lastFrameTimeRef.current = performance.now();
    particleCountRef.current = 0;
    phaseRef.current = PHASE_APPEAR;

    const animate = (currentTime: number) => {
      // Ensure canvas has dimensions
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }

      // Frame rate management - skip frames if needed
      const deltaTime = currentTime - lastFrameTimeRef.current;
      if (deltaTime < frameInterval && devicePerformanceRef.current !== 'high') {
        animationFrameRef.current = requestAnimationFrame(animate);
        return;
      }
      lastFrameTimeRef.current = currentTime;

      const elapsed = currentTime - startTimeRef.current;
      const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
      const width = canvas.width / (window.devicePixelRatio || 1);
      const height = canvas.height / (window.devicePixelRatio || 1);

      // Re-resize if dimensions changed
      if (width !== rect.width || height !== rect.height) {
        resizeCanvas();
      }

      const centerX = width / 2;
      const centerY = height / 2;

      // Determine phase
      let currentPhase = PHASE_APPEAR;
      if (progress >= 0.12) currentPhase = PHASE_OPENING; // 0.3s
      if (progress >= 0.32) currentPhase = PHASE_EXPLOSION; // 0.8s
      if (progress >= 0.60) currentPhase = PHASE_CASCADE; // 1.5s
      if (progress >= 0.88) currentPhase = PHASE_REVEAL; // 2.2s

      if (currentPhase !== phaseRef.current) {
        const previousPhase = phaseRef.current;
        phaseRef.current = currentPhase;

        // Trigger sounds at phase transitions
        if (currentPhase === PHASE_OPENING && previousPhase === PHASE_APPEAR) {
          soundManager.playPop(-2); // Chest opening sound (lower pitch)
        } else if (currentPhase === PHASE_EXPLOSION && previousPhase === PHASE_OPENING) {
          spawnExplosion(centerX, centerY);
          soundManager.playShoot(); // Explosion sound
        }
      }

      // Update chest animation
      if (currentPhase === PHASE_APPEAR) {
        chestScaleRef.current = Math.min(progress / 0.12, 1) * 1.2;
        chestLidAngleRef.current = 0;
      } else if (currentPhase === PHASE_OPENING) {
        const phaseProgress = (progress - 0.12) / 0.20; // 0.3s to 0.8s
        chestScaleRef.current = 1.0 + Math.sin(phaseProgress * Math.PI) * 0.1;
        chestLidAngleRef.current = Math.min(phaseProgress, 1) * Math.PI / 4; // 0 to 45 degrees

        // Spawn particles inside chest
        if (Math.random() < 0.3) {
          spawnParticle(
            [PARTICLE_TYPE_COIN, PARTICLE_TYPE_CRYSTAL, PARTICLE_TYPE_BUBBLE][Math.floor(Math.random() * 3)],
            centerX + (Math.random() - 0.5) * 40,
            centerY + (Math.random() - 0.5) * 20,
            false
          );
        }
      } else {
        chestScaleRef.current = 1.0;
        chestLidAngleRef.current = Math.PI / 4;
      }

      // Clear canvas with Grid Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, width, height);

      // Grid
      ctx.save();
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.3;
      const gridSize = 40;

      ctx.beginPath();
      for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      ctx.restore();

      // Update and draw particles (batched by type for better performance)
      const gravity = 0.4;
      const airResistance = 0.98;
      const groundY = height - 50;

      // Batch particles by type for efficient rendering
      const particleBatches: { [key: number]: number[] } = {
        [PARTICLE_TYPE_COIN]: [],
        [PARTICLE_TYPE_CRYSTAL]: [],
        [PARTICLE_TYPE_BUBBLE]: [],
        [PARTICLE_TYPE_DEBRIS]: [],
        [PARTICLE_TYPE_SPARK]: []
      };

      // First pass: update physics and organize into batches
      for (let i = particleCountRef.current - 1; i >= 0; i--) {
        const idx = i * PARTICLE_FIELDS;

        // Update physics
        particlesRef.current[idx + 3] += gravity; // vy += gravity
        particlesRef.current[idx] += particlesRef.current[idx + 2]; // x += vx
        particlesRef.current[idx + 1] += particlesRef.current[idx + 3]; // y += vy
        particlesRef.current[idx + 2] *= airResistance; // vx *= airResistance
        particlesRef.current[idx + 3] *= airResistance; // vy *= airResistance
        particlesRef.current[idx + 4] += particlesRef.current[idx + 5]; // rotation += angularVel
        particlesRef.current[idx + 6] += 1; // life++

        // Ground collision
        if (particlesRef.current[idx + 1] > groundY) {
          particlesRef.current[idx + 1] = groundY;
          particlesRef.current[idx + 3] *= -0.6; // Bounce with damping
          particlesRef.current[idx + 2] *= 0.8; // Friction
        }

        // Boundary wrapping (horizontal)
        if (particlesRef.current[idx] < -50) particlesRef.current[idx] = width + 50;
        if (particlesRef.current[idx] > width + 50) particlesRef.current[idx] = -50;

        // Remove dead particles
        if (particlesRef.current[idx + 6] >= particlesRef.current[idx + 7]) {
          // Swap with last particle
          if (i < particleCountRef.current - 1) {
            const lastIdx = (particleCountRef.current - 1) * PARTICLE_FIELDS;
            for (let j = 0; j < PARTICLE_FIELDS; j++) {
              particlesRef.current[idx + j] = particlesRef.current[lastIdx + j];
            }
          }
          particleCountRef.current--;
          continue;
        }

        // Update trail
        particlesRef.current[idx + 11] = particlesRef.current[idx]; // trailX = x
        particlesRef.current[idx + 12] = particlesRef.current[idx + 1]; // trailY = y

        // Add to batch for rendering
        const type = particlesRef.current[idx + 9];
        if (particleBatches[type]) {
          particleBatches[type].push(idx);
        }
      }

      // Second pass: render particles by type (batched rendering)
      const types = [PARTICLE_TYPE_COIN, PARTICLE_TYPE_CRYSTAL, PARTICLE_TYPE_BUBBLE, PARTICLE_TYPE_DEBRIS, PARTICLE_TYPE_SPARK];
      for (const type of types) {
        for (const idx of particleBatches[type]) {
          drawParticle(ctx, idx, width, height, elapsed / 1000);
        }
      }

      // Draw chest (if in early phases)
      if (currentPhase <= PHASE_EXPLOSION || particleCountRef.current < 100) {
        drawChest(ctx, centerX, centerY, chestScaleRef.current, chestLidAngleRef.current);
      }

      // Draw god rays (during explosion and cascade)
      if (currentPhase === PHASE_EXPLOSION || currentPhase === PHASE_CASCADE) {
        const rayIntensity = currentPhase === PHASE_EXPLOSION
          ? Math.min((progress - 0.32) / 0.28, 1) * 0.6 // 0.8s to 1.5s
          : Math.max(1 - (progress - 0.60) / 0.28, 0) * 0.3; // 1.5s to 2.2s
        drawGodRays(ctx, centerX, centerY, rayIntensity, width, height);
      }

      // Depth of field effect (blur far particles)
      // This is handled per-particle in drawParticle by adjusting alpha

      // Continue animation
      if (progress < 1) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Animation complete
        soundManager.playWin();
        onComplete();
      }
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [caseType, onComplete]);

  return (
    <div className="absolute inset-0 z-50 bg-slate-950 flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ display: 'block' }}
      />
    </div>
  );
};

export default CaseOpeningAnimation;
