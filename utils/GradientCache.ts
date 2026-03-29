
// Gradient Cache - Caches frequently-used gradients to avoid recreation per frame
// This provides significant performance improvements on mobile devices

interface CachedGradient {
  gradient: CanvasGradient;
  lastUsed: number;
  key: string;
}

class GradientCache {
  private cache: Map<string, CachedGradient> = new Map();
  private maxSize: number = 100;
  private cleanupInterval: number = 60000; // Clean up unused gradients every 60 seconds
  private lastCleanup: number = 0;

  // Generate a unique key for a radial gradient
  private getRadialKey(
    x0: number, y0: number, r0: number,
    x1: number, y1: number, r1: number,
    stops: [number, string][]
  ): string {
    const stopsStr = stops.map(([pos, color]) => `${pos}:${color}`).join(',');
    return `r:${x0.toFixed(0)},${y0.toFixed(0)},${r0.toFixed(0)},${x1.toFixed(0)},${y1.toFixed(0)},${r1.toFixed(0)}|${stopsStr}`;
  }

  // Generate a unique key for a linear gradient
  private getLinearKey(
    x0: number, y0: number,
    x1: number, y1: number,
    stops: [number, string][]
  ): string {
    const stopsStr = stops.map(([pos, color]) => `${pos}:${color}`).join(',');
    return `l:${x0.toFixed(0)},${y0.toFixed(0)},${x1.toFixed(0)},${y1.toFixed(0)}|${stopsStr}`;
  }

  // Clean up old unused gradients
  private cleanup(): void {
    const now = Date.now();
    if (now - this.lastCleanup < this.cleanupInterval) return;
    
    this.lastCleanup = now;
    const cutoff = now - 30000; // Remove gradients not used in last 30 seconds
    
    for (const [key, cached] of this.cache) {
      if (cached.lastUsed < cutoff) {
        this.cache.delete(key);
      }
    }
    
    // If still over max size, remove oldest entries
    if (this.cache.size > this.maxSize) {
      const entries = Array.from(this.cache.entries())
        .sort((a, b) => a[1].lastUsed - b[1].lastUsed);
      
      const toRemove = entries.slice(0, this.cache.size - this.maxSize);
      for (const [key] of toRemove) {
        this.cache.delete(key);
      }
    }
  }

  // Get or create a radial gradient
  getRadialGradient(
    ctx: CanvasRenderingContext2D,
    x0: number, y0: number, r0: number,
    x1: number, y1: number, r1: number,
    stops: [number, string][]
  ): CanvasGradient {
    const key = this.getRadialKey(x0, y0, r0, x1, y1, r1, stops);
    
    const cached = this.cache.get(key);
    if (cached) {
      cached.lastUsed = Date.now();
      return cached.gradient;
    }
    
    // Create new gradient
    const gradient = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
    for (const [pos, color] of stops) {
      gradient.addColorStop(pos, color);
    }
    
    // Cache it
    this.cache.set(key, {
      gradient,
      lastUsed: Date.now(),
      key
    });
    
    this.cleanup();
    return gradient;
  }

  // Get or create a linear gradient
  getLinearGradient(
    ctx: CanvasRenderingContext2D,
    x0: number, y0: number,
    x1: number, y1: number,
    stops: [number, string][]
  ): CanvasGradient {
    const key = this.getLinearKey(x0, y0, x1, y1, stops);
    
    const cached = this.cache.get(key);
    if (cached) {
      cached.lastUsed = Date.now();
      return cached.gradient;
    }
    
    // Create new gradient
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [pos, color] of stops) {
      gradient.addColorStop(pos, color);
    }
    
    // Cache it
    this.cache.set(key, {
      gradient,
      lastUsed: Date.now(),
      key
    });
    
    this.cleanup();
    return gradient;
  }

  // Clear all cached gradients (useful when canvas context changes)
  clear(): void {
    this.cache.clear();
  }

  // Get cache stats for debugging
  getStats(): { size: number; maxSize: number } {
    return {
      size: this.cache.size,
      maxSize: this.maxSize
    };
  }
}

// Export singleton instance
export const gradientCache = new GradientCache();
