
import { useState, useEffect, useCallback, useMemo } from 'react';
import { QUALITY_PRESETS, QualityLevel, QualitySettings, getDefaultQualityLevel } from '../constants';

const QUALITY_STORAGE_KEY = 'pop3_quality_level';

// Custom hook for managing quality settings - always use LOW for optimal performance
export const useQuality = () => {
  // Always use LOW quality for best performance
  const [qualityLevel] = useState<QualityLevel>('LOW');

  // Get the current quality settings
  const quality = useMemo(() => QUALITY_PRESETS[qualityLevel], [qualityLevel]);

  // Set quality level - always keeps LOW for performance
  const setQualityLevel = useCallback((level: QualityLevel) => {
    // Always stay on LOW for optimal performance
    console.log('Quality level change ignored - staying on LOW for best performance');
  }, []);

  // Cycle through quality levels - disabled
  const cycleQuality = useCallback(() => {
    console.log('Quality cycling disabled - staying on LOW for best performance');
  }, []);

  // Auto-detect based on device - always returns LOW
  const autoDetectQuality = useCallback(() => {
    return 'LOW' as QualityLevel;
  }, []);

  // Check if we're running at reduced quality
  const isReducedQuality = qualityLevel !== 'HIGH';
  const isLowQuality = qualityLevel === 'LOW';

  return {
    qualityLevel,
    quality,
    setQualityLevel,
    cycleQuality,
    autoDetectQuality,
    isReducedQuality,
    isLowQuality
  };
};

// Export type for the hook return value
export type UseQualityReturn = ReturnType<typeof useQuality>;

// Singleton instance for non-React contexts (like ParticleEngine) - always LOW
let cachedQualityLevel: QualityLevel = 'LOW';

export const getQualitySettings = (): QualitySettings => {
  return QUALITY_PRESETS.LOW; // Always use LOW for best performance
};

export const getQualityLevel = (): QualityLevel => {
  return 'LOW'; // Always return LOW
};

// Call this when quality changes - no-op since we always stay LOW
export const updateQualityCache = (level: QualityLevel) => {
  // No-op - always stay on LOW
};
