'use client'

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ReactNode, useEffect } from 'react'

export type QualityPreset = 'low' | 'medium' | 'high'
export type DeviceClass = 'low' | 'medium' | 'high'

interface QualityState {
  preset: QualityPreset
  deviceClass: DeviceClass
  fps: number
  isReducedMotion: boolean
  setPreset: (preset: QualityPreset) => void
  setFPS: (fps: number) => void
  setReducedMotion: (reduced: boolean) => void
  autoDetect: () => void
  getParticleCount: () => number
  getGeometryDetail: () => number
  getEnablePostProcessing: () => boolean
  getEnableShadows: () => boolean
}

const QUALITY_CONFIG = {
  low: {
    particleCount: 100,
    geometryDetail: 8,
    enablePostProcessing: false,
    enableShadows: false,
  },
  medium: {
    particleCount: 300,
    geometryDetail: 16,
    enablePostProcessing: false,
    enableShadows: true,
  },
  high: {
    particleCount: 500,
    geometryDetail: 32,
    enablePostProcessing: true,
    enableShadows: true,
  },
}

export const useQualityStore = create<QualityState>()(
  persist(
    (set, get) => ({
      preset: 'medium',
      deviceClass: 'medium',
      fps: 60,
      isReducedMotion: false,

      setPreset: (preset) => set({ preset }),

      setFPS: (fps) => set({ fps }),

      setReducedMotion: (isReducedMotion) => set({ isReducedMotion }),

      autoDetect: () => {
        // Detect device class based on hardware concurrency and device memory
        const cores = navigator.hardwareConcurrency || 4
        const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

        let deviceClass: DeviceClass = 'medium'
        if (cores <= 2 || memory <= 2) deviceClass = 'low'
        else if (cores >= 8 && memory >= 8) deviceClass = 'high'

        set({
          deviceClass,
          preset: deviceClass,
          isReducedMotion: prefersReduced,
        })
      },

      getParticleCount: () => QUALITY_CONFIG[get().preset].particleCount,
      getGeometryDetail: () => QUALITY_CONFIG[get().preset].geometryDetail,
      getEnablePostProcessing: () => QUALITY_CONFIG[get().preset].enablePostProcessing,
      getEnableShadows: () => QUALITY_CONFIG[get().preset].enableShadows,
    }),
    {
      name: 'bioverse-quality',
      partialize: (state) => ({ preset: state.preset }),
    }
  )
)

// Provider component for quality store
export function QualityProvider({ children }: { children: ReactNode }) {
  const autoDetect = useQualityStore(state => state.autoDetect)

  useEffect(() => {
    autoDetect()
  }, [autoDetect])

  return <>{children}</>
}