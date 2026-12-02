import { useEffect } from 'react'
import { useQualityStore } from '../store'

export function useQuality() {
  const {
    preset,
    deviceClass,
    fps,
    isReducedMotion,
    setPreset,
    setFPS,
    setReducedMotion,
    autoDetect,
    getParticleCount,
    getGeometryDetail,
    getEnablePostProcessing,
    getEnableShadows,
  } = useQualityStore()

  useEffect(() => {
    autoDetect()
  }, [autoDetect])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [setReducedMotion])

  return {
    preset,
    deviceClass,
    fps,
    isReducedMotion,
    setPreset,
    setFPS,
    particleCount: getParticleCount(),
    geometryDetail: getGeometryDetail(),
    enablePostProcessing: getEnablePostProcessing(),
    enableShadows: getEnableShadows(),
  }
}

export function useQualityValue<T>(low: T, medium: T, high: T): T {
  const { preset } = useQuality()
  switch (preset) {
    case 'low': return low
    case 'high': return high
    default: return medium
  }
}